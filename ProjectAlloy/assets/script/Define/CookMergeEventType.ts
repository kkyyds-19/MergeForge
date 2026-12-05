// 集中存放项目内使用的自定义事件名，避免事件字符串散落在各个脚本。
export const CookMergeEventType = {
    // 订单卡请求提交当前订单。
    ORDER_SUBMIT: 'cook-merge-order-submit',

    // 棋盘食材或订单状态变化。
    ORDER_CHANGED: 'cook-merge-order-changed',

    // 订单交付完成，参数为被扣除物品的格子编号。
    ORDER_DELIVERED: 'cook-merge-order-delivered',

    // 运行时画布尺寸变化。
    VIEW_CANVAS_RESIZE: 'canvas-resize',

    // 编辑器内画布尺寸变化。
    EDITOR_CANVAS_RESIZE: 'editor-canvas-resize',

    // 屏幕窗口尺寸变化。
    WINDOW_RESIZE: 'window-resize',

    // 节点动态添加组件时派发。
    NODE_ADD_COMPONENT: 'addComponent',

    // 屏幕适配层完成一次设计分辨率更新。
    ADAPT_SCREEN_RESIZE: 'AdaptScreenManager_ResizeEvent',

    // SDK 埋点：开始游戏。
    SDK_GAME_START: 'game_start',

    // SDK 埋点：生成道具。
    SDK_ITEM_GENERATED: 'item_generated',

    // SDK 埋点：合成道具。
    SDK_ITEM_MERGED: 'item_merged',

    // SDK 埋点：交付订单。
    SDK_ORDER_DELIVERED: 'order_delivered',

    // SDK 埋点：完成新手引导。
    SDK_TUTORIAL_COMPLETED: 'tutorial_completed',

    // SDK 埋点：完成一轮营业。
    SDK_ROUND_COMPLETED: 'round_completed',

    // SDK 埋点：继续下一轮营业。
    SDK_ROUND_CONTINUED: 'round_continued',

    // SDK 埋点：升级补货台。
    SDK_GENERATOR_UPGRADED: 'generator_upgraded',

    // SDK 埋点：切换补货线路。
    SDK_SUPPLY_ROUTE_CHANGED: 'supply_route_changed',

    // SDK 埋点：完成全部章节。
    SDK_CAMPAIGN_COMPLETED: 'campaign_completed',

    // SDK 埋点：重开游戏。
    SDK_GAME_RESTARTED: 'game_restarted',

    // SDK 埋点：上报挑战进度。
    SDK_CHALLENGE_PROGRESS: 'challenge_progress',
} as const;
