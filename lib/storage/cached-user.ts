import * as SecureStore from 'expo-secure-store';

import type { AuthUser } from '../../store/auth-store';

/**
 * Last known profile for the signed-in user, kept beside the JWT in SecureStore
 * so a cold start without network can restore the session instead of logging
 * the user out. Contains only what /api/auth/me returned (id, email, name, phone, role).
 */
const CACHED_USER_KEY = 'siamez_cached_user';

export async function saveCachedUser(user: AuthUser) {
  try {
    const { id, email, name, phone, role } = user;
    await SecureStore.setItemAsync(CACHED_USER_KEY, JSON.stringify({ id, email, name, phone, role }));
  } catch {
    // No SecureStore on web — offline restore simply isn't available there.
  }
}

export async function getCachedUser(): Promise<AuthUser | null> {
  try {
    const raw = await SecureStore.getItemAsync(CACHED_USER_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (typeof parsed.id !== 'string' || typeof parsed.email !== 'string') {
      return null;
    }
    return parsed as AuthUser;
  } catch {
    return null;
  }
}

export async function clearCachedUser() {
  try {
    await SecureStore.deleteItemAsync(CACHED_USER_KEY);
  } catch {
    // best-effort
  }
}
