import { _decorator, Component, Label, Node, sp, Sprite, SpriteAtlas } from 'cc';
import { ALLOY_ITEM_FRAMES } from './AlloyArt';
import type { AlloyItem, AlloyOrder } from './AlloyCampaign';
import { CookMergeBoardGrid } from './CookMergeBoardGrid';
import { ORDER_STAMP_REWARD } from './ecs/AlloyOrderSystem';

const { ccclass, property } = _decorator;
const DOUBLE_ORDER_ICON_OFFSET = 34;

@ccclass('CookMergeCustomerOrder')
export class CookMergeCustomerOrder extends Component {
    public static readonly DELIVERED = 'cook-merge-customer-delivered';

    @property({ type: sp.Skeleton, tooltip: '绑定顾客的 Spine 组件，用于切换人物和播放待机。' })
    public customerSpine: sp.Skeleton | null = null;

    @property({ type: Node, tooltip: '绑定场景里的棋盘预制体根节点，用于读取和提交订单。' })
    public board: Node | null = null;

    @property({ type: Label, tooltip: '显示本轮订单完成状态。' })
    public customerLabel: Label | null = null;

    @property({ type: Node, tooltip: '绑定人物右侧的星形订单奖励角标。' })
    public rewardBadge: Node | null = null;

    @property({ type: Label, tooltip: '显示交付当前订单可获得的印章数量。' })
    public detailLabel: Label | null = null;

    @property({ type: Sprite, tooltip: '显示订单第一件道具。' })
    public itemIcon: Sprite | null = null;

    @property({ type: Sprite, tooltip: '显示双品订单的第二件道具。' })
    public extraItemIcon: Sprite | null = null;

    @property({ type: Node, tooltip: '订单备齐时显示的交付对勾按钮。' })
    public deliverCheck: Node | null = null;

    @property({ type: SpriteAtlas, tooltip: '绑定基础道具图集，用于显示订单图标。' })
    public itemAtlas: SpriteAtlas | null = null;

    @property({ type: SpriteAtlas, tooltip: '绑定关卡图集，补充高阶订单道具图标。' })
    public campaignAtlas: SpriteAtlas | null = null;

    private orderLocked = false;

    // 在订单卡显示前绑定棋盘，并一次性绘制本单的图标和奖励。
    public prepareOrder(board: Node, order: AlloyOrder, locked: boolean): void {
        this.board = board;
        if (this.customerLabel) {
            this.customerLabel.node.active = false;
        }
        if (this.rewardBadge) {
            this.rewardBadge.active = true;
        }
        if (this.detailLabel) {
            this.detailLabel.string = String(ORDER_STAMP_REWARD);
        }
        this.itemIcon?.node.setPosition(order.extraItem ? -DOUBLE_ORDER_ICON_OFFSET : 0, 0, 0);
        this.paintIcon(this.itemIcon, order.item);
        this.paintIcon(this.extraItemIcon, order.extraItem);
        this.setOrderLocked(locked);
    }

    // 锁住或解锁交付按钮，保持订单内容和图标不变。
    public setOrderLocked(locked: boolean): void {
        this.orderLocked = locked;
        this.refreshDelivery();
    }

    // 订阅棋盘状态变化，只刷新交付按钮。
    protected onEnable(): void {
        this.board?.on(CookMergeBoardGrid.ORDER_CHANGED, this.refreshDelivery, this);
        this.refreshDelivery();
    }

    // 停用订单卡时解绑棋盘订单通知。
    protected onDisable(): void {
        this.board?.off(CookMergeBoardGrid.ORDER_CHANGED, this.refreshDelivery, this);
    }

    // 响应交付按钮点击，锁住旧订单并提交给棋盘结算。
    public onDeliver(): void {
        if (!this.enabledInHierarchy || this.orderLocked) {
            return;
        }
        this.setOrderLocked(true);
        if (this.board?.getComponent(CookMergeBoardGrid)?.deliverCustomerOrder()) {
            this.node.emit(CookMergeCustomerOrder.DELIVERED);
        } else {
            this.setOrderLocked(false);
        }
    }

    // 根据锁定状态和棋盘上的物品更新对勾显示。
    private refreshDelivery(): void {
        if (this.deliverCheck) {
            this.deliverCheck.active = !this.orderLocked
                && (this.board?.getComponent(CookMergeBoardGrid)?.canDeliverCustomerOrder() ?? false);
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
