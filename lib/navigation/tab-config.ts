/**
 * Which tabs each audience sees in the native tab bar (`app/(tabs)/_layout.tsx`).
 *
 * Native tab bars hold at most five items (Android's bottom navigation enforces it), and a
 * tab that is not in the bar cannot be navigated to at all — unlike the old JS tab bar's
 * `href: null`. So every route under `app/(tabs)/` must be a real tab for at least one
 * audience, and the route guard (`route-guard.ts`) sends a user who opens a tab that is not
 * in their bar to its equivalent via `offBarTabRedirect`.
 *
 * Pure module: no React, so it is unit-tested directly.
 */

export type TabRoute =
  | 'home'
  | 'services'
  | 'book'
  | 'cases'
  | 'more'
  | 'account'
  | 'freelancer'
  | 'corporate'
  | 'corporate-jobs'
  | 'corporate-ads'
  | 'corporate-profile';

export type TabAudience = 'guest' | 'client' | 'freelancer' | 'corporate';

/** Bar order, left to right. Approved in the Phase 3 tab mapping (2026-12-09). */
export const TABS_BY_AUDIENCE: Record<TabAudience, readonly TabRoute[]> = {
  guest: ['home', 'services', 'book', 'more', 'account'],
  client: ['home', 'services', 'book', 'cases', 'more'],
  // Services is reachable from Home search and `/all-services`.
  freelancer: ['home', 'book', 'freelancer', 'cases', 'more'],
  corporate: ['corporate', 'corporate-jobs', 'corporate-ads', 'corporate-profile'],
};

export const MAX_TABS = 5;

export const ALL_TAB_ROUTES: readonly TabRoute[] = [
  ...new Set(Object.values(TABS_BY_AUDIENCE).flat()),
];

export function isTabRoute(name: string): name is TabRoute {
  return (ALL_TAB_ROUTES as readonly string[]).includes(name);
}

export function tabAudience(input: { isGuest: boolean; isCorporate: boolean; isFreelancer: boolean }): TabAudience {
  if (input.isCorporate) return 'corporate';
  if (input.isGuest) return 'guest';
  if (input.isFreelancer) return 'freelancer';
  return 'client';
}

export function tabsFor(audience: TabAudience): readonly TabRoute[] {
  return TABS_BY_AUDIENCE[audience];
}

/**
 * Where to send an audience that opened a tab outside its bar, or `null` when the tab is in
 * the bar. Equivalents keep the user on the same content where one exists.
 */
export function offBarTabRedirect(audience: TabAudience, tab: TabRoute): string | null {
  const bar = tabsFor(audience);
  if (bar.includes(tab)) {
    return null;
  }
  if (tab === 'services') {
    return '/all-services';
  }
  if (tab === 'account') {
    return audience === 'guest' ? null : '/profile';
  }
  return `/(tabs)/${bar[0]}`;
}
