/**
 * 通用主题（非基沃托斯）下的语音提示风格。
 * 直接走 edge-tts 原声，不做 RVC 变声，也没有角色专属原声。
 */
export type VoiceStyle = 'assistant' | 'senior';

export const DEFAULT_VOICE_STYLE: VoiceStyle = 'assistant';

export interface VoiceStyleMeta {
  /** 设置页选项名 */
  label: string;
  /** 气泡里的署名 */
  name: string;
  /** edge-tts 发音人 */
  edgeVoice: string;
  /** 首次点击语音球的招呼 */
  openingLine: string;
  /** 没听清料子时的台词 */
  clarifyLine: string;
  /** 出错时的台词 */
  errorLine: string;
}

export const VOICE_STYLE_META: Record<VoiceStyle, VoiceStyleMeta> = {
  assistant: {
    label: '实验室助手',
    name: '实验室助手',
    edgeVoice: 'zh-CN-XiaoyiNeural',
    openingLine: '有想查的料子吗？直接问我就好。',
    clarifyLine: '没太听清，你指的是哪种料子？',
    errorLine: '这边好像卡住了，要不要再试一次？'
  },
  senior: {
    label: '实验室师兄',
    name: '实验室师兄',
    edgeVoice: 'zh-CN-YunxiNeural',
    openingLine: '有料子拿不准？问师兄就行。',
    clarifyLine: '你说的料子我没听明白，再说具体点？',
    errorLine: '刚才没接上，再问一遍试试。'
  }
};

export function isVoiceStyle(value: unknown): value is VoiceStyle {
  return value === 'assistant' || value === 'senior';
}
