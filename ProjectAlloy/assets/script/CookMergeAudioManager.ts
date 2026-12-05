import { AudioClip, AudioSource } from 'cc';

import { CookMergeLocalStorage } from './CookMergeLocalStorage';
import { CookMergeStorageKey } from './Define/CookMergeStorageKey';

// 音效音量的默认值：仓库键未写入时按满音量播放，之后以玩家保存的音量为准。
const DEFAULT_SOUND_VOLUME = 1;

// 音效音量上限，超出范围的值在写入前夹紧，避免 AudioSource 收到非法音量。
const MAX_SOUND_VOLUME = 1;

// 音效音量下限，0 表示静音，仍然保留完整的播放调用链。
const MIN_SOUND_VOLUME = 0;

// 管理音效播放与音量存档：音量持久化到仓库键，播放前校验解锁与静音状态。
export class CookMergeAudioManager {
    private readonly storageData: CookMergeLocalStorage;
    private source: AudioSource | null = null;
    private unlocked = false;
    private muted = false;
    private soundVolume = DEFAULT_SOUND_VOLUME;

    // 构造时读取仓库中保存的音量；仓库实例由 MergeGameStage 创建后传入，异常时退回默认值。
    public constructor(storageData: CookMergeLocalStorage) {
        this.storageData = storageData;
        this.soundVolume = this.readStoredVolume();
    }

    // 当前音效音量，取值 0~1，供界面显示或外部读取。
    public get volume(): number {
        return this.soundVolume;
    }

    // 当前是否处于静音状态。
    public get isMuted(): boolean {
        return this.muted;
    }

    // 调整音效音量：夹紧到合法区间后立即生效，并写入仓库键。
    public setVolume(value: number): void {
        if (!Number.isFinite(value)) {
            return;
        }
        const clamped = Math.min(MAX_SOUND_VOLUME, Math.max(MIN_SOUND_VOLUME, value));
        this.soundVolume = clamped;
        try {
            this.storageData.setNumber(CookMergeStorageKey.SOUND_VOLUME, clamped);
        } catch (error) {
            // 浏览器限制存储时保留本次会话音量，不打断试玩。
            console.warn('[CookMergeAudioManager] 音效音量保存失败', error);
        }
    }

    // 绑定实际播放音效的音频源，由调用方在初始化时提供。
    public attach(source: AudioSource | null): void {
        this.source = source;
    }

    // 首次有效点击或触摸后解锁音效，平台禁止自动播放期间不发起播放请求。
    public unlock(): void {
        this.unlocked = true;
    }

    // 设置静音开关，静音时不再发起新的音效播放请求。
    public setMuted(muted: boolean): void {
        this.muted = muted;
    }

    // 已解锁、未静音且音频源与音效都就绪时播放一次音效。
    public playEffect(clip: AudioClip | null): void {
        const source = this.source;
        if (!this.unlocked || this.muted || !clip || !source) {
            return;
        }
        source.playOneShot(clip, this.soundVolume);
    }

    // 从仓库键读取音量，缺失、越界或读取异常时回到默认值。
    private readStoredVolume(): number {
        try {
            const stored = this.storageData.getNumber(CookMergeStorageKey.SOUND_VOLUME, DEFAULT_SOUND_VOLUME);
            if (!Number.isFinite(stored)) {
                return DEFAULT_SOUND_VOLUME;
            }
            return Math.min(MAX_SOUND_VOLUME, Math.max(MIN_SOUND_VOLUME, stored));
        } catch (error) {
            console.warn('[CookMergeAudioManager] 音效音量读取失败', error);
            return DEFAULT_SOUND_VOLUME;
        }
    }
}
