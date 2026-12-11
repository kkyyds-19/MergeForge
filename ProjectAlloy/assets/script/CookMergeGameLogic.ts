import { warn } from 'cc';
import { Logic } from '../quick/core/logic/Logic';
import type { CookMergeGameView } from './CookMergeGameView';
import type { CookMergeStageData } from './CookMergeStageData';

// 游戏主视图的逻辑处理器：接管本局数据生命周期，并把运行时数据注入棋盘与订单区。
export class CookMergeGameLogic extends Logic {
    public static module = 'CookMergeGameLogic';

    private stageData: CookMergeStageData | null = null;

    // 视图加载完成后取得本局数据，棋盘和订单区在此之前不启动，避免取到上一局状态。
    public onLoad(view: CookMergeGameView): void {
        super.onLoad(view);
        this.stageData = view.stageData;
        if (!this.stageData) {
            warn('CookMergeGameView 缺少本局数据，棋盘与订单区不会启动。');
            return;
        }
        const runtime = this.stageData.runtime;
        view.boardGrid?.init(runtime);
        view.orderAreaLauncher?.init(runtime);
    }

    // 视图销毁时释放本局数据，释放后同一份数据不会被重新取用。
    public destory(): void {
        this.stageData?.runtime.dispose();
        this.stageData = null;
        super.destory();
    }
}
