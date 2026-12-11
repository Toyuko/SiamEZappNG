// Capture the real SiamEZ app (web export) for the freelancer how-to video.
// Usage: node capture.cjs <th|en> <outDir> [baseUrl]
// Plays the freelancer story in the real app against the staged backend (mock-api.cjs),
// records the freelancer and client screens as JPEG frames (CDP screencast, 2x), and
// writes manifest.json: frame lists, scene marks, taps, focus points and view switches.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createState, handle } = require('./mock-api.cjs');

const [lang = 'th', out = 'capture-out', base = 'http://127.0.0.1:4173'] = process.argv.slice(2);
const TH = lang === 'th';
const L = TH ? {
  toggle: 'TH', signUpHere: 'สมัครที่นี่', freelancer: 'ฟรีแลนซ์', createAccount: 'สร้างบัญชี', google: /Google/,
  pending: 'รอการยืนยัน', verified: /^ยืนยันแล้ว/, revenue: 'ติดตามรายได้', feed: 'ฟีดงาน', active: 'ติดตามงานที่กำลังทำ',
  job: /ต่อใบขับขี่ \(รถยนต์\)/, accept: 'รับงานนี้', back: 'กลับไปพอร์ทัล', update: 'อัปเดตความคืบหน้า', step2: /นัดหมายแล้ว \//,
  note: 'นัดหมายที่ขนส่งบางนา พรุ่งนี้ 9:00 น.', gallery: 'อัปโหลดจากแกลเลอรี', save: 'บันทึกความคืบหน้า', live: 'เริ่มการเดินทางแบบสด',
  message: 'ข้อความ', chat: 'กำลังเดินทางไป ถึงในอีก 10 นาทีครับ 🙂', send: 'ส่ง', done: 'ทำเสร็จแล้ว', awaiting: 'รออนุมัติ', release: 'ยืนยันและปล่อยเงิน',
  star5: '5 ดาว', review: 'รวดเร็ว เป็นกันเอง อัปเดตตลอด!', submit: 'ส่งรีวิว', subscription: 'สมาชิกพิเศษ', login: 'เข้าสู่ระบบ',
  name: 'สมชาย ใจดี',
} : {
  toggle: 'EN', signUpHere: 'Sign up here', freelancer: 'Freelancer', createAccount: 'Create account', google: /Google/,
  pending: 'Verification pending', verified: /^Verified(?! freelancer)/, revenue: 'Revenue Tracker', feed: 'Job Feed', active: null,
  job: /Driver's licence renewal \(car\)/, accept: 'Accept this job', back: 'Back to portal', update: 'Update Progress', step2: /Appointment Set/,
  note: 'Appointment booked at Bang Na DLT, tomorrow 9:00.', gallery: 'Upload from Gallery', save: 'Save progress', live: 'Begin Live Transit',
  message: 'Message', chat: 'On my way, arriving in 10 min 🙂', send: 'Send', done: 'Mark as Done', awaiting: 'Awaiting approval', release: 'Confirm & Release Funds',
  star5: '5 stars', review: 'Fast and friendly, kept me updated!', submit: 'Submit Review', subscription: 'Special Member Subscription', login: 'Sign In',
  name: 'Somchai Jaidee',
};

const S = createState(lang);
const now = () => Date.now() / 1000;
const ev = [];
const log = (type, extra = {}) => { ev.push({ t: now(), type, ...extra }); };
fs.mkdirSync(out, { recursive: true });

async function recorder(page, who) {
  const dir = path.join(out, who); fs.mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const frames = []; let i = 0;
  cdp.on('Page.screencastFrame', (f) => {
    const name = `${who}${String(i++).padStart(5, '0')}.jpg`;
    fs.writeFileSync(path.join(dir, name), Buffer.from(f.data, 'base64'));
    frames.push([f.metadata.timestamp, `${who}/${name}`]);
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 780, maxHeight: 1600, everyNthFrame: 1 });
  return { frames, stop: () => cdp.send('Page.stopScreencast').catch(() => {}) };
}

(async () => {
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new'] } : {});
  const mk = async (who, locale) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale, timezoneId: 'Asia/Bangkok', geolocation: { latitude: 13.668, longitude: 100.605 }, permissions: ['geolocation'] });
    await ctx.route(/demo\.invalid\/uploads\//, (r) => r.fulfill({ status: 200, contentType: 'image/jpeg', body: fs.readFileSync(path.join(__dirname, '../../../assets/categories/driving-vehicle.jpg')) }));
    await ctx.route(/api\.demo\.invalid|siam-e-zweb-ng|siam-ez\.com/, async (r) => {
      const req = r.request(); const u = new URL(req.url()); let body = null; try { body = req.postDataJSON(); } catch {}
      if (process.env.CAP_DEBUG && req.method() !== 'GET') console.log('REQ', who, req.method(), u.pathname, JSON.stringify(body)?.slice(0, 120));
      const res = handle(S, req.method(), u.pathname + u.search, body, who);
      if (!res) { console.log('UNMOCKED', who, req.method(), u.pathname); return r.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"not mocked"}' }); }
      r.fulfill({ status: res.status, contentType: 'application/json', body: JSON.stringify(res.body) });
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', who, e.message.slice(0, 160)));
    return page;
  };
  // The freelancer starts in the other language and switches with the toggle.
  const F = await mk('f', TH ? 'en-US' : 'th-TH');
  const C = await mk('c', TH ? 'th-TH' : 'en-US');
  const wait = (ms, p = F) => p.waitForTimeout(ms);

  const center = async (loc0) => { const loc = loc0._v ? loc0 : loc0.filter({ visible: true }).first(); const b = await loc.boundingBox({ timeout: 8000 }).catch(() => null); if (!b) { await F.screenshot({ path: path.join(out, 'fail-f.png') }); await C.screenshot({ path: path.join(out, 'fail-c.png') }); throw new Error('element not found: ' + loc0.toString() + ' after ' + JSON.stringify(ev.slice(-2).map((e) => e.type + (e.n || '')))); } return { x: b.x + b.width / 2, y: b.y + b.height / 2, b }; };
  const tap = async (p, who, loc, post = 700) => { const { x, y } = await center(loc); log('tap', { who, x, y }); await p.mouse.click(x, y); await wait(post, p); };
  const scroll = async (p, dy, ms = 700, at = { x: 195, y: 430 }) => {
    await p.mouse.move(at.x, at.y);
    const n = Math.max(10, Math.round(ms / 25)); const e = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
    for (let i = 1; i <= n; i++) { await p.mouse.wheel(0, dy * (e(i / n) - e((i - 1) / n))); await p.waitForTimeout(ms / n); }
    await p.waitForTimeout(150);
  };
  const bring = async (p, loc, targetY = 420, ms = 700, at) => { const { y } = await center(loc); const dy = y - targetY; if (Math.abs(dy) > 30) await scroll(p, dy, ms, at); };
  const focus = async (who, loc, zoom, dur, p = F, dy = 0) => { const { x, y } = await center(loc); log('focus', { who, x, y: y + dy, zoom, dur: dur / 1000 }); await wait(dur, p); };
  const type = async (p, who, loc, text, delay = 60) => { await tap(p, who, loc, 250); await p.keyboard.type(text, { delay }); await wait(250, p); };
  const go = async (p, url) => p.evaluate((u) => { window.history.pushState({}, '', u); window.dispatchEvent(new PopStateEvent('popstate')); }, url);
  // TanStack Query (web) refetches stale queries on a window-level visibilitychange.
  const refetch = async (p) => p.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
  const text = (p, t, opts = { exact: true }) => p.getByText(t, opts);
  const lastV = (l) => { const x = l.filter({ visible: true }).last(); x._v = true; return x; };

  // Client signs in off camera.
  await C.goto(base + '/login'); await wait(2500, C);
  const ci = C.locator('input'); await ci.nth(0).fill('anna@example.com'); await ci.nth(1).fill('demo-pass-123');
  await lastV(text(C, L.login)).click(); await wait(2500, C);

  await F.goto(base + '/login'); await wait(3000);
  const recF = await recorder(F, 'f'); const recC = await recorder(C, 'c');
  await wait(600);

  // ---- Scene 2: sign up
  log('scene', { n: 2 }); log('view', { who: 'f' });
  await wait(1500);
  await tap(F, 'f', text(F, L.toggle), 1300);
  await bring(F, text(F, L.signUpHere), 640, 900);
  await tap(F, 'f', text(F, L.signUpHere), 1300);
  await focus('f', F.getByText(L.google), 1.3, 2600, F, 36);
  await bring(F, text(F, L.freelancer), 360, 900);
  await tap(F, 'f', text(F, L.freelancer), 900);
  const inp = F.locator('input').filter({ visible: true });
  await type(F, 'f', inp.nth(0), L.name);
  await type(F, 'f', inp.nth(1), 'somchai@example.com', 40);
  await type(F, 'f', inp.nth(2), '0812345678', 50);
  await type(F, 'f', inp.nth(3), 'demo-pass-123', 40);
  await wait(400);

  // ---- Scene 3: verification
  log('scene', { n: 3 });
  await bring(F, lastV(text(F, L.createAccount)), 600, 600);
  await tap(F, 'f', lastV(text(F, L.createAccount)), 2200); const portalAt = Date.now();
  await focus('f', text(F, L.pending), 1.6, 2200);
  // An admin verifies the account. The dashboard query stays fresh for 30 s (staleTime), so wait it
  // out off camera in a skip span, then refetch on camera so the badge flips.
  log('skipA', {}); await wait(Math.max(0, 31500 - (Date.now() - portalAt))); log('skipB', {});
  S.verification = 'verified';
  await refetch(F); await wait(900);
  await focus('f', lastV(F.getByText(L.verified)), 1.6, 2600);

  // ---- Scene 4: dashboard tour
  log('scene', { n: 4 });
  await wait(600);
  await focus('f', text(F, L.revenue), 1.4, 2600, F, 70);
  await bring(F, text(F, L.feed), 200, 1400);
  await focus('f', text(F, L.feed), 1.25, 2400, F, 160);
  await scroll(F, 900, 1500);
  await wait(1600);
  await bring(F, text(F, L.feed), 200, 1300);

  // ---- Scene 5: accept a job
  log('scene', { n: 5 });
  await wait(400);
  await tap(F, 'f', F.getByLabel(L.job), 1300);
  await focus('f', text(F, L.accept), 1.25, 2800, F, -170);
  await tap(F, 'f', lastV(text(F, L.accept)), 2200);
  await tap(F, 'f', text(F, L.back), 1600);
  await scroll(F, 2200, 1600);
  await wait(400);
  await focus('f', lastV(F.getByText(L.job)), 1.3, 2000);

  // ---- Scene 6: update progress (+ client view)
  log('scene', { n: 6 });
  await tap(F, 'f', lastV(F.getByText(L.job)), 1600);
  await bring(F, lastV(text(F, L.update)), 640, 900);
  await tap(F, 'f', lastV(text(F, L.update)), 1200);
  await tap(F, 'f', F.getByText(L.step2), 700);
  await type(F, 'f', F.locator('textarea'), L.note, 45);
  await scroll(F, 500, 700, { x: 195, y: 600 });
  const chooser = F.waitForEvent('filechooser', { timeout: 8000 });
  await tap(F, 'f', text(F, L.gallery), 300);
  await (await chooser).setFiles(path.join(__dirname, '../../../assets/categories/driving-vehicle.jpg'));
  await wait(1200);
  await tap(F, 'f', text(F, L.save), 1800);
  await scroll(F, -380, 800);
  await wait(500);
  log('view', { who: 'split' });
  await go(C, '/client/tracking/job-dl-1'); const clientAt = Date.now();
  await wait(1200, C); await scroll(C, 330, 900);
  await wait(2600);
  log('view', { who: 'f' });

  // ---- Scene 7: live transit card + chat
  log('scene', { n: 7 });
  await bring(F, text(F, L.live), 470, 900);
  await focus('f', text(F, L.live), 1.4, 3200, F, 22);
  await scroll(F, -2500, 1000);
  await tap(F, 'f', text(F, L.message), 1600);
  await type(F, 'f', lastV(F.getByRole('textbox')), L.chat, 45);
  await tap(F, 'f', lastV(text(F, L.send)), 1800);

  // ---- Scene 8: mark as done, client approves and reviews, earnings move
  log('scene', { n: 8 });
  if (process.env.CAP_DEBUG) await F.screenshot({ path: path.join(out, 'dbg-8a.png') });
  await tap(F, 'f', text(F, L.back), 1400);
  if (process.env.CAP_DEBUG) { console.log('URL', F.url()); await F.screenshot({ path: path.join(out, 'dbg-8b.png') }); }
  await wait(600);
  if (F.url().includes('/tracking/')) { const { x, y } = await center(text(F, L.back)); log('tap', { who: 'f', x, y }); await F.evaluate(() => history.back()); await wait(1600); }
  await bring(F, lastV(text(F, L.done)), 560, 1600);
  await tap(F, 'f', lastV(text(F, L.done)), 2000); const doneAt = Date.now();
  await focus('f', lastV(text(F, L.awaiting)), 1.35, 2600, F, -40);
  // The client's tracking data is fresh for 30 s after its scene 6 load: wait off camera, then refetch.
  log('skipA', {}); await wait(Math.max(0, 31500 - (Date.now() - clientAt)));
  await refetch(C); await wait(1500, C); log('skipB', {});
  log('view', { who: 'c' });
  await wait(600, C);
  // Delivery opens the client's review sheet first (real app behaviour), then they release the funds.
  await tap(C, 'c', C.getByLabel(L.star5), 700);
  const box = C.locator('textarea').filter({ visible: true });
  if (await box.count()) await type(C, 'c', box.first(), L.review, 40);
  await tap(C, 'c', C.getByLabel(L.submit), 1800);
  await bring(C, text(C, L.release), 560, 800);
  await tap(C, 'c', text(C, L.release), 2200);
  // Refresh the freelancer portal off camera: the dashboard query is fresh for 30 s (staleTime), so wait it out
  // inside a skip span (the compositor cuts it), then refetch.
  log('skipA', {}); await wait(Math.max(0, 31500 - (Date.now() - doneAt)));
  await refetch(F); await wait(1200);
  await scroll(F, -3000, 300); await wait(400); log('skipB', {});
  log('view', { who: 'f' });
  await wait(500);
  await focus('f', text(F, L.revenue), 1.4, 3000, F, 70);

  // ---- Scene 9: special member
  log('scene', { n: 9 });
  await bring(F, text(F, L.subscription), 260, 1000);
  await focus('f', text(F, L.subscription), 1.25, 4200, F, 170);
  log('scene', { n: 10 });
  await wait(300);
  await recF.stop(); await recC.stop();
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify({ lang, frames: { f: recF.frames, c: recC.frames }, events: ev }, null, 1));
  console.log('frames', recF.frames.length, recC.frames.length, 'events', ev.length, 'span', (ev[ev.length - 1].t - ev[0].t).toFixed(1) + 's');
  await browser.close();
})().catch((e) => { console.error('CAPTURE FAILED', e.message); process.exit(1); });
