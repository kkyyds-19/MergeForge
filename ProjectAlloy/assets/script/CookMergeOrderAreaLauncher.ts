import { _decorator, Component, instantiate, Node, Prefab, warn } from 'cc';
import { CookMergeCustomerSpawner } from './CookMergeCustomerSpawner';

const { ccclass, property } = _decorator;

// 在场景的订单区挂点实例化顾客生成器，并传入当前棋盘。
@ccclass('CookMergeOrderAreaLauncher')
export class CookMergeOrderAreaLauncher extends Component {
    @property({ type: Prefab, tooltip: '运行时在此挂点生成的订单区预制体。' })
    public orderAreaPrefab: Prefab | null = null;

    @property({ type: Node, tooltip: '订单区用来读取和交付订单的场景棋盘根节点。' })
    public board: Node | null = null;

    // 在棋盘完成加载后生成订单区，加入场景前绑定棋盘供首单读取。
    protected start(): void {
        const { orderAreaPrefab, board } = this;
        if (!orderAreaPrefab || !board) {
            warn('订单区挂点缺少订单区预制体或棋盘绑定。');
            return;
        }
        const orderArea = instantiate(orderAreaPrefab);
        const spawner = orderArea.getComponent(CookMergeCustomerSpawner);
        if (!spawner) {
            orderArea.destroy();
            warn('订单区预制体的根节点缺少 CookMergeCustomerSpawner。');
            return;
        }
        spawner.board = board;
        orderArea.name = 'OrderArea';
        this.node.addChild(orderArea);
    }
}
