import NetInfo from '@react-native-community/netinfo';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';

import {
  attachGuestCasesToUser,
  getMe,
  loginWithEmail,
  signUpWithEmail,
  type LoginPayload,
  type SignUpPayload,
} from '../features/auth/auth.api';
import { exchangeOAuthCode, parseOAuthRedirect } from '../lib/auth/oauth';
import { mapApiRoleToUserRole } from '../lib/auth/role';
import { appConfig } from '../lib/config';
import { isAuthRejection, resolveBootstrap } from '../lib/session/bootstrap-session';
import { endSession } from '../lib/session/end-session';
import { getCachedUser, saveCachedUser } from '../lib/storage/cached-user';
import { getAppQueryClient } from '../lib/query/query-client';
import { getAccessToken, saveAccessToken } from '../lib/storage/session-storage';
import { getUserRole, saveUserRole } from '../lib/storage/user-role-storage';
import type { AuthUser } from '../store/auth-store';
import { useAuthStore, type UserRole } from '../store/auth-store';

WebBrowser.maybeCompleteAuthSession();

/**
 * After an offline cold start, verify the token once connectivity returns:
 * refresh the profile, or end the session if the server rejects it.
 */
function scheduleProfileRefresh(token: string) {
  const unsubscribe = NetInfo.addEventListener((state) => {
    if (state.isConnected === false) {
      return;
    }
    unsubscribe();
    void getMe(token)
      .then(async (user) => {
        const current = useAuthStore.getState();
        if (current.accessToken !== token) {
          return;
        }
        await saveCachedUser(user);
        current.setSession({
          accessToken: token,
          user,
          userRole: mapApiRoleToUserRole(user.role) ?? current.userRole,
        });
      })
      .catch(async (error) => {
        if (isAuthRejection(error) && useAuthStore.getState().accessToken === token) {
          await endSession();
        }
      });
  });
}

async function resolveUserRole(user: AuthUser, storedRole: UserRole | null) {
  return mapApiRoleToUserRole(user.role) ?? storedRole;
}

export function useAuth() {
  // Select actions individually — destructuring the whole store re-rendered every caller on any auth change.
  const setSession = useAuthStore((state) => state.setSession);
  const enterGuestMode = useAuthStore((state) => state.enterGuestMode);
  const setBootstrapping = useAuthStore((state) => state.setBootstrapping);

  const applySession = useCallback(
    async (token: string, user: AuthUser) => {
      // Drop any prior user's React Query cache before installing the new session.
      getAppQueryClient().clear();
      await saveAccessToken(token);
      const storedRole = await getUserRole();
      const userRole = await resolveUserRole(user, storedRole);
      if (userRole) {
        await saveUserRole(userRole);
      }
      await saveCachedUser(user);
      setSession({ accessToken: token, user, userRole });
    },
    [setSession],
  );

  const loginMutation = useMutation({
    mutationFn: (payload: LoginPayload) => loginWithEmail(payload),
    onSuccess: async ({ token, user }) => {
      await applySession(token, user);
    },
  });

  const signUpMutation = useMutation({
    mutationFn: async (payload: SignUpPayload) => {
      const result = await signUpWithEmail(payload);
      if (payload.accountType !== 'freelancer') {
        try {
          await attachGuestCasesToUser(payload.email, result.user.id);
        } catch {
          // Keep registration successful even if optional guest-link endpoint is unavailable.
        }
      }
      return result;
    },
    onSuccess: async ({ token, user }) => {
      await applySession(token, user);
    },
  });

  const loginWithProvider = useCallback(
    async (provider: 'google' | 'facebook' | 'line') => {
      const redirectUri = AuthSession.makeRedirectUri({ scheme: 'siamez' });
      const url = `${appConfig.webBaseUrl}/auth/${provider}?redirect_uri=${encodeURIComponent(redirectUri)}`;
      const result = await WebBrowser.openAuthSessionAsync(url, redirectUri);

      if (result.type !== 'success' || !result.url) {
        return;
      }

      const { code, accessToken } = parseOAuthRedirect(result.url);
      if (code) {
        try {
          const exchanged = await exchangeOAuthCode(code, redirectUri);
          await applySession(exchanged.token, exchanged.user);
          return;
        } catch {
          // Fall through to a one-time token in the hash/query if the backend still returns one.
        }
      }
      if (accessToken) {
        const user = await getMe(accessToken);
        await applySession(accessToken, user);
      }
    },
    [applySession],
  );

  const bootstrapSession = useCallback(async () => {
    try {
      const outcome = await resolveBootstrap({
        getToken: getAccessToken,
        getMe: (token) => getMe(token),
        getCachedUser,
      });
      if (outcome.kind === 'verified') {
        await applySession(outcome.token, outcome.user);
      } else if (outcome.kind === 'rejected') {
        await endSession();
      } else if (outcome.kind === 'unverified') {
        const storedRole = await getUserRole();
        setSession({
          accessToken: outcome.token,
          user: outcome.user,
          userRole: mapApiRoleToUserRole(outcome.user.role) ?? storedRole,
        });
        scheduleProfileRefresh(outcome.token);
      }
    } catch {
      // Storage failure — fall through to the login screen without wiping anything.
    } finally {
      setBootstrapping(false);
    }
  }, [applySession, setBootstrapping, setSession]);

  const logout = useCallback(async () => {
    await endSession();
  }, []);

  const continueAsGuest = useCallback(async () => {
    // Ensure no prior SecureStore JWT / cached PII remains when choosing guest.
    await endSession();
    enterGuestMode();
  }, [enterGuestMode]);

  return {
    loginMutation,
    signUpMutation,
    loginWithProvider,
    bootstrapSession,
    logout,
    continueAsGuest,
  };
}
