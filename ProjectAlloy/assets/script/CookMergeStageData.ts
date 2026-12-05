import { CookMergeLocalStorage } from './CookMergeLocalStorage';
import { CookMergeRuntimeData } from './CookMergeRuntimeData';

// 单局数据入口，集中持有本局盘面数据与本地仓库，业务代码只从这里取用两者。
export class CookMergeStageData {
    // 本局盘面数据。
    public readonly runtime: CookMergeRuntimeData;

    // 本局使用的本地仓库。
    public readonly storage: CookMergeLocalStorage;

    // 用本局盘面数据和仓库实例构造单局数据，由 MergeGameStage 创建并持有。
    public constructor(runtime: CookMergeRuntimeData, storage: CookMergeLocalStorage) {
        this.runtime = runtime;
        this.storage = storage;
    }
}
