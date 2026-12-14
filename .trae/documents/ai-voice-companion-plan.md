# AI 问答接入角色语音陪伴（天童爱丽丝）实施计划

## Summary

在 AI 问答页右侧放一个天童爱丽丝的立绘，她会**用自己的口吻复述结论**（不是朗读 AI 回答原文），通过 GPT-SoVITS 合成语音播放。每次回答完成后自动说话，点击立绘可重播当前台词。角色台词由 LLM 基于 `InterpretResult` 二次生成，台词生成或语音服务失败时只显示文字，不影响问答主流程。

## Current State Analysis

- `src/features/standards/ai-query-panel.tsx`
  - `send()` 调用 `POST /api/interpret`，拿到 `InterpretResult` 后写入 `turns`。
  - 渲染结构：`.chat-frame` → `.chat-frame-header` / `.chat-frame-body` / `.chat-frame-footer`，已按视口固定高度，消息区内部滚动。
  - 目前没有任何音频、角色、TTS 相关代码。
- `src/app/api/interpret/route.ts`
  - 服务端持有 `DEEPSEEK_API_KEY` 兜底，按 `provider/apiKey/model` 调 LLM，返回 `InterpretResult`。
  - 有 12s 超时和本地规则兜底（`ruleInterpret`）。
- `src/features/standards/interpret.ts`
  - `InterpretResult` 字段：`combo / stage / needClarify / clarifyQuestion / summary / answer / nextStep / pitfalls / citations / source`。
  - `summary` 是"一句复述听懂的料子与环节"，`answer` 是 2-4 句结论，`nextStep` 是下一步，`pitfalls` 是踩坑提示——这些正好是角色台词生成的输入。
- `src/features/standards/ai-config-store.ts`
  - Zustand + `sessionStorage`，`hydrate/save/clear` 三件套，key `fiberboard:ai-config`。语音配置可以照抄这个模式。
- `src/features/standards/ai-settings-section.tsx`
  - 有 `variant: 'default' | 'shittim'` 两套渲染，shittim 用 `StgCard`。语音配置卡片加到同一个 section 里最省事。
- `public/ui/shittim/`
  - 只有 UI 贴图和 `portrait-frame.png`，**没有角色立绘**。立绘由用户提供。
- 项目无音频播放、无 TTS 代理、无角色卡相关依赖。

## Proposed Changes

### 1. 角色卡与类型

**新增 `src/features/standards/character/types.ts`**

```ts
export type CharacterId = 'aris';

export interface CharacterProfile {
  id: CharacterId;
  name: string;          // 天童爱丽丝
  shortName: string;     // 爱丽丝
  portrait: string;      // /ui/shittim/aris.png
  /** 生成台词的 system prompt，包含性格、称呼、句长、禁用词 */
  personaPrompt: string;
  /** GPT-SoVITS 参考音频（服务端默认，可被前端配置覆盖） */
  refAudioPath: string;
  promptText: string;
  promptLang: 'zh' | 'en' | 'ja';
  textLang: 'zh' | 'en' | 'ja';
}
```

**新增 `src/features/standards/character/aris.ts`**

爱丽丝角色卡，personaPrompt 要点（这是整个功能的核心，写死在这里）：

```
你是天童爱丽丝，千年科学学园一年级，游戏开发部成员。
你正在老师（用户）身边，帮他看纤维检测的问题。
说话方式：
- 称呼用户为「老师」
- 认真、直率，喜欢用游戏和机械的比喻，但不要每句都用
- 句子短，像真人随口说话，不像说明书
- 先给最关键的一条结论，再补一句下一步或提醒一个坑
- 1-2 句，20-60 字
禁止：
- 不要朗读或复述系统给的回答原文
- 不要出现标准号、方法全称、目录式罗列
- 不要用「根据您的问题」这类客服腔
只输出台词本身，不要引号、不要解释。
```

同时提供 `openingLine`（首次进入页面的招呼）和 `idleLine`（点击立绘但还没有回答时的台词）。

### 2. 台词生成接口

**新增 `src/app/api/character/line/route.ts`**

- `POST`，body：`{ characterId, result: InterpretResult, history?: {role,content}[] }`。
- 服务端复用 `interpret/route.ts` 的密钥解析逻辑（抽一个 `resolveProviderKey(body)` 到 `src/features/standards/ai-providers.ts` 或 route 内复制，倾向抽公共函数）。
- 调 LLM，`temperature: 0.7`（要有个性，不能像解释接口一样 0），`max_tokens: 120`。
- 用户消息只给摘要，不灌全文：
  ```
  问题：{question}
  已知结论：{result.answer}
  下一步：{result.nextStep ?? '无'}
  坑：{result.pitfalls.join('；') || '无'}
  ```
- 返回 `{ line: string }`，长度裁到 80 字以内；失败返回 `{ line: fallback }`，`fallback` 用规则模板（例如 `老师，「${combo}」这一步先用${方法}，别忘了${pitfall}`）。
- 语音服务不可用与台词生成解耦：**台词生成不依赖 TTS**，即使 TTS 挂了也能显示文字。

### 3. GPT-SoVITS 代理

**新增 `src/app/api/voice/tts/route.ts`**

- `POST`，body：`{ text, characterId?, baseUrl?, refAudioPath?, promptText?, promptLang?, textLang? }`。
- 服务端向 `${baseUrl}/tts` 发请求（默认 `process.env.GPT_SOVITS_URL ?? 'http://127.0.0.1:9880'`）：
  ```json
  {
    "text": "…",
    "text_lang": "zh",
    "ref_audio_path": "…",
    "prompt_text": "…",
    "prompt_lang": "zh",
    "text_split_method": "cut5",
    "media_type": "wav",
    "streaming_mode": false
  }
  ```
- 把音频字节原样返回，`Content-Type: audio/wav`，加 `Cache-Control: no-store`。
- 校验：`text` 1-200 字，`baseUrl` 只允许 `http://`/`https://`，超时 20s。
- 失败返回 `{ error }`，前端静默降级。

### 4. 语音配置存储

**新增 `src/features/standards/voice-config-store.ts`**

仿 `ai-config-store.ts`，key `fiberboard:voice-config`，字段：

```ts
interface VoiceConfig {
  enabled: boolean;        // 角色陪伴总开关
  autoSpeak: boolean;      // 回答后自动说话，默认 true
  baseUrl: string;         // 默认 http://127.0.0.1:9880
  refAudioPath: string;    // 默认取 aris.ts 的值
  promptText: string;
  volume: number;          // 0-1，默认 1
}
```

### 5. 设置页入口

**修改 `src/features/standards/ai-settings-section.tsx`**

- 在 AI 配置卡片之后追加「角色语音」卡片（shittim 用 `StgCard`，default 用现有表单风格）：
  - 开关：启用角色陪伴
  - 开关：回答后自动说话
  - 输入：GPT-SoVITS 地址
  - 输入：参考音频路径、参考文本
  - 保存按钮，写 `voice-config-store`
- 不新增设置 tab，避免改动 `settings-dialog-shittim.tsx` 的 tab 结构。

### 6. 爱丽丝立绘组件

**新增 `src/features/standards/character/companion.tsx`**

- 结构：
  ```
  <aside class="companion">
    <div class="companion-bubble" data-visible>台词文字（打字机效果）</div>
    <button class="companion-portrait" aria-label="和爱丽丝说话">
      <img src="/ui/shittim/aris.png" />
    </button>
  </aside>
  ```
- 行为：
  - `line` 变化时：气泡淡入 + 逐字显示（复用现有 `chat-typing` 的节奏，约 28ms/字）。
  - `speak()`：`fetch('/api/voice/tts')` 拿 Blob → `URL.createObjectURL` → `new Audio(url).play()`。
  - 播放期间立绘加 `.is-speaking`（轻微上下浮动 + 声波小图标），结束后移除。
  - 点击立绘：有当前台词就重播；没有就播 `openingLine`（并为它合成语音）。
  - `autoSpeak=false` 时只显示文字，不自动播。
  - TTS 失败：气泡下方显示一个很小的「语音不可用」，不打断。
  - 同一句台词缓存到内存 `Map<text, blobUrl>`，重复点击不重复合成。
- 定位：桌面端固定在内容区右下角（`position: fixed; right: 32px; bottom: 96px`，避免压住输入框），宽度 `clamp(180px, 22vw, 300px)`；`max-width: 900px` 以下隐藏立绘只保留气泡文字。

### 7. 接入 AI 问答面板

**修改 `src/features/standards/ai-query-panel.tsx`**

- 在 `send()` 成功拿到 `result` 后（`setTurns` 之后）触发：
  1. `fetch('/api/character/line')` 生成台词；
  2. 把台词传给 `<Companion line={...} />`；
  3. 若 `autoSpeak` 且 `enabled`，组件内自动 `speak()`。
- 只在 `result.needClarify === false` 时生成台词；追问场景直接用规则短句（"老师，你指的是哪种料子呀？"）。
- 把 `<Companion />` 挂在 `.chat-frame-wrap` 外层的页面容器里（`standards/ai-query` 页面或 panel 根部），保证 `fixed` 定位不被 `overflow: hidden` 裁掉。
- 不改变现有 `Answer` 渲染和任何问答逻辑。

### 8. 立绘素材

**新增 `public/ui/shittim/aris.png`**

- 用户提供透明背景 PNG，建议 ≥ 800×1200，脚部裁到膝上/半身，避免底部空白过多。
- 没有图片时组件用 `portrait-frame.png` + 「爱丽丝」文字占位（不阻塞开发）。

### 9. 样式

**修改 `src/styles/globals.css`（或新增 `src/styles/companion.css` 并在 `globals.css` 引入）**

- `.companion`：固定定位、z-index 低于设置弹窗、`pointer-events: none` 外层，内部按钮 `pointer-events: auto`。
- `.companion-bubble`：白色圆角卡 + 青蓝描边（与 `.example-chip` 同一套色），带指向立绘的小三角；`max-width: 260px`。
- `.companion-portrait`：透明按钮，`filter: drop-shadow(0 12px 24px rgb(45 76 114 / 0.18))`。
- `.companion-portrait.is-speaking`：`animation: companion-breathe 2.4s ease-in-out infinite`（轻微缩放 + 位移）。
- `prefers-reduced-motion` 下关闭动画。

### 10. 环境变量

`.env.local` 增加（可选，服务端默认值）：
```
GPT_SOVITS_URL=http://127.0.0.1:9880
GPT_SOVITS_REF_AUDIO=path/to/aris_ref.wav
GPT_SOVITS_PROMPT_TEXT=参考音频对应文本
```

## Assumptions & Decisions

1. **语音引擎只接 GPT-SoVITS**，不做 RVC 适配层（用户已确认）。
2. **台词与回答解耦**：台词由独立接口生成，回答先展示，台词 1-2 秒后到；TTS 再异步。任何一环失败都不影响问答。
3. **不复述原文**：`personaPrompt` 明确禁止朗读 `answer`，只允许提炼结论 + 下一步/坑。
4. **角色专属语音暂不做**：点击立绘只播当前台词或开场白，不做多套专属语音。
5. **立绘用户提供**：路径固定 `public/ui/shittim/aris.png`，没有时降级占位。
6. **不新增设置 tab**，语音配置并入现有 AI 问答设置页。
7. **音频不走流式**：先非流式 `wav`，保证实现简单、可缓存；后续要低延迟再切 `streaming_mode`。
8. **不做多角色切换 UI**：类型上预留 `CharacterId`，目前只有 `aris`。

## Verification

1. `bun run typecheck`、`bun run lint` 均 0 error。
2. 启动本地 GPT-SoVITS（`api_v2.py`），在设置里填地址和参考音频，保存。
3. 打开 `/dashboard/ai-query`，问「涤棉混纺的含量怎么测」：
   - 回答卡片正常出现；
   - 1-2 秒后爱丽丝气泡出现台词，且**台词不是回答原文**；
   - 自动播放语音，立绘有说话动效；
   - 点击立绘可重播。
4. 关闭 GPT-SoVITS 服务再问一次：台词文字仍然出现，只有「语音不可用」提示，问答不受影响。
5. 关闭「回答后自动说话」：只显示气泡文字，不播放。
6. 窄屏（<900px）：立绘隐藏，气泡文字仍可见。
7. 截图核对：桌面端立绘不遮挡输入框和「接着问」，z-index 低于设置弹窗。
