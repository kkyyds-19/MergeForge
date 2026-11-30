import { _decorator, Component, instantiate, isValid, Node, Prefab, sp, tween, Tween, Vec3, warn } from 'cc';
import { CookMergeBoardGrid } from './CookMergeBoardGrid';
import { CookMergeCustomerOrder } from './CookMergeCustomerOrder';

const { ccclass, property } = _decorator;
const IDLE_ANIMATION = 'Actions/idle';
const NEXT_SLOT_X = 260;
const SERVED_HOLD_DURATION = 2.1;
const EXIT_DURATION = 0.22;
const EXIT_Y = -120;
const FILL_SLOT_DURATION = 0.24;

@ccclass('CookMergeCustomerSpawner')
export class CookMergeCustomerSpawner extends Component {
    @property({ type: Prefab, tooltip: '绑定要在顾客生成点实例化的订单人物预制体。' })
    public customerPrefab: Prefab | null = null;

    @property({ type: Node, tooltip: '绑定场景棋盘根节点，供新顾客读取并交付订单。' })
    public board: Node | null = null;

    @property({ type: [sp.SkeletonData], tooltip: '按订单顺序轮换的顾客骨骼，须包含待机动画。' })
    public customerRoster: sp.SkeletonData[] = [];

    private currentCustomer: CookMergeCustomerOrder | null = null;
    private queuedCustomer: CookMergeCustomerOrder | null = null;
    private customerIndex = 0;
    private started = false;

    // 检查轮换名单并生成当前订单的顾客。
    protected start(): void {
        if (this.customerRoster.length < 2) {
            warn('顾客生成点需要绑定至少两位顾客的骨骼，才能在交付后切换人物。');
        }
        this.started = true;
        this.currentCustomer = this.spawnCustomer(0);
    }

    // 重新启用时从棋盘当前订单恢复顾客，避免重复生成。
    protected onEnable(): void {
        if (this.started) {
            this.currentCustomer = this.spawnCustomer(0);
        }
    }

    // 停用时清理首位和候位顾客，同时取消各自的过渡动画。
    protected onDisable(): void {
        const current = this.currentCustomer;
        const queued = this.queuedCustomer;
        this.currentCustomer = null;
        this.queuedCustomer = null;
        this.removeCustomer(current);
        this.removeCustomer(queued);
    }

    // 在指定槽位生成顾客及订单，候位时锁住交付。
    private spawnCustomer(slotX: number): CookMergeCustomerOrder | null {
        const { customerPrefab, board } = this;
        if (!customerPrefab || !board) {
            warn('顾客生成点缺少人物预制体或棋盘绑定。');
            return null;
        }
        if (!board.getComponent(CookMergeBoardGrid)?.getCustomerOrder()) {
            return null;
        }

        const customer = instantiate(customerPrefab);
        const order = customer.getComponent(CookMergeCustomerOrder);
        if (!order) {
            customer.destroy();
            warn('人物预制体根节点缺少 CookMergeCustomerOrder。');
            return null;
        }

        order.board = board;
        const roster = this.customerRoster;
        const skeletonData = roster.length > 0 ? roster[this.customerIndex % roster.length] : null;
        if (skeletonData && order.customerSpine) {
            order.customerSpine.skeletonData = skeletonData;
        }
        customer.on(CookMergeCustomerOrder.DELIVERED, this.onCustomerDelivered, this);
        customer.setPosition(slotX, 0, 0);
        this.node.addChild(customer);
        order.customerSpine?.setAnimation(0, IDLE_ANIMATION, true);
        if (slotX !== 0) {
            order.setOrderLocked(true);
        }
        return order;
    }

    // 交付后先在右侧显示下一单，再让旧顾客和物品框一起向下退场。
    private onCustomerDelivered(): void {
        const customer = this.currentCustomer;
        if (!customer) {
            return;
        }
        customer.node.off(CookMergeCustomerOrder.DELIVERED, this.onCustomerDelivered, this);
        this.customerIndex += 1;
        this.queuedCustomer = this.spawnCustomer(NEXT_SLOT_X);
        tween(customer.node)
            .delay(SERVED_HOLD_DURATION)
            .to(EXIT_DURATION, { position: new Vec3(0, EXIT_Y, 0) }, { easing: 'quadIn' })
            .call(() => this.replaceCustomer(customer))
            .start();
    }

    // 移除离场顾客，让右侧候位顾客带着订单向左补位。
    private replaceCustomer(customer: CookMergeCustomerOrder): void {
        if (this.currentCustomer !== customer || !isValid(customer.node, true)) {
            return;
        }
        const next = this.queuedCustomer;
        this.queuedCustomer = null;
        this.currentCustomer = next;
        this.removeCustomer(customer);
        if (next) {
            tween(next.node)
                .to(FILL_SLOT_DURATION, { position: new Vec3(0, 0, 0) }, { easing: 'quadOut' })
                .call(() => {
                    if (this.currentCustomer === next && isValid(next.node, true)) {
                        next.setOrderLocked(false);
                    }
                })
                .start();
        }
    }

    // 停止顾客根节点的补间并移除整组视图。
    private removeCustomer(customer: CookMergeCustomerOrder | null): void {
        if (!customer || !isValid(customer.node, true)) {
            return;
        }
        const node = customer.node;
        Tween.stopAllByTarget(node);
        node.off(CookMergeCustomerOrder.DELIVERED, this.onCustomerDelivered, this);
        node.active = false;
        node.removeFromParent();
        node.destroy();
    }
}
