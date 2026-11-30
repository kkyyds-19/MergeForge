import { _decorator, Component, Node, Vec3 } from 'cc';
const { ccclass, property, executeInEditMode } = _decorator;

/**
 * 特效子节点缩放控制器
 * 挂载到特效父节点上，可统一设置所有子节点的 scale
 */
@ccclass('EffectScaleController')
@executeInEditMode  // 让脚本在编辑器模式下也执行，方便预览
export class EffectScaleController extends Component {

    @property({ type: Vec3, tooltip: '应用于所有子节点的缩放值' })
    public scale: Vec3 = new Vec3(1, 1, 1);

    @property({ tooltip: '是否递归处理所有子孙节点，否则仅处理直接子节点' })
    public recursive: boolean = true;

    /** 上一次应用的缩放值，用于避免每帧重复设置 */
    private _lastScale: Vec3 = new Vec3();

    // 加载时应用粒子子节点的预设缩放。
    onLoad() {
        this.applyScale();
    }

    /**
     * 编辑器模式下持续检测变化并应用；
     * 运行时如无动态修改需求，可删除 update 以节省性能。
     */
    update(_dt: number) {
        // 仅在缩放值发生变化时重新应用
        if (!this._lastScale.equals(this.scale)) {
            this.applyScale();
        }
    }

    /**
     * 公开方法：应用当前 scale 到所有子节点
     */
    public applyScale(): void {
        if (!this.node) return;
        this.setChildrenScale(this.node, this.scale, this.recursive);
        this._lastScale.set(this.scale);
    }

    /**
     * 递归设置子节点缩放
     * @param parent 父节点
     * @param s 目标缩放值
     * @param recursive 是否递归
     */
    public setChildrenScale(parent: Node, s: Vec3, recursive: boolean = true): void {
        parent.children.forEach(child => {
            child.setScale(s);
            if (recursive && child.children.length > 0) {
                this.setChildrenScale(child, s, recursive);
            }
        });
    }

    /**
     * 静态方法，方便在其他脚本中直接调用
     * @param node 目标父节点
     * @param scale 缩放值
     * @param recursive 是否递归
     */
    public static SetChildrenScale(node: Node, scale: Vec3, recursive: boolean = true): void {
        if (!node) return;
        node.children.forEach(child => {
            child.setScale(scale);
            if (recursive && child.children.length > 0) {
                EffectScaleController.SetChildrenScale(child, scale, recursive);
            }
        });
    }
}