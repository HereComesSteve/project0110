export type CharacterId = 'aris';

/** 立绘表情，对应 /ui/shittim/aris/{mood}.webp */
export type CharacterMood =
  | 'calm'
  | 'think'
  | 'happy'
  | 'smile'
  | 'awkward'
  | 'serious'
  | 'surprised';

export interface CharacterProfile {
  id: CharacterId;
  /** 全名，用于无障碍标签 */
  name: string;
  /** 短名，气泡里自称 */
  shortName: string;
  /** 立绘目录，不含文件名与扩展名 */
  portraitDir: string;
  /** 生成台词的 system prompt */
  personaPrompt: string;
  /** 首次进入页面的招呼 */
  openingLine: string;
  /** 没听清料子时的台词 */
  clarifyLine: string;
  /** 出错时的台词 */
  errorLine: string;
  /** 进入 AI 问答页时随机播放的游戏原声，text 是对应中文 */
  entranceLines: { audio: string; text: string }[];
}
