import { apiClient } from '@/lib/api-client';
import type { AiConfigPayload, AiConfigStatus } from './types';

export async function getAiConfigStatus(): Promise<AiConfigStatus> {
  return apiClient<AiConfigStatus>('/ai-config');
}

export async function saveAiConfig(payload: AiConfigPayload): Promise<AiConfigStatus> {
  return apiClient<AiConfigStatus>('/ai-config', {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export async function clearAiConfig(): Promise<AiConfigStatus> {
  return apiClient<AiConfigStatus>('/ai-config', { method: 'DELETE' });
}
