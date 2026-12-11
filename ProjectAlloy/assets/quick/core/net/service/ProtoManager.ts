import { warn } from "cc";
import type { Proto } from "../Net";

/**
 * @description protobuf 协议管理器
 *
 * 试玩广告不包含网络协议，protobufjs 也未随项目安装，因此这里保留框架的接口形状，
 * 但不加载任何 proto 描述文件，避免为未使用的网络模块引入额外依赖。
 * 后续若接入网络，请安装 protobufjs 并恢复框架原始实现。
 */
export class ProtoManager implements ISingleton {

    /**@description 记录已经加载过的目录，加载过的proto将不会重新加载 */
    private _loadDir: { [key: string]: boolean } = {};

    static module: string = "【Protobuf协议管理器】";
    module: string = null!;

    destory() {
        this.unload();
    }

    /**
     * @description 加载所有bundle.path下的所有proto描述文件
     * @param bundle 所在 bundle
     * @param path 相对 bundle 的 path proto资源文件目录,默认为bundle/proto目录
     * @returns
     */
    load(bundle: string, path: string = "proto") {
        return new Promise<boolean>((resolve) => {
            warn(`[ProtoManager] 未启用 protobuf 协议，跳过 ${bundle}/${path} 的加载`);
            resolve(false);
        });
    }

    /**@description 当进入登录界面，不需要网络配置时，卸载proto的类型，以防止后面有更新，原有的proto类型还保存在内存中 */
    unload() {
        this._loadDir = {};
    }

    /**
     * @description 查找 proto类型
     * @param className 类型名
     */
    lookup(className: string): unknown | null {
        return null;
    }

    decode<ProtoType>(config: Proto.decodeConfig): ProtoType | null {
        return null;
    }

    debug() {
        warn(`-------Proto文件加载信息,本次未启用 protobuf 协议-------`);
    }
}
