import type { AlloyWorld } from './AlloyWorld';
import { CookMergeEcsValidator } from './CookMergeEcsValidator';

// 体力系统的恢复上限，界面和存档校验共用。
export const ENERGY_CAPACITY = 120;
// 单点体力恢复间隔，供恢复逻辑和存档恢复计算。
export const ENERGY_INTERVAL_MS = 60_000;

// 负责本局体力的消耗、发放和恢复计时。
export class AlloyEnergySystem {
    // 绑定本局 ECS 世界，操作只作用于该局。
    public constructor(private readonly world: AlloyWorld) {}

    // 按绝对时间补发已到期的体力，满值时清除恢复时间。
    public recoverEnergy(nowMs: number): void {
        const { energy } = this.world.session;
        const deadline = energy.nextRecoveryAtMs;
        if (!CookMergeEcsValidator.isEnergyRecoveryDue(deadline, nowMs)) {
            return;
        }
        const recovered = 1 + Math.floor((nowMs - deadline) / ENERGY_INTERVAL_MS);
        energy.amount = Math.min(ENERGY_CAPACITY, energy.amount + recovered);
        energy.nextRecoveryAtMs = energy.amount === ENERGY_CAPACITY ? null : deadline + recovered * ENERGY_INTERVAL_MS;
    }

    // 返回到下一点体力恢复所剩的完整显示秒数。
    public secondsUntilEnergy(nowMs: number): number {
        const { nextRecoveryAtMs } = this.world.session.energy;
        return nextRecoveryAtMs === null ? 0 : Math.max(0, Math.ceil((nextRecoveryAtMs - nowMs) / 1000));
    }

    // 扣除一个体力并在需要时启动恢复计时。
    public spendEnergy(nowMs: number): boolean {
        const world = this.world;
        const { energy } = world.session;
        if (!CookMergeEcsValidator.canSpendEnergy(world)) {
            return false;
        }
        energy.amount -= 1;
        if (energy.nextRecoveryAtMs === null) {
            energy.nextRecoveryAtMs = nowMs + ENERGY_INTERVAL_MS;
        }
        return true;
    }

    // 发放订单奖励并将体力限制在上限以内。
    public grantEnergy(reward: number, nowMs: number): void {
        this.recoverEnergy(nowMs);
        const { energy } = this.world.session;
        energy.amount = Math.min(ENERGY_CAPACITY, energy.amount + reward);
        if (energy.amount === ENERGY_CAPACITY) {
            energy.nextRecoveryAtMs = null;
        }
    }
}
