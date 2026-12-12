import { describe, expect, it } from 'vitest';

import { resolveOffBarLink } from '../../lib/navigation/link-redirect';

const signedOut = { accessToken: null, isGuest: false, userRole: null, isFreelancer: false, isCorporate: false };
const guest = { ...signedOut, isGuest: true };
const client = { ...signedOut, accessToken: 'token', userRole: 'client' };
const freelancer = { ...signedOut, accessToken: 'token', userRole: 'freelancer', isFreelancer: true };

describe('resolveOffBarLink', () => {
  it('sends guests to login from member-only tab links, in every link form', () => {
    for (const link of [
      '/cases',
      'cases',
      '/(tabs)/cases',
      'siamez:///cases',
      'siamez://cases',
      'https://siam-ez.com/cases?ref=email#top',
      '/corporate',
    ]) {
      expect(resolveOffBarLink(link, guest), link).toBe('/(auth)/login');
    }
  });

  it('leaves tabs in the bar, root screens and nested routes alone', () => {
    for (const link of ['/services', 'siamez:///book?serviceSlug=driver-license', '/contact', '/cases/42', '/', '']) {
      expect(resolveOffBarLink(link, guest), link).toBeNull();
    }
    expect(resolveOffBarLink('/cases', client)).toBeNull();
  });

  it('sends members to the equivalent of a tab that is not in their bar', () => {
    expect(resolveOffBarLink('/services', freelancer)).toBe('/all-services');
    expect(resolveOffBarLink('/account', client)).toBe('/profile');
  });

  it('leaves signed-out links to the route guard', () => {
    expect(resolveOffBarLink('/cases', signedOut)).toBeNull();
  });
});
