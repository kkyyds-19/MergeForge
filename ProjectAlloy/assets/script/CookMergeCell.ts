import { _decorator, Component, Node } from 'cc';

const { ccclass, property } = _decorator;

@ccclass('CookMergeCell')
export class CookMergeCell extends Component {
    @property({ type: Node, tooltip: '格子预制体内用于承载棋子的子节点。' })
    public pieceSlot: Node | null = null;
}
