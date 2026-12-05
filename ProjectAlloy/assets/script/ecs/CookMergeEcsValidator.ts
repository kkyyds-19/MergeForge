import { ALLOY_CHAPTERS, ALLOY_FREE_PLAY_ORDER_COUNT, ALLOY_ITEMS } from '../AlloyCampaign';
import type { ALLOY_GENERATOR_LEVELS, AlloyItem, AlloyOrder } from '../AlloyCampaign';
import { SUPPLY_ROUTE_UNLOCK_CHAPTER } from '../Define/CookMergeDefine';
import type { AlloyWorld } from './AlloyWorld';

// 集中校验 ECS 的棋盘、订单、补货和体力操作，只读取当前状态。
export class CookMergeEcsValidator {
    // 检查格子编号是否为棋盘范围内的整数。
    public static hasCell(cell: number, cellCount: number): boolean {
        return Number.isInteger(cell) && cell >= 0 && cell < cellCount;
    }

    // 检查补货候选格是否为空且未被固定棋子占用。
    public static canReceiveSupply(cell: number, item: AlloyItem | undefined, reservedCells: readonly number[]): boolean {
        return reservedCells.indexOf(cell) === -1 && !item;
    }

    // 返回判断本轮结束所需的订单总数。
    public static getRoundOrderTotal(roundNumber: number): number {
        return ALLOY_CHAPTERS[roundNumber - 1]?.orders.length ?? ALLOY_FREE_PLAY_ORDER_COUNT;
    }

    // 判断本轮订单是否已全部交付。
    public static isRoundComplete(world: AlloyWorld): boolean {
        const { chapter, deliveredInChapter } = world.session.progress;
        return deliveredInChapter === this.getRoundOrderTotal(chapter);
    }

    // 判断最后一关是否已结束，进入自由营业也算完成。
    public static isCampaignComplete(world: AlloyWorld): boolean {
        const { chapter } = world.session.progress;
        return chapter > ALLOY_CHAPTERS.length || (chapter === ALLOY_CHAPTERS.length && this.isRoundComplete(world));
    }

    // 检查来源和目标是否是两个可继续升阶的同类同阶道具。
    public static canMerge(world: AlloyWorld, from: number, to: number): boolean {
        const source = world.itemAt(from);
        const target = world.itemAt(to);
        return !this.isRoundComplete(world) && from !== to && !!source && !!target && source.family === target.family
            && source.tier === target.tier && source.tier < ALLOY_ITEMS[source.family].length;
    }

    // 校验落格操作并返回可移动的来源道具，空格可移动，有道具的格子须允许合成。
    public static getDropSource(world: AlloyWorld, from: number, to: number): AlloyItem | null {
        const source = world.itemAt(from);
        if (this.isRoundComplete(world) || !world.hasCell(from) || !world.hasCell(to) || from === to || !source) {
            return null;
        }
        return !world.itemAt(to) || this.canMerge(world, from, to) ? source : null;
    }

    // 检查回收格是否合法且有可回收的道具。
    public static canRecycle(world: AlloyWorld, cell: number): boolean {
        return !this.isRoundComplete(world) && world.hasCell(cell) && !!world.itemAt(cell);
    }

    // 按格序匹配指定道具，跳过已有用途的格子。
    public static findItemCell(world: AlloyWorld, required: AlloyItem, except: number): number {
        const match = world.with('cell', 'item').find(({ cell, item }) =>
            cell !== except && item.family === required.family && item.tier === required.tier);
        return match?.cell ?? -1;
    }

    // 校验整单所需道具，双份同款必须占用两个格子。
    public static getDeliveryCells(world: AlloyWorld, order: AlloyOrder): readonly number[] | null {
        const first = this.findItemCell(world, order.item, -1);
        if (first === -1) {
            return null;
        }
        if (!order.extraItem) {
            return [first];
        }
        const extra = this.findItemCell(world, order.extraItem, first);
        return extra === -1 ? null : [first, extra];
    }

    // 判断当前关卡是否已开放定向补货。
    public static canSelectSupplyRoute(world: AlloyWorld): boolean {
        return world.session.progress.chapter >= SUPPLY_ROUTE_UNLOCK_CHAPTER;
    }

    // 判断是否可切换补货线路，整轮结束后等待结算。
    public static canCycleSupplyRoute(world: AlloyWorld): boolean {
        return this.canSelectSupplyRoute(world) && !this.isRoundComplete(world);
    }

    // 检查当前关卡是否达到指定补货台升级的解锁条件。
    public static isUpgradeUnlocked(
        world: AlloyWorld, upgrade: typeof ALLOY_GENERATOR_LEVELS[number] | undefined,
    ): upgrade is typeof ALLOY_GENERATOR_LEVELS[number] {
        return !!upgrade && upgrade.chapter <= world.session.progress.chapter;
    }

    // 检查补货台是否已解锁升级且持有足够印章。
    public static canUpgradeGenerator(
        world: AlloyWorld, upgrade: typeof ALLOY_GENERATOR_LEVELS[number] | undefined,
    ): upgrade is typeof ALLOY_GENERATOR_LEVELS[number] {
        const { chapter, stamps } = world.session.progress;
        return !this.isRoundComplete(world) && !!upgrade && !(chapter < upgrade.chapter || stamps < upgrade.cost);
    }

    // 检查体力恢复计时是否已经到达本次补发时间。
    public static isEnergyRecoveryDue(deadline: number | null, nowMs: number): deadline is number {
        return deadline !== null && !(nowMs < deadline);
    }

    // 检查是否仍有可扣除的体力。
    public static canSpendEnergy(world: AlloyWorld): boolean {
        return world.session.energy.amount !== 0;
    }
}
