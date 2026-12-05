import { EventTarget } from 'cc';
import type { AlloyItem, AlloyOrder } from './AlloyCampaign';
import { CookMergeEventType } from './Define/CookMergeEventType';
import type { AlloyDropResult } from './ecs/AlloyBoardSystem';
import { AlloyWorld } from './ecs/AlloyWorld';

// 单局棋盘与订单区的运行时数据入口，统一持有本局 ECS 世界并提供查询、操作与变化通知。
export class CookMergeRuntimeData {
    private static instance: CookMergeRuntimeData | null = null;

    // 棋盘与订单区共用的事件通道。
    public readonly events = new EventTarget();

    private readonly world: AlloyWorld;
    private viewBusy = false;
    private currentOrderId: string | null = null;

    // 创建本局世界并按当前轮次抽取订单。
    private constructor(rows: number, cols: number) {
        this.world = new AlloyWorld(rows * cols);
        this.world.orders.enableRandomOrders();
    }

    // 创建本局数据并设为当前局，供棋盘加载时调用。
    public static start(rows: number, cols: number): CookMergeRuntimeData {
        const data = new CookMergeRuntimeData(rows, cols);
        CookMergeRuntimeData.instance = data;
        return data;
    }

    // 读取当前局数据，未开局时返回空值。
    public static get current(): CookMergeRuntimeData | null {
        return CookMergeRuntimeData.instance;
    }

    // 释放本局数据，仅当它仍是当前局时清空入口。
    public dispose(): void {
        if (CookMergeRuntimeData.instance === this) {
            CookMergeRuntimeData.instance = null;
        }
    }

    // 当前棋盘的全部格子食材，空格为 null。
    public get boardItems(): readonly (AlloyItem | null)[] {
        return this.world.readBoard();
    }

    // 读取指定格子的食材。
    public itemAt(cell: number): AlloyItem | null {
        return this.world.itemAt(cell);
    }

    // 写入或清空指定格子的食材。
    public setItem(cell: number, item: AlloyItem | null): void {
        this.world.setItem(cell, item);
    }

    // 读取订单区当前订单，整轮完成时返回空值。
    public get currentOrder(): AlloyOrder | null {
        return this.world.orders.isRoundComplete() ? null : this.world.orders.getOrder();
    }

    // 判断当前轮次的订单是否已全部交付。
    public get roundComplete(): boolean {
        return this.world.orders.isRoundComplete();
    }

    // 累计交付的订单数。
    public get orderCount(): number {
        return this.world.session.progress.deliveredTotal;
    }

    // 本轮已交付的订单数。
    public get roundOrderCount(): number {
        return this.world.session.progress.deliveredInChapter;
    }

    // 本轮需要交付的订单总数。
    public get roundOrderTotal(): number {
        return this.world.orders.getRoundOrderTotal(this.world.session.progress.chapter);
    }

    // 标记棋盘是否处于触摸或补货飞行动画中，供交付判断使用。
    public setViewBusy(busy: boolean): void {
        this.viewBusy = busy;
    }

    // 登记当前可提交的订单号，由订单生成器在切换到当前订单卡时调用。
    public setCurrentOrderId(orderId: string): void {
        this.currentOrderId = orderId;
    }

    // 派发一次数据变化，通知订单区刷新。
    public notifyChanged(): void {
        this.events.emit(CookMergeEventType.ORDER_CHANGED);
    }

    // 订单区是否满足交付条件，兼顾玩法数据和棋盘动效状态。
    public canDeliver(): boolean {
        return !this.viewBusy && this.world.orders.canDeliver();
    }

    // 提交指定订单号的订单，成功时派发交付事件并返回被交付的订单。
    public deliver(orderId: string, nowMs: number): AlloyOrder | null {
        if (!orderId || orderId !== this.currentOrderId || !this.canDeliver()) {
            return null;
        }
        const before = this.world.readBoard();
        const order = this.world.orders.deliver(nowMs);
        if (!order) {
            return null;
        }
        this.currentOrderId = null;
        const removed: number[] = [];
        before.forEach((item, index) => {
            if (item && !this.world.itemAt(index)) {
                removed.push(index);
            }
        });
        this.events.emit(CookMergeEventType.ORDER_DELIVERED, removed);
        this.notifyChanged();
        return order;
    }

    // 在首个可用空格补货，返回落点或失败原因。
    public generate(nowMs: number, reservedCells: readonly number[] = []): number | 'noEnergy' | 'full' | 'roundComplete' {
        return this.world.supply.generate(nowMs, reservedCells);
    }

    // 提交一次棋盘落格，返回移动、合成或阻止结果。
    public drop(from: number, to: number): AlloyDropResult {
        return this.world.board.drop(from, to);
    }
}
