import { resolveRouteRedirect, type RouteGuardInput } from './route-guard';
import { isTabRoute, tabAudience, tabsFor } from './tab-config';

type LinkSession = Pick<
  RouteGuardInput,
  'accessToken' | 'isGuest' | 'userRole' | 'isFreelancer' | 'isCorporate'
>;

/** `siamez:///cases`, `siamez://cases`, `https://siam-ez.com/cases?x=1` and `/cases` → `['cases']`. */
function linkSegments(link: string): string[] {
  const withoutOrigin = link.replace(/^https?:\/\/[^/?#]*/i, '').replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  return withoutOrigin
    .replace(/[?#].*$/, '')
    .split('/')
    .filter((segment) => segment.length > 0 && segment !== '(tabs)');
}

/**
 * Where an incoming link should go when it names a tab that is not in this session's tab bar,
 * or `null` to open the link as it is.
 *
 * Native tabs cannot focus an unregistered tab: they open the first tab instead, the segments
 * never become the requested tab, and the root route guard never sees it. So `/cases` opened
 * by a guest has to be redirected before it reaches the navigator (`app/+native-intent.ts`).
 */
export function resolveOffBarLink(link: string, session: LinkSession): string | null {
  // Signed out, or the session is not restored yet (cold start): the route guard decides.
  if (!session.accessToken && !session.isGuest) {
    return null;
  }
  const [tab = '', ...rest] = linkSegments(link);
  if (rest.length > 0 || !isTabRoute(tab) || tabsFor(tabAudience(session)).includes(tab)) {
    return null;
  }
  return resolveRouteRedirect({
    ...session,
    segments: ['(tabs)', tab],
    // Soft launch hides root screens only; no tab route is deferred.
    softLaunch: { enabled: false, showFreelancers: true, showSmartMatch: true },
    deferredRoutes: new Set(),
  });
}
