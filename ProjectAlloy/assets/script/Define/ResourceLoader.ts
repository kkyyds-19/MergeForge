import { JsonAsset, resources, SpriteAtlas, SpriteFrame, sp } from 'cc';

// 资源加载结果的统一回调：成功时 asset 非空，失败时 error 非空。
export type ResourceResult<T> = (error: Error | null, asset: T | null) => void;

// 动态资源加载单例，统一走 resources.load，并提供缓存与并发合并。
export class ResourceLoader {
    private static sharedInstance: ResourceLoader | null = null;

    // resources 下按名称分目录存放的食材图标根目录（约定 <name>/<name>.png）。
    private static readonly ITEM_ICON_DIR = 'image/food';

    // resources 下食材图集的加载路径，按顺序回退；帧名与 AlloyArt 中的名字一致且不带扩展名。
    private static readonly ITEM_ATLAS_PATHS: readonly string[] = [
        'image/food/AlloyItemAtlas', 'image/food/AlloyCampaignAtlas',
    ];

    // 顾客骨骼的存放目录，路径约定为 <name>/<name>。
    private static readonly CUSTOMER_SPINE_DIR = 'spine/customers';

    private readonly frames = new Map<string, SpriteFrame>();
    private readonly atlases = new Map<string, SpriteAtlas>();
    private readonly skeletons = new Map<string, sp.SkeletonData>();
    private readonly jsonAssets = new Map<string, JsonAsset>();
    private readonly jsons = new Map<string, unknown>();
    private readonly pending = new Map<string, Array<ResourceResult<any>>>();

    // 全局唯一的加载入口。
    public static get shared(): ResourceLoader {
        if (!this.sharedInstance) {
            this.sharedInstance = new ResourceLoader();
        }
        return this.sharedInstance;
    }

    // 按路径加载单张图片；路径可带 /spriteFrame，也可只给图片目录。
    public loadSpriteFrame(path: string, callback: ResourceResult<SpriteFrame>): void {
        const target = path.endsWith('/spriteFrame') ? path : `${path}/spriteFrame`;
        this.load(`frame:${target}`, target, SpriteFrame, this.frames, callback);
    }

    // 按图片名加载食材图标：优先约定目录，缺失时回退到图集帧。
    public loadSpriteFrameByName(name: string, callback: ResourceResult<SpriteFrame>): void {
        if (!name) {
            callback(new Error('资源名为空'), null);
            return;
        }
        this.loadSpriteFrame(`${ResourceLoader.ITEM_ICON_DIR}/${name}`, (error, frame) => {
            if (!error && frame) {
                callback(null, frame);
                return;
            }
            this.loadFrameFromAtlas(name, 0, callback);
        });
    }

    // 加载图集资源，供按帧名取图时使用。
    public loadSpriteAtlas(path: string, callback: ResourceResult<SpriteAtlas>): void {
        this.load(`atlas:${path}`, path, SpriteAtlas, this.atlases, callback);
    }

    // 按顾客名加载骨骼数据，路径约定为 spine/customers/<name>/<name>。
    public loadSkeletonData(name: string, callback: ResourceResult<sp.SkeletonData>): void {
        if (!name) {
            callback(new Error('骨骼名为空'), null);
            return;
        }
        const path = `${ResourceLoader.CUSTOMER_SPINE_DIR}/${name}/${name}`;
        this.load(`skeleton:${path}`, path, sp.SkeletonData, this.skeletons, callback);
    }

    // 加载并解析 JSON 配置，返回 asset.json 的内容；同一路径只解析一次。
    public loadJson<T>(path: string, callback: ResourceResult<T>): void {
        const cached = this.jsons.get(path);
        if (cached !== undefined) {
            callback(null, cached as T);
            return;
        }
        this.load(`json:${path}`, path, JsonAsset, this.jsonAssets, (error, asset) => {
            if (error || !asset) {
                callback(error, null);
                return;
            }
            const parsed = this.jsons.get(path);
            if (parsed !== undefined) {
                callback(null, parsed as T);
                return;
            }
            const json = asset.json as T;
            this.jsons.set(path, json);
            callback(null, json);
        });
    }

    // 沿图集列表逐个尝试，命中帧名后立即返回。
    private loadFrameFromAtlas(name: string, index: number, callback: ResourceResult<SpriteFrame>): void {
        if (index >= ResourceLoader.ITEM_ATLAS_PATHS.length) {
            callback(new Error(`未找到图片或图集帧: ${name}`), null);
            return;
        }
        this.loadSpriteAtlas(ResourceLoader.ITEM_ATLAS_PATHS[index], (error, atlas) => {
            const frame = !error && atlas ? atlas.getSpriteFrame(name) : null;
            if (frame) {
                callback(null, frame);
                return;
            }
            this.loadFrameFromAtlas(name, index + 1, callback);
        });
    }

    // 统一的 resources.load 封装：命中缓存直接返回，并发请求合并为一次加载。
    private load<T>(
        key: string, path: string, type: any, cache: Map<string, T>, callback: ResourceResult<T>,
    ): void {
        const cached = cache.get(key);
        if (cached) {
            callback(null, cached);
            return;
        }
        const waiting = this.pending.get(key);
        if (waiting) {
            waiting.push(callback);
            return;
        }
        this.pending.set(key, [callback]);
        resources.load(path, type, (error: Error | null, asset: any) => {
            const listeners = this.pending.get(key) ?? [];
            this.pending.delete(key);
            if (!error && asset) {
                cache.set(key, asset as T);
            }
            for (const listener of listeners) {
                listener(error ?? null, (asset ?? null) as T | null);
            }
        });
    }
}
