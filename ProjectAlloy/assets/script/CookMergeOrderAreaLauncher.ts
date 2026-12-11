import { _decorator, Component, instantiate, Prefab, warn } from 'cc';
import { CookMergeCustomerSpawner } from './CookMergeCustomerSpawner';
import type { CookMergeRuntimeData } from './CookMergeRuntimeData';

const { ccclass, property } = _decorator;

// 在场景的订单区挂点实例化顾客生成器。
@ccclass('CookMergeOrderAreaLauncher')
export class CookMergeOrderAreaLauncher extends Component {
    @property({ type: Prefab, tooltip: '运行时在此挂点生成的订单区预制体。' })
    public orderAreaPrefab: Prefab | null = null;

    private runtime: CookMergeRuntimeData | null = null;

    // 由游戏视图注入本局运行时数据，订单区生成后交给生成器。
    public init(runtime: CookMergeRuntimeData): void {
        this.runtime = runtime;
    }

    // 在棋盘完成加载后生成订单区，订单数据由运行时数据类提供。
    protected start(): void {
        const { orderAreaPrefab, runtime } = this;
        if (!orderAreaPrefab) {
            warn('订单区挂点缺少订单区预制体。');
            return;
        }
        if (!runtime) {
            warn('订单区挂点缺少本局运行时数据。');
            return;
        }
        const orderArea = instantiate(orderAreaPrefab);
        const spawner = orderArea.getComponent(CookMergeCustomerSpawner);
        if (!spawner) {
            orderArea.destroy();
            warn('订单区预制体的根节点缺少 CookMergeCustomerSpawner。');
            return;
        }
        spawner.init(runtime);
        orderArea.name = 'OrderArea';
        this.node.addChild(orderArea);
    }
}
