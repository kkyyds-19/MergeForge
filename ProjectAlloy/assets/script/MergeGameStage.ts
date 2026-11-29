import { _decorator, Color, Component, Graphics, Label, Node, sp, Sprite, SpriteFrame, UITransform } from 'cc';

import { BOARD_COLUMNS, BOARD_ROWS } from './ecs/AlloyWorld';

const { ccclass, property } = _decorator;

@ccclass('MergeGameStage')
export class MergeGameStage extends Component {
    @property({ type: Node, tooltip: '包含全部格子和拖拽预览的棋盘触摸区域。' })
    public board: Node | null = null;

    @property({ type: SpriteFrame, tooltip: '棋盘格子的底图。' })
    public tileSpriteFrame: SpriteFrame | null = null;

    @property({ type: Color, tooltip: '棋盘格子的颜色。' })
    public tileColor = new Color(233, 223, 207);

    @property({ type: Node, tooltip: '棋盘下方的物品信息区。' })
    public itemInfo: Node | null = null;

    public readonly tiles: Sprite[] = [];
    public readonly focusFrames: Graphics[] = [];
    public readonly items: Sprite[] = [];
    public readonly tiers: Label[] = [];

    public buildBoard(): void {
        const board = this.board!;
        const gap = 8;
        const cellWidth = 135;
        const cellHeight = 143;
        const pitchX = cellWidth + gap;
        const pitchY = cellHeight + gap;
        const transform = board.getComponent(UITransform)!;
        transform.setAnchorPoint(0.5, 0.5);

        for (let row = 0; row < BOARD_ROWS; row += 1) {
            for (let column = 0; column < BOARD_COLUMNS; column += 1) {
                const tile = this.makeSprite(board, 'Cell-' + (row * BOARD_COLUMNS + column), cellWidth, cellHeight);
                tile.node.setPosition((column - (BOARD_COLUMNS - 1) / 2) * pitchX,
                    ((BOARD_ROWS - 1) / 2 - row) * pitchY, 0);
                tile.color = this.tileColor;
                this.tiles.push(tile);
                const item = this.makeSprite(tile.node, 'Item', cellWidth * 0.76, cellHeight * 0.76);
                this.items.push(item);
                const tier = this.makeLabel(tile.node, 'Tier', cellWidth * 0.42, cellHeight * 0.22, Math.round(Math.min(cellWidth, cellHeight) * 0.16));
                tier.node.setPosition(cellWidth * 0.24, -cellHeight * 0.34, 0);
                this.tiers.push(tier);

                const outline = new Node('Focus');
                tile.node.addChild(outline);
                const frame = outline.addComponent(Graphics);
                frame.lineWidth = 4;
                frame.roundRect(-cellWidth / 2 + 3, -cellHeight / 2 + 3, cellWidth - 6, cellHeight - 6, 8);
                frame.strokeColor = new Color(255, 213, 95);
                frame.stroke();
                outline.active = false;
                this.focusFrames.push(frame);
            }
        }
        const preview = this.dragPreview!;
        preview.sizeMode = Sprite.SizeMode.CUSTOM;
        preview.getComponent(UITransform)!.setContentSize(cellWidth * 0.76, cellHeight * 0.76);
        preview.node.setSiblingIndex(board.children.length - 1);
    }

    public makeSprite(parent: Node, name: string, width: number, height: number): Sprite {
        const node = new Node(name);
        node.layer = parent.layer;
        parent.addChild(node);
        const sprite = node.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = this.tileSpriteFrame;
        node.getComponent(UITransform)!.setContentSize(width, height);
        return sprite;
    }

    public makeLabel(parent: Node, name: string, width: number, height: number, fontSize: number): Label {
        const node = new Node(name);
        node.layer = parent.layer;
        parent.addChild(node);
        const label = node.addComponent(Label);
        label.fontSize = fontSize;
        label.lineHeight = fontSize + 4;
        label.color = new Color(58, 42, 31);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        label.overflow = Label.Overflow.SHRINK;
        node.getComponent(UITransform)!.setContentSize(width, height);
        return label;
    }

    @property({ type: Sprite, tooltip: '拖动棋盘物品时跟随触点显示的图片。' })
    public dragPreview: Sprite | null = null;

    @property({ type: Label, tooltip: '显示剩余体力和下次恢复时间的文字。' })
    public energyLabel: Label | null = null;

    @property({ type: [Sprite], tooltip: '按顺序点亮的体力格，每格表示一点体力。' })
    public energyPips: Sprite[] = [];

    @property({ type: sp.Skeleton, tooltip: '订单区域的顾客人物 Spine 动画。' })
    public customerSpine: sp.Skeleton | null = null;

    @property({ type: Label, tooltip: '完成订单可获得的星星数量，星星用于修建房屋。' })
    public starLabel: Label | null = null;

    @property({ type: Node, tooltip: '订单栏容器，宽度等于食材图片宽度乘以三。' })
    public orderBar: Node | null = null;

    @property({ type: Sprite, tooltip: '订单栏中的第一件食材图片。' })
    public orderIngredient: Sprite | null = null;

    @property({ type: Sprite, tooltip: '双品订单中第二件食材图片。' })
    public extraOrderIngredient: Sprite | null = null;

    @property({ type: Sprite, tooltip: '绑定交付按钮底图，按钮节点下放置文字标签。' })
    public deliverButton: Sprite | null = null;

    @property({ type: Sprite, tooltip: '绑定声音开关底图，按钮节点下放置文字标签。' })
    public muteButton: Sprite | null = null;

    @property({ type: Label, tooltip: '显示当前营业轮次和已交付订单数量。' })
    public roundProgress: Label | null = null;

    @property({ type: Node, tooltip: '用于营业结算和重开确认的弹窗遮罩节点。' })
    public roundDialog: Node | null = null;

    @property({ type: Label, tooltip: '显示本轮结算结果或重开确认标题。' })
    public dialogTitle: Label | null = null;

    @property({ type: Label, tooltip: '显示累计交付进度或重开后会重置的内容。' })
    public dialogDetail: Label | null = null;

    @property({ type: Sprite, tooltip: '弹窗主操作按钮，用于继续营业或确认重开。' })
    public dialogPrimary: Sprite | null = null;

    @property({ type: Sprite, tooltip: '弹窗次操作按钮，用于提出重开或取消。' })
    public dialogSecondary: Sprite | null = null;
}
