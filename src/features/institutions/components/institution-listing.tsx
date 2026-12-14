import { HydrationBoundary, dehydrate, noop } from '@tanstack/react-query';

import { getQueryClient } from '@/lib/query-client';
import { getInstitutions } from '../api/data';
import { institutionQueries } from '../api/queries';
import { InstitutionsTable } from './institutions-table';

interface InstitutionListingProps {
  canEdit: boolean;
}

export default function InstitutionListing({ canEdit }: InstitutionListingProps) {
  const queryClient = getQueryClient();

  // Same query key as the browser, but read from the server data layer directly.
  void queryClient
    .query({ ...institutionQueries.list(), queryFn: () => getInstitutions() })
    .catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <InstitutionsTable canEdit={canEdit} />
    </HydrationBoundary>
  );
}
