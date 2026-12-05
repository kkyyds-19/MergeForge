import { sys } from 'cc';

// 统一封装本地仓库读写；键不存在或内容不可用时返回默认值，引擎异常交给调用方处理。
export class CookMergeLocalStorage {
    // 读取整数，键不存在或内容不是安全整数时返回默认值。
    public getInt(key: string, defaultValue = 0): number {
        const contents = sys.localStorage.getItem(key);
        if (contents === null || contents === '') {
            return defaultValue;
        }
        const value = Number(contents);
        return Number.isSafeInteger(value) ? value : defaultValue;
    }

    // 写入整数，非整数跳过写入，避免读到与写入语义不一致的值。
    public setInt(key: string, value: number): void {
        if (!Number.isSafeInteger(value)) {
            return;
        }
        sys.localStorage.setItem(key, String(value));
    }

    // 读取浮点数，键不存在或内容不是有限数值时返回默认值。
    public getNumber(key: string, defaultValue = 0): number {
        const contents = sys.localStorage.getItem(key);
        if (contents === null || contents === '') {
            return defaultValue;
        }
        const value = Number(contents);
        return Number.isFinite(value) ? value : defaultValue;
    }

    // 写入浮点数，非有限数值跳过写入，避免读到无效音量。
    public setNumber(key: string, value: number): void {
        if (!Number.isFinite(value)) {
            return;
        }
        sys.localStorage.setItem(key, String(value));
    }

    // 读取字符串，键不存在时返回默认值。
    public getString(key: string, defaultValue = ''): string {
        const contents = sys.localStorage.getItem(key);
        return contents === null ? defaultValue : contents;
    }

    // 写入字符串。
    public setString(key: string, value: string): void {
        sys.localStorage.setItem(key, value);
    }

    // 读取数组，键不存在或内容不是数组时返回空数组。
    public getArray<T>(key: string): T[] {
        const contents = sys.localStorage.getItem(key);
        if (!contents) {
            return [];
        }
        const value: unknown = JSON.parse(contents);
        return Array.isArray(value) ? value as T[] : [];
    }

    // 用 JSON 写入数组。
    public setArray(key: string, value: readonly unknown[]): void {
        sys.localStorage.setItem(key, JSON.stringify(value));
    }
}
