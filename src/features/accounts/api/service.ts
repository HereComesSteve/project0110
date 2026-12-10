import { apiClient } from '@/lib/api-client';
import type { AccountCreatePayload, AccountsResponse, AccountUpdatePayload } from './types';

export async function getAccounts(): Promise<AccountsResponse> {
  return apiClient<AccountsResponse>('/accounts');
}

export async function createAccount(payload: AccountCreatePayload) {
  return apiClient('/accounts', { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateAccount(id: string, payload: AccountUpdatePayload) {
  return apiClient(`/accounts/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

export async function deleteAccount(id: string) {
  return apiClient(`/accounts/${id}`, { method: 'DELETE' });
}
