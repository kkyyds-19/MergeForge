import { _decorator, Component } from 'cc';
import type { AlloyItem, AlloySupplyRoute } from './AlloyGameState';
import { CookMergeEventType } from './Define/CookMergeEventType';

const { ccclass } = _decorator;

export type AlloySdkEvent =
    | { type: typeof CookMergeEventType.SDK_GAME_START }
    | { type: typeof CookMergeEventType.SDK_ITEM_GENERATED; item: AlloyItem; energy: number }
    | { type: typeof CookMergeEventType.SDK_ITEM_MERGED; item: AlloyItem }
    | {
        type: typeof CookMergeEventType.SDK_ORDER_DELIVERED;
        orderCount: number;
        item: AlloyItem;
        extraItem?: AlloyItem;
    }
    | { type: typeof CookMergeEventType.SDK_TUTORIAL_COMPLETED }
    | { type: typeof CookMergeEventType.SDK_ROUND_COMPLETED; roundNumber: number; orderCount: number }
    | { type: typeof CookMergeEventType.SDK_ROUND_CONTINUED; roundNumber: number; orderCount: number }
    | {
        type: typeof CookMergeEventType.SDK_GENERATOR_UPGRADED;
        level: number;
        roundNumber: number;
        remainingStamps: number;
    }
    | {
        type: typeof CookMergeEventType.SDK_SUPPLY_ROUTE_CHANGED;
        route: AlloySupplyRoute;
        roundNumber: number;
    }
    | { type: typeof CookMergeEventType.SDK_CAMPAIGN_COMPLETED; roundNumber: number; orderCount: number }
    | { type: typeof CookMergeEventType.SDK_GAME_RESTARTED; previousOrderCount: number };

@ccclass('AlloySdkAdapter')
export class AlloySdkAdapter extends Component {
    // 接收玩法事件，供接入广告平台时覆写并转发。
    public trackEvent(_event: AlloySdkEvent): void {
    }
}
