/**
 * Google Play phone screenshots (PNG, 9:16, 1080×1920).
 *
 * Soft-launch IA: Home / Services / Book / More / Account.
 * Marketplace (Vehicles / Property) and Concierge live under More.
 *
 * Prerequisites:
 *   - Metro:  CI=0 npx expo start --web   (http://localhost:8081)
 *   - CORS proxy on :8010 (optional but recommended for live inventory)
 *
 * Run:
 *   PORTFOLIO_BASE_URL=http://localhost:8081 node portfolio/capture-play-store.mjs
 *
 * Output: play-store/phone/*.png
 */
import { chromium, devices } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'play-store', 'phone');
const BASE = process.env.PORTFOLIO_BASE_URL || 'http://localhost:8081';

/** Classic Play Store phone size: 1080×1920 = 9:16. */
const VIEWPORT = { width: 360, height: 640 };
const DEVICE_SCALE = 3;

const PROXY_PATCH = `(() => {
  if (window.__siamezProxyPatched) return;
  window.__siamezProxyPatched = true;
  const orig = window.fetch.bind(window);
  const TARGET = 'https://siam-e-zweb-ng.vercel.app';
  const PROXY = 'http://127.0.0.1:8010';
  window.fetch = (input, init) => {
    let url = typeof input === 'string'
      ? input
      : (input && typeof input.url === 'string' ? input.url : String(input));
    if (url.startsWith(TARGET)) {
      const proxied = PROXY + url.slice(TARGET.length);
      if (typeof input === 'string') return orig(proxied, init);
      return orig(proxied, {
        method: init?.method || input.method || 'GET',
        headers: init?.headers || input.headers,
        body: init?.body,
        credentials: init?.credentials || input.credentials,
        mode: 'cors',
      });
    }
    return orig(input, init);
  };
})()`;

const CONCIERGE_REPLY = {
  content:
    'Relocating to Thailand is a great journey to start. I can help with visa options, finding a place to live, and setting up a Life Event checklist so nothing gets missed.',
  recommendations: [
    {
      slug: 'visa-services',
      name: 'Visa assistance',
      shortDescription: 'Non-immigrant and long-stay visa help',
      score: 0.95,
      reason: 'Most relocators start here — paperwork before arrival',
    },
    {
      slug: 'translation-services',
      name: 'Document translation',
      shortDescription: 'Certified Thai/English translation',
      score: 0.78,
      reason: 'Useful for lease, bank, and immigration forms',
    },
  ],
  deepLinks: [
    { href: '/life-events', label: 'Start Life Event', kind: 'life_event' },
    { href: '/real-estate', label: 'Browse housing', kind: 'listing' },
    { href: '/services', label: 'All services', kind: 'service' },
  ],
  explanations: ['Recommended visa help because your message mentioned moving to Thailand.'],
  mode: 'rule',
};

async function scrub(page) {
  await page
    .evaluate(() => {
      document
        .querySelectorAll('#error-overlay, #error-toast, [data-expo-error-overlay], [id*="LogBox"]')
        .forEach((e) => e.remove());

      document.querySelectorAll('video').forEach((video) => {
        try {
          video.pause();
        } catch {
          /* ignore */
        }
        let node = video.parentElement;
        for (let i = 0; i < 8 && node; i += 1) {
          const z = Number.parseInt(window.getComputedStyle(node).zIndex, 10);
          if (z >= 9999) {
            node.style.display = 'none';
            node.style.opacity = '0';
            node.style.pointerEvents = 'none';
            return;
          }
          node = node.parentElement;
        }
      });

      [...document.querySelectorAll('div,button')].forEach((el) => {
        const style = window.getComputedStyle(el);
        if (style.position !== 'fixed') return;
        const rect = el.getBoundingClientRect();
        if (
          rect.width >= 48 &&
          rect.width <= 76 &&
          rect.right > window.innerWidth - 90 &&
          rect.bottom > window.innerHeight - 160
        ) {
          el.style.visibility = 'hidden';
        }
      });
    })
    .catch(() => {});
}

async function pause(page, ms = 800) {
  await scrub(page);
  await page.waitForTimeout(ms);
}

async function shot(page, name, note) {
  await scrub(page);
  await page.waitForTimeout(350);
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false, type: 'png' });
  const snippet = await page.evaluate(() =>
    (document.body?.innerText || '').replace(/\s+/g, ' ').slice(0, 110),
  );
  console.log(`✓ ${name}.png — ${note}`);
  console.log(`  ${page.url()} | ${snippet}`);
}

async function dismissOverlays(page) {
  for (const label of ['Dismiss error', 'Minimize errors', 'Close', 'Dismiss']) {
    const btn = page.getByRole('button', { name: label });
    if (await btn.count()) {
      try {
        await btn.first().click({ timeout: 400, force: true });
      } catch {
        /* ignore */
      }
    }
  }
  await scrub(page);
}

async function clickText(page, name, { exact = true, last = true } = {}) {
  const locator = exact
    ? page.getByText(name, { exact: true })
    : page.getByText(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
  const target = last ? locator.last() : locator.first();
  await target.waitFor({ state: 'attached', timeout: 20_000 });
  await target.click({ force: true }).catch(async () => {
    await target.dispatchEvent('click');
  });
}

async function ensureTabs(page) {
  for (let i = 0; i < 6; i++) {
    const homeTab = page.getByRole('tab', { name: /^Home$/i });
    if (await homeTab.count()) return true;
    const back = page.getByRole('button', { name: /back|go back/i });
    if (await back.count()) {
      try {
        await back.first().click({ timeout: 1000 });
      } catch {
        await page.goBack().catch(() => {});
      }
    } else {
      await page.goBack().catch(() => {});
    }
    await pause(page, 900);
    await dismissOverlays(page);
  }
  return (await page.getByRole('tab', { name: /^Home$/i }).count()) > 0;
}

async function clickTab(page, label) {
  await ensureTabs(page);
  const tab = page.getByRole('tab', { name: new RegExp(`^${label}$`, 'i') });
  if (!(await tab.count())) {
    console.warn(`tab miss: ${label}`);
    return false;
  }
  try {
    await tab.first().click({ timeout: 5000 });
  } catch {
    await dismissOverlays(page);
    await tab.first().click({ timeout: 5000, force: true });
  }
  await pause(page, 1600);
  await dismissOverlays(page);
  return true;
}

async function openMoreItem(page, title) {
  const onMore = await clickTab(page, 'More');
  if (!onMore) return false;
  await pause(page, 500);
  for (let i = 0; i < 8; i++) {
    const row = page.getByText(title, { exact: true });
    const n = await row.count();
    for (let j = 0; j < n; j++) {
      const cand = row.nth(j);
      if (!(await cand.isVisible().catch(() => false))) continue;
      try {
        await cand.click({ timeout: 2500 });
        await pause(page, 2000);
        await dismissOverlays(page);
        return true;
      } catch {
        /* try next */
      }
    }
    await page.mouse.wheel(0, 360);
    await pause(page, 250);
  }
  console.warn(`more item miss: ${title}`);
  return false;
}

async function clickVisibleText(page, texts) {
  for (const text of texts) {
    const nodes = page.getByText(text, { exact: false });
    const n = await nodes.count();
    for (let i = 0; i < Math.min(n, 6); i++) {
      const el = nodes.nth(i);
      if (!(await el.isVisible().catch(() => false))) continue;
      try {
        await el.click({ timeout: 2000 });
        await pause(page, 2000);
        await dismissOverlays(page);
        return true;
      } catch {
        /* next */
      }
    }
  }
  for (const label of ['More Details', 'Explore', 'View details', 'View', 'See details']) {
    const btn = page.getByRole('button', { name: label });
    if ((await btn.count()) && (await btn.first().isVisible().catch(() => false))) {
      try {
        await btn.first().click({ timeout: 1500 });
        await pause(page, 2000);
        await dismissOverlays(page);
        return true;
      } catch {
        /* next */
      }
    }
  }
  return false;
}

async function waitForText(page, pattern, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const text = await page.evaluate(() => document.body?.innerText || '');
    if (pattern.test(text)) return true;
    await page.waitForTimeout(400);
  }
  return false;
}

function corsHeaders() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'access-control-allow-headers': '*',
  };
}

async function proxyLiveApi(route) {
  const request = route.request();
  const url = request.url();
  const method = request.method();
  const cors = corsHeaders();

  if (method === 'OPTIONS') {
    return route.fulfill({ status: 204, headers: cors });
  }

  const headers = { Accept: 'application/json' };
  const contentType = request.headers()['content-type'];
  if (contentType) headers['Content-Type'] = contentType;
  const res = await fetch(url, {
    method,
    headers,
    body: ['POST', 'PUT', 'PATCH'].includes(method) ? request.postData() : undefined,
  });
  const body = await res.text();
  return route.fulfill({
    status: res.status,
    contentType: res.headers.get('content-type') || 'application/json',
    headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/json' },
    body,
  });
}

async function installGuestProxy(page) {
  await page.route('**/api/**', async (route) => {
    const url = route.request().url();
    const method = route.request().method();
    const cors = corsHeaders();

    if (method === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: cors });
    }

    if (url.includes('/api/v1/concierge/chat')) {
      await new Promise((r) => setTimeout(r, 350));
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { ...cors, 'content-type': 'application/json' },
        body: JSON.stringify({ success: true, data: CONCIERGE_REPLY }),
      });
    }

    return proxyLiveApi(route);
  });
}

async function gotoLogin(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded', timeout: 90_000 }).catch(() =>
    page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 90_000 }),
  );
  await page.evaluate(PROXY_PATCH).catch(() => {});
  await pause(page, 2200);
  await dismissOverlays(page);
  await page.getByRole('button', { name: 'EN' }).click().catch(() => {});
  await page
    .getByText(/Welcome back|Continue as Guest|Sign In/i)
    .first()
    .waitFor({ timeout: 45_000 });
  await scrub(page);
}

async function newPhoneContext(browser) {
  const pixel = devices['Pixel 7'];
  return browser.newContext({
    ...pixel,
    viewport: VIEWPORT,
    deviceScaleFactor: DEVICE_SCALE,
    colorScheme: 'light',
  });
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const proxyOk = await fetch('http://127.0.0.1:8010/api/auth/login', { method: 'OPTIONS' }).catch(
    () => null,
  );
  console.log(`Base: ${BASE}`);
  console.log(`CORS proxy: ${proxyOk ? proxyOk.status : 'DOWN (API may fail CORS in browser)'}`);
  console.log(`Viewport: ${VIEWPORT.width}×${VIEWPORT.height} @${DEVICE_SCALE}x → 1080×1920`);

  const browser = await chromium.launch({ headless: true });
  const guestContext = await newPhoneContext(browser);
  await guestContext.addInitScript(PROXY_PATCH);
  const page = await guestContext.newPage();
  page.on('dialog', async (d) => {
    try {
      await d.dismiss();
    } catch {
      /* ignore */
    }
  });
  await installGuestProxy(page);

  // 01 — Welcome / sign in
  await gotoLogin(page);
  await shot(page, '01-welcome', 'Sign in / welcome');

  // Guest → Home
  await clickText(page, 'Continue as Guest', { exact: false, last: false });
  await page.waitForURL(/home|services|more/i, { timeout: 20_000 }).catch(() => {});
  await pause(page, 2800);
  await dismissOverlays(page);
  await shot(page, '02-home', 'Home hub');

  // 03 — Services catalog
  await clickTab(page, 'Services');
  await pause(page, 1200);
  await shot(page, '03-services', 'Services catalog');

  // 04 — Service detail
  try {
    const opened = await clickVisibleText(page, [
      'Police Clearance',
      'Vehicle Registration',
      "Driver's License",
      'Visa',
      'More Details',
    ]);
    if (opened) {
      await pause(page, 1200);
      await shot(page, '04-service-detail', 'Service detail');
    } else {
      console.warn('service detail skipped: no card click');
    }
  } catch (e) {
    console.warn('service detail skipped:', e.message);
  }

  // 05 — Book
  await ensureTabs(page);
  await clickTab(page, 'Book');
  await pause(page, 1200);
  await shot(page, '05-booking', 'Booking wizard');

  // 06 — AI Concierge
  try {
    if (await openMoreItem(page, 'Ask SiamEZ')) {
      await pause(page, 1000);
      const chip = page.getByText('I want to move to Thailand', { exact: true }).last();
      if (await chip.isVisible().catch(() => false)) {
        await chip.click({ force: true }).catch(() => {});
        await waitForText(page, /Relocating to Thailand|Visa assistance|Goal updated/i, 12_000);
      }
      await pause(page, 800);
      await shot(page, '06-concierge', 'AI Concierge');
    } else {
      await shot(page, '06-concierge', 'More hub (concierge fallback)');
    }
  } catch (e) {
    console.warn('concierge skipped:', e.message);
    await clickTab(page, 'More').catch(() => {});
    await shot(page, '06-concierge', 'More hub (concierge fallback)');
  }

  // 07 — Vehicles (scroll past chrome into listing cards)
  try {
    if (await openMoreItem(page, 'Vehicles')) {
      await waitForText(page, /Toyota|Honda|Yamaha|Fortuner|Isuzu|Mazda|Kawasaki|฿|THB/i, 25_000);
      await page.mouse.wheel(0, 520);
      await pause(page, 1200);
      await shot(page, '07-vehicles', 'Vehicle sales inventory');
    }
  } catch (e) {
    console.warn('vehicles skipped:', e.message);
  }

  // 08 — Property (scroll past filter stack into listing photos)
  try {
    if (await openMoreItem(page, 'Property')) {
      await waitForText(page, /Townhome|Townhouse|Condo|Bangkok|for Rent|฿|THB/i, 25_000);
      await page.mouse.wheel(0, 780);
      await pause(page, 1400);
      await shot(page, '08-real-estate', 'Real estate listings');
    } else if (await openMoreItem(page, 'Vehicles')) {
      const opened = await clickVisibleText(page, ['Toyota', 'Honda', 'Mazda', 'Rebel', 'Fortuner', 'Kawasaki']);
      if (opened) await shot(page, '08-real-estate', 'Vehicle detail fallback');
    }
  } catch (e) {
    console.warn('real estate skipped:', e.message);
  }

  await guestContext.close();
  await browser.close();
  console.log(`\nDone → ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
