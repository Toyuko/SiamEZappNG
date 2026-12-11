// Usage: [VO_TIMING=timing.json] [PAGE=real.html REAL_PLAN=plan.json] node render.mjs <lang th|en> <mode main|cut> <outDir> [fps] [workers] [onlyFrame]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [lang = 'th', mode = 'main', out = 'frames', fpsS = '30', wS = '4', only] = process.argv.slice(2);
const fps = +fpsS, W = +wS;
fs.mkdirSync(out, { recursive: true });
const url = `file://${here}/${process.env.PAGE || 'render.html'}?lang=${lang}&mode=${mode}`;
// Use the preinstalled Chromium when the resolved Playwright has no browser of its own.
const exe = fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {};
const browser = await chromium.launch({ ...exe, args: ['--allow-file-access-from-files', '--font-render-hinting=none'] });
const mk = async () => {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  if (process.env.REAL_PLAN) await p.addInitScript(`window.REAL = ${fs.readFileSync(process.env.REAL_PLAN, 'utf8')};`);
  if (process.env.VO_TIMING) await p.addInitScript(`window.VO_TIMING = ${fs.readFileSync(process.env.VO_TIMING, 'utf8')};`);
  p.on('pageerror', e => console.error('PAGEERROR', e.message));
  await p.goto(url); const n = await p.evaluate(() => window.READY);
  return [p, n];
};
const [p0, nf] = await mk();
const meta = await p0.evaluate(() => window.META());
fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta));
if (only !== undefined) {
  for (const t of only.split(',').map(Number)) { await p0.evaluate(t => window.renderAt(t), t); await p0.screenshot({ path: path.join(out, `t${t}.jpg`), type: 'jpeg', quality: 85 }); }
  console.log('fonts', nf, 'snapshots done'); await browser.close(); process.exit(0);
}
const N = Math.round(meta.dur * fps);
const pages = [p0, ...(await Promise.all(Array.from({ length: W - 1 }, mk))).map(x => x[0])];
let next = 0, done = 0; const t0 = Date.now();
await Promise.all(pages.map(async p => {
  while (next < N) {
    const i = next++;
    await p.evaluate(t => window.renderAt(t), i / fps);
    await p.screenshot({ path: path.join(out, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
    if (++done % 150 === 0) console.log(`${done}/${N} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
}));
console.log('frames', N, 'fonts', nf, 'secs', ((Date.now() - t0) / 1000).toFixed(0));
await browser.close();
