// Real-screen version of the SiamEZ freelancer video. Same frame (1080x1920, phone, caption,
// subtitles) as scenes.js, but scenes 2-9 show frames recorded from the real app (web build,
// staged sample data) by docs/video/capture/capture.cjs. The timeline comes from
// docs/video/capture/plan.py, injected as window.REAL by render.mjs (REAL_PLAN=plan.json).
(() => {
const Q = new URLSearchParams(location.search);
const LANG = Q.get('lang') === 'en' ? 'en' : 'th';
const MODE = Q.get('mode') === 'cut' ? 'cut' : 'main';
const R = window.REAL;
const L = (th, en) => (LANG === 'th' ? th : en);

const B = '#2C54C6', BD = '#1E3E9E', Y = '#FFCE2D', INK = '#14182A', SOFT = '#F3F6FD';
const A = '../../../assets/';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ez = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = x => 1 - Math.pow(1 - x, 3);
const P = (t, a, b) => ez(cl((t - a) / (b - a)));
const PO = (t, a, b) => eo(cl((t - a) / (b - a)));
const mix = (a, b, p) => a + (b - a) * p;
const pulse = (t, a, d = 0.5) => (t < a || t > a + d ? 0 : Math.sin(((t - a) / d) * Math.PI));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ab = (x, y, w, h, st = '', inner = '') => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${st}">${inner}</div>`;
const DL = '<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>';

// ---------- phone pieces (390 x 843 logical screen: 43 px status bar + 390 x 800 capture) ----------
const SB = 43;
const statusBar = (light, bg = 'transparent') => {
  const c = light ? '#fff' : INK;
  return ab(0, 0, 390, SB, `background:${bg};color:${c};font:600 15px/${SB}px 'IBM Plex Sans Thai',sans-serif;`,
    `<span style="position:absolute;left:30px">10:55</span>
     <span style="position:absolute;right:24px;top:16px;display:flex;gap:5px;align-items:flex-end">
       ${[5, 7, 9, 11].map(h => `<i style="width:3px;height:${h}px;background:${c};border-radius:1px"></i>`).join('')}
       <i style="margin-left:5px;width:24px;height:11px;border:1.5px solid ${c};border-radius:3px;position:relative;opacity:.95"><i style="position:absolute;inset:1.5px;background:${c};border-radius:1px"></i></i></span>`);
};
const logoImg = (s) => `<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden;background:${B}"><img src="${A}siamez-logo.png" style="width:${s * 1.16}px;height:${s * 1.16}px;margin:${-s * 0.08}px;display:block"></div>`;

// capture frame lookup: frames[who] = [[captureTime, absPath], ...] sorted
const FR = R.frames;
const frameAt = (who, ct) => {
  const f = FR[who]; let lo = 0, hi = f.length - 1;
  if (ct <= f[0][0]) return f[0][1];
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (f[m][0] <= ct) lo = m; else hi = m - 1; }
  return f[lo][1];
};
const capTime = (v) => {
  const w = R.warp;
  if (v <= w[0][0]) return w[0][2];
  for (const [v0, v1, c0, r] of w) if (v < v1) return c0 + (v - v0) * r;
  const l = w[w.length - 1]; return l[2] + (l[1] - l[0]) * l[3];
};
const screen = (who, v) => `${statusBar(false, SOFT)}<img src="file://${frameAt(who, capTime(v))}" style="position:absolute;left:0;top:${SB}px;width:390px;height:800px;display:block">`;

function tapsHtml(v, who) {
  return R.taps.filter(t => t[1] === who && v - t[0] > -0.18 && v - t[0] < 0.7).map(([at, , x, y0]) => {
    const d = v - at, y = y0 + SB;
    const dot = d < 0.25 ? `<i style="position:absolute;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(255,206,45,.55);border:3px solid ${Y};transform:scale(${d < 0 ? mix(1.25, 0.85, (d + 0.18) / 0.18) : 0.85});box-sizing:border-box"></i>` : '';
    const rp = d >= 0 ? `<i style="position:absolute;left:${x - 24}px;top:${y - 24}px;width:48px;height:48px;border-radius:50%;border:4px solid ${Y};box-sizing:border-box;transform:scale(${mix(0.6, 2.4, eo(d / 0.7))});opacity:${1 - d / 0.7}"></i>` : '';
    return dot + rp;
  }).join('');
}

// camera: [scale, focusX, focusY] in logical phone coordinates
const DEF = [1, 195, 421.5];
function camAt(v, who) {
  let best = DEF, bp = 0;
  for (const [t0, w, x, y, z, dur] of R.focus) {
    if (w !== who) continue;
    const p = Math.min(P(v, t0 - 0.1, t0 + 0.45), 1 - P(v, t0 + dur, t0 + dur + 0.5));
    if (p > bp) { bp = p; best = [z, x, y + SB]; }
  }
  return [mix(1, best[0], bp), mix(DEF[1], best[1], bp), mix(DEF[2], best[2], bp)];
}
const viewAt = (v) => { let cur = R.views[0], prev = null; for (const x of R.views) if (x[0] <= v) { prev = cur; cur = x; } return { cur, prev: prev === cur ? null : prev }; };

// ---------- scene 1: hook (synthetic) ----------
function hook(t) {
  const P3 = [['driving-vehicle', L('ใบขับขี่ & ทะเบียนรถ', 'Licences & registration')], ['home-property', L('งานช่าง', 'Handyman work')], ['translation-documents', L('แปลเอกสาร', 'Translation')]];
  const out = P(t, 2.0, 2.5);
  const full = P3.map(([img, lb], i) => {
    const p = PO(t, i * 0.35, i * 0.35 + 0.45), dir = i % 2 ? 1 : -1;
    return `<div style="position:absolute;left:90px;top:${440 + i * 360}px;width:900px;height:330px;border-radius:36px;overflow:hidden;border:6px solid ${B};
      transform:translateX(${dir * 1100 * (1 - p) + -dir * 60 * out}px) scale(${1 + 0.04 * t});opacity:${1 - out};box-shadow:0 20px 50px rgba(20,40,120,.25)">
      <div style="position:absolute;inset:0;background:url(${A}categories/${img}.jpg) center/cover;transform:scale(${1.08 - 0.03 * t})"></div>
      <div style="position:absolute;left:28px;bottom:26px;background:${Y};color:${INK};border-radius:999px;padding:10px 28px;font:700 40px Prompt,sans-serif">${esc(lb)}</div></div>`;
  }).join('');
  const ph = P(t, 2.2, 2.9), g = P(t, 2.7, 3.4);
  const ui = splash(t, g);
  return { full, ui, ph: { o: ph, dy: 260 * (1 - ph), s: mix(0.8, 1, ph) } };
}
const splash = (t, g = 1) => `<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 40%,#3E69E0,${B} 60%,${BD})">${statusBar(true)}
  <div style="position:absolute;left:95px;top:${250 - 20 * g}px;transform:scale(${mix(0.6, 1, g) + 0.04 * pulse(t, 3.4, 0.6)});opacity:${g}">${logoImg(200)}</div>
  ${ab(0, 480, 390, 50, `text-align:center;color:#fff;font:700 40px Prompt,sans-serif;opacity:${P(t, 3.1, 3.6)}`, 'SiamEZ')}
  ${ab(0, 530, 390, 30, `text-align:center;color:${Y};font:600 16px 'IBM Plex Sans Thai',sans-serif;opacity:${P(t, 3.4, 3.9)}`, L('ฟรีแลนซ์ · หางาน ทำงาน รับเงิน', 'Freelancer · Find jobs, do work, get paid'))}</div>`;

// ---------- scene 10: end card (synthetic) ----------
function endCard(t, uiLast) {
  const out = P(t, 0, 0.6), w = P(t, 0.3, 0.9);
  const a = k => P(t, 0.8 + k * 0.2, 1.3 + k * 0.2);
  const full = `<div style="position:absolute;left:0;top:${1920 * (1 - w)}px;width:1080px;height:1920px;background:radial-gradient(circle at 50% 35%,#3E69E0,${B} 55%,${BD})">
    <div style="position:absolute;left:340px;top:330px;transform:scale(${mix(0.6, 1, a(0)) + 0.03 * Math.sin(t * 3)});opacity:${a(0)}">${logoImg(400)}</div>
    <div style="position:absolute;left:60px;right:60px;top:800px;text-align:center;color:#fff;font:700 92px/1.15 Prompt,sans-serif;opacity:${a(1)};transform:translateY(${30 * (1 - a(1))}px)">${L('งานของคุณ<br>เวลาของคุณ', 'Your work,<br>your schedule.')}</div>
    <div style="position:absolute;left:60px;right:60px;top:1040px;text-align:center;color:#DCE4FF;font:500 46px/1.3 'IBM Plex Sans Thai',sans-serif;opacity:${a(2)}">${L('เริ่มสร้างรายได้กับ SiamEZ วันนี้', 'Start earning with SiamEZ today.')}</div>
    <div style="position:absolute;left:240px;width:600px;top:1170px;height:120px;border-radius:60px;background:${Y};color:${INK};display:flex;align-items:center;justify-content:center;gap:18px;font:700 52px Prompt,sans-serif;opacity:${a(3)};transform:scale(${mix(0.8, 1, a(3)) + 0.04 * pulse(t, 2.6, 0.5) + 0.04 * pulse(t, 3.8, 0.5)});box-shadow:0 16px 40px rgba(0,0,0,.25)">${DL}${L('ดาวน์โหลดเลย', 'Download now')}</div>
    <div style="position:absolute;left:0;right:0;top:1340px;display:flex;justify-content:center;gap:24px;opacity:${a(4)}">${['App Store', 'Google Play'].map(s => `<div style="border:3px solid rgba(255,255,255,.85);border-radius:22px;padding:14px 34px;color:#fff;font:600 36px 'IBM Plex Sans Thai',sans-serif">${s}</div>`).join('')}</div>
    <div style="position:absolute;left:0;right:0;top:1450px;text-align:center;color:${Y};font:600 34px 'IBM Plex Sans Thai',sans-serif;opacity:${a(4)}">${L('ภาษาไทย · English', 'English · ภาษาไทย')}</div></div>`;
  return { full, fullTop: true, ui: uiLast, ph: { o: 1, dy: -1700 * out, s: 1 } };
}

// ---------- frame composition ----------
const PHX = 240, PHY = 430, PW = 600, PH = 1260, K = 568 / 390;
const phoneHtml = (ui, extra = '') => `<div style="position:absolute;inset:0;border-radius:84px;background:#0B0F1E;box-shadow:0 40px 90px rgba(20,40,120,.28),inset 0 0 0 3px #3B4466">
  <div style="position:absolute;left:16px;top:16px;width:568px;height:1228px;border-radius:68px;overflow:hidden;background:#fff">
  <div style="position:absolute;left:0;top:0;width:390px;height:843px;transform:scale(${K});transform-origin:0 0;overflow:hidden">${ui}${extra}</div>
  <div style="position:absolute;left:224px;top:18px;width:120px;height:34px;border-radius:20px;background:#0B0F1E"></div></div></div>`;
const tag = (txt, yellow, o, x, y, w = 448) => o > 0.01 ? `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;text-align:center;opacity:${o}"><span style="background:${yellow ? Y : B};color:${yellow ? INK : '#fff'};border-radius:999px;padding:8px 24px;font:700 30px Prompt,sans-serif;white-space:nowrap">${esc(txt)}</span></div>` : '';

function capHtml(c, o) {
  if (!c || o <= 0.01) return '';
  const [a, b] = LANG === 'th' ? [c[0], c[1]] : [c[1], c[0]];
  return `<div style="position:absolute;left:60px;right:60px;top:${200 - 30 * (1 - o)}px;display:flex;justify-content:center;opacity:${o}">
    <div style="background:${B};border-radius:44px;padding:22px 44px 24px;text-align:center;box-shadow:0 14px 36px rgba(44,84,198,.35);max-width:960px">
      <div style="color:#fff;font:700 ${a.length > 26 ? 54 : 64}px/1.2 Prompt,sans-serif">${esc(a)}</div>
      <div style="color:${Y};font:600 34px/1.3 ${LANG === 'th' ? 'Prompt' : "'IBM Plex Sans Thai'"},sans-serif;margin-top:6px">${esc(b)}</div></div></div>`;
}
function subHtml(txt) {
  if (!txt) return '';
  return `<div style="position:absolute;left:70px;right:70px;top:1560px;display:flex;justify-content:center">
    <div style="background:rgba(12,16,34,.86);color:#fff;border-radius:22px;padding:12px 28px 14px;font:600 38px/1.35 ${LANG === 'th' ? 'Prompt' : "'IBM Plex Sans Thai'"},sans-serif;text-align:center;max-width:940px">${esc(txt)}</div></div>`;
}

const SC = R.scenes.map(([n, a, d, d0]) => ({ n, a, d, d0, cap: R.caps[n] }));
const TOTAL = R.dur;
const lastCapV = SC[9].a - 0.05;

function frame(v, opts = {}) {
  let i = SC.findIndex(s => v < s.a + s.d); if (i < 0) i = SC.length - 1;
  const s = SC[i], tr = Math.min(v - s.a, s.d - 1e-3);
  let body = `<div style="position:absolute;inset:0;background:#fff"></div>
    <div style="position:absolute;left:-260px;top:1180px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(44,84,198,.10),rgba(44,84,198,0) 70%)"></div>
    <div style="position:absolute;right:-300px;top:-120px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(255,206,45,.16),rgba(255,206,45,0) 70%)"></div>`;
  let r, cam = DEF, split = 0, ui2 = null, who = 'f', tagO = 0;
  if (s.n === 1) r = hook(tr * s.d0 / s.d);
  else if (s.n === 10) r = endCard(tr * s.d0 / s.d, screen('f', lastCapV));
  else {
    const { cur, prev } = viewAt(v);
    const pIn = P(v, cur[0], cur[0] + 0.5);
    who = cur[1] === 'c' ? 'c' : 'f';
    let ui = screen(who, v);
    if (s.n === 2 && tr < 0.5) ui = splash(4, 1) + `<div style="position:absolute;inset:0;opacity:${P(tr, 0, 0.45)}">${ui}</div>`;
    if (prev && pIn < 1 && (prev[1] === 'c') !== (who === 'c') && cur[1] !== 'split' && prev[1] !== 'split') {
      ui = screen(prev[1] === 'c' ? 'c' : 'f', v) + `<div style="position:absolute;inset:0;opacity:${pIn}">${ui}</div>`;
    }
    split = cur[1] === 'split' ? pIn : prev && prev[1] === 'split' ? 1 - pIn : 0;
    if (split > 0) ui2 = screen('c', v);
    tagO = who === 'c' ? pIn : prev && prev[1] === 'c' ? 1 - pIn : 0;
    cam = split > 0 ? DEF : camAt(v, who);
    r = { ui: ui };
    r.taps = tapsHtml(v, who);
  }
  if (r.full && !r.fullTop) body += r.full;
  const ph = r.ph || { o: 1, dy: 0, s: 1 };
  const [cs, fx, fy] = cam;
  const px = 16 + fx * K, py = 16 + fy * K;
  const z = cl((cs - 1) / 0.6), dx = (540 - (PHX + px)) * z * 0.6, dy = (1000 - (PHY + py)) * z;
  if (ph.o > 0.01) {
    const s1 = mix(1, 0.78, split), x1 = mix(0, 40 - PHX, split), y1 = mix(0, 60, split);
    const trf = split > 0 ? `translate(${x1}px,${y1}px) scale(${s1})` : `translate(${dx}px,${dy + ph.dy}px) scale(${cs * ph.s})`;
    const org = split > 0 ? '0 0' : `${px}px ${py}px`;
    body += `<div style="position:absolute;left:${PHX}px;top:${PHY}px;width:${PW}px;height:${PH}px;transform-origin:${org};transform:${trf};opacity:${ph.o}">${phoneHtml(r.ui, r.taps || '')}</div>`;
    if (ui2) {
      body += `<div style="position:absolute;left:0;top:${PHY}px;width:${PW}px;height:${PH}px;transform-origin:0 0;transform:translate(${mix(1150, 572, split)}px,60px) scale(.78)">${phoneHtml(ui2, tapsHtml(v, 'c'))}</div>`;
      body += tag(L('คุณ', 'You'), false, (split - 0.5) * 2, 60, 440) + tag(L('ลูกค้า', 'Client'), true, (split - 0.5) * 2, 582, 440);
    }
    body += tag(L('มุมมองลูกค้า', "Client's view"), true, tagO * (1 - z), 0, 372, 1080);
    // Live Transit: a phone-app feature (location tracking does not run in the web build used here)
    if (s.n === 7) {
      const [l0, l1] = R.live, o = P(v, l0, l0 + 0.4) * (1 - P(v, l1 - 0.3, l1));
      body += tag(L('ฟีเจอร์บนแอปมือถือ · ใช้ GPS ของโทรศัพท์', 'Phone app feature · uses your GPS'), true, o, 0, 372, 1080);
    }
  }
  if (r.full && r.fullTop) body += r.full;
  if (opts.cap !== undefined) body += capHtml(opts.cap, opts.capO ?? 1);
  else body += capHtml(s.cap, P(tr, 0.05, 0.4) * (1 - P(tr, s.d - 0.3, s.d - 0.02)));
  if (opts.subs !== false) {
    const cue = R.subs.find(c => v >= c[0] && v < c[1]);
    body += subHtml(cue ? (LANG === 'th' ? cue[3] : cue[2]) : '');
  }
  if (s.n > 1 && s.n < 10) body += `<div style="position:absolute;left:0;right:0;top:1845px;text-align:center;font:500 22px 'IBM Plex Sans Thai',sans-serif;color:#98A2B3">${L('หน้าจอจริงจากแอป SiamEZ · ข้อมูลตัวอย่าง', 'Real SiamEZ app screens · sample data')}</div>`;
  return body;
}

window.renderAt = async (T) => {
  let html;
  if (MODE === 'cut') {
    const C = R.cut, c = C.find(c => T < c[1]) || C[C.length - 1];
    const tm = c[2] + (T - c[0]), lo = T - c[0], hi = c[1] - T;
    const first = C.find(x => x[3] === c[3]), last = [...C].reverse().find(x => x[3] === c[3]);
    const capO = c[3] ? (c === first ? P(lo, 0.05, 0.3) : 1) * (c === last ? 1 - P(-hi, -0.25, 0) : 1) : 0;
    html = frame(tm, { cap: c[3] ? [c[3], c[4]] : null, capO, subs: false });
  } else html = frame(T);
  const root = document.getElementById('stage');
  root.innerHTML = html;
  await Promise.all([...root.querySelectorAll('img')].map(im => im.decode().catch(() => {})));
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
};

window.META = () => {
  if (MODE === 'cut') {
    const out = [];
    R.cut.forEach(c => R.ev.forEach(([t, k]) => { if (t >= c[2] && t < c[2] + (c[1] - c[0])) out.push([c[0] + t - c[2], k]); }));
    out.push(...R.cut.slice(1).map(c => [c[0], 'swish']));
    return { dur: 15, ev: out.sort((a, b) => a[0] - b[0]), subs: [] };
  }
  return { dur: TOTAL, ev: R.ev, subs: R.subs, scenes: R.scenes };
};
window.TOTAL = MODE === 'cut' ? 15 : TOTAL;
})();
