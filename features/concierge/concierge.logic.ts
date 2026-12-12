/**
 * Pure Ask SiamEZ client logic: no React, no native modules, so it is unit-tested directly
 * (`tests/unit/concierge-client.test.ts`). The screen supplies side effects via `ConciergeLinkActions`.
 */
import type {
  ConciergeChatNotice,
  ConciergeDeepLink,
  ConciergeHistoryItem,
  ConciergeReply,
} from './concierge.types';

/** Matches the server's CONCIERGE_MAX_MESSAGE_CHARS: longer messages are rejected with a 400. */
export const CONCIERGE_MAX_MESSAGE_CHARS = 2_000;
/** Matches the server's MAX_HISTORY_ITEMS: older turns would be dropped there anyway. */
export const CONCIERGE_MAX_HISTORY_ITEMS = 24;

// ---------------------------------------------------------------------------
// History and notices
// ---------------------------------------------------------------------------

export type ConciergeTurn = ConciergeHistoryItem & {
  /** Client-made bubbles (greeting, "couldn't reach us") are shown but never sent to the server. */
  origin?: 'welcome' | 'error';
};

/** Prior turns only: the server appends the current message itself, so call this before adding it. */
export function buildConciergeHistory(turns: readonly ConciergeTurn[]): ConciergeHistoryItem[] {
  return turns
    .filter((turn) => !turn.origin && turn.content.trim().length > 0)
    .slice(-CONCIERGE_MAX_HISTORY_ITEMS)
    .map(({ role, content }) => ({ role, content }));
}

export function noticeFromReply(reply: Pick<ConciergeReply, 'notice'>): ConciergeChatNotice | null {
  return reply.notice === 'llm_unavailable' || reply.notice === 'rate_limited' ? reply.notice : null;
}

/** Only the status is read: the raw error message is never shown to the customer. */
export function noticeFromError(error: unknown): ConciergeChatNotice {
  const status = error && typeof error === 'object' && 'status' in error ? error.status : undefined;
  return status === 429 ? 'rate_limited' : 'failed';
}

// ---------------------------------------------------------------------------
// Reply rendering
// ---------------------------------------------------------------------------

// Same patterns as the website's `src/lib/ai/next-step.ts`; keep the two in step.
const BOOKING_INTENT_RE =
  /\b(book|booking|reserve|schedule|appointment|sign me up|get started|start (?:my|the|a)? ?(?:application|process|booking))\b|อยากจอง|จอง|นัดหมาย|นัด|เริ่มดำเนินการ|สมัคร/i;
const BOOKING_STATUS_RE =
  /\bstatus\b|\btrack(?:ing)?\b|approved|any update|\bSE-\d{4}-\d+|has my|where is my|ถึงไหน|สถานะ|อัปเดต|อนุมัติ(?:แล้ว)?หรือยัง/i;

export function hasBookingIntent(message: string): boolean {
  return BOOKING_INTENT_RE.test(message) && !BOOKING_STATUS_RE.test(message);
}

/** The server also writes these lines into `content`; return only the ones not already shown. */
export function extraExplanations(reply: Pick<ConciergeReply, 'content' | 'explanations'>): string[] {
  return (reply.explanations ?? []).filter((line) => !reply.content.includes(line.trim()));
}

const WHATSAPP_RE = /whatsapp\.com|wa\.me/i;
const LINE_RE = /line\.me|lin\.ee/i;

export type HandoffChannel = 'whatsapp' | 'line';

export function handoffChannel(href: string): HandoffChannel | null {
  if (WHATSAPP_RE.test(href)) return 'whatsapp';
  if (LINE_RE.test(href)) return 'line';
  return null;
}

/** One WhatsApp, one LINE, each other href once. Mirrors the website's `dedupeDeepLinks`. */
export function dedupeDeepLinks(links: readonly ConciergeDeepLink[] | undefined): ConciergeDeepLink[] {
  const seen = new Set<string>();
  return (links ?? []).filter((link) => {
    const key = handoffChannel(link.href) ?? link.href;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Live chat was removed from the product; old servers may still send these links. */
export function isRemovedChatLink(link: { href: string; kind?: string }): boolean {
  const href = link.href.toLowerCase();
  return href.startsWith('tawk:') || href.includes('tawk.to') || link.kind === 'live_chat';
}

// ---------------------------------------------------------------------------
// Deep links
// ---------------------------------------------------------------------------

const SERVICES_PATH = '/(tabs)/services';
const CASES_PATH = '/(tabs)/cases';

export type ConciergeLinkTarget =
  | { kind: 'external'; url: string }
  | { kind: 'internal'; path: string; memberOnly?: boolean }
  | { kind: 'login'; returnTo: string | null }
  | { kind: 'unknown'; path: string }
  | { kind: 'ignored' };

const BARE_CONTACT_HOST_RE = /^(?:www\.)?(?:wa\.me|api\.whatsapp\.com|line\.me|lin\.ee)(?:\/|$)/i;

/** The `redirect` query value, read by hand: React Native's URLSearchParams is incomplete. */
function redirectParam(query: string): string | null {
  const raw = query.match(/(?:^|&)redirect=([^&]*)/)?.[1];
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return null; // Malformed escape: treat as no redirect.
  }
}

/** Maps a website href from a concierge reply to where the app should go. */
export function resolveConciergeLink(rawHref: string): ConciergeLinkTarget {
  const href = rawHref.trim();
  if (isRemovedChatLink({ href })) return { kind: 'ignored' };
  if (/^(?:https:\/\/|tel:|mailto:)/i.test(href)) return { kind: 'external', url: href };
  if (BARE_CONTACT_HOST_RE.test(href)) return { kind: 'external', url: `https://${href}` };

  const [pathname = '', query = ''] = href.split('#')[0].split('?');
  const path = pathname.replace(/^\/(?:en|th)(?=\/|$)/, '').replace(/\/+$/, '') || '/';
  const [, section = '', ...rest] = path.split('/');
  const last = rest[rest.length - 1];

  switch (section) {
    case 'portal':
      if (rest[0] === 'cases') {
        return { kind: 'internal', path: rest[1] ? `/cases/${rest[1]}` : CASES_PATH, memberOnly: true };
      }
      break;
    case 'login': {
      const redirect = redirectParam(query);
      const next = redirect?.startsWith('/') ? resolveConciergeLink(redirect) : null;
      return { kind: 'login', returnTo: next?.kind === 'internal' ? next.path : null };
    }
    case 'sales':
    case 'real-estate':
      return { kind: 'internal', path: last ? `/${section}/${last}` : `/${section}` };
    case 'services':
      return { kind: 'internal', path: last ? `/services/${last}` : SERVICES_PATH };
    case 'book':
      return { kind: 'internal', path: last ? `/services/${last}` : '/(tabs)/book' };
    case 'contact':
      return { kind: 'internal', path: '/contact' };
  }
  if (path.includes('life-event') || path.includes('goals')) {
    return { kind: 'internal', path: '/life-events' };
  }
  return { kind: 'unknown', path };
}

/** Short contact detail for the "couldn't open" toast: never the pre-filled message. */
export function contactFallbackText(url: string): string {
  const direct = url.match(/^(?:tel|mailto):([^?]+)/i)?.[1];
  if (direct) return direct;
  if (WHATSAPP_RE.test(url)) {
    const phone = url.match(/[?&]phone=\+?(\d+)/)?.[1] ?? url.match(/wa\.me\/\+?(\d+)/i)?.[1];
    if (phone) return `+${phone}`;
  }
  return url.replace(/^https:\/\//i, '').split(/[?#]/)[0];
}

export type ConciergeLinkActions = {
  isGuest: boolean;
  push: (path: string) => void;
  /** Opens login and, once signed in, continues to `returnTo`. */
  login: (returnTo: string | null) => void;
  openURL: (url: string) => Promise<unknown>;
  /** No installed app could open the link. */
  onOpenFailed: (contact: string) => void;
  /** Path only, no query string: it may carry customer text. */
  onUnknown?: (path: string) => void;
};

export async function openDeepLink(href: string, actions: ConciergeLinkActions): Promise<void> {
  const target = resolveConciergeLink(href);
  switch (target.kind) {
    case 'ignored':
      return;
    case 'external':
      try {
        await actions.openURL(target.url);
      } catch {
        actions.onOpenFailed(contactFallbackText(target.url));
      }
      return;
    case 'internal':
      if (target.memberOnly && actions.isGuest) actions.login(target.path);
      else actions.push(target.path);
      return;
    case 'login':
      if (actions.isGuest) actions.login(target.returnTo);
      else actions.push(target.returnTo ?? '/(tabs)/home');
      return;
    case 'unknown':
      actions.onUnknown?.(target.path);
      actions.push(SERVICES_PATH);
  }
}
