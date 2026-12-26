import { ApiError } from '../api';

export function isValidEmail(value: string) {
  const trimmed = value.trim();
  return trimmed.includes('@') && trimmed.includes('.') && !trimmed.startsWith('@');
}

export function resolveAuthErrorMessage(error: unknown, fallback: string, networkError: string) {
  if (error instanceof ApiError) {
    if (error.status === 0 || /network|fetch|timeout|offline/i.test(error.message)) {
      return networkError;
    }
    return error.message || fallback;
  }
  if (error instanceof Error) {
    if (/network|fetch|timeout|offline/i.test(error.message)) {
      return networkError;
    }
    return error.message || fallback;
  }
  return fallback;
}
