import { _decorator, Node } from 'cc';
import GameView from '../quick/core/ui/GameView';
import { CookMergeBoardGrid } from './CookMergeBoardGrid';
import { CookMergeGameLogic } from './CookMergeGameLogic';
import { CookMergeOrderAreaLauncher } from './CookMergeOrderAreaLauncher';
import type { CookMergeStageData } from './CookMergeStageData';

const { ccclass, property } = _decorator;

// 游戏主视图：由 UIManager 以场景节点模板的方式打开，负责绑定棋盘与订单区。
@ccclass('CookMergeGameView')
export class CookMergeGameView extends GameView {
    // 视图与节点模板的绑定：模板放在主场景 prefabs 节点下，无需额外维护一份预制体。
    public static getPrefabUrl(): string {
        return '@CookMergeGameRoot';
    }

    // 指定本视图的逻辑处理器，由 LogicManager 在 onLoad 阶段创建并注入。
    public static logicType = CookMergeGameLogic;

    @property({ type: Node, tooltip: '棋盘预制体实例所在节点，需挂有 CookMergeBoardGrid。' })
    public boardNode: Node | null = null;

    @property({ type: Node, tooltip: '订单区挂点节点，需挂有 CookMergeOrderAreaLauncher。' })
    public orderAreaNode: Node | null = null;

    // 读取棋盘组件，缺失时返回空值，由逻辑层提示绑定问题。
    public get boardGrid(): CookMergeBoardGrid | null {
        return this.boardNode?.getComponent(CookMergeBoardGrid) ?? null;
    }

    // 读取订单区挂点组件，缺失时返回空值。
    public get orderAreaLauncher(): CookMergeOrderAreaLauncher | null {
        return this.orderAreaNode?.getComponent(CookMergeOrderAreaLauncher) ?? null;
    }

    // 取用入口在打开视图时传入的本局数据。
    public get stageData(): CookMergeStageData | null {
        return this.args?.stageData ?? null;
    }
}
