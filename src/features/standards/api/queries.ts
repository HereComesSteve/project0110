import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { clearAiConfig, getAiConfigStatus, saveAiConfig } from './service';
import type { AiConfigPayload } from './types';

export const aiConfigQueries = {
  all: () => ['ai-config'] as const,
  status: () =>
    queryOptions({
      queryKey: [...aiConfigQueries.all(), 'status'] as const,
      queryFn: getAiConfigStatus
    })
};

export const aiConfigMutations = {
  save: () => mutationOptions({ mutationFn: (payload: AiConfigPayload) => saveAiConfig(payload) }),
  clear: () => mutationOptions({ mutationFn: clearAiConfig })
};
