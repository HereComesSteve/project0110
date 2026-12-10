// ============================================================
// Accounts Data: server-side access to the account store
// ============================================================
// Route handlers and the dashboard page call these; only this file knows
// the accounts live in src/lib/auth/store.ts (data/auth.json).
// ============================================================

import 'server-only';
import {
  createAccount,
  deleteAccount,
  listAccounts,
  updateAccount,
  type MutationResult
} from '@/lib/auth/store';
import type {
  Account,
  AccountCreatePayload,
  AccountsResponse,
  AccountUpdatePayload
} from './types';

export async function getAccounts(): Promise<AccountsResponse> {
  return { accounts: (await listAccounts()) as Account[] };
}

export async function createUser(payload: AccountCreatePayload): Promise<MutationResult> {
  return createAccount(payload);
}

export async function updateUser(
  id: string,
  payload: AccountUpdatePayload
): Promise<MutationResult> {
  return updateAccount(id, payload);
}

export async function deleteUser(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  return deleteAccount(id);
}
