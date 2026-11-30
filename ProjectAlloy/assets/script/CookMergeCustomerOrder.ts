import { _decorator, Component, Label, Node, sp, Sprite, SpriteAtlas } from 'cc';
import { ALLOY_ITEM_FRAMES } from './AlloyArt';
import type { AlloyItem } from './AlloyCampaign';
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

    // 锁住交付和刷新，保留正在移动的订单卡与道具图标。
    public setOrderLocked(locked: boolean): void {
        this.orderLocked = locked;
        if (locked) {
            if (this.deliverCheck) {
                this.deliverCheck.active = false;
            }
        } else {
            this.refresh();
        }
    }

    // 订阅棋盘订单变化和交付按钮触摸，并刷新订单卡。
    protected onEnable(): void {
        this.board?.on(CookMergeBoardGrid.ORDER_CHANGED, this.refresh, this);
        this.deliverCheck?.on(Node.EventType.TOUCH_END, this.onDeliver, this);
        this.refresh();
    }

    // 停用订单卡时解绑棋盘通知和按钮触摸。
    protected onDisable(): void {
        this.board?.off(CookMergeBoardGrid.ORDER_CHANGED, this.refresh, this);
        this.deliverCheck?.off(Node.EventType.TOUCH_END, this.onDeliver, this);
    }

    // 初始化完成后刷新一次，兼容棋盘晚于订单节点加载。
    protected start(): void {
        this.refresh();
    }

    // 先锁住旧订单，再交给棋盘结算并通知顾客生成点。
    private onDeliver(): void {
        if (this.orderLocked) {
            return;
        }
        this.setOrderLocked(true);
        if (this.board?.getComponent(CookMergeBoardGrid)?.deliverCustomerOrder()) {
            this.node.emit(CookMergeCustomerOrder.DELIVERED);
        } else {
            this.setOrderLocked(false);
        }
    }

    // 仅在可交付状态刷新图标与奖励，避免将下一单刷进正在退场的旧卡。
    private refresh(): void {
        if (this.orderLocked) {
            return;
        }
        const board = this.board?.getComponent(CookMergeBoardGrid);
        const order = board?.getCustomerOrder();
        if (this.customerLabel) {
            this.customerLabel.string = '订单已完成';
            this.customerLabel.node.active = !!board && !order;
        }
        if (this.rewardBadge) {
            this.rewardBadge.active = !!order;
        }
        if (this.detailLabel) {
            this.detailLabel.string = order ? String(ORDER_STAMP_REWARD) : '';
        }
        this.itemIcon?.node.setPosition(order?.extraItem ? -DOUBLE_ORDER_ICON_OFFSET : 0, 0, 0);
        this.paintIcon(this.itemIcon, order?.item);
        this.paintIcon(this.extraItemIcon, order?.extraItem);
        if (this.deliverCheck) {
            this.deliverCheck.active = board?.canDeliverCustomerOrder() ?? false;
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
