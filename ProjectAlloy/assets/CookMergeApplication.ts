// 必须放在首位：框架模块求值时依赖全局 Log 已就绪。
import './script/CookMergeLogBootstrap';
import { Node } from 'cc';
import { DEBUG } from 'cc/env';
import { Framewok } from './quick/Framework';
import { EntryDelegate } from './quick/core/entry/EntryDelegate';
import LayerManager from './quick/core/ui/LayerManager';
import { StageData } from './quick/data/StageData';
import { toApp } from './quick/defines/Decorators';
import { LogLevel } from './quick/defines/Enums';
import { Singleton } from './quick/utils/Singleton';
import { CookMergeUILoading } from './script/CookMergeUILoading';
import { COOK_MERGE_BUNDLES, COOK_MERGE_LAYERS } from './script/Define/CookMergeConfig';

// 项目的全局单例入口：只装配试玩广告需要的框架模块，网络与热更新链路由这里裁剪。
export class CookMergeApplication extends Framewok {
    // 创建界面层前注入本项目的层级配置，UIManager 依赖它生成层级节点。
    public get layerMgr() {
        return Singleton.get(LayerManager, true, COOK_MERGE_LAYERS)!;
    }

    // 使用不显示遮罩的加载实现，避免依赖场景内的 UILoading 预制体。
    public get uiLoading() {
        return Singleton.get(CookMergeUILoading)!;
    }

    // 阶段数据只保留主包配置。
    public get stageData() {
        return Singleton.get(StageData, true, COOK_MERGE_BUNDLES)!;
    }

    // 单场景试玩不缓存已关闭的界面，关闭即释放节点与资源。
    public get isCacheUI() {
        return false;
    }

    // 初始化框架：注册入口代理与日志级别，不装配网络和热更新模块。
    public init(): void {
        this.entryManager.delegate = new EntryDelegate();
        this.logger.level = DEBUG ? LogLevel.ALL : LogLevel.WARN | LogLevel.ERROR;
    }

    // 装配界面层与入口管理器，跳过试玩广告不需要的网络服务初始化。
    public onLoad(node: Node): void {
        this.layerMgr.onLoad(node);
        this.uiManager.onLoad(node);
        this.entryManager.onLoad(node);
        this.releaseManger.onLoad(node);
    }

    // 每帧只调度远程资源任务。
    public update(node: Node, dt: number): void {
        this.asset.remote.update();
    }

    // 只释放本项目实际使用到的管理器。
    public onDestroy(node: Node): void {
        this.entryManager.onDestroy(node);
        this.releaseManger.onDestroy(node);
        this.uiManager.onDestroy(node);
    }
}

const app = new CookMergeApplication();
(globalThis as any)['App'] = app;
app.init();
toApp();
