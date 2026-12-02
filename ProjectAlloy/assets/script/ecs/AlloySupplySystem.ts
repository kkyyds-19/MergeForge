import { ALLOY_FAMILIES, ALLOY_GENERATOR_LEVELS, ALLOY_SUPPLY_ROUTES } from '../AlloyCampaign';
import type { AlloyFamily, AlloyItem, AlloySupplyRoute } from '../AlloyCampaign';
import type { AlloyWorld } from './AlloyWorld';
import { CookMergeEcsValidator } from './CookMergeEcsValidator';

const GENERATOR_PATTERN: readonly AlloyFamily[] = ['copper', 'copper', 'quartz', 'copper', 'quartz'];

// 负责本局补货、升级和换线，生成道具时通过体力系统扣费。
export class AlloySupplySystem {
    // 绑定本局 ECS 世界，操作只作用于该局。
    public constructor(private readonly world: AlloyWorld) {}

    // 在试营业结束后开放定向补货。
    public canSelectSupplyRoute(): boolean {
        return CookMergeEcsValidator.canSelectSupplyRoute(this.world);
    }

    // 根据当前线路和出货次数确定下一件道具的系列。
    private getNextFamily(): AlloyFamily {
        const { route, count } = this.world.session.generator;
        if (route !== 'mixed') {
            return route;
        }
        const pattern = this.canSelectSupplyRoute() ? ALLOY_FAMILIES : GENERATOR_PATTERN;
        return pattern[count % pattern.length];
    }

    // 用补货台等级计算下一件产出的系列和阶数。
    public getNextItem(): AlloyItem {
        const { count, level } = this.world.session.generator;
        const { tier, bonusEvery } = ALLOY_GENERATOR_LEVELS[level - 1];
        const bonus = bonusEvery > 0 && (count + 1) % bonusEvery === 0;
        return { family: this.getNextFamily(), tier: bonus ? tier + 1 : tier };
    }

    // 返回下一次升级的配置，满级时返回空值。
    public getNextUpgrade(): typeof ALLOY_GENERATOR_LEVELS[number] | undefined {
        return ALLOY_GENERATOR_LEVELS[this.world.session.generator.level];
    }

    // 检查当前关卡是否达到下一次升级的解锁要求。
    public isUpgradeUnlocked(): boolean {
        return CookMergeEcsValidator.isUpgradeUnlocked(this.world, this.getNextUpgrade());
    }

    // 校验升级条件并消耗印章，提高补货台等级。
    public upgradeGenerator(): number | null {
        const world = this.world;
        const upgrade = this.getNextUpgrade();
        const { progress, generator } = world.session;
        if (!CookMergeEcsValidator.canUpgradeGenerator(world, upgrade)) {
            return null;
        }
        progress.stamps -= upgrade.cost;
        generator.level += 1;
        return generator.level;
    }

    // 确认定向补货已经开放，再轮换到下一条线路。
    public cycleSupplyRoute(): AlloySupplyRoute | null {
        const world = this.world;
        if (!CookMergeEcsValidator.canCycleSupplyRoute(world)) {
            return null;
        }
        const { generator } = world.session;
        const next = (ALLOY_SUPPLY_ROUTES.indexOf(generator.route) + 1) % ALLOY_SUPPLY_ROUTES.length;
        generator.route = ALLOY_SUPPLY_ROUTES[next];
        return generator.route;
    }

    // 在首个可用空格生成道具，跳过固定棋子并在成功后消耗体力及推进引导。
    public generate(nowMs: number, reservedCells: readonly number[] = []): number | 'noEnergy' | 'full' | 'roundComplete' {
        const world = this.world;
        if (CookMergeEcsValidator.isRoundComplete(world)) {
            return 'roundComplete';
        }
        world.energy.recoverEnergy(nowMs);
        const cell = world.firstEmptyCell(reservedCells);
        if (cell === -1) {
            return 'full';
        }
        if (!world.energy.spendEnergy(nowMs)) {
            return 'noEnergy';
        }
        world.setItem(cell, this.getNextItem());
        const { generator, tutorial } = world.session;
        generator.count += 1;
        if (tutorial.step === 'generate') {
            tutorial.step = 'merge';
        }
        return cell;
    }
}
