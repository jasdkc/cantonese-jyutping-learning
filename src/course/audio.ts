// 预生成香港粤语音频（静态版数据层）。
// 共 252 条：
// - 日常例字、词、歌词句用 Microsoft Edge TTS 香港粤语语音 zh-HK-HiuGaaiNeural
//   （语速 -10%，合成文本与卡片汉字逐条一致）；
// - 56 条韵母单独音（final-<韵母>）与 deu6 掉 / lem2 舔 / gep6 夾 / sik3 錫
//   采用《粵音資料集叢》（jyutnet/jyutnet-cantonese-syllables，CC BY 4.0）
//   土生香港真人原生零声母/音节录音（非整字硬切）；
// - 3 条 2018 新增/极罕见边缘韵母（a/et/oet 及其例字 a6/pet6/oet6）由同源真人
//   发音人 kt 的原生音段可复现拼接（卡片标注「真人音段拼接」）；
// - 懶音派生 o5/aa4/au4 由标准音切掉 ng 声母派生、m5 由 m4 变调派生。
// 全部以 base64 数据形式打包在 assets/audio-data-*.js 分片里，由 index.html
// 以 defer <script> 非阻塞加载后挂到 window.__JYUTPING_AUDIO__，播放时解码为
// Blob 走 objectURL。这样整个仓库只有文本文件，推送后 GitHub Pages 与本地双击
// index.html 开箱就能发音，不依赖设备端 speechSynthesis。
// 重新生成见 README「音频数据」与 scripts/generate-audio.py。
export const AUDIO_VERSION = 6;

declare global {
  interface Window {
    __JYUTPING_AUDIO__?: Record<string, string>;
  }
}

export function hasAudio(itemId: string): boolean {
  return typeof window.__JYUTPING_AUDIO__?.[itemId] === "string";
}

/** 把一条录音的 base64 数据解码成 mp3 Blob；数据缺失/损坏返回 null */
export function decodeAudio(itemId: string): Blob | null {
  const base64 = window.__JYUTPING_AUDIO__?.[itemId];
  if (!base64) return null;
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: "audio/mpeg" });
  } catch {
    return null;
  }
}
