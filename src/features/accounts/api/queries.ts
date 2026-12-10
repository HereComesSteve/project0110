import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { createAccount, deleteAccount, getAccounts, updateAccount } from './service';
import type { AccountCreatePayload, AccountUpdatePayload } from './types';

export type { Account } from './types';

export const accountQueries = {
  all: () => ['accounts'] as const,
  list: () =>
    queryOptions({
      queryKey: [...accountQueries.all(), 'list'] as const,
      queryFn: getAccounts
    })
};

export const accountMutations = {
  create: () =>
    mutationOptions({ mutationFn: (payload: AccountCreatePayload) => createAccount(payload) }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, payload }: { id: string; payload: AccountUpdatePayload }) =>
        updateAccount(id, payload)
    }),
  remove: () => mutationOptions({ mutationFn: (id: string) => deleteAccount(id) })
};
