import { describe, expect, it } from 'vitest';

import { resolveRouteRedirect, type RouteGuardInput } from '../../lib/navigation/route-guard';

const base: RouteGuardInput = {
  segments: ['(tabs)', 'home'],
  accessToken: null,
  isGuest: false,
  userRole: null,
  isFreelancer: false,
  isCorporate: false,
  softLaunch: { enabled: true, showFreelancers: true, showSmartMatch: false },
  deferredRoutes: new Set(['goals', 'life-events', 'workflows']),
};

const guest = (segments: string[]) => resolveRouteRedirect({ ...base, isGuest: true, segments });
const member = (segments: string[], extra: Partial<RouteGuardInput> = {}) =>
  resolveRouteRedirect({ ...base, accessToken: 'token', userRole: 'client', segments, ...extra });

describe('resolveRouteRedirect', () => {
  it('sends signed-out users to login from anywhere outside (auth)', () => {
    expect(resolveRouteRedirect(base)).toBe('/(auth)/login');
    expect(resolveRouteRedirect({ ...base, segments: ['(auth)', 'login'] })).toBeNull();
  });

  it('sends guests to login from member-only tabs (the deep-link crash path)', () => {
    for (const tab of ['cases', 'corporate']) {
      expect(guest(['(tabs)', tab])).toBe('/(auth)/login');
    }
    // Moved out of (tabs) in Phase 3; still member-only.
    for (const route of ['documents', 'profile', 'dashboard', 'goals', 'saved', 'seller']) {
      expect(guest([route])).toBe('/(auth)/login');
    }
    expect(guest(['cases', '[id]'])).toBe('/(auth)/login');
  });

  it('returns to the screen that asked for login, except for corporate accounts', () => {
    const login = ['(auth)', 'login'];
    expect(member(login)).toBe('/(tabs)/home');
    expect(member(login, { returnTo: '/cases/abc' })).toBe('/cases/abc');
    expect(member(login, { returnTo: '/cases/abc', isCorporate: true })).toBe('/(tabs)/corporate');
    expect(resolveRouteRedirect({ ...base, isGuest: true, segments: login, returnTo: '/cases/abc' })).toBeNull();
  });

  it('lets guests use public tabs', () => {
    for (const tab of ['home', 'services', 'book', 'account']) {
      expect(guest(['(tabs)', tab])).toBeNull();
    }
  });

  it('hides soft-launch deferred routes but allows the freelancer directory', () => {
    expect(member(['goals'])).toBe('/(tabs)/home');
    expect(member(['freelancers'])).toBeNull();
    expect(member(['goals'], { softLaunch: { ...base.softLaunch, enabled: false } })).toBeNull();
  });

  it('keeps members out of the wrong role portals', () => {
    expect(member(['(tabs)', 'freelancer'])).toBe('/dashboard');
    expect(member(['(tabs)', 'corporate'])).toBe('/dashboard');
    expect(member(['(tabs)', 'corporate'], { userRole: 'freelancer', isFreelancer: true })).toBe(
      '/(tabs)/freelancer',
    );
    expect(member(['(tabs)', 'freelancer'], { userRole: 'corporate', isCorporate: true })).toBe(
      '/(tabs)/corporate',
    );
  });

  it('moves signed-in users out of (auth) to their home', () => {
    expect(member(['(auth)', 'login'])).toBe('/(tabs)/home');
    expect(member(['(auth)', 'login'], { isFreelancer: true })).toBe('/(tabs)/freelancer');
    expect(member(['(auth)', 'login'], { isCorporate: true })).toBe('/(tabs)/corporate');
  });

  it('sends users who open a tab outside their bar to its equivalent', () => {
    const freelancer = { userRole: 'freelancer', isFreelancer: true };
    const corporate = { userRole: 'corporate', isCorporate: true };
    expect(member(['(tabs)', 'services'], freelancer)).toBe('/all-services');
    expect(member(['(tabs)', 'account'])).toBe('/profile');
    expect(member(['(tabs)', 'home'], corporate)).toBe('/(tabs)/corporate');
    expect(member(['(tabs)', 'more'], corporate)).toBe('/(tabs)/corporate');
    expect(guest(['(tabs)', 'account'])).toBeNull();
    expect(member(['(tabs)', 'services'])).toBeNull();
  });

  it('leaves members on their own routes', () => {
    expect(member(['(tabs)', 'cases'])).toBeNull();
    expect(member(['cases', '[id]'])).toBeNull();
  });
});
