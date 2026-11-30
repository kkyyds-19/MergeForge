import { _decorator, Component, Enum } from 'cc';
import { ALLOY_FAMILIES, ALLOY_ITEMS } from './AlloyCampaign';
import type { AlloyItem } from './AlloyCampaign';

const { ccclass, property } = _decorator;

enum PieceFamily {
    Bakery,
    Coffee,
    Berry,
    Fixed,
}

@ccclass('CookMergePiece')
export class CookMergePiece extends Component {
    @property({ type: Enum(PieceFamily), tooltip: '选择面点、咖啡或莓果合成链，固定棋子选择 Fixed。' })
    public family = PieceFamily.Bakery;

    @property({ tooltip: '可合成棋子的等级，从一阶开始；固定棋子忽略此值。' })
    public tier = 1;

    // 将可合成棋子转换为规则道具，固定棋子和无效等级返回空值。
    public getItem(): AlloyItem | null {
        if (this.family === PieceFamily.Fixed) {
            return null;
        }
        const family = ALLOY_FAMILIES[this.family];
        return family && Number.isInteger(this.tier) && this.tier >= 1 && this.tier <= ALLOY_ITEMS[family].length
            ? { family, tier: this.tier } : null;
    }
}
