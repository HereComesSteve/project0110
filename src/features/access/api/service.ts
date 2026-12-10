import { apiClient } from '@/lib/api-client';
import type { AccessResponse, RouteAccess } from './types';

export async function getAccess(): Promise<AccessResponse> {
  return apiClient<AccessResponse>('/access');
}

export async function saveAccess(routeAccess: RouteAccess): Promise<AccessResponse> {
  return apiClient<AccessResponse>('/access', {
    method: 'PUT',
    body: JSON.stringify({ routeAccess })
  });
}
