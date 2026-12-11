import { IUILoading } from '../quick/interface/IUILoading';

// 试玩广告没有独立的加载界面，屏蔽框架默认的全屏加载 UI，避免依赖场景内的 UILoading 预制体。
export class CookMergeUILoading extends IUILoading {
    // 打开界面时不需要显示加载遮罩。
    public show(delay?: number, name?: string): void {
    }

    // 关闭界面时无需处理加载遮罩。
    public hide(): void {
    }

    // 资源加载进度不对外展示。
    public updateProgress(progress?: number): void {
    }
}
