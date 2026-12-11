import { _decorator, Component, instantiate, isValid, Prefab, sp, tween, Tween, Vec3, warn } from 'cc';
import { CookMergeCustomerOrder } from './CookMergeCustomerOrder';
import { CUSTOMER_IDLE_ANIMATION, ORDER_SLOT_OFFSET_X } from './Define/CookMergeDefine';
import { CookMergeEventType } from './Define/CookMergeEventType';
import { CookMergeRuntimeData } from './CookMergeRuntimeData';

const { ccclass, property } = _decorator;
const SERVED_HOLD_DURATION = 2.1;
const EXIT_DURATION = 0.22;
const FILL_SLOT_DURATION = 0.24;

// 管理订单区内动态生成的当前订单卡和候位订单卡。
@ccclass('CookMergeCustomerSpawner')
export class CookMergeCustomerSpawner extends Component {
    @property({ type: Prefab, tooltip: '绑定订单区每次生成一张顾客订单卡时使用的预制体。' })
    public customerPrefab: Prefab | null = null;

    @property({ type: [sp.SkeletonData], tooltip: '每张订单随机抽取的顾客骨骼名单，资源须包含待机动画。' })
    public customerRoster: sp.SkeletonData[] = [];

    private currentCustomer: CookMergeCustomerOrder | null = null;
    private queuedCustomer: CookMergeCustomerOrder | null = null;
    private orderCustomer: sp.SkeletonData | null = null;
    private runtime: CookMergeRuntimeData | null = null;
    private injectedRuntime: CookMergeRuntimeData | null = null;
    private nextOrderId = 1;
    private started = false;

    // 由订单区挂点注入本局运行时数据，重复启用时仍能恢复同一局的订单。
    public init(runtime: CookMergeRuntimeData): void {
        this.injectedRuntime = runtime;
    }

    // 生成当前订单卡，并在名单检查失败时按无骨骼处理。
    protected start(): void {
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
        this.runtime?.events.off(CookMergeEventType.ORDER_CHANGED, this.onOrderChanged, this);
        this.runtime = null;
    }

    // 绑定当前局数据，并在数据变化时同步订单卡的交付状态。
    private bindRuntime(runtime: CookMergeRuntimeData): void {
        if (this.runtime === runtime) {
            return;
        }
        this.runtime?.events.off(CookMergeEventType.ORDER_CHANGED, this.onOrderChanged, this);
        this.runtime = runtime;
        runtime.events.on(CookMergeEventType.ORDER_CHANGED, this.onOrderChanged, this);
    }

    // 本局数据变化时，把可交付状态推送给当前和候位订单卡。
    private onOrderChanged(): void {
        const deliverable = this.runtime?.canDeliver() ?? false;
        this.currentCustomer?.setDeliverable(deliverable);
        this.queuedCustomer?.setDeliverable(deliverable);
    }

    // 订单卡请求提交时，由生成器校验订单号并调用本局数据交付。
    private onCustomerSubmit(customer: CookMergeCustomerOrder): void {
        const runtime = this.runtime;
        if (!runtime || customer !== this.currentCustomer) {
            customer.setOrderLocked(false);
            return;
        }
        if (!runtime.deliver(customer.orderId, Date.now())) {
            customer.setOrderLocked(false);
            return;
        }
        this.onCustomerDelivered();
    }

    // 生成订单卡，仅在运行库兼容时绑定随机顾客骨骼。
    private spawnCustomer(slotX: number): CookMergeCustomerOrder | null {
        const { customerPrefab } = this;
        const runtime = this.injectedRuntime ?? this.runtime;
        if (!customerPrefab || !runtime) {
            warn('订单区缺少订单卡预制体或本局运行时数据。');
            return null;
        }
        const currentOrder = runtime.currentOrder;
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

        const orderId = String(this.nextOrderId++);
        const queued = slotX !== 0;
        this.bindRuntime(runtime);
        order.init(orderId, currentOrder, queued);
        if (!queued) {
            runtime.setCurrentOrderId(orderId);
        }
        order.setDeliverable(runtime.canDeliver());
        const skeleton = order.customerSpine;
        const skeletonData = skeleton ? this.getOrderCustomer() : null;
        if (skeleton && skeletonData) {
            skeleton.skeletonData = skeletonData;
        }
        customer.on(CookMergeEventType.ORDER_SUBMIT, this.onCustomerSubmit, this);
        customer.setPosition(slotX, 0, 0);
        this.node.addChild(customer);
        if (skeleton && skeletonData) {
            skeleton.setAnimation(0, CUSTOMER_IDLE_ANIMATION, true);
        }
        return order;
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
        customer.node.off(CookMergeEventType.ORDER_SUBMIT, this.onCustomerSubmit, this);
        this.orderCustomer = null;
        this.queuedCustomer = this.spawnCustomer(ORDER_SLOT_OFFSET_X);
        tween(customer.node)
            .delay(SERVED_HOLD_DURATION)
            .to(EXIT_DURATION, { position: new Vec3(-ORDER_SLOT_OFFSET_X, 0, 0) }, { easing: 'quadIn' })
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
        if (next) {
            this.runtime?.setCurrentOrderId(next.orderId);
        }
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
        node.off(CookMergeEventType.ORDER_SUBMIT, this.onCustomerSubmit, this);
        node.active = false;
        node.removeFromParent();
        node.destroy();
    }
}
