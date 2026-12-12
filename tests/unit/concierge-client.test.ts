import { describe, expect, it, vi } from 'vitest';

import {
  buildConciergeHistory,
  CONCIERGE_MAX_HISTORY_ITEMS,
  contactFallbackText,
  dedupeDeepLinks,
  extraExplanations,
  hasBookingIntent,
  noticeFromError,
  noticeFromReply,
  openDeepLink,
  type ConciergeTurn,
} from '../../features/concierge/concierge.logic';
import type { ConciergeDeepLink } from '../../features/concierge/concierge.types';
import en from '../../lib/i18n/translations/en.json';
import th from '../../lib/i18n/translations/th.json';

const WHATSAPP = 'https://api.whatsapp.com/send/?phone=66000000000&text=Topic%3A%20Visa&type=phone_number';
const LINE = 'https://lin.ee/test';

async function open(href: string, options: { isGuest?: boolean; openFails?: boolean } = {}) {
  const actions = {
    isGuest: options.isGuest ?? false,
    push: vi.fn(),
    login: vi.fn(),
    openURL: vi.fn(async () => {
      if (options.openFails) throw new Error('No activity found');
    }),
    onOpenFailed: vi.fn(),
    onUnknown: vi.fn(),
  };
  await openDeepLink(href, actions);
  return actions;
}

describe('openDeepLink', () => {
  it.each([
    WHATSAPP,
    LINE,
    'https://line.me/R/ti/p/x',
    'https://wa.me/66000000000',
    'tel:+66000000000',
    'mailto:help@example.com',
  ])('opens %s outside the app, unchanged', async (href) => {
    const actions = await open(href);
    expect(actions.openURL).toHaveBeenCalledExactlyOnceWith(href);
    expect(actions.push).not.toHaveBeenCalled();
  });

  it('adds https to bare contact hosts', async () => {
    expect((await open('wa.me/66000000000')).openURL).toHaveBeenCalledWith('https://wa.me/66000000000');
  });

  it('offers the number or link, without the pre-filled text, when nothing can open it', async () => {
    expect((await open(WHATSAPP, { openFails: true })).onOpenFailed).toHaveBeenCalledWith('+66000000000');
    expect((await open(LINE, { openFails: true })).onOpenFailed).toHaveBeenCalledWith('lin.ee/test');
    expect(contactFallbackText('tel:+66000000000')).toBe('+66000000000');
  });

  it.each([
    ['/portal/cases', '/(tabs)/cases'],
    ['/th/portal/cases', '/(tabs)/cases'],
    ['/th/portal/cases/abc', '/cases/abc'],
    ['/portal/cases/abc?tab=docs', '/cases/abc'],
    ['/sales/car-1', '/sales/car-1'],
    ['/en/real-estate/condo-1', '/real-estate/condo-1'],
    ['/services/visa', '/services/visa'],
    ['/book/driver-license', '/services/driver-license'],
    ['/book/driver-license?step=2', '/services/driver-license'],
    ['/life-events', '/life-events'],
    ['/portal/goals?event=moving', '/life-events'],
    ['/contact', '/contact'],
    ['/services', '/(tabs)/services'],
    ['/sales', '/sales'],
  ])('maps %s to %s', async (href, path) => {
    const actions = await open(href);
    expect(actions.push).toHaveBeenCalledExactlyOnceWith(path);
    expect(actions.onUnknown).not.toHaveBeenCalled();
  });

  it('sends guests to login first, then back to their cases', async () => {
    const list = await open('/portal/cases', { isGuest: true });
    expect(list.login).toHaveBeenCalledExactlyOnceWith('/(tabs)/cases');
    expect(list.push).not.toHaveBeenCalled();
    expect((await open('/portal/cases/abc', { isGuest: true })).login).toHaveBeenCalledWith('/cases/abc');
  });

  it('follows login links, but never to another site', async () => {
    const href = `/login?redirect=${encodeURIComponent('/portal/cases/abc')}`;
    expect((await open(href, { isGuest: true })).login).toHaveBeenCalledWith('/cases/abc');
    expect((await open(href)).push).toHaveBeenCalledWith('/cases/abc');
    expect((await open('/login?redirect=https://evil.example', { isGuest: true })).login).toHaveBeenCalledWith(null);
    expect((await open('/login?redirect=%E0%A4%A', { isGuest: true })).login).toHaveBeenCalledWith(null);
  });

  it('falls back to services for unknown paths and reports them without the query', async () => {
    const actions = await open('/portal/something?note=private');
    expect(actions.push).toHaveBeenCalledWith('/(tabs)/services');
    expect(actions.onUnknown).toHaveBeenCalledWith('/portal/something');
    expect((await open('javascript:alert(1)')).openURL).not.toHaveBeenCalled();
  });

  it('ignores removed live-chat links', async () => {
    const actions = await open('tawk:open');
    expect(actions.push).not.toHaveBeenCalled();
    expect(actions.openURL).not.toHaveBeenCalled();
  });
});

describe('buildConciergeHistory', () => {
  it('drops the welcome, error and empty bubbles and the client-only fields', () => {
    const turns: ConciergeTurn[] = [
      { role: 'assistant', content: 'Welcome', origin: 'welcome' },
      { role: 'user', content: 'Visa?' },
      { role: 'assistant', content: 'Could not reach us', origin: 'error' },
      { role: 'assistant', content: '  ' },
      { role: 'assistant', content: 'Here are the documents' },
    ];
    expect(buildConciergeHistory(turns)).toEqual([
      { role: 'user', content: 'Visa?' },
      { role: 'assistant', content: 'Here are the documents' },
    ]);
  });

  it('keeps only the latest turns the server accepts', () => {
    const turns: ConciergeTurn[] = Array.from({ length: 40 }, (_, i) => ({ role: 'user', content: `turn ${i}` }));
    const history = buildConciergeHistory(turns);
    expect(history).toHaveLength(CONCIERGE_MAX_HISTORY_ITEMS);
    expect(history[0].content).toBe('turn 16');
    expect(history.at(-1)?.content).toBe('turn 39');
  });
});

describe('sendConciergeMessage', () => {
  it('sends the current message once, outside the history', async () => {
    vi.resetModules();
    const post = vi.fn(async (_path: string, _body: { message: string; history: unknown[] }) => ({
      content: 'ok',
      recommendations: [],
      mode: 'rule',
    }));
    vi.doMock('../../lib/api', () => ({ api: { post }, unwrapApiData: (value: unknown) => value }));
    vi.doMock('@react-native-async-storage/async-storage', () => ({
      default: { getItem: async () => null, setItem: async () => undefined },
    }));
    const { sendConciergeMessage } = await import('../../features/concierge/concierge.api');
    const history = buildConciergeHistory([{ role: 'user', content: 'Earlier' }]);
    await sendConciergeMessage({ message: 'Now', history });
    const body = post.mock.calls[0][1];
    expect(body).toMatchObject({ message: 'Now', client: 'app', history: [{ role: 'user', content: 'Earlier' }] });
    vi.doUnmock('../../lib/api');
    vi.doUnmock('@react-native-async-storage/async-storage');
  });
});

describe('notices', () => {
  it('uses the server notice', () => {
    expect(noticeFromReply({ notice: 'llm_unavailable' })).toBe('llm_unavailable');
    expect(noticeFromReply({ notice: 'rate_limited' })).toBe('rate_limited');
    expect(noticeFromReply({})).toBeNull();
  });

  it('maps a 429 to rate_limited and every other failure to failed', () => {
    expect(noticeFromError(Object.assign(new Error('Too many requests.'), { status: 429 }))).toBe('rate_limited');
    expect(noticeFromError(Object.assign(new Error('Server error'), { status: 500 }))).toBe('failed');
    expect(noticeFromError(new Error('boom'))).toBe('failed');
    expect(noticeFromError(undefined)).toBe('failed');
  });

  it('has every concierge string in both languages', () => {
    const keys = (value: object, prefix = ''): string[] =>
      Object.entries(value).flatMap(([key, v]) =>
        typeof v === 'object' && v ? keys(v, `${prefix}${key}.`) : [`${prefix}${key}`],
      );
    expect(keys(th.concierge)).toEqual(keys(en.concierge));
    expect(JSON.stringify([en.concierge, th.concierge])).not.toContain('Platform 2.1');
  });
});

describe('reply rendering', () => {
  const link = (href: string, label = href): ConciergeDeepLink => ({ href, label, kind: 'search' });

  it('keeps one WhatsApp, one LINE and each other link once', () => {
    const links = [
      link(WHATSAPP, 'first'),
      link(LINE),
      link('/a'),
      link('https://wa.me/1'),
      link('https://line.me/x'),
      link('/a'),
      link('/b'),
    ];
    expect(dedupeDeepLinks(links).map((l) => l.label)).toEqual(['first', LINE, '/a', '/b']);
    expect(dedupeDeepLinks(undefined)).toEqual([]);
  });

  it('detects booking intent in English and Thai, but not status questions', () => {
    expect(hasBookingIntent('I want to book translation for Friday')).toBe(true);
    expect(hasBookingIntent('อยากจองแปลเอกสาร')).toBe(true);
    expect(hasBookingIntent("What's the status of my booking?")).toBe(false);
    expect(hasBookingIntent('What documents do I need?')).toBe(false);
  });

  it('does not repeat explanations already written in the reply', () => {
    const reply = { content: 'Why:\n• Visa: popular', explanations: ['• Visa: popular', '• New'] };
    expect(extraExplanations(reply)).toEqual(['• New']);
  });
});
