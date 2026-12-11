import { _decorator, profiler } from 'cc';
import EventComponent from '../quick/components/EventComponent';

const { ccclass } = _decorator;

// 框架启动组件：挂在主场景 Launch 节点上，按框架约定驱动 App 的初始化、更新与销毁。
@ccclass('CookMergeLaunch')
export class CookMergeLaunch extends EventComponent {
    // 初始化框架各管理器，并隐藏覆盖在玩法上的性能统计。
    public onLoad(): void {
        super.onLoad();
        profiler?.hideStats();
        App.onLoad(this.node);
    }

    // 驱动框架的每帧更新，目前只调度远程资源任务。
    public update(dt: number): void {
        App.update(this.node, dt);
    }

    // 场景销毁时释放框架管理器持有的界面、入口与资源引用。
    public onDestroy(): void {
        App.onDestroy(this.node);
        super.onDestroy();
    }
}
