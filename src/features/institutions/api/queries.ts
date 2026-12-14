import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createInstitution,
  deleteInstitution,
  getInstitutions,
  updateInstitution
} from './service';
import type { InstitutionPayload } from './types';

export type { Institution, InstitutionPayload } from './types';

export const institutionQueries = {
  all: () => ['institutions'] as const,
  list: () =>
    queryOptions({
      queryKey: [...institutionQueries.all(), 'list'] as const,
      queryFn: getInstitutions
    })
};

export const institutionMutations = {
  create: () =>
    mutationOptions({ mutationFn: (payload: InstitutionPayload) => createInstitution(payload) }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, payload }: { id: string; payload: InstitutionPayload }) =>
        updateInstitution(id, payload)
    }),
  remove: () => mutationOptions({ mutationFn: (id: string) => deleteInstitution(id) })
};
