import { isCorporateRole } from '../lib/auth/role';
import { tabAudience, tabsFor, type TabAudience, type TabRoute } from '../lib/navigation/tab-config';
import { useAuthStore } from '../store/auth-store';

/** The signed-in audience and its tab bar, in order. Shared by the native and web tab layouts. */
export function useTabAudience(): { audience: TabAudience; tabs: readonly TabRoute[] } {
  const isGuest = useAuthStore((state) => state.isGuest);
  const userRole = useAuthStore((state) => state.userRole);
  const apiRole = useAuthStore((state) => state.user?.role);
  const isFreelancer = userRole === 'freelancer' || apiRole === 'freelancer';
  const isCorporate = isCorporateRole(userRole, apiRole);
  const audience = tabAudience({ isGuest, isCorporate, isFreelancer });
  return { audience, tabs: tabsFor(audience) };
}
