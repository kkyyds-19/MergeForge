// 集中存放本地仓库使用的键名，读写存储时统一从这里取值，避免键名散落在各个脚本。
export const CookMergeStorageKey = {
    // 单局进度存档。
    PROGRESS: 'ProjectAlloy.progress.v1',
    // 音效音量，取值 0~1 的浮点数，未写入时按默认值 1 播放。
    SOUND_VOLUME: 'ProjectAlloy.soundVolume.v1',
};
