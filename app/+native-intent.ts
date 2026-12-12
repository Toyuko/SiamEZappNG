import { isCorporateRole } from '../lib/auth/role';
import { resolveOffBarLink } from '../lib/navigation/link-redirect';
import { useAuthStore } from '../store/auth-store';

/** Rewrites incoming deep links before Expo Router resolves them (native only). */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    const { accessToken, isGuest, userRole, user } = useAuthStore.getState();
    const redirect = resolveOffBarLink(path, {
      accessToken,
      isGuest,
      userRole,
      isFreelancer: userRole === 'freelancer' || user?.role === 'freelancer',
      isCorporate: isCorporateRole(userRole, user?.role),
    });
    return redirect ?? path;
  } catch {
    // Throwing here can crash the app on launch; open the link unchanged instead.
    return path;
  }
}
