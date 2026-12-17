import type { AiProviderId } from '../ai-providers';

/** 服务端持久化的统一 AI 配置（data/ai-config.json）。 */
export type StoredAiConfig = {
  provider: AiProviderId;
  model: string;
  apiKey: string;
  fishKey: string;
  updatedAt: string;
};

/** 下发给浏览器的脱敏状态：永不含明文密钥。 */
export type AiConfigStatus = {
  /** 模型是否可用（服务商有效且有 API Key 和模型名）。 */
  configured: boolean;
  provider: AiProviderId | null;
  model: string;
  voiceKeyConfigured: boolean;
  /** 仅超级管理员可见的密钥掩码提示。 */
  apiKeyHint?: string;
  fishKeyHint?: string;
};

/** PUT /api/ai-config 的请求体；apiKey / fishKey 留空表示保留已保存值。 */
export type AiConfigPayload = {
  provider: AiProviderId;
  model: string;
  apiKey?: string;
  fishKey?: string;
};

export type AiConfigSaveResult = { ok: true } | { ok: false; error: string };
