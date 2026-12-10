import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { getAccess, saveAccess } from './service';
import type { RouteAccess } from './types';

export const accessQueries = {
  all: () => ['access'] as const,
  detail: () =>
    queryOptions({
      queryKey: [...accessQueries.all(), 'detail'] as const,
      queryFn: getAccess
    })
};

export const accessMutations = {
  update: () =>
    mutationOptions({ mutationFn: (routeAccess: RouteAccess) => saveAccess(routeAccess) })
};
