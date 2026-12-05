// 集中存放 CookMerge 玩法跨脚本共享的业务常量；特效表现参数留在各自组件内。
import { Color } from 'cc';

// 棋盘格的基础底色（浅米色），生成棋盘时作为格子底图颜色。
export const STAGE_CELL_COLOR = new Color('#E9DFCF');

// 棋盘格交错的另一底色，棋盘网格按 (行 + 列) 奇偶交替使用。
export const BOARD_ALT_CELL_COLOR = new Color('#8FD2B8');

// 选中格子的描边高亮色。
export const STAGE_FOCUS_COLOR = new Color('#FFD55F');

// 当前进度存档结构版本。
export const PROGRESS_SAVE_VERSION = 2;

// 棋盘列数，与棋盘 JSON 的格子矩阵列数保持一致。
export const BOARD_COLUMNS = 7;

// 棋盘行数，与棋盘 JSON 的格子矩阵行数保持一致。
export const BOARD_ROWS = 9;

// 相邻格子的横向间距（设计像素），不是格子自身宽度。
export const BOARD_CELL_PITCH_X = 88;

// 相邻格子的纵向间距（设计像素）。
export const BOARD_CELL_PITCH_Y = 92;

// 棋盘左上角第一格的横坐标。
export const BOARD_ORIGIN_X = -264;

// 棋盘左上角第一格的纵坐标。
export const BOARD_ORIGIN_Y = 368;

// 棋盘最多允许摆放的补货台数量。
export const MAX_SUPPLY_TABLES = 1;

// 单局初始体力。
export const INITIAL_ENERGY = 8;

// 体力上限。
export const ENERGY_CAPACITY = 120;

// 每点体力的恢复间隔（毫秒）。
export const ENERGY_INTERVAL_MS = 60_000;

// 毫秒换算为秒的除数。
export const MS_PER_SECOND = 1000;

// 单次补货消耗的体力。
export const ENERGY_COST_PER_SUPPLY = 1;

// 每次到点恢复的体力。
export const ENERGY_RECOVERY_AMOUNT = 1;

// 每单交付发放的印章数。
export const ORDER_STAMP_REWARD = 1;

// 开放定向补货与莓果订单的关卡编号。
export const SUPPLY_ROUTE_UNLOCK_CHAPTER = 2;

// 候选订单卡相对当前订单卡的横向偏移（设计像素）。
export const ORDER_SLOT_OFFSET_X = 260;

// 顾客骨骼使用的待机动画名。
export const CUSTOMER_IDLE_ANIMATION = 'Actions/idle';

// 生成棋盘格之间的间距（设计像素）。
export const STAGE_CELL_GAP = 8;

// 生成棋盘格的宽度（设计像素）。
export const STAGE_CELL_WIDTH = 135;

// 生成棋盘格的高度（设计像素）。
export const STAGE_CELL_HEIGHT = 143;

// 生成棋子相对格子的显示缩放。
export const STAGE_ITEM_SCALE = 0.76;

// 棋盘可操作区域四周的留白（设计像素）。
export const BOARD_BOUNDS_MARGIN = 4;

// 拖拽判定所需的位移阈值（设计像素）。
export const BOARD_DRAG_THRESHOLD = 10;

// 判定为竖屏的宽高比阈值。
export const PORTRAIT_ASPECT_THRESHOLD = 1.08;

// 背景音乐音量。
export const MUSIC_VOLUME = 0.55;
