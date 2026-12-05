import { ALLOY_CHAPTERS, ALLOY_FREE_PLAY_ORDERS } from '../AlloyCampaign';
import type { AlloyOrder } from '../AlloyCampaign';
import { ORDER_STAMP_REWARD } from '../Define/CookMergeDefine';
import type { AlloyWorld } from './AlloyWorld';
import { CookMergeEcsValidator } from './CookMergeEcsValidator';

// 负责当前轮次的订单查询、交付和结算，奖励由本局体力系统发放。
export class AlloyOrderSystem {
    private randomOrders: readonly AlloyOrder[] | null = null;

    // 绑定本局 ECS 世界，操作只作用于该局。
    public constructor(private readonly world: AlloyWorld) {}

    // 为订单区启用每轮随机出单，重复调用时保留已经抽出的顺序。
    public enableRandomOrders(): void {
        if (!this.randomOrders) {
            this.randomOrders = this.drawRoundOrders();
        }
    }

    // 返回指定剧情关卡或自由营业轮次所需的订单数。
    public getRoundOrderTotal(roundNumber: number): number {
        return CookMergeEcsValidator.getRoundOrderTotal(roundNumber);
    }

    // 根据当前轮次生成剧情关名或自由营业标题。
    public getRoundTitle(): string {
        const { chapter } = this.world.session.progress;
        const entry = ALLOY_CHAPTERS[chapter - 1];
        return entry ? `第 ${chapter} 关 · ${entry.name}` : `自由营业 ${chapter - ALLOY_CHAPTERS.length}`;
    }

    // 返回结算页展示的下一站名称。
    public getNextRoundName(): string {
        return ALLOY_CHAPTERS[this.world.session.progress.chapter]?.name ?? '自由营业';
    }

    // 判断本轮的全部订单是否已经交付。
    public isRoundComplete(): boolean {
        return CookMergeEcsValidator.isRoundComplete(this.world);
    }

    // 判断最后一关是否已经完成。
    public isCampaignComplete(): boolean {
        return CookMergeEcsValidator.isCampaignComplete(this.world);
    }

    // 结算当前轮次，将订单指针移到下一轮，并为订单区重新抽单。
    public continueRound(): boolean {
        if (!this.isRoundComplete()) {
            return false;
        }
        const { progress } = this.world.session;
        progress.chapter += 1;
        progress.deliveredInChapter = 0;
        if (this.randomOrders) {
            this.randomOrders = this.drawRoundOrders();
        }
        return true;
    }

    // 读取本轮当前订单，重复查询和交付校验使用同一张订单。
    public getOrder(): AlloyOrder {
        const { chapter, deliveredInChapter } = this.world.session.progress;
        const index = Math.min(deliveredInChapter, this.getRoundOrderTotal(chapter) - 1);
        if (this.randomOrders) {
            return this.randomOrders[index];
        }
        const entry = ALLOY_CHAPTERS[chapter - 1];
        if (entry) {
            return entry.orders[index];
        }
        const offset = (chapter - ALLOY_CHAPTERS.length - 1) % ALLOY_FREE_PLAY_ORDERS.length;
        return ALLOY_FREE_PLAY_ORDERS[(offset + index) % ALLOY_FREE_PLAY_ORDERS.length];
    }

    // 从本轮菜单洗牌抽单，保留原轮次订单数且不重复抽取同一配置项。
    private drawRoundOrders(): readonly AlloyOrder[] {
        const { chapter } = this.world.session.progress;
        const pool = (ALLOY_CHAPTERS[chapter - 1]?.orders ?? ALLOY_FREE_PLAY_ORDERS).slice();
        for (let index = pool.length - 1; index > 0; index--) {
            const selected = Math.floor(Math.random() * (index + 1));
            [pool[index], pool[selected]] = [pool[selected], pool[index]];
        }
        return pool.slice(0, this.getRoundOrderTotal(chapter));
    }

    // 查找首件订单物品，供新手引导高亮对应格子。
    public getOrderCell(): number {
        return CookMergeEcsValidator.findItemCell(this.world, this.getOrder().item, -1);
    }

    // 检查当前营业状态和棋盘物品是否允许完成交付。
    public canDeliver(): boolean {
        return !this.isRoundComplete() && CookMergeEcsValidator.getDeliveryCells(this.world, this.getOrder()) !== null;
    }

    // 原子地扣除整单物品，再发体力与印章并推进营业进度。
    public deliver(nowMs: number): AlloyOrder | null {
        const world = this.world;
        if (this.isRoundComplete()) {
            return null;
        }
        const order = this.getOrder();
        const cells = CookMergeEcsValidator.getDeliveryCells(world, order);
        if (!cells) {
            return null;
        }
        for (const cell of cells) {
            world.setItem(cell, null);
        }
        const { progress, tutorial } = world.session;
        progress.deliveredTotal += 1;
        progress.deliveredInChapter += 1;
        progress.stamps += ORDER_STAMP_REWARD;
        world.energy.grantEnergy(order.reward, nowMs);
        tutorial.step = 'complete';
        return order;
    }
}
