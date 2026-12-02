import { _decorator, Component, instantiate, isValid, Node, Prefab, sp, tween, Tween, Vec3, warn } from 'cc';
import { CookMergeBoardGrid } from './CookMergeBoardGrid';
import { CookMergeCustomerOrder } from './CookMergeCustomerOrder';

const { ccclass, property } = _decorator;
const IDLE_ANIMATION = 'Actions/idle';
const NEXT_SLOT_X = 260;
const SERVED_HOLD_DURATION = 2.1;
const EXIT_DURATION = 0.22;
const FILL_SLOT_DURATION = 0.24;

// 管理订单区内动态生成的当前订单卡和候位订单卡。
@ccclass('CookMergeCustomerSpawner')
export class CookMergeCustomerSpawner extends Component {
    @property({ type: Prefab, tooltip: '绑定订单区每次生成一张顾客订单卡时使用的预制体。' })
    public customerPrefab: Prefab | null = null;

    @property({ type: Node, tooltip: '绑定场景棋盘根节点，供新顾客读取并交付订单。' })
    public board: Node | null = null;

    @property({ type: [sp.SkeletonData], tooltip: '每张订单随机抽取的顾客骨骼名单，资源须包含待机动画。' })
    public customerRoster: sp.SkeletonData[] = [];

    private currentCustomer: CookMergeCustomerOrder | null = null;
    private queuedCustomer: CookMergeCustomerOrder | null = null;
    private orderCustomer: sp.SkeletonData | null = null;
    private started = false;

    // 检查顾客骨骼的运行库版本和名单，并生成当前订单卡。
    protected start(): void {
        if (!this.supportsCustomerSpine()) {
            warn(`顾客骨骼需要 Spine 4.2，当前运行库为 ${sp.SPINE_VERSION}，订单卡将隐藏顾客动画。`);
        } else if (this.customerRoster.filter(Boolean).length < 2) {
            warn('订单区需要绑定至少两位顾客的骨骼，才能随机选人。');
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

    // 生成订单卡，仅在运行库兼容时绑定随机顾客骨骼。
    private spawnCustomer(slotX: number): CookMergeCustomerOrder | null {
        const { customerPrefab, board } = this;
        if (!customerPrefab || !board) {
            warn('订单区缺少订单卡预制体或棋盘绑定。');
            return null;
        }
        const currentOrder = board.getComponent(CookMergeBoardGrid)?.getCustomerOrder();
        if (!currentOrder) {
            return null;
        }

        const customer = instantiate(customerPrefab);
        const order = customer.getComponent(CookMergeCustomerOrder);
        if (!order) {
            customer.destroy();
            warn('人物预制体根节点缺少 CookMergeCustomerOrder。');
            return null;
        }

        order.prepareOrder(board, currentOrder, slotX !== 0);
        const skeleton = order.customerSpine;
        const skeletonData = skeleton && this.supportsCustomerSpine() ? this.getOrderCustomer() : null;
        if (skeleton && skeletonData) {
            skeleton.skeletonData = skeletonData;
        }
        customer.on(CookMergeCustomerOrder.DELIVERED, this.onCustomerDelivered, this);
        customer.setPosition(slotX, 0, 0);
        this.node.addChild(customer);
        if (skeleton && skeletonData) {
            skeleton.setAnimation(0, IDLE_ANIMATION, true);
        }
        return order;
    }

    // 当前顾客名单均为 Spine 4.2 导出，避免把数据送入 3.8 WASM 解码器。
    private supportsCustomerSpine(): boolean {
        return String(sp.SPINE_VERSION) === '4.2';
    }

    // 首次创建当前订单时随机选人，同一单重建时复用选择。
    private getOrderCustomer(): sp.SkeletonData | null {
        if (!this.orderCustomer) {
            const roster = this.customerRoster.filter(Boolean);
            this.orderCustomer = roster[Math.floor(Math.random() * roster.length)] ?? null;
        }
        return this.orderCustomer;
    }

    // 交付后在右侧生成下一单，再让旧顾客和订单卡一起向左退场。
    private onCustomerDelivered(): void {
        const customer = this.currentCustomer;
        if (!customer) {
            return;
        }
        customer.node.off(CookMergeCustomerOrder.DELIVERED, this.onCustomerDelivered, this);
        this.orderCustomer = null;
        this.queuedCustomer = this.spawnCustomer(NEXT_SLOT_X);
        tween(customer.node)
            .delay(SERVED_HOLD_DURATION)
            .to(EXIT_DURATION, { position: new Vec3(-NEXT_SLOT_X, 0, 0) }, { easing: 'quadIn' })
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
