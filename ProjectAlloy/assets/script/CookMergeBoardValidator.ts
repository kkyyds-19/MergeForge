import { warn } from 'cc';
import type { Prefab, SpriteFrame, UITransform } from 'cc';
import { ALLOY_FAMILIES, ALLOY_ITEMS } from './AlloyCampaign';
import type { AlloyItem } from './AlloyCampaign';
import type { CookMergeBoardGrid } from './CookMergeBoardGrid';
import { CookMergeCell } from './CookMergeCell';
import { CookMergePiece } from './CookMergePiece';

// 供棋盘生成和配置校验识别的固定编号。
export enum BoardPiece {
    Empty = -1,
    Supply = 0,
}

// 棋盘组件和校验类共用的原始 JSON 结构。
export interface BoardConfig {
    cols: number;
    rows: number;
    cellWidth: number;
    cellHeight: number;
    origin: { x: number; y: number };
    grid: number[][];
}

type BoardBindings = Pick<CookMergeBoardGrid,
    'boardConfig' | 'boardSurface' | 'primaryCell' | 'supplyPrefab' | 'jarPrefab' | 'singlePiecePrefab'
    | 'fixedPieceFrames' | 'fixedPieceScales' | 'jarItemOffsets' | 'foodBoardIds' | 'foodFrames' | 'foodScales'>;

interface ValidatedFood {
    foodByBoardId: Map<number, AlloyItem>;
    foodAppearance: Map<string, { frame: SpriteFrame; scale: number }>;
}

interface ValidatedBoard extends ValidatedFood {
    config: BoardConfig;
    boardSurface: UITransform;
    primaryCell: Prefab;
}

// 校验棋盘开局数据和检查器绑定，失败时记录诊断并停止初始化。
export class CookMergeBoardValidator {
    // 校验完整棋盘，全部通过后才返回生成棋盘所需的数据。
    public static validate(bindings: BoardBindings): ValidatedBoard | null {
        if (!this.validateFixedVariants(bindings)) {
            return null;
        }
        const food = this.readFoodVariants(bindings);
        if (!food) {
            return null;
        }
        const { boardSurface, primaryCell, supplyPrefab } = bindings;
        const config = this.readConfig(bindings, food.foodByBoardId);
        if (!config || !boardSurface || !primaryCell || !supplyPrefab) {
            warn('CookMergeBoardGrid 的棋盘 JSON 或资源绑定不完整。');
            return null;
        }
        const cellTemplate = primaryCell.data?.getComponent(CookMergeCell);
        if (!cellTemplate?.background || !cellTemplate.pieceSlot) {
            warn(`棋盘格预制体 ${primaryCell.name} 缺少底图或棋子挂点绑定。`);
            return null;
        }
        return { config, boardSurface, primaryCell, ...food };
    }

    // 检查关卡尺寸、矩阵形状和棋子编号，拒绝配置不一致的棋盘。
    private static readConfig(bindings: BoardBindings, foodByBoardId: ReadonlyMap<number, AlloyItem>): BoardConfig | null {
        const config = bindings.boardConfig?.json as Partial<BoardConfig> | null;
        if (!config || !Number.isSafeInteger(config.cols) || !Number.isSafeInteger(config.rows)
            || config.cols! <= 0 || config.rows! <= 0 || !Number.isFinite(config.cellWidth)
            || !Number.isFinite(config.cellHeight) || config.cellWidth! <= 0 || config.cellHeight! <= 0
            || !config.origin || !Number.isFinite(config.origin.x) || !Number.isFinite(config.origin.y)
            || !Array.isArray(config.grid) || config.grid.length !== config.rows
            || !config.grid.every((row) => Array.isArray(row) && row.length === config.cols
                && row.every((piece) => Number.isInteger(piece)
                    && (piece === BoardPiece.Empty || piece === BoardPiece.Supply
                        || !!bindings.fixedPieceFrames[piece] || foodByBoardId.has(piece))))) {
            return null;
        }
        const supplyCount = config.grid.reduce((count, row) => count + row.filter((piece) => piece === BoardPiece.Supply).length, 0);
        return supplyCount <= 1 ? config as BoardConfig : null;
    }

    // 检查固定棋子的外观绑定，避免加载棋盘后才发现丢图或编号缺失。
    private static validateFixedVariants(bindings: BoardBindings): boolean {
        const { jarPrefab, fixedPieceFrames, fixedPieceScales, jarItemOffsets } = bindings;
        if (!jarPrefab?.data?.getComponent(CookMergePiece)?.visual
            || fixedPieceScales.length !== fixedPieceFrames.length || jarItemOffsets.length !== fixedPieceFrames.length) {
            warn('CookMergeBoardGrid 的罐子预制体或固定棋子外观绑定不完整。');
            return false;
        }
        for (let id = BoardPiece.Supply; id < fixedPieceFrames.length; id++) {
            const frame = fixedPieceFrames[id];
            const scale = fixedPieceScales[id];
            const offset = jarItemOffsets[id];
            if ((frame && (id === BoardPiece.Supply || !Number.isFinite(scale) || scale <= 0))
                || (offset && (!frame || ![offset.x, offset.y, offset.z].every(Number.isFinite)))) {
                warn(`CookMergeBoardGrid 的固定棋子 ${id} 外观绑定无效。`);
                return false;
            }
        }
        return true;
    }

    // 校验各等级的外观并建立编号与外观索引。
    private static readFoodVariants(bindings: BoardBindings): ValidatedFood | null {
        const { singlePiecePrefab, foodBoardIds, foodFrames, foodScales, fixedPieceFrames } = bindings;
        const count = ALLOY_FAMILIES.reduce((total, family) => total + ALLOY_ITEMS[family].length, 0);
        if (!singlePiecePrefab?.data?.getComponent(CookMergePiece)?.visual
            || foodBoardIds.length !== count || foodFrames.length !== count || foodScales.length !== count) {
            warn('CookMergeBoardGrid 的共用食物预制体、图片或缩放绑定不完整。');
            return null;
        }
        const foodByBoardId: ValidatedFood['foodByBoardId'] = new Map();
        const foodAppearance: ValidatedFood['foodAppearance'] = new Map();
        let index = 0;
        for (const family of ALLOY_FAMILIES) {
            for (let tier = 1; tier <= ALLOY_ITEMS[family].length; tier++) {
                const id = foodBoardIds[index];
                const frame = foodFrames[index];
                const scale = foodScales[index];
                if (!Number.isSafeInteger(id) || id <= BoardPiece.Supply || fixedPieceFrames[id]
                    || foodByBoardId.has(id) || !frame || !Number.isFinite(scale) || scale <= 0) {
                    warn(`CookMergeBoardGrid 的 ${family} ${tier} 阶食物编号、图片或缩放无效。`);
                    return null;
                }
                foodByBoardId.set(id, { family, tier });
                foodAppearance.set(`${family}:${tier}`, { frame, scale });
                index++;
            }
        }
        return { foodByBoardId, foodAppearance };
    }
}
