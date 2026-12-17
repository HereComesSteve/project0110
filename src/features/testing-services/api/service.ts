import { apiClient } from '@/lib/api-client';
import type { OnboardingPayload } from '@/features/testing-services/schemas/onboarding';
import type { OnboardingApplication } from './data';

export function submitApplication(payload: OnboardingPayload) {
  return apiClient<{ application: OnboardingApplication }>('/onboarding', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function listApplications() {
  return apiClient<{ applications: OnboardingApplication[] }>('/onboarding');
}

export function reviewApplication(id: string, decision: '通过' | '驳回', reviewNote: string) {
  return apiClient<{ application: OnboardingApplication }>(`/onboarding/${id}/review`, {
    method: 'POST',
    body: JSON.stringify({ decision, reviewNote })
  });
}
