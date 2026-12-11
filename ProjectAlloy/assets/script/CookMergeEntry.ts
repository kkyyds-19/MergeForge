import { warn } from 'cc';
import { Entry } from '../quick/core/entry/Entry';
import { registerEntry } from '../quick/defines/Decorators';
import { Macro } from '../quick/defines/Macros';
import { CookMergeGameView } from './CookMergeGameView';
import { CookMergeLocalStorage } from './CookMergeLocalStorage';
import { CookMergeRuntimeData } from './CookMergeRuntimeData';
import { CookMergeStageData } from './CookMergeStageData';
import { BOARD_COLUMNS, BOARD_ROWS } from './Define/CookMergeDefine';

// 主包入口：开局创建本局数据，并打开游戏主视图。
@registerEntry('CookMergeEntry', Macro.BUNDLE_RESOURCES, CookMergeGameView)
export class CookMergeEntry extends Entry {
    public static bundle = Macro.BUNDLE_RESOURCES;

    // 主包入口，框架启动后自动进入；只有主包入口才由 EntryManager 主动拉起。
    public isMain = true;

    private stageData: CookMergeStageData | null = null;

    // 试玩广告没有网络模块，无需注册网络回调。
    protected addNetHandler(): void {
    }

    // 试玩广告没有网络模块，无需移除网络回调。
    protected removeNetHandler(): void {
    }

    // 主包资源已随包加载，无需额外预载，直接进入视图。
    protected loadResources(completeCb: () => void): void {
        completeCb();
    }

    // 开局前创建本局数据，棋盘与订单区共用同一份运行时数据。
    protected initData(): void {
        this.stageData = new CookMergeStageData(
            CookMergeRuntimeData.start(BOARD_ROWS, BOARD_COLUMNS),
            new CookMergeLocalStorage(),
        );
    }

    // 没有网络消息队列需要暂停。
    protected pauseMessageQueue(): void {
    }

    // 没有网络消息队列需要恢复。
    protected resumeMessageQueue(): void {
    }

    // 打开游戏主视图，并把本局数据交给视图。
    protected openGameView(userData?: any): void {
        App.uiManager.open({
            type: CookMergeGameView,
            bundle: this.bundle,
            args: { ...(userData ?? {}), stageData: this.stageData },
        }).then(() => {
            // 视图打开完成后无需额外处理。
        }).catch((error) => {
            warn('打开厨坊主视图失败。', error);
        });
    }

    // 入口卸载时释放本局数据，避免残留的棋盘状态被下一次进入复用。
    public onUnloadBundle(): void {
        super.onUnloadBundle();
        this.stageData?.runtime.dispose();
        this.stageData = null;
    }
}
