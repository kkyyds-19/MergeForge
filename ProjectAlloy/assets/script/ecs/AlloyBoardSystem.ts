import { canDeliver } from './AlloyOrderSystem';
import type { AlloyWorld } from './AlloyWorld';
import { CookMergeEcsValidator } from './CookMergeEcsValidator';

export type AlloyDropResult = 'move' | 'merge' | 'blocked';

// 判断两个格子的道具是否同系列、同阶且还能继续升阶。
export function canMerge(world: AlloyWorld, from: number, to: number): boolean {
    return CookMergeEcsValidator.canMerge(world, from, to);
}

// 提交已由调用方排除固定格的移动或合成，成功后更新首单引导。
export function drop(world: AlloyWorld, from: number, to: number): AlloyDropResult {
    const source = CookMergeEcsValidator.getDropSource(world, from, to);
    if (!source) {
        return 'blocked';
    }
    const target = world.itemAt(to);
    world.setItem(from, null);
    world.setItem(to, target ? { family: source.family, tier: source.tier + 1 } : source);
    const { tutorial } = world.session;
    if (tutorial.step === 'merge' || tutorial.step === 'deliver') {
        tutorial.step = canDeliver(world) ? 'deliver' : 'merge';
    }
    return target ? 'merge' : 'move';
}

// 检查所选格是否可回收。
export function canRecycle(world: AlloyWorld, cell: number): boolean {
    return CookMergeEcsValidator.canRecycle(world, cell);
}

// 移除可回收的道具，必要时把首单引导退回合成步骤。
export function recycle(world: AlloyWorld, cell: number): boolean {
    if (!canRecycle(world, cell)) {
        return false;
    }
    world.setItem(cell, null);
    const { tutorial } = world.session;
    if (tutorial.step === 'deliver' && !canDeliver(world)) {
        tutorial.step = 'merge';
    }
    return true;
}
