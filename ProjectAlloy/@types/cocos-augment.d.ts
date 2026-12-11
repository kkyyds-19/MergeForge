/**
 * QuickFramework 运行时扩展的类型补充。
 * 框架通过 plugin/CocosExtention.ts 给引擎组件挂载了加载接口，这里集中声明，
 * 避免在框架源码里散落 any 断言。仅在类型检查阶段生效，不产生运行时代码。
 */
import { Button, Label, Node, ParticleSystem2D, Sprite, dragonBones, sp } from 'cc';

declare module 'cc' {
    interface Node {
        /** 框架用于在节点上临时挂载用户自定义数据 */
        userData: any;
    }

    interface Sprite {
        /** 按资源路径加载本地图片并通知资源管理器 */
        loadImage(config: any): void;
        /** 从网络加载图片并通知资源管理器 */
        loadRemoteImage(config: any): void;
    }

    interface Button {
        /** 按资源路径设置按钮各状态图片 */
        loadButton(config: any): void;
    }

    interface Label {
        /** 强制当前帧完成排版 */
        forceDoLayout(): void;
        /** 按资源路径加载字体 */
        loadFont(config: any): void;
    }

    interface ParticleSystem2D {
        /** 按资源路径加载粒子文件 */
        loadFile(config: any): void;
    }

    namespace sp {
        interface Skeleton {
            /** 加载远程骨骼数据 */
            loadRemoteSkeleton(config: any): void;
            /** 加载本地骨骼数据 */
            loadSkeleton(config: any): void;
        }
    }

    namespace dragonBones {
        interface ArmatureDisplay {
            /** 加载龙骨动画数据 */
            loadDisplay(config: any): void;
        }
    }
}

declare global {
    interface Window {
        /** 按预置体路径创建节点 */
        createPrefab(config: any): void;
        /** 加载指定目录资源 */
        loadDirRes(config: any): void;
        /** 加载指定资源 */
        loadRes(config: any): void;
    }
}
