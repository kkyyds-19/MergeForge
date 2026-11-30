import {
    _decorator, Component, EventTouch, Game, game, instantiate, isValid, JsonAsset, Node, Prefab,
    sys, tween, Tween, UITransform, Vec3, warn,
} from 'cc';
import { ALLOY_FAMILIES, ALLOY_ITEMS } from './AlloyCampaign';
import type { AlloyItem, AlloyOrder } from './AlloyCampaign';
import { CookMergeCell } from './CookMergeCell';
import { CookMergePiece } from './CookMergePiece';
import { drop } from './ecs/AlloyBoardSystem';
import { canDeliver, deliver, getOrder, isRoundComplete } from './ecs/AlloyOrderSystem';
import { generate } from './ecs/AlloySupplySystem';
import { AlloyWorld } from './ecs/AlloyWorld';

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
enum BoardPiece {
    Empty = -1,
    Supply = 0,
}

interface BoardConfig {
    cols: number;
    rows: number;
    cellWidth: number;
    cellHeight: number;
    origin: { x: number; y: number };
    grid: number[][];
}

@ccclass('CookMergeBoardGrid')
export class CookMergeBoardGrid extends Component {
    public static readonly ORDER_CHANGED = 'cook-merge-order-changed';

    @property({ type: UITransform, tooltip: '绑定 BoardSurface 的 UITransform，用于生成格子和接收棋盘触摸。' })
    public boardSurface: UITransform | null = null;

    @property({ type: Prefab, tooltip: '绑定 Cell-01，用于左上角及和它同色的棋盘格。' })
    public primaryCell: Prefab | null = null;

    @property({ type: Prefab, tooltip: '绑定 Cell-02，用于与 Cell-01 相邻的另一色棋盘格。' })
    public alternateCell: Prefab | null = null;

    @property({ type: JsonAsset, tooltip: '棋盘尺寸、格距、起点和初始棋子编号的 JSON 配置。' })
    public boardConfig: JsonAsset | null = null;

    @property({ type: [Prefab], tooltip: '按 JSON 编号绑定棋子。第零项是补货台，合成资格由预制体上的棋子组件配置。' })
    public chessPrefabs: Prefab[] = [];

    @property({ type: Prefab, tooltip: '合成成功时在目标格播放的 Cupcake 粒子特效。' })
    public mergeEffect: Prefab | null = null;

    private config: BoardConfig | null = null;
    private world: AlloyWorld | null = null;
    private readonly cells: Node[] = [];
    private readonly pieceSlots: Node[] = [];
    private readonly pieces: Array<Node | null> = [];
    private readonly supplyFlights = new Map<number, Node>();
    private readonly reservedCells: number[] = [];
    private readonly itemPrefabs = new Map<string, Prefab>();
    private supplyCell = -1;
    private selectedCell = -1;
    private touch: { id: number; from: number; start: Vec3 } | null = null;

    // 校验 JSON 和检查器绑定，生成底格及开局棋子。
    protected onLoad(): void {
        const { boardSurface, primaryCell, alternateCell, chessPrefabs } = this;
        const config = this.readConfig();
        if (!config || !boardSurface || !primaryCell || !alternateCell || !chessPrefabs[BoardPiece.Supply]) {
            warn('CookMergeBoardGrid 的棋盘 JSON 或资源绑定不完整。');
            return;
        }
        const itemsByIndex = chessPrefabs.map((prefab) => {
            const item = prefab?.data?.getComponent(CookMergePiece)?.getItem() ?? null;
            if (item) {
                this.itemPrefabs.set(`${item.family}:${item.tier}`, prefab);
            }
            return item;
        });
        const missingItems: string[] = [];
        for (const family of ALLOY_FAMILIES) {
            const items = ALLOY_ITEMS[family];
            for (let index = 0; index < items.length; index++) {
                if (!this.itemPrefabs.has(`${family}:${index + 1}`)) {
                    missingItems.push(`${items[index]}（${family} ${index + 1} 阶）`);
                }
            }
        }
        if (missingItems.length > 0) {
            warn(`CookMergeBoardGrid 缺少棋子预制体绑定或棋子组件：${missingItems.join('、')}`);
            return;
        }
        this.config = config;
        this.world = new AlloyWorld(config.rows * config.cols);
        this.supplyCell = config.grid.reduce((found, row, index) => {
            const column = row.indexOf(BoardPiece.Supply);
            return column >= 0 ? index * config.cols + column : found;
        }, -1);
        for (let row = 0; row < config.rows; row++) {
            for (let column = 0; column < config.cols; column++) {
                const prefab = (row + column) % 2 === 0 ? primaryCell : alternateCell;
                const cell = instantiate(prefab);
                const slot = cell.getComponent(CookMergeCell)?.pieceSlot;
                if (!slot) {
                    cell.destroy();
                    throw new Error(`棋盘格预制体 ${prefab.name} 缺少 PieceSlot 绑定。`);
                }
                const index = row * config.cols + column;
                const number = index + 1;
                cell.name = `Cell-${number < 10 ? '0' : ''}${number}`;
                cell.setPosition(config.origin.x + column * config.cellWidth, config.origin.y - row * config.cellHeight, 0);
                boardSurface.node.addChild(cell);
                this.cells.push(cell);
                this.pieceSlots.push(slot);
                const piece = config.grid[row][column];
                const item = itemsByIndex[piece];
                if (item) {
                    this.world.setItem(index, item);
                } else if (piece !== BoardPiece.Empty) {
                    this.reservedCells.push(index);
                }
                this.paintPiece(index);
            }
        }
        this.node.emit(CookMergeBoardGrid.ORDER_CHANGED);
    }

    // 提供当前顾客订单，整轮完成时返回空值供订单卡显示结算状态。
    public getCustomerOrder(): AlloyOrder | null {
        return this.world && !isRoundComplete(this.world) ? getOrder(this.world) : null;
    }

    // 判断订单是否备齐，等待正在飞入棋盘的补货棋子全部落格。
    public canDeliverCustomerOrder(): boolean {
        return !!this.world && this.supplyFlights.size === 0 && !this.touch && canDeliver(this.world);
    }

    // 尝试交付订单，成功时清理被扣除的棋子并返回交付结果。
    public deliverCustomerOrder(): boolean {
        const world = this.world;
        if (!world || !this.canDeliverCustomerOrder()) {
            return false;
        }
        const before = world.readBoard();
        if (!deliver(world, Date.now())) {
            return false;
        }
        this.selectedCell = -1;
        before.forEach((item, index) => {
            if (item && !world.itemAt(index)) {
                this.paintPiece(index);
            }
        });
        this.node.emit(CookMergeBoardGrid.ORDER_CHANGED);
        return true;
    }

    // 在棋盘底板绑定触摸，并监听页面中断以支持拖拽。
    protected onEnable(): void {
        const surface = this.boardSurface?.node;
        surface?.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        surface?.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        surface?.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        surface?.on(Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
        game.on(Game.EVENT_HIDE, this.cancelInterruptedTouch, this);
        if (sys.isBrowser) {
            window.addEventListener('blur', this.cancelInterruptedTouch);
        }
    }

    // 停用时归还拖拽棋子、复位烤箱，并让已提交的补货直接落格。
    protected onDisable(): void {
        const surface = this.boardSurface?.node;
        surface?.off(Node.EventType.TOUCH_START, this.onTouchStart, this);
        surface?.off(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        surface?.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        surface?.off(Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
        game.off(Game.EVENT_HIDE, this.cancelInterruptedTouch, this);
        if (sys.isBrowser) {
            window.removeEventListener('blur', this.cancelInterruptedTouch);
        }
        this.resetTouch();
        this.selectedCell = -1;
        const oven = this.pieces[this.supplyCell];
        if (oven && isValid(oven, true)) {
            Tween.stopAllByTarget(oven);
            oven.setScale(this.chessPrefabs[BoardPiece.Supply].data.scale);
        }
        this.supplyFlights.forEach((piece, index) => {
            Tween.stopAllByTarget(piece);
            this.landSupplyPiece(index, piece);
        });
    }

    // 检查关卡尺寸、矩阵形状和棋子编号，拒绝配置不一致的棋盘。
    private readConfig(): BoardConfig | null {
        const config = this.boardConfig?.json as Partial<BoardConfig> | null;
        if (!config || !Number.isSafeInteger(config.cols) || !Number.isSafeInteger(config.rows)
            || config.cols! <= 0 || config.rows! <= 0 || !Number.isFinite(config.cellWidth)
            || !Number.isFinite(config.cellHeight) || config.cellWidth! <= 0 || config.cellHeight! <= 0
            || !config.origin || !Number.isFinite(config.origin.x) || !Number.isFinite(config.origin.y)
            || !Array.isArray(config.grid) || config.grid.length !== config.rows
            || !config.grid.every((row) => Array.isArray(row) && row.length === config.cols
                && row.every((piece) => Number.isInteger(piece)
                    && (piece === BoardPiece.Empty || (piece >= 0 && !!this.chessPrefabs[piece]))))) {
            return null;
        }
        const supplyCount = config.grid.reduce((count, row) => count + row.filter((piece) => piece === BoardPiece.Supply).length, 0);
        return supplyCount <= 1 ? config as BoardConfig : null;
    }

    // 把触摸坐标转换到棋盘底板的局部空间，兼容预制体缩放。
    private getBoardPoint(event: EventTouch): Vec3 | null {
        const location = event.getUILocation();
        return this.boardSurface?.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0)) ?? null;
    }

    // 根据 JSON 起点和格距计算触摸所在的格子，越界时返回空位标记。
    private getCell(point: Vec3 | null): number {
        const config = this.config;
        if (!config || !point) {
            return -1;
        }
        const column = Math.round((point.x - config.origin.x) / config.cellWidth);
        const row = Math.round((config.origin.y - point.y) / config.cellHeight);
        return row >= 0 && row < config.rows && column >= 0 && column < config.cols ? row * config.cols + column : -1;
    }

    // 记录棋盘触摸的起始格，跳过固定摆件和飞行中的补货棋子。
    private onTouchStart(event: EventTouch): void {
        if (this.touch || !this.world) {
            return;
        }
        const start = this.getBoardPoint(event);
        const from = this.getCell(start);
        if (start && from >= 0 && !this.supplyFlights.has(from)
            && (from === this.supplyCell || this.reservedCells.indexOf(from) === -1)) {
            this.touch = { id: event.getID(), from, start };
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
        if (!touch || touch.id !== event.getID() || !this.world) {
            return;
        }
        const target = this.getCell(this.getBoardPoint(event));
        this.resetTouch();
        if (target === -1 || this.supplyFlights.has(target)) {
            return;
        }
        if (touch.from === this.supplyCell && target === this.supplyCell) {
            const result = generate(this.world, Date.now(), this.reservedCells);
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
                this.selectedCell = this.world.itemAt(target) ? target : -1;
            }
        } else {
            this.selectedCell = this.selectedCell === target || !this.world.itemAt(target) ? -1 : target;
        }
    }

    // 取消当前触摸时，把棋子放回原格。
    private onTouchCancel(event: EventTouch): void {
        if (this.touch?.id === event.getID()) {
            this.resetTouch();
        }
    }

    // 跳转失焦或切到后台可能丢失松手事件，直接把棋子放回原格。
    private readonly cancelInterruptedTouch = (): void => {
        this.resetTouch();
    };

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
    }

    // 屏蔽正在补货的格子，并且只在规则确认合成后播放动效。
    private submitDrop(from: number, to: number): boolean {
        if (!this.world || this.reservedCells.indexOf(to) >= 0
            || this.supplyFlights.has(from) || this.supplyFlights.has(to)) {
            return false;
        }
        const outcome = drop(this.world, from, to);
        if (outcome === 'blocked') {
            return false;
        }
        this.selectedCell = -1;
        this.paintPiece(from);
        const result = this.paintPiece(to);
        if (outcome === 'merge' && result) {
            this.playMergeEffect(to, result);
        }
        this.node.emit(CookMergeBoardGrid.ORDER_CHANGED);
        return true;
    }

    // 补货成功时让烤箱回弹，并从烤箱中心将新棋子飞到目标格。
    private flySupplyPiece(index: number): void {
        const surface = this.boardSurface!;
        const slot = this.pieceSlots[index];
        const oven = this.pieces[this.supplyCell]!;
        const piece = this.createItem(this.world!.itemAt(index)!);
        const start = surface.convertToNodeSpaceAR(oven.worldPosition);
        const end = surface.convertToNodeSpaceAR(slot.worldPosition);
        this.playSupplyOvenPop(oven);
        this.supplyFlights.set(index, piece);
        piece.setPosition(start);
        surface.node.addChild(piece);
        tween(piece)
            .to(SUPPLY_FLIGHT_SECONDS, { position: end }, { easing: 'sineOut' })
            .call(() => this.landSupplyPiece(index, piece))
            .start();
        this.node.emit(CookMergeBoardGrid.ORDER_CHANGED);
    }

    // 以预制体缩放为基准播放出炉回弹，连续补货时替换上一段动画。
    private playSupplyOvenPop(oven: Node): void {
        const restScale = this.chessPrefabs[BoardPiece.Supply].data.scale.clone();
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
        const slot = this.pieceSlots[index];
        if (isValid(piece, true) && isValid(slot, true)) {
            slot.addChild(piece);
            piece.setPosition(0, 0, 0);
            this.pieces[index] = piece;
        } else if (isValid(piece, true)) {
            piece.destroy();
        }
        this.node.emit(CookMergeBoardGrid.ORDER_CHANGED);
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
        const configuredPiece = config.grid[Math.floor(index / config.cols)][index % config.cols];
        const fixed = this.reservedCells.indexOf(index) >= 0;
        const item = this.world?.itemAt(index);
        const piece = fixed ? instantiate(this.chessPrefabs[configuredPiece]) : item ? this.createItem(item) : null;
        this.pieces[index] = piece;
        if (piece) {
            piece.setPosition(0, 0, 0);
            this.pieceSlots[index].addChild(piece);
        }
        return piece;
    }

    // 按规则系统返回的系列和阶数实例化对应的棋子预制体。
    private createItem(item: AlloyItem): Node {
        return instantiate(this.itemPrefabs.get(`${item.family}:${item.tier}`)!);
    }

    // 让产物做三段缩放，并在棋盘底板的目标格上播放粒子。
    private playMergeEffect(index: number, piece: Node): void {
        const scale = piece.scale.clone();
        piece.setScale(0, 0, 0);
        tween(piece)
            .to(MERGE_SCALE_UP_SECONDS, { scale: scale.clone().multiplyScalar(MERGE_PEAK_SCALE) })
            .to(MERGE_SCALE_DOWN_SECONDS, { scale: scale.clone().multiplyScalar(0.8) })
            .to(MERGE_REBOUND_SECONDS, { scale })
            .start();
        if (this.mergeEffect && this.boardSurface) {
            const effect = instantiate(this.mergeEffect);
            effect.setPosition(this.cells[index].position);
            effect.setScale(0.62, 0.62, 0.62);
            this.boardSurface.node.addChild(effect);
            this.scheduleOnce(() => {
                if (isValid(effect, true)) {
                    effect.destroy();
                }
            }, MERGE_EFFECT_LIFETIME);
        }
    }
}
