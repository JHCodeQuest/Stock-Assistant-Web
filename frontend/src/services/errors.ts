import type { ApiErrorResponse } from '../types';

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (error as { response?: { data?: ApiErrorResponse } }).response;
    if (response?.data?.error && typeof response.data.error === 'string') {
      return response.data.error;
    }
  }
  return fallback;
}
