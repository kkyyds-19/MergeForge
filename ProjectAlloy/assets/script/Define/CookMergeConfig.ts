// QuickFramework 接入本项目的配置：界面层级与 bundle 名单。
import { Macro } from '../../quick/defines/Macros';

// 界面层级配置：键为层级名，值为渲染序号，数值越大越靠前。
export const COOK_MERGE_LAYERS = {
    // 游戏主视图层，UIManager 默认层级。
    Game: 0,

    // 全屏加载与提示层。
    Loading: 99,
} as const;

// bundle 配置：试玩广告只使用主包，后续增加子玩法时在此追加。
export const COOK_MERGE_BUNDLES: BundleData[] = [
    { sort: 0, type: 0, name: { CN: '主包', EN: 'Main' }, bundle: Macro.BUNDLE_RESOURCES },
];
