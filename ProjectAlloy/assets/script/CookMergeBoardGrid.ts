import {
    _decorator, CCFloat, CCInteger, Color, Component, EventTouch, Game, game, instantiate, isValid, JsonAsset, Node, Prefab,
    SpriteFrame, tween, Tween, UITransform, Vec3, warn,
} from 'cc';
import type { AlloyItem } from './AlloyCampaign';
import { BoardPiece, CookMergeBoardValidator } from './CookMergeBoardValidator';
import type { BoardConfig } from './CookMergeBoardValidator';
import { CookMergeCell } from './CookMergeCell';
import {
    BOARD_ALT_CELL_COLOR, BOARD_CELL_PITCH_X, BOARD_CELL_PITCH_Y, BOARD_COLUMNS, BOARD_ORIGIN_X, BOARD_ORIGIN_Y,
    BOARD_ROWS,
} from './Define/CookMergeDefine';
import { CookMergePiece } from './CookMergePiece';
import { CookMergeEventType } from './Define/CookMergeEventType';
import { CookMergeRuntimeData } from './CookMergeRuntimeData';

const { ccclass, property } = _decorator;
const MERGE_EFFECT_LIFETIME = 2.1;
const MERGE_PEAK_SCALE = 1.15;
const MERGE_SCALE_UP_SECONDS = 0.2;
const MERGE_SCALE_DOWN_SECONDS = 0.1;
const MERGE_REBOUND_SECONDS = 0.2;
const SUPPLY_FLIGHT_SECONDS = 0.2;
const OVEN_POP_SCALE = 1.1;
const OVEN_POP_UP_SECONDS = 0.07;
const OVEN_POP_RETURN_SECONDS = 0.13;
const MERGE_SHRINK_SCALE = 0.8;
const MERGE_EFFECT_SCALE = 0.62;
@ccclass('CookMergeBoardGrid')
export class CookMergeBoardGrid extends Component {
    @property({ type: UITransform, tooltip: '绑定 BoardSurface 的 UITransform，用于生成格子和接收棋盘触摸。' })
    public boardSurface: UITransform | null = null;

    @property({ type: Prefab, tooltip: '绑定所有棋盘格共用的预制体，其底图颜色用于左上角及同色格。' })
    public primaryCell: Prefab | null = null;

    @property({ type: Color, tooltip: '与左上角格子交错排列的另一种底图颜色，默认取 BOARD_ALT_CELL_COLOR。' })
    public alternateCellColor: Color = BOARD_ALT_CELL_COLOR.clone();

    @property({ type: JsonAsset, tooltip: '棋盘尺寸、格距、起点和初始棋子编号的 JSON 配置。' })
    public boardConfig: JsonAsset | null = null;

    @property({ type: Prefab, tooltip: '绑定带粒子特效的独立补货台预制体，对应棋盘编号零。' })
    public supplyPrefab: Prefab | null = null;

    @property({ type: Prefab, tooltip: '食物、箱子和面粉勺共用的单图棋子预制体。' })
    public singlePiecePrefab: Prefab | null = null;

    @property({ type: Prefab, tooltip: '带内容物和外盖两层图片的共用罐子预制体。' })
    public jarPrefab: Prefab | null = null;

    @property({ type: [SpriteFrame], tooltip: '按棋盘 JSON 编号绑定箱子、面粉勺和罐子内容物的图片，其余编号留空。' })
    public fixedPieceFrames: Array<SpriteFrame | null> = [];

    @property({ type: [CCFloat], tooltip: '按棋盘 JSON 编号填写固定棋子图片的缩放比例，空编号可填零。' })
    public fixedPieceScales: number[] = [];

    @property({ type: [Vec3], tooltip: '按棋盘 JSON 编号填写罐子内容物的局部偏移，非罐子编号留空。' })
    public jarItemOffsets: Array<Vec3 | null> = [];

    @property({ type: [CCInteger], tooltip: '按面点、咖啡、莓果各链的等级顺序填写食物在棋盘 JSON 中的原编号。' })
    public foodBoardIds: number[] = [];

    @property({ type: [SpriteFrame], tooltip: '按食物编号列表的同一顺序绑定各等级的图片。' })
    public foodFrames: SpriteFrame[] = [];

    @property({ type: [CCFloat], tooltip: '按食物编号列表的同一顺序填写图片显示缩放。' })
    public foodScales: number[] = [];

    @property({ type: Prefab, tooltip: '合成成功时在目标格播放的 Cupcake 粒子特效。' })
    public mergeEffect: Prefab | null = null;

    private config: BoardConfig | null = null;
    private runtime: CookMergeRuntimeData | null = null;
    private pendingRuntime: CookMergeRuntimeData | null = null;
    private readonly cells: Node[] = [];
    private readonly pieceSlots: Node[] = [];
    private readonly pieces: Array<Node | null> = [];
    private readonly supplyFlights = new Map<number, Node>();
    private readonly reservedCells: number[] = [];
    private foodAppearance = new Map<string, { frame: SpriteFrame; scale: number }>();
    private supplyCell = -1;
    private selectedCell = -1;
    private touch: { id: number; from: number; start: Vec3 } | null = null;

    // 由游戏视图注入本局运行时数据，棋盘不再自行创建或读取全局舞台。
    public init(runtime: CookMergeRuntimeData): void {
        this.pendingRuntime = runtime;
    }

    // 使用校验后的配置生成底格和开局棋子，并为订单区启用随机出单。
    protected onLoad(): void {
        const runtime = this.pendingRuntime;
        if (!runtime) {
            warn('CookMergeBoardGrid 缺少本局运行时数据，棋盘不会生成。');
            return;
        }
        const validated = CookMergeBoardValidator.validate(this);
        if (!validated) {
            return;
        }
        const { config, boardSurface, primaryCell, foodByBoardId, foodAppearance } = validated;
        const { alternateCellColor } = this;
        const columns = BOARD_COLUMNS;
        const rows = BOARD_ROWS;
        this.foodAppearance = foodAppearance;
        this.config = config;
        this.runtime = runtime;
        this.supplyCell = config.grid.reduce((found, row, index) => {
            const column = row.indexOf(BoardPiece.Supply);
            return column >= 0 ? index * columns + column : found;
        }, -1);
        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const cell = instantiate(primaryCell);
                const cellView = cell.getComponent(CookMergeCell)!;
                if ((row + column) % 2 !== 0) {
                    cellView.background!.color = alternateCellColor;
                }
                const index = row * columns + column;
                const number = index + 1;
                cell.name = `Cell-${number < 10 ? '0' : ''}${number}`;
                cell.setPosition(
                    BOARD_ORIGIN_X + column * BOARD_CELL_PITCH_X,
                    BOARD_ORIGIN_Y - row * BOARD_CELL_PITCH_Y,
                    0,
                );
                boardSurface.node.addChild(cell);
                this.cells.push(cell);
                this.pieceSlots.push(cellView.pieceSlot!);
                const piece = config.grid[row][column];
                const item = foodByBoardId.get(piece);
                if (item) {
                    this.runtime.setItem(index, item);
                } else if (piece !== BoardPiece.Empty) {
                    this.reservedCells.push(index);
                }
                this.paintPiece(index);
            }
        }
        this.runtime?.notifyChanged();
    }

    // 订单交付后重绘被扣除的格子，保持棋盘视图与数据一致。
    private onOrderDelivered(cells: readonly number[]): void {
        this.selectedCell = -1;
        cells.forEach((cell) => {
            this.paintPiece(cell);
        });
    }

    // 在棋盘底板绑定触摸，并在切到后台时复位拖拽。
    protected onEnable(): void {
        const surface = this.boardSurface?.node;
        surface?.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        surface?.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        surface?.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        surface?.on(Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
        game.on(Game.EVENT_HIDE, this.resetTouch, this);
        this.runtime?.events.on(CookMergeEventType.ORDER_DELIVERED, this.onOrderDelivered, this);
    }

    // 停用时解绑触摸和中断事件，复位棋子和烤箱，并让已提交的补货直接落格。
    protected onDisable(): void {
        const surface = this.boardSurface?.node;
        surface?.off(Node.EventType.TOUCH_START, this.onTouchStart, this);
        surface?.off(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        surface?.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        surface?.off(Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
        game.off(Game.EVENT_HIDE, this.resetTouch, this);
        this.runtime?.events.off(CookMergeEventType.ORDER_DELIVERED, this.onOrderDelivered, this);
        this.resetTouch();
        this.selectedCell = -1;
        const oven = this.pieces[this.supplyCell];
        if (oven && isValid(oven, true)) {
            Tween.stopAllByTarget(oven);
            oven.setScale(this.supplyPrefab!.data.scale);
        }
        this.supplyFlights.forEach((piece, index) => {
            Tween.stopAllByTarget(piece);
            this.landSupplyPiece(index, piece);
        });
    }

    // 把触摸坐标转换到棋盘底板的局部空间，兼容预制体缩放。
    private getBoardPoint(event: EventTouch): Vec3 | null {
        const location = event.getUILocation();
        return this.boardSurface?.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0)) ?? null;
    }

    // 根据常量中的起点和格距计算触摸所在的格子，越界时返回空位标记。
    private getCell(point: Vec3 | null): number {
        if (!this.config || !point) {
            return -1;
        }
        const columns = BOARD_COLUMNS;
        const rows = BOARD_ROWS;
        const column = Math.round((point.x - BOARD_ORIGIN_X) / BOARD_CELL_PITCH_X);
        const row = Math.round((BOARD_ORIGIN_Y - point.y) / BOARD_CELL_PITCH_Y);
        return row >= 0 && row < rows && column >= 0 && column < columns ? row * columns + column : -1;
    }

    // 记录棋盘触摸的起始格，跳过固定摆件和飞行中的补货棋子。
    private onTouchStart(event: EventTouch): void {
        if (this.touch || !this.runtime) {
            return;
        }
        const start = this.getBoardPoint(event);
        const from = this.getCell(start);
        if (start && from >= 0 && !this.supplyFlights.has(from)
            && (from === this.supplyCell || this.reservedCells.indexOf(from) === -1)) {
            this.touch = { id: event.getID(), from, start };
            this.refreshViewBusy();
        }
    }

    // 将拖拽棋子提到底板最上层，并保留抓取时的相对位置。
    private onTouchMove(event: EventTouch): void {
        const touch = this.touch;
        if (!touch || touch.id !== event.getID() || this.reservedCells.indexOf(touch.from) >= 0) {
            return;
        }
        const piece = this.pieces[touch.from];
        const point = this.getBoardPoint(event);
        const surface = this.boardSurface?.node;
        if (piece && point && surface) {
            if (piece.parent !== surface) {
                piece.setParent(surface, true);
            }
            const position = this.cells[touch.from].position;
            piece.setPosition(position.x + point.x - touch.start.x, position.y + point.y - touch.start.y, 0);
        }
    }

    // 松手后处理移动、同阶合成，或从补货台飞出新棋子。
    private onTouchEnd(event: EventTouch): void {
        const touch = this.touch;
        if (!touch || touch.id !== event.getID() || !this.runtime) {
            return;
        }
        const target = this.getCell(this.getBoardPoint(event));
        this.resetTouch();
        if (target === -1 || this.supplyFlights.has(target)) {
            return;
        }
        if (touch.from === this.supplyCell && target === this.supplyCell) {
            const result = this.runtime.generate(Date.now(), this.reservedCells);
            if (typeof result === 'number') {
                this.flySupplyPiece(result);
                this.selectedCell = -1;
            }
            return;
        }
        if (touch.from !== target) {
            this.submitDrop(touch.from, target);
        } else if (this.selectedCell !== -1 && this.selectedCell !== target) {
            if (!this.submitDrop(this.selectedCell, target)) {
                this.selectedCell = this.runtime.itemAt(target) ? target : -1;
            }
        } else {
            this.selectedCell = this.selectedCell === target || !this.runtime.itemAt(target) ? -1 : target;
        }
    }

    // 取消当前触摸时，把棋子放回原格。
    private onTouchCancel(event: EventTouch): void {
        if (this.touch?.id === event.getID()) {
            this.resetTouch();
        }
    }

    // 清除拖拽记录，把提到底板上的棋子恢复到原格挂点。
    private resetTouch(): void {
        if (this.touch) {
            const piece = this.pieces[this.touch.from];
            if (piece && piece.parent === this.boardSurface?.node) {
                piece.setParent(this.pieceSlots[this.touch.from], true);
                piece.setPosition(0, 0, 0);
            }
        }
        this.touch = null;
        this.refreshViewBusy();
    }

    // 把触摸和补货飞行状态同步给运行时数据，供订单区判断能否交付。
    private refreshViewBusy(): void {
        this.runtime?.setViewBusy(this.supplyFlights.size > 0 || !!this.touch);
    }

    // 屏蔽正在补货的格子，并且只在规则确认合成后播放动效。
    private submitDrop(from: number, to: number): boolean {
        if (!this.runtime || this.reservedCells.indexOf(to) >= 0
            || this.supplyFlights.has(from) || this.supplyFlights.has(to)) {
            return false;
        }
        const outcome = this.runtime.drop(from, to);
        if (outcome === 'blocked') {
            return false;
        }
        this.selectedCell = -1;
        this.paintPiece(from);
        const result = this.paintPiece(to);
        if (outcome === 'merge' && result) {
            this.playMergeEffect(to, result);
        }
        this.runtime?.notifyChanged();
        return true;
    }

    // 补货成功时让烤箱回弹，并从烤箱中心将新棋子飞到目标格。
    private flySupplyPiece(index: number): void {
        const surface = this.boardSurface!;
        const slot = this.pieceSlots[index];
        const oven = this.pieces[this.supplyCell]!;
        const piece = this.createItem(this.runtime!.itemAt(index)!);
        const start = surface.convertToNodeSpaceAR(oven.worldPosition);
        const end = surface.convertToNodeSpaceAR(slot.worldPosition);
        this.playSupplyOvenPop(oven);
        this.supplyFlights.set(index, piece);
        this.refreshViewBusy();
        piece.setPosition(start);
        surface.node.addChild(piece);
        tween(piece)
            .to(SUPPLY_FLIGHT_SECONDS, { position: end }, { easing: 'sineOut' })
            .call(() => this.landSupplyPiece(index, piece))
            .start();
        this.runtime?.notifyChanged();
    }

    // 以预制体缩放为基准播放出炉回弹，连续补货时替换上一段动画。
    private playSupplyOvenPop(oven: Node): void {
        const restScale = this.supplyPrefab!.data.scale.clone();
        const peakScale = new Vec3(restScale.x * OVEN_POP_SCALE, restScale.y * OVEN_POP_SCALE, restScale.z);
        Tween.stopAllByTarget(oven);
        tween(oven)
            .to(OVEN_POP_UP_SECONDS, { scale: peakScale }, { easing: 'sineOut' })
            .to(OVEN_POP_RETURN_SECONDS, { scale: restScale }, { easing: 'sineInOut' })
            .start();
    }

    // 将飞行棋子挂回目标格并解除锁定，忽略已结算的动画回调。
    private landSupplyPiece(index: number, piece: Node): void {
        if (this.supplyFlights.get(index) !== piece) {
            return;
        }
        this.supplyFlights.delete(index);
        this.refreshViewBusy();
        const slot = this.pieceSlots[index];
        if (isValid(piece, true) && isValid(slot, true)) {
            slot.addChild(piece);
            piece.setPosition(0, 0, 0);
            this.pieces[index] = piece;
        } else if (isValid(piece, true)) {
            piece.destroy();
        }
        this.runtime?.notifyChanged();
    }

    // 将当前道具或固定棋子实例化到格子预制体自带的棋子槽。
    private paintPiece(index: number): Node | null {
        const previous = this.pieces[index];
        if (previous) {
            Tween.stopAllByTarget(previous);
            previous.active = false;
            previous.destroy();
        }
        const config = this.config!;
        const columns = BOARD_COLUMNS;
        const configuredPiece = config.grid[Math.floor(index / columns)][index % columns];
        const fixed = this.reservedCells.indexOf(index) >= 0;
        const item = this.runtime?.itemAt(index);
        const piece = fixed ? this.createFixedPiece(configuredPiece) : item ? this.createItem(item) : null;
        this.pieces[index] = piece;
        if (piece) {
            piece.setPosition(0, 0, 0);
            this.pieceSlots[index].addChild(piece);
        }
        return piece;
    }

    // 按固定棋子编号生成补货台、单图棋子或带外盖的罐子。
    private createFixedPiece(id: number): Node {
        if (id === BoardPiece.Supply) {
            return instantiate(this.supplyPrefab!);
        }
        const offset = this.jarItemOffsets[id - 1] ?? undefined;
        const prefab = offset ? this.jarPrefab! : this.singlePiecePrefab!;
        return this.createPieceWithAppearance(prefab, this.fixedPieceFrames[id - 1]!, this.fixedPieceScales[id - 1], offset);
    }

    // 为开局、补货和合成结果生成共用食物棋子，并应用对应外观。
    private createItem(item: AlloyItem): Node {
        const { frame, scale } = this.foodAppearance.get(`${item.family}:${item.tier}`)!;
        return this.createPieceWithAppearance(this.singlePiecePrefab!, frame, scale);
    }

    // 实例化共用棋子并设置本次使用的图片和显示变换。
    private createPieceWithAppearance(prefab: Prefab, frame: SpriteFrame, scale: number, offset?: Vec3): Node {
        const piece = instantiate(prefab);
        piece.getComponent(CookMergePiece)!.setAppearance(frame, scale, offset);
        return piece;
    }

    // 让产物做三段缩放，并在棋盘底板的目标格上播放粒子。
    private playMergeEffect(index: number, piece: Node): void {
        const scale = piece.scale.clone();
        piece.setScale(0, 0, 0);
        tween(piece)
            .to(MERGE_SCALE_UP_SECONDS, { scale: scale.clone().multiplyScalar(MERGE_PEAK_SCALE) })
            .to(MERGE_SCALE_DOWN_SECONDS, { scale: scale.clone().multiplyScalar(MERGE_SHRINK_SCALE) })
            .to(MERGE_REBOUND_SECONDS, { scale })
            .start();
        if (this.mergeEffect && this.boardSurface) {
            const effect = instantiate(this.mergeEffect);
            effect.setPosition(this.cells[index].position);
            effect.setScale(MERGE_EFFECT_SCALE, MERGE_EFFECT_SCALE, MERGE_EFFECT_SCALE);
            this.boardSurface.node.addChild(effect);
            this.scheduleOnce(() => {
                if (isValid(effect, true)) {
                    effect.destroy();
                }
            }, MERGE_EFFECT_LIFETIME);
        }
    }
}
