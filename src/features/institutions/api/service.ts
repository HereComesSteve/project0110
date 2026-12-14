import { apiClient } from '@/lib/api-client';
import type { Institution, InstitutionPayload, InstitutionsResponse } from './types';

export async function getInstitutions(): Promise<InstitutionsResponse> {
  return apiClient<InstitutionsResponse>('/institutions');
}

export async function createInstitution(payload: InstitutionPayload) {
  return apiClient<{ institution: Institution }>('/institutions', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function updateInstitution(id: string, payload: InstitutionPayload) {
  return apiClient<{ institution: Institution }>(`/institutions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export async function deleteInstitution(id: string) {
  return apiClient<{ ok: true }>(`/institutions/${id}`, { method: 'DELETE' });
}
