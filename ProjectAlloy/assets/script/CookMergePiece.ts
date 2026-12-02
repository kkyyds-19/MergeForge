import { _decorator, Component, Sprite, SpriteFrame, Vec3 } from 'cc';

const { ccclass, property } = _decorator;

// 为棋盘生成的共用棋子设置图片与显示变换。
@ccclass('CookMergePiece')
export class CookMergePiece extends Component {
    @property({ type: Sprite, tooltip: '单图棋子的图片组件，或双图罐子的内容物图片组件。' })
    public visual: Sprite | null = null;

    // 更新图片和子节点变换，根节点保留原比例供拖动和合成动画使用。
    public setAppearance(frame: SpriteFrame, scale: number, offset?: Vec3): void {
        const visual = this.visual!;
        visual.spriteFrame = frame;
        visual.node.setScale(scale, scale, visual.node.scale.z);
        if (offset) {
            visual.node.setPosition(offset);
        }
    }
}
