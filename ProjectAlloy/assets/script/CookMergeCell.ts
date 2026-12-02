import { _decorator, Component, Node, Sprite } from 'cc';

const { ccclass, property } = _decorator;

// 提供棋盘生成格子时使用的底图和棋子挂点。
@ccclass('CookMergeCell')
export class CookMergeCell extends Component {
    @property({ type: Sprite, tooltip: '格子底图，棋盘生成相邻格时会为它设置交错颜色。' })
    public background: Sprite | null = null;

    @property({ type: Node, tooltip: '格子预制体内用于承载棋子的子节点。' })
    public pieceSlot: Node | null = null;
}
