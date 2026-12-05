import type { AlloyItem, AlloySupplyRoute } from '../AlloyCampaign';
import { BOARD_COLUMNS, BOARD_ROWS, INITIAL_ENERGY } from '../Define/CookMergeDefine';
import { AlloyBoardSystem } from './AlloyBoardSystem';
import { AlloyOrderSystem } from './AlloyOrderSystem';
import { AlloyEnergySystem } from './AlloyEnergySystem';
import { AlloySupplySystem } from './AlloySupplySystem';
import { CookMergeEcsValidator } from './CookMergeEcsValidator';

export type AlloyTutorialStep = 'generate' | 'merge' | 'deliver' | 'complete';

interface AlloyEnergyComponent {
    amount: number;
    nextRecoveryAtMs: number | null;
}

interface AlloyGeneratorComponent {
    count: number;
    level: number;
    route: AlloySupplyRoute;
}

interface AlloyProgressComponent {
    deliveredTotal: number;
    chapter: number;
    deliveredInChapter: number;
    stamps: number;
}

interface AlloyTutorialComponent {
    step: AlloyTutorialStep;
}

interface AlloyEntity {
    cell?: number;
    item?: AlloyItem;
    energy?: AlloyEnergyComponent;
    generator?: AlloyGeneratorComponent;
    progress?: AlloyProgressComponent;
    tutorial?: AlloyTutorialComponent;
}

type AlloyWith<K extends keyof AlloyEntity> = AlloyEntity & Required<Pick<AlloyEntity, K>>;

// 保存单局 ECS 实体，并持有操作该局的玩法系统。
export class AlloyWorld {
    public readonly energy = new AlloyEnergySystem(this);
    public readonly orders = new AlloyOrderSystem(this);
    public readonly supply = new AlloySupplySystem(this);
    public readonly board = new AlloyBoardSystem(this);

    private readonly cells: AlloyWith<'cell'>[];

    public readonly session: AlloyWith<'energy' | 'generator' | 'progress' | 'tutorial'> = {
        energy: { amount: INITIAL_ENERGY, nextRecoveryAtMs: null },
        generator: { count: 0, level: 1, route: 'mixed' },
        progress: { deliveredTotal: 0, chapter: 1, deliveredInChapter: 0, stamps: 0 },
        tutorial: { step: 'generate' },
    };

    private readonly entities: readonly AlloyEntity[];

    // 创建指定容量的棋盘，未指定时沿用现有主场景和存档的棋盘尺寸。
    public constructor(cellCount = BOARD_COLUMNS * BOARD_ROWS) {
        this.cells = Array.from({ length: cellCount }, (_, cell) => ({ cell }));
        this.entities = [...this.cells, this.session];
    }

    // 按必需组件查找实体，棋盘实体始终按从左到右、从上到下返回。
    public with<K extends keyof AlloyEntity>(...components: K[]): AlloyWith<K>[] {
        return this.entities.filter((entity): entity is AlloyWith<K> =>
            components.every((component) => entity[component] !== undefined));
    }

    // 按固定格序投影棋盘，空格显示为空值。
    public readBoard(): readonly (AlloyItem | null)[] {
        return this.cells.map(({ item }) => item ?? null);
    }

    // 读取指定格子的道具，越界或空格返回空值。
    public itemAt(cell: number): AlloyItem | null {
        return this.cells[cell]?.item ?? null;
    }

    // 查询按棋盘格序排列的第一个空格，跳过固定棋子占用的格子。
    public firstEmptyCell(reservedCells: readonly number[] = []): number {
        return this.cells.findIndex(({ cell, item }) => CookMergeEcsValidator.canReceiveSupply(cell, item, reservedCells));
    }

    // 校验拖拽或回收目标是否为棋盘中的整数索引。
    public hasCell(cell: number): boolean {
        return CookMergeEcsValidator.hasCell(cell, this.cells.length);
    }

    // 按棋盘索引添加、替换或移除格子实体上的道具组件。
    public setItem(cell: number, item: AlloyItem | null): void {
        const entity = this.cells[cell];
        if (item) {
            entity.item = item;
        } else {
            delete entity.item;
        }
    }
}
