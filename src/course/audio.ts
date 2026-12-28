// 预生成香港粤语音频（静态版数据层）。
// 180 条录音预生成：174 条用 Microsoft Edge TTS 香港粤语语音 zh-HK-HiuGaaiNeural
// （语速 -10%，合成文本与卡片汉字逐条一致）；6 条口语/边缘韵母（deu6、lem2、gep6、
// pet6、oet6、a6）香港语音读不出，改用 espeak-ng yue-Latn-jyutping 按粤拼合成，
// 卡片标注音源不同。全部以 base64 数据形式打包在
// assets/audio-data-*.js 分片里，由 index.html 以普通 <script> 加载后
// 挂到 window.__JYUTPING_AUDIO__。播放时解码为 Blob 走 objectURL。
// 这样整个仓库只有文本文件，纯文本推送后 GitHub Pages 开箱就能发音，
// 不依赖设备端 speechSynthesis（无粤语语音包时会回退普通话）。
// 其中 o5（我，香港口语懶音读法）由 ngo5 同一条录音剪掉 ng 声母得到。
// 重新生成见 README「音频数据」与 scripts/generate-audio.py。
export const AUDIO_VERSION = 4;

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
