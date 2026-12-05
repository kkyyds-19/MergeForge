import { _decorator, Component, Label, Node, sp, Sprite, SpriteAtlas } from 'cc';
import { ALLOY_ITEM_FRAMES } from './AlloyArt';
import type { AlloyItem, AlloyOrder } from './AlloyCampaign';
import { ORDER_STAMP_REWARD } from './Define/CookMergeDefine';
import { CookMergeEventType } from './Define/CookMergeEventType';

const { ccclass, property } = _decorator;

@ccclass('CookMergeCustomerOrder')
export class CookMergeCustomerOrder extends Component {
    @property({ type: sp.Skeleton, tooltip: '绑定顾客的 Spine 组件，用于切换人物和播放待机。' })
    public customerSpine: sp.Skeleton | null = null;

    @property({ type: Node, tooltip: '绑定人物右侧的星形订单奖励角标。' })
    public rewardBadge: Node | null = null;

    @property({ type: Label, tooltip: '显示交付当前订单可获得的印章数量。' })
    public detailLabel: Label | null = null;

    @property({ type: Sprite, tooltip: '显示订单第一件道具。' })
    public itemIcon: Sprite | null = null;

    @property({ type: Node, tooltip: '订单备齐时显示的交付对勾按钮。' })
    public deliverCheck: Node | null = null;

    @property({ type: SpriteAtlas, tooltip: '绑定基础道具图集，用于显示订单图标。' })
    public itemAtlas: SpriteAtlas | null = null;

    @property({ type: SpriteAtlas, tooltip: '绑定关卡图集，补充高阶订单道具图标。' })
    public campaignAtlas: SpriteAtlas | null = null;

    // 当前订单卡的唯一订单号，由订单生成器分配。
    public orderId = '';
    private orderLocked = false;
    private deliverable = false;

    // 由订单生成器初始化，传入本单订单号、内容和锁定状态。
    public init(orderId: string, order: AlloyOrder, locked: boolean): void {
        this.orderId = orderId;
        if (this.rewardBadge) {
            this.rewardBadge.active = true;
        }
        if (this.detailLabel) {
            this.detailLabel.string = String(ORDER_STAMP_REWARD);
        }
        this.paintIcon(this.itemIcon, order.item);
        this.setOrderLocked(locked);
    }

    // 接收生成器推送的可交付状态，只刷新对勾。
    public setDeliverable(deliverable: boolean): void {
        this.deliverable = deliverable;
        this.refreshDelivery();
    }

    // 锁住或解锁交付按钮，保持订单内容和图标不变。
    public setOrderLocked(locked: boolean): void {
        this.orderLocked = locked;
        this.refreshDelivery();
    }

    // 响应交付按钮点击，锁住订单并通知生成器提交。
    public onDeliver(): void {
        if (!this.enabledInHierarchy || this.orderLocked) {
            return;
        }
        this.setOrderLocked(true);
        this.node.emit(CookMergeEventType.ORDER_SUBMIT, this);
    }

    // 根据锁定状态和生成器推送的状态更新对勾显示。
    private refreshDelivery(): void {
        if (this.deliverCheck) {
            this.deliverCheck.active = !this.orderLocked && this.deliverable;
        }
    }

    // 用图集帧更新一个订单格，缺少道具时隐藏图标。
    private paintIcon(icon: Sprite | null, item?: AlloyItem): void {
        if (!icon) {
            return;
        }
        const name = item ? ALLOY_ITEM_FRAMES[item.family][item.tier - 1] : '';
        icon.spriteFrame = name ? this.itemAtlas?.getSpriteFrame(name) ?? this.campaignAtlas?.getSpriteFrame(name) ?? null : null;
        icon.node.active = !!icon.spriteFrame;
    }
}
