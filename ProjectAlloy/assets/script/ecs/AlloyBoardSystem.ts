import type { AlloyWorld } from './AlloyWorld';
import { CookMergeEcsValidator } from './CookMergeEcsValidator';

// 棋盘和界面共享的落格结果。
export type AlloyDropResult = 'move' | 'merge' | 'blocked';

// 负责当前棋盘的落格、合成和回收，操作通过单局实体生效。
export class AlloyBoardSystem {
    // 绑定本局 ECS 世界，操作只作用于该局。
    public constructor(private readonly world: AlloyWorld) {}

    // 判断两个格子的道具是否同系列、同阶且还能继续升阶。
    public canMerge(from: number, to: number): boolean {
        return CookMergeEcsValidator.canMerge(this.world, from, to);
    }

    // 提交已由调用方排除固定格的移动或合成，成功后更新首单引导。
    public drop(from: number, to: number): AlloyDropResult {
        const world = this.world;
        const source = CookMergeEcsValidator.getDropSource(world, from, to);
        if (!source) {
            return 'blocked';
        }
        const target = world.itemAt(to);
        world.setItem(from, null);
        world.setItem(to, target ? { family: source.family, tier: source.tier + 1 } : source);
        const { tutorial } = world.session;
        if (tutorial.step === 'merge' || tutorial.step === 'deliver') {
            tutorial.step = world.orders.canDeliver() ? 'deliver' : 'merge';
        }
        return target ? 'merge' : 'move';
    }

    // 检查所选格是否可回收。
    public canRecycle(cell: number): boolean {
        return CookMergeEcsValidator.canRecycle(this.world, cell);
    }

    // 移除可回收的道具，必要时把首单引导退回合成步骤。
    public recycle(cell: number): boolean {
        const world = this.world;
        if (!this.canRecycle(cell)) {
            return false;
        }
        world.setItem(cell, null);
        const { tutorial } = world.session;
        if (tutorial.step === 'deliver' && !world.orders.canDeliver()) {
            tutorial.step = 'merge';
        }
        return true;
    }
}
