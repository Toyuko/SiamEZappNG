import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  ALL_TAB_ROUTES,
  MAX_TABS,
  TABS_BY_AUDIENCE,
  offBarTabRedirect,
  tabAudience,
} from '../../lib/navigation/tab-config';

describe('tab config', () => {
  it('keeps every audience within the native tab bar limit', () => {
    for (const tabs of Object.values(TABS_BY_AUDIENCE)) {
      expect(tabs.length).toBeLessThanOrEqual(MAX_TABS);
      expect(new Set(tabs).size).toBe(tabs.length);
    }
  });

  it('matches the route files in app/(tabs) exactly', () => {
    // A file in (tabs) that is no audience's tab would be unreachable under native tabs.
    const files = readdirSync(join(__dirname, '../../app/(tabs)'))
      .filter((name) => name.endsWith('.tsx') && !name.startsWith('_layout'))
      .map((name) => name.replace(/\.tsx$/, ''))
      .sort();
    expect(files).toEqual([...ALL_TAB_ROUTES].sort());
  });

  it('picks the audience with corporate first, then guest, then freelancer', () => {
    expect(tabAudience({ isGuest: false, isCorporate: true, isFreelancer: true })).toBe('corporate');
    expect(tabAudience({ isGuest: true, isCorporate: false, isFreelancer: false })).toBe('guest');
    expect(tabAudience({ isGuest: false, isCorporate: false, isFreelancer: true })).toBe('freelancer');
    expect(tabAudience({ isGuest: false, isCorporate: false, isFreelancer: false })).toBe('client');
  });

  it('redirects off-bar tabs to an equivalent or the first tab', () => {
    expect(offBarTabRedirect('client', 'home')).toBeNull();
    expect(offBarTabRedirect('freelancer', 'services')).toBe('/all-services');
    expect(offBarTabRedirect('client', 'account')).toBe('/profile');
    expect(offBarTabRedirect('client', 'freelancer')).toBe('/(tabs)/home');
    expect(offBarTabRedirect('corporate', 'book')).toBe('/(tabs)/corporate');
  });
});
