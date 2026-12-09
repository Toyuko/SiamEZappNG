/**
 * Pure route-guard decision for the root navigator (`app/_layout.tsx`).
 *
 * Kept free of React / expo-router so it can be unit-tested. The caller applies the
 * result with `router.replace`, deferred one frame — see the comment in `app/_layout.tsx`.
 */

export type RouteGuardInput = {
  /** `useSegments()` output, e.g. `['(tabs)', 'cases']`. */
  segments: readonly string[];
  accessToken: string | null | undefined;
  isGuest: boolean;
  userRole: string | null | undefined;
  isFreelancer: boolean;
  isCorporate: boolean;
  softLaunch: {
    enabled: boolean;
    showFreelancers: boolean;
    showSmartMatch: boolean;
  };
  /** Top-level / tab routes hidden during soft launch. */
  deferredRoutes: ReadonlySet<string>;
};

/** Routes a guest may not open; they are sent to login. */
const SENSITIVE_TOP_LEVEL = new Set(['cases', 'client', 'documents', 'dashboard', 'payments', 'freelancer']);

const SENSITIVE_TABS = new Set([
  'dashboard',
  'cases',
  'documents',
  'goals',
  'life-events',
  'saved',
  'workflows',
  'seller',
  'profile',
  'freelancer',
]);

const CORPORATE_TABS = new Set(['corporate', 'corporate-jobs', 'corporate-ads', 'corporate-profile']);

/** Returns the href to redirect to, or `null` to stay on the current route. */
export function resolveRouteRedirect(input: RouteGuardInput): string | null {
  const { segments, accessToken, isGuest, userRole, isFreelancer, isCorporate, softLaunch, deferredRoutes } =
    input;
  const [topLevel = '', tabRoute = ''] = segments;
  const inTabs = topLevel === '(tabs)';
  const inAuthGroup = topLevel === '(auth)';
  // Matches the second segment under any top-level route, as the original inline guard did.
  const isCorporateTab = CORPORATE_TABS.has(tabRoute);
  const isSensitiveRoute =
    SENSITIVE_TOP_LEVEL.has(topLevel) || (inTabs && (SENSITIVE_TABS.has(tabRoute) || isCorporateTab));
  const isAuthenticated = Boolean(accessToken) && !isGuest;
  const hitsDeferredRoute = deferredRoutes.has(topLevel) || (inTabs && deferredRoutes.has(tabRoute));
  const freelancersAllowed =
    softLaunch.showFreelancers && (topLevel === 'freelancers' || (inTabs && tabRoute === 'freelancers'));
  const smartMatchAllowed = topLevel === 'smart-match' && softLaunch.showSmartMatch;
  const isFreelancerRoute = topLevel === 'freelancer' || tabRoute === 'freelancer';

  if (!accessToken && !isGuest && !inAuthGroup) {
    return '/(auth)/login';
  }
  if (isGuest && isSensitiveRoute) {
    return '/(auth)/login';
  }
  if (softLaunch.enabled && hitsDeferredRoute && !freelancersAllowed && !smartMatchAllowed) {
    return '/(tabs)/home';
  }
  if (isAuthenticated && userRole === 'client' && isFreelancerRoute) {
    return '/(tabs)/dashboard';
  }
  if (isAuthenticated && !isCorporate && isCorporateTab) {
    return isFreelancer ? '/(tabs)/freelancer' : '/(tabs)/dashboard';
  }
  if (isAuthenticated && isCorporate && isFreelancerRoute) {
    return '/(tabs)/corporate';
  }
  if (isAuthenticated && inAuthGroup) {
    if (isCorporate) return '/(tabs)/corporate';
    if (isFreelancer) return '/(tabs)/freelancer';
    return '/(tabs)/home';
  }
  return null;
}
