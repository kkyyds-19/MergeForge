import { _decorator, Color, Component, Graphics, instantiate, Label, Node, Prefab, sp, Sprite, SpriteFrame, UITransform } from 'cc';

import {
    BOARD_COLUMNS, BOARD_ROWS, STAGE_CELL_COLOR, STAGE_CELL_GAP, STAGE_CELL_HEIGHT, STAGE_CELL_WIDTH,
    STAGE_FOCUS_COLOR, STAGE_ITEM_SCALE,
} from './Define/CookMergeDefine';
import { CookMergeLocalStorage } from './CookMergeLocalStorage';
import { CookMergePiece } from './CookMergePiece';
import { CookMergeRuntimeData } from './CookMergeRuntimeData';
import { CookMergeStageData } from './CookMergeStageData';

const { ccclass, property } = _decorator;

@ccclass('MergeGameStage')
export class MergeGameStage extends Component {
    private static instance: MergeGameStage | null = null;
    private static stageData: CookMergeStageData | null = null;

    // 读取全局舞台数据，尚未创建时按棋盘尺寸创建，避免其他脚本依赖组件加载顺序。
    public static get stage(): CookMergeStageData {
        if (!MergeGameStage.stageData) {
            MergeGameStage.stageData = new CookMergeStageData(
                CookMergeRuntimeData.start(BOARD_ROWS, BOARD_COLUMNS),
                new CookMergeLocalStorage(),
            );
        }
        return MergeGameStage.stageData;
    }

    // 读取全局本地仓库，按需创建舞台数据后返回。
    public static get storage(): CookMergeLocalStorage {
        return MergeGameStage.stage.storage;
    }

    // 重建全局舞台数据并返回，供棋盘开局或重新布局时丢弃上一局的盘面。
    public static resetStage(): CookMergeStageData {
        MergeGameStage.stageData?.runtime.dispose();
        MergeGameStage.stageData = null;
        return MergeGameStage.stage;
    }

    // 注册当前舞台组件，并确保开局前创建本局盘面数据与仓库。
    protected onLoad(): void {
        MergeGameStage.instance = this;
        void MergeGameStage.stage;
    }

    // 注销当前舞台组件，并释放本局盘面数据与仓库引用。
    protected onDestroy(): void {
        if (MergeGameStage.instance === this) {
            MergeGameStage.instance = null;
        }
        MergeGameStage.stageData?.runtime.dispose();
        MergeGameStage.stageData = null;
    }

    @property({ type: Node, tooltip: '包含全部格子和拖拽预览的棋盘触摸区域。' })
    public board: Node | null = null;

    @property({ type: SpriteFrame, tooltip: '棋盘格子的底图。' })
    public tileSpriteFrame: SpriteFrame | null = null;

    @property({ type: Prefab, tooltip: '棋盘棋子预制体，需挂有 CookMergePiece 并绑定 visual 图片。' })
    public piecePrefab: Prefab | null = null;

    @property({ type: Color, tooltip: '棋盘格子的颜色，默认取 STAGE_CELL_COLOR。' })
    public tileColor: Color = STAGE_CELL_COLOR.clone();

    @property({ type: Node, tooltip: '棋盘下方的物品信息区。' })
    public itemInfo: Node | null = null;

    public readonly tiles: Sprite[] = [];
    public readonly focusFrames: Graphics[] = [];
    public readonly items: Sprite[] = [];

    public buildBoard(): void {
        const board = this.board!;
        const cellWidth = STAGE_CELL_WIDTH;
        const cellHeight = STAGE_CELL_HEIGHT;
        const pitchX = cellWidth + STAGE_CELL_GAP;
        const pitchY = cellHeight + STAGE_CELL_GAP;
        const transform = board.getComponent(UITransform)!;
        transform.setAnchorPoint(0.5, 0.5);

        for (let row = 0; row < BOARD_ROWS; row += 1) {
            for (let column = 0; column < BOARD_COLUMNS; column += 1) {
                const tile = this.makeSprite(board, 'Cell-' + (row * BOARD_COLUMNS + column), cellWidth, cellHeight);
                tile.node.setPosition((column - (BOARD_COLUMNS - 1) / 2) * pitchX,
                    ((BOARD_ROWS - 1) / 2 - row) * pitchY, 0);
                tile.color = this.tileColor;
                this.tiles.push(tile);
                const item = this.makePiece(tile.node, cellWidth * STAGE_ITEM_SCALE, cellHeight * STAGE_ITEM_SCALE);
                this.items.push(item);

                const outline = new Node('Focus');
                tile.node.addChild(outline);
                const frame = outline.addComponent(Graphics);
                frame.lineWidth = 4;
                frame.roundRect(-cellWidth / 2 + 3, -cellHeight / 2 + 3, cellWidth - 6, cellHeight - 6, 8);
                frame.strokeColor = STAGE_FOCUS_COLOR;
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

    // 优先用棋子预制体创建格子内的棋子；未绑定预制体时退回动态图片节点。
    public makePiece(parent: Node, width: number, height: number): Sprite {
        if (!this.piecePrefab) {
            return this.makeSprite(parent, 'Item', width, height);
        }
        const node = instantiate(this.piecePrefab);
        node.name = 'Item';
        node.layer = parent.layer;
        node.setPosition(0, 0, 0);
        const transform = node.getComponent(UITransform);
        const baseWidth = transform?.contentSize.width || width;
        const baseHeight = transform?.contentSize.height || height;
        const fit = Math.min(width / baseWidth, height / baseHeight);
        node.setScale(fit, fit, 1);
        parent.addChild(node);
        const visual = node.getComponent(CookMergePiece)?.visual;
        if (!visual) {
            node.destroy();
            return this.makeSprite(parent, 'Item', width, height);
        }
        return visual;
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
