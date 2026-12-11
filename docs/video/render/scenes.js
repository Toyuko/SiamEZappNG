// SiamEZ freelancer how-to video: deterministic scene engine.
// renderAt(t) draws the 1080x1920 frame for time t (seconds). No CSS animation: every
// style is computed from t, so frame-by-frame capture is exact and repeatable.
/* eslint-disable */
(() => {
const Q = new URLSearchParams(location.search);
let LANG = Q.get('lang') === 'en' ? 'en' : 'th';
const MODE = Q.get('mode') === 'cut' ? 'cut' : 'main';
const UI_LANG = LANG;
const L = (th, en) => (LANG === 'th' ? th : en);
const withLang = (lg, fn) => { const o = LANG; LANG = lg; try { return fn(); } finally { LANG = o; } };

const B = '#2C54C6', BD = '#1E3E9E', Y = '#FFCE2D', INK = '#14182A', MUT = '#667085', LINE = '#E4E8F3', SOFT = '#F3F6FD', GREEN = '#16A34A', AMBER = '#B7791F';
const A = '../../../assets/';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ez = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = x => 1 - Math.pow(1 - x, 3);
const P = (t, a, b) => ez(cl((t - a) / (b - a)));
const PO = (t, a, b) => eo(cl((t - a) / (b - a)));
const mix = (a, b, p) => a + (b - a) * p;
const pulse = (t, a, d = 0.5) => (t < a || t > a + d ? 0 : Math.sin(((t - a) / d) * Math.PI));
const seg = new Intl.Segmenter('th', { granularity: 'grapheme' });
const typed = (s, p) => { const g = [...seg.segment(s)].map(x => x.segment); return g.slice(0, Math.round(g.length * cl(p))).join(''); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ab = (x, y, w, h, st = '', inner = '') => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${st}">${inner}</div>`;
const baht = n => '฿' + Math.round(n).toLocaleString('en-US');

// ---------- icons ----------
const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5V21H3z"/>',
  brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  cam: '<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8 7l1.5-3h5L16 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  clip: '<path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7L9.2 17.2a1.7 1.7 0 0 1-2.4-2.4L14.5 7"/>',
  nav: '<path d="M12 2l7 19-7-4-7 4z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  send: '<path d="M4 12l16-8-6 16-2-6z"/>',
  car: '<path d="M4 16V11l2-5h12l2 5v5M4 16h16M7 19v-3M17 19v-3"/><circle cx="7.5" cy="13" r="1"/><circle cx="16.5" cy="13" r="1"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7M9 8h3"/>',
  tool: '<path d="M14 6a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3z"/>',
  plane: '<path d="M3 13l18-7-5 15-4-6z"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
};
const I = (n, s = 20, c = 'currentColor', fill = false, sw = 2) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill ? c : 'none'}" stroke="${fill ? 'none' : c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" style="display:block">${IC[n]}</svg>`;

// ---------- shared UI pieces (390 x 843 logical screen) ----------
const statusBar = (light) => {
  const c = light ? '#fff' : INK;
  return ab(0, 0, 390, 44, `color:${c};font:600 15px/44px 'IBM Plex Sans Thai',sans-serif;`,
    `<span style="position:absolute;left:30px">9:41</span>
     <span style="position:absolute;right:24px;top:16px;display:flex;gap:5px;align-items:flex-end">
       ${[5, 7, 9, 11].map(h => `<i style="width:3px;height:${h}px;background:${c};border-radius:1px"></i>`).join('')}
       <i style="margin-left:5px;width:24px;height:11px;border:1.5px solid ${c};border-radius:3px;position:relative;opacity:.95"><i style="position:absolute;inset:1.5px;background:${c};border-radius:1px"></i></i></span>`);
};
const header = (title, sub, { back = false, right = '', h = 118 } = {}) =>
  ab(0, 0, 390, h, `background:${B};color:#fff`, statusBar(true) +
    (back ? ab(14, 54, 28, 28, '', I('back', 26, '#fff')) : '') +
    ab(back ? 48 : 20, 52, 300, 30, `font:700 21px/30px Prompt,sans-serif;white-space:nowrap`, esc(title)) +
    (sub ? ab(back ? 48 : 20, 84, 330, 20, `font:400 12.5px/20px 'IBM Plex Sans Thai',sans-serif;color:#DCE4FF;white-space:nowrap;overflow:hidden`, esc(sub)) : '') + right);
const tabs = (active) => {
  const T = [['home', L('หน้าแรก', 'Home')], ['brief', L('ฟรีแลนซ์', 'Freelancer')], ['user', L('บัญชี', 'Account')], ['menu', L('เพิ่มเติม', 'More')]];
  return ab(0, 763, 390, 80, `background:#fff;border-top:1px solid ${LINE}`,
    T.map(([ic, lb], i) => ab(i * 97.5, 10, 97.5, 50, `display:flex;flex-direction:column;align-items:center;gap:3px;color:${i === active ? B : '#98A2B3'};font:${i === active ? 600 : 500} 11px 'IBM Plex Sans Thai',sans-serif`, I(ic, 24) + `<span>${lb}</span>`)).join(''));
};
const pill = (txt, bg, fg, extra = '') => `<span style="display:inline-flex;align-items:center;gap:5px;background:${bg};color:${fg};border-radius:999px;padding:3px 10px;font:600 12px/18px 'IBM Plex Sans Thai',sans-serif;white-space:nowrap;${extra}">${txt}</span>`;
const hl = (x, y, w, h, o, r = 16) => o > 0.01 ? ab(x - 4, y - 4, w + 8, h + 8, `border:3px solid ${Y};border-radius:${r}px;box-shadow:0 0 0 ${6 * o}px rgba(255,206,45,.28),0 0 24px rgba(255,206,45,.6);opacity:${o}`) : '';
const field = (y, label, val, caret) =>
  ab(20, y, 350, 18, `font:600 12.5px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, esc(label)) +
  ab(20, y + 20, 350, 44, `border:1.5px solid ${caret ? B : LINE};border-radius:12px;background:#fff;font:500 15px/41px 'IBM Plex Sans Thai',sans-serif;color:${INK};padding:0 14px;white-space:nowrap;overflow:hidden`,
    esc(val) + (caret ? `<i style="display:inline-block;width:2px;height:18px;background:${B};vertical-align:-3px;margin-left:1px"></i>` : ''));
const btn = (x, y, w, h, txt, bg, fg, extra = '') => ab(x, y, w, h, `background:${bg};color:${fg};border-radius:14px;display:flex;align-items:center;justify-content:center;gap:8px;font:600 16px Prompt,sans-serif;${extra}`, txt);
const logoImg = (s) => `<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden;background:${B}"><img src="${A}siamez-logo.png" style="width:${s * 1.16}px;height:${s * 1.16}px;margin:${-s * 0.08}px;display:block"></div>`;
const avatar = (txt, s, bg = Y, fg = INK) => `<div style="width:${s}px;height:${s}px;border-radius:50%;background:${bg};color:${fg};display:flex;align-items:center;justify-content:center;font:700 ${s * 0.38}px Prompt,sans-serif">${txt}</div>`;

// ---------- data ----------
const NAME = () => L('สมชาย ใจดี', 'Somchai Jaidee');
const CLIENT = () => L('คุณแอนนา ก.', 'Anna K.');
const JOBS = () => [
  { ic: 'car', t: L('ต่อใบขับขี่', "Driver's licence renewal"), loc: L('บางนา', 'Bang Na'), cat: L('ใบขับขี่', 'Licence'), p: 1200 },
  { ic: 'doc', t: L('แปลสูติบัตร', 'Translate birth certificate'), loc: L('ออนไลน์', 'Online'), cat: L('แปลเอกสาร', 'Translation'), p: 900 },
  { ic: 'tool', t: L('ซ่อมก๊อกน้ำรั่ว', 'Fix a leaking tap'), loc: L('สุขุมวิท 24', 'Sukhumvit 24'), cat: L('งานช่าง', 'Handyman'), p: 600 },
  { ic: 'plane', t: L('รับส่งสนามบิน', 'Airport transfer'), loc: L('สุวรรณภูมิ', 'Suvarnabhumi'), cat: L('คนขับส่วนตัว', 'Private driver'), p: 1500 },
];
const STEPS = () => [L('รับงานแล้ว', 'Job accepted'), L('ยื่นเอกสารที่ขนส่ง', 'Submitted at DLT'), L('ตรวจสุขภาพ / ถ่ายรูป', 'Health check & photo'), L('รับใบขับขี่ใหม่', 'New licence issued')];

const jobCard = (j, x, y, o = {}) => ab(x, y, 358, 92, `background:#fff;border:1px solid ${LINE};border-radius:16px;box-shadow:0 2px 8px rgba(20,24,42,.05);${o.st || ''}`,
  ab(14, 16, 46, 46, `background:#E8EEFF;color:${B};border-radius:13px;display:flex;align-items:center;justify-content:center`, I(j.ic, 24)) +
  ab(72, 14, 200, 22, `font:600 15px/22px 'IBM Plex Sans Thai',sans-serif;color:${INK};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`, esc(j.t)) +
  ab(72, 40, 210, 18, `font:400 12.5px/18px 'IBM Plex Sans Thai',sans-serif;color:${MUT};white-space:nowrap`, `${esc(j.loc)} · ${esc(j.cat)}`) +
  ab(72, 62, 220, 20, '', o.chip || '') +
  ab(250, 14, 94, 24, `text-align:right;font:700 17px Prompt,sans-serif;color:${B}`, baht(j.p)));

// ---------- dashboard ----------
function dash(o = {}) {
  const J = JOBS(), sc = o.scroll || 0;
  let c = '';
  // revenue tracker
  c += ab(16, 132, 358, 130, `background:#fff;border-radius:18px;box-shadow:0 4px 16px rgba(20,24,42,.07);border:1px solid ${LINE}`,
    ab(18, 14, 250, 20, `font:600 14px 'IBM Plex Sans Thai',sans-serif;color:${INK}`, L('ติดตามรายได้', 'Revenue Tracker')) +
    ab(300, 14, 40, 20, `font:600 12px 'IBM Plex Sans Thai',sans-serif;color:${MUT};text-align:right`, 'THB') +
    ab(18, 48, 160, 18, `font:500 12.5px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, L('รายได้รวม', 'Total Earned')) +
    ab(18, 70, 160, 36, `font:700 27px Prompt,sans-serif;color:${B}`, baht(o.total ?? 11250)) +
    ab(196, 48, 150, 18, `font:500 12.5px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, L('รอเคลียร์', 'Pending Clearance')) +
    ab(196, 70, 150, 36, `font:700 27px Prompt,sans-serif;color:${AMBER}`, baht(o.pending ?? 0)) +
    ab(179, 50, 1, 56, `background:${LINE}`) + (o.revExtra || ''));
  // active jobs
  c += ab(20, 278, 300, 22, `font:700 17px Prompt,sans-serif;color:${INK}`, L('งานที่เปิดอยู่', 'Active Jobs'));
  if (o.activeEmpty !== undefined && o.activeEmpty > 0.01)
    c += ab(16, 306, 358, 80, `border:1.5px dashed #C9D3EC;border-radius:16px;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 24px;font:500 13px/19px 'IBM Plex Sans Thai',sans-serif;color:${MUT};opacity:${o.activeEmpty}`,
      L('ยังไม่มีงานที่กำลังทำ — รับงานจากฟีดด้านล่าง', 'No active jobs yet. Accept one from the feed below.'));
  c += o.activeHtml || '';
  // job feed
  c += ab(20, 402, 300, 22, `font:700 17px Prompt,sans-serif;color:${INK}`, L('ฟีดงาน', 'Job Feed'));
  c += ab(20, 426, 340, 18, `font:400 12px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, L('งานที่เปิดรับจากบริษัทบน SiamEZ', 'Open jobs posted by companies on SiamEZ.'));
  const ins = o.insert ?? 1; // 0..1 progress of job 1 appearing at the top
  const lift = o.lift ?? 0; // 0..1 job 1 leaving the feed (accepted)
  const shift = 102 * ins * (1 - lift);
  J.forEach((j, i) => {
    if (i === 0) {
      if (o.hideFirst) return;
      const op = ins * (1 - lift);
      if (op > 0.01) c += jobCard(j, 16, 452 - 20 * (1 - ins), { st: `opacity:${op};${o.firstSt || ''}`, chip: pill('⚡ ' + L('ใหม่', 'New'), '#FFF4CC', '#6B5200') });
    } else c += jobCard(j, 16, 452 + (i - 1) * 102 + shift, {});
  });
  // subscription card (below the feed, reached by scrolling)
  c += o.subHtml || '';
  let s = header(L('พอร์ทัลฟรีแลนซ์', 'Freelancer Portal'), L('ค้นหางาน ติดตามงานที่กำลังทำ และจัดการรายได้บน SiamEZ', 'Find jobs, track active work, and manage your earnings.'),
    { right: ab(300, 56, 76, 24, '', pill(I('check', 12, '#fff', false, 3) + L('ยืนยันแล้ว', 'Verified'), 'rgba(255,255,255,.18)', '#fff')) });
  return `<div style="position:absolute;inset:0;background:${SOFT}">` +
    ab(0, 118, 390, 645, 'overflow:hidden', `<div style="position:absolute;left:0;top:${-118 - sc}px;width:390px;height:1500px">${c}</div>`) +
    s + tabs(1) + (o.over || '') + '</div>';
}

// ---------- job detail ----------
function stepper(x, y, done, o = {}) {
  const S = STEPS();
  return S.map((s, i) => {
    const d = i < done, cur = i === done, f = o.fill && i === o.fill.i ? o.fill.p : null;
    const dd = f !== null ? f > 0.5 : d;
    const dot = dd ? `background:${B};color:#fff` : cur || f !== null ? `background:#fff;border:2.5px solid ${B}` : `background:#fff;border:2.5px solid #CFD6E6`;
    const ring = f !== null && f > 0.5 ? `<i style="position:absolute;inset:${-10 * (f - 0.5) * 2}px;border-radius:50%;border:2px solid ${Y};opacity:${1 - (f - 0.5) * 2}"></i>` : '';
    return (i < S.length - 1 ? ab(x + 11, y + i * 42 + 24, 2, 20, `background:${i < done - 1 || (dd && i < done) ? B : '#DCE2EF'}`) : '') +
      ab(x, y + i * 42, 24, 24, `border-radius:50%;display:flex;align-items:center;justify-content:center;box-sizing:border-box;${dot}`, (dd ? I('check', 14, '#fff', false, 3) : '') + ring) +
      ab(x + 36, y + i * 42 + 1, 280, 22, `font:${dd || cur ? 600 : 500} 14px/22px 'IBM Plex Sans Thai',sans-serif;color:${dd || cur ? INK : '#98A2B3'};white-space:nowrap`, esc(s));
  }).join('');
}
function jobDetail(o = {}) {
  const j = JOBS()[0];
  const st = o.status || pill(L('กำลังทำ', 'In progress'), '#FFF4CC', '#6B5200');
  let c = '';
  c += ab(16, 132, 358, 64, `background:#fff;border-radius:16px;border:1px solid ${LINE};display:flex;align-items:center;padding:0 14px;gap:12px`,
    avatar('A', 38, '#E8EEFF', B) + `<div style="flex:1"><div style="font:600 14px 'IBM Plex Sans Thai',sans-serif;color:${INK}">${esc(CLIENT())}</div><div style="font:400 12px 'IBM Plex Sans Thai',sans-serif;color:${MUT}">${L('ลูกค้า', 'Client')} · ★ 4.9</div></div>` +
    `<div style="display:flex;align-items:center;gap:6px;background:#E8EEFF;color:${B};border-radius:999px;padding:6px 12px;font:600 13px 'IBM Plex Sans Thai',sans-serif">${I('chat', 15)}${L('ข้อความ', 'Message')}</div>`);
  c += ab(16, 208, 358, 214, `background:#fff;border-radius:16px;border:1px solid ${LINE}`,
    ab(18, 14, 200, 20, `font:700 15px Prompt,sans-serif;color:${INK}`, L('ความคืบหน้า', 'Progress')) +
    ab(250, 14, 90, 20, `text-align:right;font:600 13px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, `${Math.min(o.done ?? 1, 4)}/4`) +
    stepper(18, 48, o.done ?? 1, o));
  const on = o.live ?? 0;
  c += ab(16, 434, 358, 112, `background:#fff;border-radius:16px;border:1px solid ${on > 0.5 ? B : LINE}`,
    ab(18, 14, 250, 22, `font:700 15px Prompt,sans-serif;color:${INK};display:flex;align-items:center;gap:8px`, I('nav', 18, B) + L('เริ่มการเดินทางแบบสด', 'Begin Live Transit')) +
    ab(290, 12, 52, 30, `border-radius:999px;background:${on > 0.5 ? B : '#D0D5DD'}`, ab(3 + 22 * on, 3, 24, 24, 'border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25)')) +
    ab(18, 44, 322, 56, `font:400 12.5px/18px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, on > 0.5
      ? `<b style="color:${B}">● ${L('กำลังแชร์ตำแหน่งแบบสด', 'Sharing live location')}</b><br>` + L('ลูกค้าจะได้รับอัปเดตตำแหน่งเมื่อคุณเคลื่อนที่อย่างมีนัยสำคัญ', 'Your client receives location updates when you move significantly.')
      : L('แชร์ตำแหน่งทุก 15 วินาทีขณะเดินทาง ระบบจะส่งอัปเดตเมื่อคุณเคลื่อนที่มากกว่า 50 เมตร', 'Share your location every 15 seconds while traveling. Updates are sent only when you move more than 50 meters.')));
  c += o.actions !== undefined ? o.actions :
    btn(16, 558, 358, 52, I('clip', 18) + L('อัปเดตความคืบหน้า', 'Update Progress'), '#fff', B, `border:2px solid ${B}`) +
    btn(16, 620, 358, 52, I('check', 18, INK, false, 3) + L('ทำเสร็จแล้ว', 'Mark as Done'), Y, INK);
  if (o.attach) c += ab(16, 686, 358, 20, `font:600 13px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, L('ไฟล์แนบ', 'Attachments')) + o.attach;
  const right = ab(250, 54, 130, 26, 'display:flex;justify-content:flex-end;gap:6px', (on > 0.5 ? pill('● ' + L('สด', 'Live'), '#EF4444', '#fff') : '') + st);
  return `<div style="position:absolute;inset:0;background:${SOFT}">` + c + header(j.t, `${j.loc} · ${baht(j.p)}`, { back: true, right }) + (o.over || '') + '</div>';
}
const receiptThumb = (x, y, s = 80) => ab(x, y, s, s, `background:#fff;border:1px solid ${LINE};border-radius:12px;padding:8px;box-sizing:border-box;box-shadow:0 2px 6px rgba(0,0,0,.08)`,
  `<div style="font:700 7px 'IBM Plex Sans Thai',sans-serif;color:${INK};line-height:1.2">${L('กรมการขนส่งทางบก', 'Dept. of Land Transport')}</div><div style="font:600 6.5px 'IBM Plex Sans Thai';color:${MUT}">${L('ใบเสร็จรับเงิน', 'Receipt')}</div>` +
  [0, 1, 2, 3].map(i => `<i style="display:block;height:3px;margin-top:5px;background:#E4E8F3;width:${[90, 70, 80, 50][i]}%"></i>`).join('') + `<div style="margin-top:4px;text-align:right;font:700 8px Prompt;color:${B}">฿505</div>`);
const photoThumb = (x, y, s = 80) => ab(x, y, s, s, `border-radius:12px;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,.12);background:url(${A}categories/driving-vehicle.jpg) center/cover`);

// ---------- taps ----------
function tapsHtml(t, list) {
  return list.map(([at, x, y]) => {
    const d = t - at;
    if (d < -0.18 || d > 0.7) return '';
    const dot = d < 0.25 ? `<i style="position:absolute;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(255,206,45,.55);border:3px solid ${Y};transform:scale(${d < 0 ? mix(1.25, 0.85, (d + 0.18) / 0.18) : 0.85});box-sizing:border-box"></i>` : '';
    const rp = d >= 0 ? `<i style="position:absolute;left:${x - 24}px;top:${y - 24}px;width:48px;height:48px;border-radius:50%;border:4px solid ${Y};box-sizing:border-box;transform:scale(${mix(0.6, 2.4, eo(d / 0.7))});opacity:${1 - d / 0.7}"></i>` : '';
    return dot + rp;
  }).join('');
}
const sparkles = (cx, cy, p, n = 10, r = 70, col = Y) => p <= 0 || p >= 1 ? '' : Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, d = r * eo(p);
  return `<i style="position:absolute;left:${cx + Math.cos(a) * d - 6}px;top:${cy + Math.sin(a) * d - 6}px;width:12px;height:12px;opacity:${1 - p};color:${col}">${I('star', 12, i % 2 ? Y : B, true)}</i>`;
}).join('');
const confetti = (cx, cy, p) => p <= 0 || p >= 1 ? '' : Array.from({ length: 18 }, (_, i) => {
  const a = -Math.PI / 2 + ((i / 17) - 0.5) * 2.6, v = 90 + (i * 37) % 60, x = cx + Math.cos(a) * v * p, y = cy + Math.sin(a) * v * p + 160 * p * p;
  return `<i style="position:absolute;left:${x}px;top:${y}px;width:8px;height:12px;background:${[Y, B, '#22C55E', '#F472B6'][i % 4]};transform:rotate(${i * 47 + p * 400}deg);opacity:${1 - p}"></i>`;
}).join('');
const dim = o => o > 0.01 ? `<div style="position:absolute;inset:0;background:rgba(10,14,30,${0.45 * o})"></div>` : '';
const sheet = (top, inner, h = 843) => `<div style="position:absolute;left:0;top:${top}px;width:390px;height:${h}px;background:#fff;border-radius:24px 24px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.18)">${ab(171, 10, 48, 5, 'background:#D0D5DD;border-radius:3px')}${inner}</div>`;
const xf = (a, b, p) => p <= 0 ? a : p >= 1 ? b : a + `<div style="position:absolute;inset:0;opacity:${p}">${b}</div>`;

// ================= SCENES =================
// Each scene: {d, cap:[th,en], sub:[[a,b,th,en]], f(t)->{ui, cam, taps, ev, ...}}
const DEF = [195, 421.5];
const SC = [];

// 1 HOOK -------------------------------------------------------
SC.push({ d: 5, cap: ['เปลี่ยนทักษะเป็นรายได้', 'Turn your skills into income'],
  sub: [[0.2, 2.4, 'เปลี่ยนทักษะของคุณให้เป็นรายได้', 'Turn your skills into income.'], [2.4, 4.8, 'มาเริ่มเป็นฟรีแลนซ์กับ SiamEZ กันเลย', "Here's how to start as a SiamEZ freelancer."]],
  ev: [[0, 'whoosh'], [0.35, 'whoosh'], [0.7, 'whoosh'], [2.2, 'whoosh'], [2.9, 'pop']],
  f(t) {
    const P3 = [['driving-vehicle', L('ใบขับขี่ & ทะเบียนรถ', 'Licences & registration')], ['home-property', L('งานช่าง', 'Handyman work')], ['translation-documents', L('แปลเอกสาร', 'Translation')]];
    const out = P(t, 2.0, 2.5);
    const full = P3.map(([img, lb], i) => {
      const p = PO(t, i * 0.35, i * 0.35 + 0.45), dir = i % 2 ? 1 : -1;
      return `<div style="position:absolute;left:90px;top:${440 + i * 360}px;width:900px;height:330px;border-radius:36px;overflow:hidden;border:6px solid ${B};
        transform:translateX(${dir * 1100 * (1 - p) + -dir * 60 * out}px) scale(${1 + 0.04 * t});opacity:${1 - out};box-shadow:0 20px 50px rgba(20,40,120,.25)">
        <div style="position:absolute;inset:0;background:url(${A}categories/${img}.jpg) center/cover;transform:scale(${1.08 - 0.03 * t})"></div>
        <div style="position:absolute;left:28px;bottom:26px;background:${Y};color:${INK};border-radius:999px;padding:10px 28px;font:700 40px Prompt,sans-serif">${esc(lb)}</div></div>`;
    }).join('');
    const ph = P(t, 2.2, 2.9);
    const g = P(t, 2.7, 3.4);
    const ui = `<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 40%,#3E69E0,${B} 60%,${BD})">${statusBar(true)}
      <div style="position:absolute;left:95px;top:${250 - 20 * g}px;transform:scale(${mix(0.6, 1, g) + 0.04 * pulse(t, 3.4, 0.6)});opacity:${g}">${logoImg(200)}</div>
      ${ab(0, 480, 390, 50, `text-align:center;color:#fff;font:700 40px Prompt,sans-serif;opacity:${P(t, 3.1, 3.6)}`, 'SiamEZ')}
      ${ab(0, 530, 390, 30, `text-align:center;color:${Y};font:600 16px 'IBM Plex Sans Thai',sans-serif;opacity:${P(t, 3.4, 3.9)}`, L('ฟรีแลนซ์ · หางาน ทำงาน รับเงิน', 'Freelancer · Find jobs, do work, get paid'))}</div>`;
    return { full, ui, ph: { o: ph, dy: 260 * (1 - ph), s: mix(0.8, 1, ph) } };
  } });

// 2 DOWNLOAD & SIGN UP ----------------------------------------
SC.push({ d: 10, cap: ['สมัครง่าย ในไม่กี่นาที', 'Sign up in minutes'],
  sub: [[0.2, 3.0, 'ดาวน์โหลด SiamEZ เลือกภาษาไทยหรืออังกฤษ', 'Download SiamEZ and pick ไทย or English.'], [3.0, 6.6, 'แตะ สมัครสมาชิก แล้วเลือกประเภทบัญชี ฟรีแลนซ์', 'Tap Sign Up and choose Account type: Freelancer.'],
    [6.6, 8.8, 'กรอกชื่อ อีเมล เบอร์โทร และรหัสผ่าน', 'Enter your name, email, phone and password,'], [8.8, 9.9, 'หรือใช้ Google หรือ LINE ก็ได้', 'or continue with Google or LINE.']],
  taps: [[0.8, 190, 208], [1.95, 190, 208], [2.7, UI_LANG === 'th' ? 296 : 348, 72], [3.6, 262, 738], [5.0, 195, 173]],
  ev: [[1.8, 'pop'], [2.75, 'swish']],
  cam: [[0, 1, ...DEF], [0.3, 1.35, 190, 230], [2.0, 1.35, 190, 230], [2.3, 1.55, 300, 140], [2.95, 1.55, 300, 140], [3.25, 1.25, 220, 640], [3.8, 1.25, 220, 640], [4.1, 1.05, ...DEF], [4.4, 1.5, 195, 190], [6.2, 1.5, 195, 190], [6.7, 1.3, 195, 380], [8.7, 1.3, 195, 380], [9.2, 1.3, 195, 640], [10, 1.3, 195, 640]],
  f(t) {
    // store page
    const prog = cl((t - 1.0) / 0.8);
    const store = `<div style="position:absolute;inset:0;background:#fff">${statusBar(false)}
      ${ab(24, 110, 100, 100, 'border-radius:24px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.15)', logoImg(100))}
      ${ab(138, 112, 230, 30, `font:700 24px Prompt,sans-serif;color:${INK}`, 'SiamEZ')}
      ${ab(138, 144, 230, 20, `font:400 13px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, 'Making life in Thailand EZ')}
      ${t < 1.0 ? ab(138, 190, 104, 36, `background:${B};color:#fff;border-radius:999px;text-align:center;font:700 15px/36px Prompt,sans-serif`, L('ติดตั้ง', 'GET')) :
        t < 1.8 ? ab(172, 190, 36, 36, `border-radius:50%;background:conic-gradient(${B} ${prog * 360}deg,#E4E8F3 0)`, ab(4, 4, 28, 28, 'background:#fff;border-radius:50%')) :
          ab(138, 190, 104, 36, `background:#E8EEFF;color:${B};border-radius:999px;text-align:center;font:700 15px/36px Prompt,sans-serif`, L('เปิด', 'OPEN'))}
      ${ab(24, 246, 342, 30, `display:flex;justify-content:space-between;font:600 13px 'IBM Plex Sans Thai',sans-serif;color:${MUT};border-top:1px solid ${LINE};padding-top:10px`, `<span>★ 4.8</span><span>${L('ภาษา: ไทย, อังกฤษ', 'Thai, English')}</span><span>${L('ฟรี', 'Free')}</span>`)}
      ${['driving-vehicle', 'translation-documents', 'home-property'].map((im, i) => ab(24 + i * 118, 300, 106, 220, `border-radius:16px;background:url(${A}categories/${im}.jpg) center/cover`)).join('')}
      ${ab(24, 540, 342, 120, `font:400 14px/22px 'IBM Plex Sans Thai',sans-serif;color:${INK}`, L('หางานบริการ อัปเดตลูกค้าแบบสด และรับเงินเมื่องานได้รับการอนุมัติ', 'Pick up service jobs, update clients live and get paid when the work is approved.'))}</div>`;
    // login
    const flipped = t >= 2.75;
    const lg = flipped ? UI_LANG : (UI_LANG === 'th' ? 'en' : 'th');
    const login = withLang(lg, () => `<div style="position:absolute;inset:0;background:#fff">
      ${ab(0, 0, 390, 300, `background:${B}`, statusBar(true) + ab(150, 92, 90, 90, '', logoImg(90)) + ab(0, 190, 390, 40, 'text-align:center;color:#fff;font:700 28px Prompt,sans-serif', 'SiamEZ'))}
      ${ab(264, 56, 112, 34, 'background:rgba(255,255,255,.18);border-radius:999px;display:flex;padding:3px;box-sizing:border-box', ['ไทย', 'EN'].map((x, i) => `<div style="flex:1;border-radius:999px;text-align:center;font:600 13px/28px 'IBM Plex Sans Thai',sans-serif;${(i === 0) === (lg === 'th') ? `background:#fff;color:${B}` : 'color:#fff'}">${x}</div>`).join(''))}
      ${ab(0, 270, 390, 600, 'background:#fff;border-radius:28px 28px 0 0')}
      ${ab(24, 300, 340, 34, `font:700 24px Prompt,sans-serif;color:${INK}`, L('เข้าสู่ระบบ', 'Log in'))}
      ${field(346, L('อีเมล', 'Email'), '', false)}${field(416, L('รหัสผ่าน', 'Password'), '', false)}
      ${btn(20, 494, 350, 50, L('เข้าสู่ระบบ', 'Log in'), B, '#fff')}
      ${ab(0, 562, 390, 20, `text-align:center;font:500 12.5px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, L('หรือเข้าสู่ระบบด้วย', 'or continue with'))}
      ${btn(20, 590, 170, 46, '<b style="font:700 18px Arial;color:#4285F4">G</b> Google', '#fff', INK, `border:1.5px solid ${LINE};font-size:14px`)}
      ${btn(200, 590, 170, 46, 'LINE', '#06C755', '#fff', 'font-size:14px')}
      ${ab(0, 726, 390, 24, `text-align:center;font:500 14px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, `${L('ยังไม่มีบัญชี?', "Don't have an account?")} <b style="color:${B}">${L('สมัครที่นี่', 'Sign up here')}</b>`)}</div>`);
    // sign up
    const sel = t >= 5.05;
    const ty = (a, b, s) => typed(s, (t - a) / (b - a));
    const glow = P(t, 9.0, 9.3) * (1 - P(t, 9.85, 10));
    const types = [L('ลูกค้า', 'Customer'), L('ฟรีแลนซ์', 'Freelancer'), L('องค์กร', 'Corporate')];
    const signup = `<div style="position:absolute;inset:0;background:#fff">${header(L('สมัครสมาชิก', 'Sign Up'), '', { back: true, h: 108 })}
      ${ab(20, 124, 300, 18, `font:600 12.5px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, L('ประเภทบัญชี', 'Account type'))}
      ${ab(16, 148, 358, 50, `background:${SOFT};border-radius:14px;display:flex;padding:4px;box-sizing:border-box;gap:4px`, types.map((x, i) => {
        const on = i === 1 ? sel : i === 0 && !sel;
        return `<div style="flex:1;border-radius:11px;text-align:center;font:600 14px/42px 'IBM Plex Sans Thai',sans-serif;${on ? `background:${i === 1 ? B : '#fff'};color:${i === 1 ? '#fff' : INK};box-shadow:0 2px 6px rgba(0,0,0,.08)` : `color:${MUT}`}">${x}</div>`;
      }).join(''))}
      ${field(212, L('ชื่อ-นามสกุล', 'Full name'), ty(6.9, 7.5, NAME()), t > 6.9 && t < 7.55)}
      ${field(282, L('อีเมล', 'Email'), ty(7.55, 8.15, 'somchai@example.com'), t >= 7.55 && t < 8.2)}
      ${field(352, L('โทรศัพท์', 'Phone'), ty(8.2, 8.55, '081 234 5678'), t >= 8.2 && t < 8.6)}
      ${field(422, L('รหัสผ่าน', 'Password'), ty(8.6, 8.9, '••••••••••'), t >= 8.6 && t < 8.95)}
      ${btn(20, 504, 350, 52, L('สมัครสมาชิก', 'Sign Up'), B, '#fff')}
      ${ab(0, 574, 390, 20, `text-align:center;font:500 12.5px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, L('หรือเข้าสู่ระบบด้วย', 'or continue with'))}
      ${btn(20, 602, 350, 48, '<b style="font:700 19px Arial;color:#4285F4">G</b>' + L('เข้าสู่ระบบด้วย Google', 'Continue with Google'), '#fff', INK, `border:1.5px solid ${LINE};font-size:15px`)}
      ${btn(20, 660, 350, 48, L('เข้าสู่ระบบด้วย LINE', 'Continue with LINE'), '#06C755', '#fff', 'font-size:15px')}
      ${hl(20, 602, 350, 106, glow)}${hl(16, 148, 358, 50, pulse(t, 4.95, 0.9))}</div>`;
    let ui = xf(store, login, P(t, 2.0, 2.25));
    if (t >= 3.8) ui = xf(login, signup, P(t, 3.8, 4.05));
    if (t >= 4.05) ui = signup;
    return { ui };
  } });

// 3 GET VERIFIED ----------------------------------------------
SC.push({ d: 7, cap: ['ยืนยันตัวตน ลูกค้ามั่นใจ', 'Get verified. Earn trust.'],
  sub: [[0.2, 2.6, 'กรอกโปรไฟล์ให้ครบ', 'Complete your profile.'], [2.6, 5.0, 'เมื่อสถานะเปลี่ยนจาก รอการยืนยัน เป็น ยืนยันแล้ว', 'When your status changes from Verification pending to Verified,'], [5.0, 6.8, 'ลูกค้าก็มั่นใจในตัวคุณมากขึ้น', 'clients know they can trust you.']],
  ev: [[1.4, 'tick'], [2.5, 'tick'], [3.8, 'success']],
  cam: [[0, 1, ...DEF], [0.4, 1.25, 195, 400], [3.0, 1.25, 195, 400], [3.5, 1.65, 195, 240], [6.2, 1.65, 195, 240], [6.9, 1, ...DEF], [7, 1, ...DEF]],
  f(t) {
    const pct = Math.round(mix(60, 100, P(t, 0.4, 2.6)));
    const items = [L('รูปโปรไฟล์', 'Profile photo'), L('ทักษะและบริการ', 'Skills & services'), L('พื้นที่ให้บริการ', 'Service area'), L('เอกสารยืนยันตัวตน', 'ID document')];
    const done = [1, 1, t >= 1.4, t >= 2.5];
    const v = t >= 3.8, pp = pulse(t, 3.8, 0.45);
    const badge = v ? pill(I('check', 14, '#fff', false, 3) + L('ยืนยันแล้ว', 'Verified'), B, '#fff', `font-size:15px;padding:6px 16px;transform:scale(${1 + 0.25 * pp})`)
      : pill(I('clock', 14, AMBER) + L('รอการยืนยัน', 'Verification pending'), '#FFF4D6', AMBER, 'font-size:15px;padding:6px 16px');
    const ui = `<div style="position:absolute;inset:0;background:${SOFT}">
      ${ab(0, 0, 390, 200, `background:${B}`, statusBar(true) + ab(153, 50, 84, 84, 'border:4px solid #fff;border-radius:50%;overflow:hidden', avatar(L('สช', 'SJ'), 76)) + ab(0, 142, 390, 28, 'text-align:center;color:#fff;font:700 20px Prompt,sans-serif', esc(NAME())) + ab(0, 170, 390, 20, "text-align:center;color:#DCE4FF;font:500 13px 'IBM Plex Sans Thai',sans-serif", L('ฟรีแลนซ์ · ใบขับขี่ แปลเอกสาร คนขับ', 'Freelancer · Licences, translation, driving')))}
      ${ab(0, 214, 390, 40, 'display:flex;justify-content:center', badge)}
      ${sparkles(195, 232, cl((t - 3.8) / 0.9), 12, 110)}
      ${ab(16, 270, 358, 236, `background:#fff;border-radius:18px;border:1px solid ${LINE}`,
        ab(18, 16, 240, 22, `font:700 15px Prompt,sans-serif;color:${INK}`, L('ความสมบูรณ์ของโปรไฟล์', 'Profile completeness')) +
        ab(270, 14, 70, 24, `text-align:right;font:700 18px Prompt,sans-serif;color:${B}`, pct + '%') +
        ab(18, 48, 322, 10, '#E8EEFF;background:#E8EEFF;border-radius:5px;overflow:hidden', `<i style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg,${B},#5B7FE8);border-radius:5px"></i>`) +
        items.map((s, i) => ab(18, 76 + i * 38, 322, 28, `display:flex;align-items:center;gap:10px;font:500 14px 'IBM Plex Sans Thai',sans-serif;color:${done[i] ? INK : MUT}`,
          `<i style="width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;${done[i] ? `background:${GREEN}` : 'border:2px solid #CFD6E6;box-sizing:border-box'}">${done[i] ? I('check', 14, '#fff', false, 3) : ''}</i>${esc(s)}`)).join(''))}
      ${ab(16, 520, 358, 70, `background:#FFF8DC;border-radius:16px;display:flex;align-items:center;gap:12px;padding:0 16px;box-sizing:border-box;font:500 13px/19px 'IBM Plex Sans Thai',sans-serif;color:#5C4700`, I('shield', 26, '#8A6A00') + L('โปรไฟล์ที่ครบและยืนยันแล้ว ทำให้ลูกค้าไว้วางใจและเลือกคุณมากขึ้น', 'A complete, verified profile helps clients trust you and choose you.'))}
      ${tabs(2)}</div>`;
    return { ui };
  } });

// 4 DASHBOARD TOUR --------------------------------------------
SC.push({ d: 10, cap: ['งาน · งานที่ทำ · รายได้ ครบในที่เดียว', 'Jobs, work and earnings in one place'],
  sub: [[0.2, 2.0, 'เปิดแท็บ ฟรีแลนซ์', 'Open the Freelancer tab.'], [2.0, 4.8, 'ที่นี่มีฟีดงานที่เปิดรับบน SiamEZ', "Here's the Job Feed of open jobs on SiamEZ,"], [4.8, 7.0, 'งานที่เปิดอยู่ที่คุณกำลังทำ', 'your Active Jobs,'], [7.0, 9.8, 'และติดตามรายได้ ทั้งรายได้รวมและยอดรอเคลียร์ เป็นเงินบาท', 'and the Revenue Tracker: Total Earned and Pending Clearance in baht.']],
  taps: [[0.6, 146, 795]], ev: [[2.0, 'trumpet']],
  cam: [[0, 1, ...DEF], [1.6, 1, ...DEF], [2.4, 1.3, 195, 560], [4.6, 1.3, 195, 560], [5.1, 1.5, 195, 340], [6.8, 1.5, 195, 340], [7.3, 1.55, 195, 197], [9.5, 1.55, 195, 197], [10, 1.2, 195, 330]],
  f(t) {
    if (t < 0.85) return { ui: SC[2].f(6.99).ui };
    const ins = P(t, 2.0, 2.45);
    const toastY = t < 2.0 ? -80 : mix(-80, 50, PO(t, 2.0, 2.35)) - 140 * P(t, 4.2, 4.6);
    const toast = ab(16, toastY, 358, 56, `background:${INK};color:#fff;border-radius:16px;display:flex;align-items:center;padding:0 16px;gap:10px;font:600 14px 'IBM Plex Sans Thai',sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.3)`,
      `<span style="color:${Y}">${I('bolt', 20, Y, true)}</span>` + L('⚡ มีงาน ใบขับขี่ ใหม่!', "⚡ New job posted in Driver's licence!").replace('⚡ ', ''));
    const cnt = P(t, 7.4, 8.4);
    const o = { insert: ins, activeEmpty: 1, total: 11250 * cnt, pending: 0,
      revExtra: '', over: toast };
    let ui = dash(o);
    // highlight rings in scrolled coordinates (scroll=0 so same as screen)
    ui += hl(16, 398, 358, 360, P(t, 2.3, 2.6) * (1 - P(t, 4.6, 4.9)), 18) + hl(16, 274, 358, 116, P(t, 5.0, 5.3) * (1 - P(t, 6.9, 7.2)), 18) + hl(16, 132, 358, 130, P(t, 7.3, 7.6) * (1 - P(t, 9.6, 9.9)), 20);
    return { ui: xf(SC[2].f(6.99).ui, ui, P(t, 0.85, 1.1)) };
  } });

// 5 ACCEPT A JOB ----------------------------------------------
SC.push({ d: 9, cap: ['แตะ “รับงาน” เริ่มทำได้เลย', "Tap Accept Job. You're on."],
  sub: [[0.2, 1.6, 'เจองานที่ใช่ แตะดูรายละเอียด', 'Found a good fit? Tap to preview'], [1.6, 4.8, 'ราคา และข้อมูลลูกค้า', 'the details, price and client,'], [4.8, 6.4, 'แล้วกด รับงาน', 'then tap Accept Job.'], [6.4, 8.8, 'งานจะย้ายไปอยู่ในงานที่เปิดอยู่ทันที', 'It moves straight into Active Jobs.']],
  taps: [[0.6, 195, 498], [5.8, 195, 692]], ev: [[0.8, 'swish'], [7.5, 'pop']],
  cam: [[0, 1, ...DEF], [1.3, 1, ...DEF], [1.8, 1.3, 195, 560], [5.1, 1.3, 195, 560], [5.5, 1.45, 195, 660], [6.1, 1.45, 195, 660], [6.6, 1.15, 195, 400], [8.3, 1.25, 195, 346], [9, 1, ...DEF]],
  f(t) {
    const J = JOBS()[0];
    const st = t < 0.8 ? 843 : mix(843, 330, PO(t, 0.8, 1.25));
    const sd = P(t, 6.1, 6.5);
    const sTop = mix(st, 843, sd);
    const rows = [[L('หมวดหมู่', 'Category'), J.cat], [L('งบประมาณ', 'Budget'), baht(J.p)], [L('สถานที่', 'Location'), L('สำนักงานขนส่ง บางนา', 'DLT office, Bang Na')], [L('ลูกค้า', 'Client'), `${esc(CLIENT())} · ★ 4.9`]];
    const sh = sheet(sTop,
      ab(20, 28, 350, 20, `font:600 13px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, L('ดูรายละเอียดงาน', 'Job preview')) +
      ab(20, 52, 350, 32, `font:700 23px Prompt,sans-serif;color:${INK}`, esc(J.t)) +
      rows.map(([k, v], i) => {
        const h = pulse(t, 1.6 + i * 0.8, 0.9);
        return ab(12, 100 + i * 52, 366, 46, `border-radius:12px;background:rgba(255,206,45,${0.35 * h});display:flex;justify-content:space-between;align-items:center;padding:0 10px;box-sizing:border-box;border-bottom:1px solid ${LINE}`,
          `<span style="font:500 14px 'IBM Plex Sans Thai',sans-serif;color:${MUT}">${k}</span><span style="font:600 15px 'IBM Plex Sans Thai',sans-serif;color:${INK}">${v}</span>`);
      }).join('') +
      btn(20, 336, 350, 56, I('check', 20, INK, false, 3) + L('รับงาน', 'Accept job'), Y, INK, `font-size:18px;box-shadow:0 6px 18px rgba(255,206,45,.5);transform:scale(${1 - 0.04 * pulse(t, 5.75, 0.25)})`));
    const mv = P(t, 6.6, 7.5);
    const accepted = t >= 6.55;
    const flyY = mix(452, 306, mv);
    const activeCard = accepted ? jobCard(J, 16, flyY, { st: `box-shadow:0 ${12 * (1 - mv) + 2}px ${30 * (1 - mv) + 8}px rgba(20,24,42,${0.25 - 0.15 * mv});border-color:${mv > 0.99 ? B : LINE}`, chip: pill(L('กำลังทำ', 'In progress'), '#FFF4CC', '#6B5200') }) : '';
    const ui = dash({ insert: 1, lift: accepted ? mv : 0, hideFirst: accepted, activeEmpty: 1 - P(t, 6.6, 7.0), activeHtml: activeCard + confetti(195, 330, cl((t - 7.5) / 1.0)),
      firstSt: `transform:scale(${1 - 0.03 * pulse(t, 0.55, 0.3)})`,
      over: dim(cl((sTop < 843 ? (843 - sTop) / 513 : 0))) + (sTop < 843 ? sh : '') });
    return { ui };
  } });

// 6 UPDATE PROGRESS -------------------------------------------
SC.push({ d: 11, cap: ['อัปเดตลูกค้าได้ทุกขั้นตอน', 'Keep clients updated, step by step'],
  sub: [[0.2, 1.9, 'ระหว่างทำงาน แตะ อัปเดตความคืบหน้า', 'As you work, tap Update Progress.'], [1.9, 4.7, 'เลือกขั้นตอนปัจจุบัน แล้วเพิ่มหมายเหตุ', 'Pick the current step and add notes,'], [4.7, 6.9, 'แนบรูปหรือใบเสร็จ เช่น ใบเสร็จกรมการขนส่ง', 'attach photos or receipts such as DLT receipts,'], [6.9, 10.8, 'แล้วลูกค้าจะเห็นสถานะอัปเดตแบบเรียลไทม์', "and the client's tracker updates live."]],
  taps: [[1.0, 195, 584], [2.2, 288, 440], [5.0, 56, 702], [6.5, 195, 786]], ev: [[1.2, 'swish'], [5.3, 'pop'], [5.7, 'pop'], [8.3, 'notify']],
  cam: [[0, 1, ...DEF], [0.5, 1.3, 195, 560], [1.2, 1.3, 195, 560], [1.7, 1.35, 195, 520], [2.4, 1.45, 240, 470], [4.6, 1.45, 240, 500], [5.0, 1.4, 160, 690], [6.0, 1.3, 195, 720], [6.6, 1.3, 195, 720], [7.0, 1, ...DEF]],
  f(t) {
    const S0 = 300;
    const st = t < 1.2 ? 843 : mix(843, S0, PO(t, 1.2, 1.6));
    const sTop = mix(st, 843, P(t, 6.7, 7.0));
    const chosen = t >= 2.25 ? 1 : -1;
    const chips = STEPS().map((s, i) => ab(16 + (i % 2) * 187, 120 + Math.floor(i / 2) * 48, 171, 40, `border-radius:12px;display:flex;align-items:center;justify-content:center;font:600 13px 'IBM Plex Sans Thai',sans-serif;${i === chosen ? `background:${B};color:#fff` : i < 1 ? `background:#E8EEFF;color:${B}` : `border:1.5px solid ${LINE};color:${INK}`}`, `${i + 1}. ${esc(s)}`)).join('');
    const note = typed(L('ยื่นเอกสารที่ขนส่งแล้ว รอถ่ายรูป', 'Submitted at DLT, waiting for photo'), (t - 2.6) / 2.0);
    const th1 = t >= 5.3, th2 = t >= 5.7;
    const sh = sheet(sTop,
      ab(20, 26, 350, 28, `font:700 20px Prompt,sans-serif;color:${INK}`, L('อัปเดตความคืบหน้า', 'Update Progress')) +
      ab(20, 56, 350, 36, `font:400 12.5px/18px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, L('เลือกขั้นตอนปัจจุบัน เพิ่มหมายเหตุ และแนบใบเสร็จหรือรูปรถ', 'Select the current step, add notes, and attach DLT receipts or vehicle photos.')) +
      ab(20, 98, 300, 18, `font:600 12.5px 'IBM Plex Sans Thai',sans-serif;color:${INK}`, L('ขั้นตอนปัจจุบัน', 'Current step')) + chips +
      ab(20, 222, 300, 18, `font:600 12.5px 'IBM Plex Sans Thai',sans-serif;color:${INK}`, L('หมายเหตุ', 'Notes')) +
      ab(16, 244, 358, 76, `border:1.5px solid ${t > 2.5 && t < 4.8 ? B : LINE};border-radius:12px;padding:10px 12px;box-sizing:border-box;font:500 14.5px/21px 'IBM Plex Sans Thai',sans-serif;color:${INK}`, esc(note) + (t > 2.5 && t < 4.8 ? `<i style="display:inline-block;width:2px;height:17px;background:${B};vertical-align:-3px"></i>` : '')) +
      ab(20, 336, 300, 18, `font:600 12.5px 'IBM Plex Sans Thai',sans-serif;color:${INK}`, L('ไฟล์แนบ', 'Attachments')) +
      ab(16, 362, 80, 80, `border:2px dashed #B8C4E4;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:${B};font:600 11px 'IBM Plex Sans Thai',sans-serif`, I('cam', 24) + L('แนบไฟล์', 'Attach')) +
      (th1 ? `<div style="position:absolute;left:0;top:0;transform:scale(${mix(0.6, 1, PO(t, 5.3, 5.55))});transform-origin:146px 402px">${receiptThumb(106, 362)}</div>` : '') +
      (th2 ? `<div style="position:absolute;left:0;top:0;transform:scale(${mix(0.6, 1, PO(t, 5.7, 5.95))});transform-origin:236px 402px">${photoThumb(196, 362)}</div>` : '') +
      btn(16, 460, 358, 52, L('บันทึกการอัปเดต', 'Save update'), B, '#fff'));
    const fill = t >= 8.3 ? { i: 1, p: cl((t - 8.0) / 0.6) } : null;
    const attach = t >= 7.0 ? receiptThumb(16, 712, 64) + photoThumb(88, 712, 64) : '';
    const left = jobDetail({ done: fill && fill.p > 0.5 ? 2 : 1, fill, attach,
      over: dim(sTop < 843 ? (843 - sTop) / 543 : 0) + (sTop < 843 ? sh : '') });
    // client view
    const ban = t < 8.3 ? -120 : mix(-120, 48, PO(t, 8.3, 8.65));
    const right = `<div style="position:absolute;inset:0;background:${SOFT}">${header(L('ติดตามเคส', 'Track your case'), L('มุมมองของลูกค้า', "Client's view"), { h: 108 })}
      ${ab(16, 124, 358, 92, `background:#fff;border-radius:16px;border:1px solid ${LINE};padding:14px 16px;box-sizing:border-box`, `<div style="font:700 16px Prompt,sans-serif;color:${INK}">${esc(JOBS()[0].t)}</div><div style="font:400 12.5px 'IBM Plex Sans Thai',sans-serif;color:${MUT};margin-top:4px">${L('ผู้ประสานงาน', 'Assigned coordinator')}: ${esc(NAME())} ${I('shield', 13, B)}</div>`)}
      ${ab(16, 228, 358, 214, `background:#fff;border-radius:16px;border:1px solid ${LINE}`, ab(18, 14, 200, 20, `font:700 15px Prompt,sans-serif;color:${INK}`, L('สถานะ', 'Status')) + ab(260, 14, 80, 20, '', pill('● ' + L('สด', 'Live'), '#E8EEFF', B)) + stepper(18, 48, fill && fill.p > 0.5 ? 2 : 1, { fill }))}
      ${t >= 8.6 ? ab(16, 456, 358, 100, `background:#fff;border-radius:16px;border:1px solid ${LINE};padding:12px;box-sizing:border-box;display:flex;gap:10px;opacity:${P(t, 8.6, 8.9)}`, receiptThumb(0, 0, 76).replace('position:absolute;left:0px;top:0px;', 'position:relative;flex:none;') + `<div style="font:500 13px/19px 'IBM Plex Sans Thai',sans-serif;color:${INK}"><b>${L('ยื่นเอกสารที่ขนส่ง', 'Submitted at DLT')}</b><br><span style="color:${MUT}">${L('ยื่นเอกสารที่ขนส่งแล้ว รอถ่ายรูป', 'Submitted at DLT, waiting for photo')}</span></div>`) : ''}
      ${ab(12, ban, 366, 74, `background:rgba(255,255,255,.97);border-radius:18px;box-shadow:0 10px 30px rgba(0,0,0,.2);display:flex;align-items:center;gap:12px;padding:0 14px;box-sizing:border-box`,
        `<div style="flex:none">${logoImg(40)}</div><div style="font:500 13px/18px 'IBM Plex Sans Thai',sans-serif;color:${INK}"><b>SiamEZ</b><br>${L('อัปเดตใหม่: ยื่นเอกสารที่ขนส่งแล้ว', 'New update: Submitted at DLT')}</div>`)}</div>`;
    const sp = P(t, 7.0, 7.7);
    return { ui: left, ui2: t >= 7.0 ? right : null, split: sp };
  } });

// 7 LIVE TRANSIT & CHAT ---------------------------------------
SC.push({ d: 9, cap: ['แชร์ตำแหน่งสด + แชทกับลูกค้า', 'Live location + instant chat'],
  sub: [[0.2, 2.4, 'ระหว่างเดินทาง เปิด การเดินทางแบบสด', 'Heading to the client? Turn on Live Transit.'], [2.4, 4.2, 'ระบบแชร์ตำแหน่งทุก 15 วินาที', 'Your location is shared every 15 seconds,'], [4.2, 5.9, 'เฉพาะเมื่อคุณเคลื่อนที่', "only when you've moved."], [5.9, 8.8, 'และคุยกับลูกค้าได้ทันทีในแชท', 'And you can message the client right away.']],
  taps: [[0.8, 330, 461], [1.6, 195, 478], [6.0, 318, 770], [7.1, 352, 796]], ev: [[3.0, 'blip'], [4.2, 'blip'], [5.4, 'blip'], [7.15, 'send'], [8.0, 'notify']],
  cam: [[0, 1, ...DEF], [0.4, 1.35, 260, 480], [0.9, 1.35, 260, 480], [1.2, 1.2, 195, 440], [1.8, 1.2, 195, 440], [2.3, 1, ...DEF], [5.6, 1.1, 230, 520], [6.2, 1.1, 230, 520], [6.6, 1.2, 195, 640], [8.8, 1.2, 195, 640], [9, 1.2, 195, 640]],
  f(t) {
    const on = P(t, 1.75, 1.95);
    const modal = t > 1.0 && t < 1.85 ? dim(P(t, 1.0, 1.15) * (1 - P(t, 1.7, 1.85))) + ab(45, 330, 300, 210, `background:rgba(245,245,247,.98);border-radius:16px;text-align:center;overflow:hidden;opacity:${P(t, 1.0, 1.15) * (1 - P(t, 1.7, 1.85))};transform:scale(${mix(1.1, 1, P(t, 1.0, 1.15))})`,
      `<div style="padding:18px 18px 12px;font:600 15px/21px 'IBM Plex Sans Thai',sans-serif;color:#000">${L('อนุญาตให้ “SiamEZ” ใช้ตำแหน่งของคุณ?', 'Allow “SiamEZ” to use your location?')}</div><div style="font:400 12px/17px 'IBM Plex Sans Thai',sans-serif;color:#333;padding:0 18px 12px">${L('เพื่อแชร์ตำแหน่งกับลูกค้าระหว่างเดินทาง', 'To share your location with clients while traveling.')}</div>` +
      [L('อนุญาตขณะใช้แอป', 'Allow While Using App'), L('ไม่อนุญาต', "Don't Allow")].map(x => `<div style="border-top:1px solid #D1D1D6;font:500 15px/44px 'IBM Plex Sans Thai',sans-serif;color:#007AFF">${x}</div>`).join('')) : '';
    const jd = jobDetail({ done: 2, live: on, over: modal });
    // map
    const route = [[70, 640], [70, 540], [160, 540], [160, 420], [250, 420], [250, 300], [320, 300], [320, 210]];
    const lenAt = (k) => { let d = 0; for (let i = 1; i <= k; i++) d += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); return d; };
    const tot = lenAt(route.length - 1);
    const hop = [0, 0.25, 0.5, 0.72];
    let prog = hop[0];
    [3.0, 4.2, 5.4].forEach((h, i) => { prog = mix(prog, hop[i + 1], P(t, h, h + 0.4)); });
    const ptAt = f => { let d = f * tot; for (let i = 1; i < route.length; i++) { const s = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); if (d <= s) return [mix(route[i - 1][0], route[i][0], d / s), mix(route[i - 1][1], route[i][1], d / s)]; d -= s; } return route[route.length - 1]; };
    const [px, py] = ptAt(prog);
    const cyc = ((t - 2.6) % 1.2 + 1.2) % 1.2 / 1.2;
    const roads = [[0, 540, 390, 540], [0, 420, 390, 420], [0, 300, 390, 300], [70, 120, 70, 843], [160, 120, 160, 843], [250, 120, 250, 843], [320, 120, 320, 843], [0, 660, 390, 620]];
    const map = `<div style="position:absolute;inset:0;background:#EAF0F7">
      <svg width="390" height="843" style="position:absolute;inset:0">
        <path d="M-10 230 C 80 260, 140 180, 400 250 L400 280 C 140 210, 80 290,-10 262z" fill="#BFD8F2"/>
        ${[[90, 440, 60, 100], [180, 440, 60, 100], [270, 320, 40, 80], [90, 320, 60, 80], [180, 580, 60, 80], [270, 580, 100, 80], [90, 140, 60, 140], [180, 310, 60, 90]].map(r => `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="8" fill="#DCE5F1"/>`).join('')}
        <rect x="270" y="440" width="40" height="100" rx="8" fill="#CDE8D3"/>
        ${roads.map(r => `<line x1="${r[0]}" y1="${r[1]}" x2="${r[2]}" y2="${r[3]}" stroke="#fff" stroke-width="14" stroke-linecap="round"/>`).join('')}
        <polyline points="${route.map(p => p.join(',')).join(' ')}" fill="none" stroke="${B}" stroke-width="6" stroke-dasharray="2 10" stroke-linecap="round" opacity=".55"/>
        <polyline points="${route.map(p => p.join(',')).join(' ')}" fill="none" stroke="${B}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${prog * tot} 9999"/>
      </svg>
      ${ab(304, 170, 32, 40, '', `<svg width="32" height="40" viewBox="0 0 24 30"><path d="M12 29s-10-9-10-16A10 10 0 0 1 22 13c0 7-10 16-10 16z" fill="${Y}" stroke="${INK}" stroke-width="1.5"/><circle cx="12" cy="13" r="4" fill="${INK}"/></svg>`)}
      ${ab(px - 40, py - 40, 80, 80, '', `<svg width="80" height="80" style="position:absolute;inset:0"><circle cx="40" cy="40" r="34" fill="none" stroke="rgba(44,84,198,.18)" stroke-width="5"/><circle cx="40" cy="40" r="34" fill="none" stroke="${B}" stroke-width="5" stroke-dasharray="${cyc * 213.6} 300" transform="rotate(-90 40 40)" stroke-linecap="round"/></svg>` + ab(22, 22, 36, 36, `border-radius:50%;background:${B};border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center`, I('nav', 16, '#fff', true)))}
      ${statusBar(false)}
      ${ab(16, 54, 358, 72, `background:#fff;border-radius:16px;box-shadow:0 6px 20px rgba(0,0,0,.12);padding:12px 16px;box-sizing:border-box`,
        `<div style="display:flex;align-items:center;gap:8px;font:700 14px 'IBM Plex Sans Thai',sans-serif;color:${INK}">${pill('● ' + L('สด', 'Live'), '#EF4444', '#fff')}${L('กำลังแชร์ตำแหน่งแบบสด', 'Sharing live location')}</div><div style="font:400 12px 'IBM Plex Sans Thai',sans-serif;color:${MUT};margin-top:6px">${L('ทุก 15 วินาที · ส่งเมื่อเคลื่อนที่มากกว่า 50 ม.', 'Every 15 s · sent only after moving 50 m+')}</div>`)}
      ${ab(270, 136, 104, 26, '', pill('⏩ ' + L('ภาพเร่งความเร็ว', 'Sped up'), INK, '#fff'))}
      ${ab(16, 716, 358, 100, `background:#fff;border-radius:18px;box-shadow:0 -4px 20px rgba(0,0,0,.1);display:flex;align-items:center;gap:12px;padding:0 16px;box-sizing:border-box`,
        avatar('A', 44, '#E8EEFF', B) + `<div style="flex:1"><div style="font:600 15px 'IBM Plex Sans Thai',sans-serif;color:${INK}">${esc(CLIENT())}</div><div style="font:400 12.5px 'IBM Plex Sans Thai',sans-serif;color:${MUT}">${L('ถึงในประมาณ 10 นาที', 'Arriving in about 10 min')}</div></div><div style="background:${B};color:#fff;border-radius:12px;padding:10px 14px;display:flex;gap:6px;align-items:center;font:600 14px 'IBM Plex Sans Thai',sans-serif">${I('chat', 16, '#fff')}${L('ข้อความ', 'Message')}</div>`)}</div>`;
    // chat
    const msg = L('กำลังเดินทางไป ถึงในอีก 10 นาทีครับ 🙂', 'On my way, arriving in 10 min 🙂');
    const sent = t >= 7.15, rep = t >= 8.0;
    const bub = (me, txt, y, o) => ab(me ? 70 : 16, y, 304, 60, `display:flex;justify-content:${me ? 'flex-end' : 'flex-start'};opacity:${o};transform:translateY(${10 * (1 - o)}px)`,
      `<div style="max-width:250px;background:${me ? B : '#fff'};color:${me ? '#fff' : INK};border-radius:18px;${me ? 'border-bottom-right-radius:6px' : 'border-bottom-left-radius:6px'};padding:10px 14px;font:500 14.5px/20px 'IBM Plex Sans Thai',sans-serif;box-shadow:0 1px 3px rgba(0,0,0,.08)">${esc(txt)}</div>`);
    const lift = rep ? 64 * P(t, 8.0, 8.3) : 0;
    const chat = `<div style="position:absolute;inset:0;background:${SOFT}">
      ${ab(0, 400 - lift, 390, 20, `text-align:center;font:500 11.5px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, L('รับงานแล้ว · ต่อใบขับขี่', "Job accepted · Driver's licence renewal"))}
      ${bub(false, L('สวัสดีค่ะ เอกสารพร้อมแล้วนะคะ', 'Hi! My documents are ready.'), 440 - lift, 1)}
      ${bub(true, L('รับทราบครับ เดี๋ยวไปรับเอกสารครับ', "Great, I'll come and pick them up."), 506 - lift, 1)}
      ${sent ? bub(true, msg, 600 - lift, P(t, 7.15, 7.4)) : ''}${rep ? bub(false, L('ขอบคุณค่ะ!', 'Thank you!'), 664 - lift + 64, P(t, 8.0, 8.3)) : ''}
      ${header(CLIENT(), L('ลูกค้า · ออนไลน์', 'Client · online'), { back: true, h: 108 })}
      ${ab(0, 763, 390, 80, `background:#fff;border-top:1px solid ${LINE}`, ab(16, 12, 310, 44, `border-radius:22px;background:${SOFT};font:500 14px/44px 'IBM Plex Sans Thai',sans-serif;color:${t > 6.4 && !sent ? INK : '#98A2B3'};padding:0 16px;white-space:nowrap;overflow:hidden`, esc(t > 6.4 && !sent ? typed(msg, (t - 6.4) / 0.6) : L('พิมพ์ข้อความ…', 'Type a message…'))) + ab(334, 12, 44, 44, `border-radius:50%;background:${B};display:flex;align-items:center;justify-content:center`, I('send', 20, '#fff', true)))}</div>`;
    let ui = jd;
    if (t >= 2.3) ui = xf(jd, map, P(t, 2.3, 2.6));
    if (t >= 6.2) ui = xf(map, chat, P(t, 6.2, 6.45));
    return { ui };
  } });

// 8 FINISH & GET PAID -----------------------------------------
SC.push({ d: 12, cap: ['งานเสร็จ รับเงิน', 'Finish the job. Get paid.'],
  sub: [[0.2, 1.4, 'งานเสร็จแล้ว กด ทำเสร็จแล้ว', 'All done? Tap Mark as Done.'], [1.4, 3.2, 'สถานะจะเป็น รอลูกค้าอนุมัติ', 'The job shows Awaiting client approval.'], [3.2, 5.9, 'ถ้าลูกค้าไม่ตรวจภายใน 1 ชั่วโมง ระบบปล่อยเงินให้อัตโนมัติ', 'No review within an hour? Payment is released automatically.'], [5.9, 8.9, 'ยอดเงินย้ายจาก รอเคลียร์ ไปเป็น รายได้รวม', 'Your earnings move from Pending Clearance to Total Earned,'], [8.9, 11.8, 'พร้อมรีวิวจากลูกค้า', 'and a client review comes in.']],
  taps: [[0.9, 195, 646]], ev: [[5.3, 'success'], [7.6, 'ding'], [9.2, 'pop']],
  cam: [[0, 1, ...DEF], [0.5, 1.45, 195, 600], [5.6, 1.45, 195, 600], [6.0, 1, ...DEF], [6.4, 1.55, 195, 197], [8.7, 1.55, 195, 197], [9.2, 1.3, 195, 470], [12, 1.3, 195, 470]],
  f(t) {
    const md = t >= 1.05;
    let rem;
    if (t < 1.2) rem = 3600; else if (t < 3.2) rem = 3600 - Math.floor((t - 1.2) * 1.5) - 1; else rem = Math.max(0, mix(3597, 0, P(t, 3.2, 5.2)));
    const mmss = `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(Math.floor(rem % 60)).padStart(2, '0')}`;
    const ok = t >= 5.3;
    const aw = pill(L('รอลูกค้าอนุมัติ', 'Awaiting client approval'), '#FFF4D6', AMBER);
    const card = !md ? undefined : ab(16, 558, 358, 150, `background:${ok ? '#ECFDF3' : '#fff'};border-radius:16px;border:2px solid ${ok ? GREEN : Y};padding:14px 16px;box-sizing:border-box`, ok
      ? `<div style="display:flex;gap:12px;align-items:center;height:100%;transform:scale(${1 + 0.06 * pulse(t, 5.3, 0.4)})"><i style="flex:none;width:44px;height:44px;border-radius:50%;background:${GREEN};display:flex;align-items:center;justify-content:center">${I('check', 26, '#fff', false, 3)}</i><div style="font:600 15px/22px 'IBM Plex Sans Thai',sans-serif;color:#05603A">${L('งานได้รับการอนุมัติและปล่อยเงินแล้ว', 'This job has been approved and payment released.')}</div></div>`
      : `<div style="display:flex;justify-content:space-between;align-items:center"><span style="display:flex;gap:8px;align-items:center;font:600 14px 'IBM Plex Sans Thai',sans-serif;color:${INK}">${I('clock', 20, AMBER)}${L('อนุมัติอัตโนมัติใน', 'Auto-approval in')}</span>${t > 3.2 ? pill('⏩ ' + L('ภาพเร่งความเร็ว', 'Sped up'), INK, '#fff') : ''}</div>
         <div style="font:700 40px/52px Prompt,sans-serif;color:${INK};letter-spacing:1px">${mmss}</div>
         <div style="font:400 12.5px/17px 'IBM Plex Sans Thai',sans-serif;color:${MUT}">${L('ระบบจะปล่อยเงินอัตโนมัติหากลูกค้าไม่ตรวจสอบก่อน', 'Payment is released automatically unless the client reviews it sooner.')}</div>`);
    const jd = jobDetail({ done: 4, status: md ? (ok ? pill(L('เสร็จสิ้น', 'Completed'), '#ECFDF3', '#05603A') : aw) : undefined, actions: card,
      over: !md ? '' : '' });
    // earnings
    const mv = P(t, 6.8, 7.6), cnt = P(t, 7.6, 8.2);
    const total = 11250 + 1200 * cnt, pending = t < 6.8 ? 1200 : t < 7.6 ? 1200 : 0;
    const chip = t >= 6.8 && t < 7.7 ? ab(mix(214, 34, mv), mix(202, 202, mv) - 60 * Math.sin(mv * Math.PI), 100, 34, `background:${Y};color:${INK};border-radius:999px;text-align:center;font:700 17px/34px Prompt,sans-serif;box-shadow:0 6px 16px rgba(0,0,0,.2)`, '+฿1,200') : '';
    const rv = t >= 9.2 ? PO(t, 9.2, 9.6) : 0;
    const stars = Array.from({ length: 5 }, (_, i) => `<span style="opacity:${P(t, 9.4 + i * 0.12, 9.55 + i * 0.12) * 0.8 + 0.2}">${I('star', 26, Y, true)}</span>`).join('');
    const review = rv > 0 ? dim(rv * 0.7) + ab(30, 330, 330, 260, `background:#fff;border-radius:22px;box-shadow:0 20px 50px rgba(0,0,0,.25);padding:22px;box-sizing:border-box;opacity:${rv};transform:scale(${mix(0.85, 1, rv)})`,
      `<div style="font:600 13px 'IBM Plex Sans Thai',sans-serif;color:${MUT}">${L('รีวิวใหม่', 'New review')}</div><div style="display:flex;gap:4px;margin:10px 0">${stars}</div>
       <div style="font:600 17px/25px 'IBM Plex Sans Thai',sans-serif;color:${INK}">“${L('รวดเร็ว เป็นกันเอง อัปเดตตลอด!', 'Fast and friendly, kept me updated!')}”</div>
       <div style="display:flex;align-items:center;gap:10px;margin-top:16px">${avatar('A', 36, '#E8EEFF', B)}<span style="font:500 14px 'IBM Plex Sans Thai',sans-serif;color:${MUT}">${esc(CLIENT())}</span></div>`) : '';
    const db = dash({ insert: 1, lift: 1, hideFirst: true, activeEmpty: 1, total, pending, revExtra: '', over: chip + review });
    const ui = t < 5.9 ? jd : xf(jd, db, P(t, 5.9, 6.2));
    return { ui };
  } });

// 9 LEVEL UP --------------------------------------------------
SC.push({ d: 7, cap: ['อัปเกรดเป็นสมาชิกพิเศษ', 'Level up: Special Member'],
  sub: [[0.2, 1.6, 'อยากได้มากกว่านี้? อัปเกรดเป็นสมาชิกพิเศษ', 'Ready for more? Upgrade to Special Member:'], [1.6, 3.0, 'ได้แสดงก่อนในฟีดงาน', 'priority placement in the job feed,'], [3.0, 4.2, 'ค่าคอมมิชชั่นลดลง', 'a lower platform commission,'], [4.2, 6.8, 'และได้ป้ายยืนยันตัวตน', 'and a verified freelancer badge.']],
  taps: [[5.4, 195, 720]], ev: [[1.8, 'tick'], [3.0, 'tick'], [4.2, 'tick']],
  cam: [[0, 1, ...DEF], [0.9, 1, ...DEF], [1.4, 1.3, 195, 560], [6.4, 1.3, 195, 560], [7, 1.2, 195, 520]],
  f(t) {
    const sc = 440 * P(t, 0, 0.9);
    const y0 = 860;
    const ben = [L('แสดงงานก่อนในฟีด', 'Priority placement in the job feed'), L('ค่าคอมมิชชั่นแพลตฟอร์มลดลง', 'Reduced platform commission'), L('ป้ายฟรีแลนซ์ยืนยันแล้ว', 'Verified freelancer badge')];
    const g = 0.5 + 0.5 * Math.sin(t * 4);
    const sub = ab(16, y0, 358, 330, `background:linear-gradient(160deg,#fff 0%,#FFFBEA 100%);border-radius:20px;border:2.5px solid ${Y};box-shadow:0 0 ${10 + 14 * g}px rgba(255,206,45,.55)`,
      ab(18, 18, 44, 44, `border-radius:12px;background:${Y};display:flex;align-items:center;justify-content:center`, I('crown', 24, INK, true)) +
      ab(74, 16, 270, 26, `font:700 18px Prompt,sans-serif;color:${INK}`, L('สมาชิกพิเศษ', 'Special Member Subscription')) +
      ab(74, 44, 270, 36, `font:400 12px/17px 'IBM Plex Sans Thai',sans-serif;color:${MUT}`, L('อัปเกรดเพื่อจับคู่งานก่อน ค่าธรรมเนียมต่ำลง และป้ายยืนยันตัวตน', 'Upgrade to unlock priority job matching, lower platform fees, and a verified badge.')) +
      ben.map((b, i) => { const p = P(t, 1.8 + i * 1.2, 2.1 + i * 1.2); return ab(18, 100 + i * 46, 322, 36, `display:flex;align-items:center;gap:12px;font:600 14.5px 'IBM Plex Sans Thai',sans-serif;color:${INK};opacity:${0.35 + 0.65 * p}`,
        `<i style="flex:none;width:28px;height:28px;border-radius:50%;background:${p > 0.5 ? B : '#E4E8F3'};display:flex;align-items:center;justify-content:center;transform:scale(${1 + 0.3 * pulse(t, 1.8 + i * 1.2, 0.35)})">${I('check', 16, '#fff', false, 3)}</i>${esc(b)}`); }).join('') +
      btn(18, 258, 322, 52, I('crown', 18, INK, true) + L('อัปเกรดบัญชี', 'Upgrade account'), Y, INK, `transform:scale(${1 - 0.04 * pulse(t, 5.35, 0.25)})`));
    return { ui: dash({ insert: 1, lift: 1, hideFirst: true, activeEmpty: 1, total: 12450, pending: 0, scroll: sc, subHtml: sub }) };
  } });

// 10 CLOSING --------------------------------------------------
SC.push({ d: 5, cap: null,
  sub: [[0.3, 2.3, 'งานของคุณ เวลาของคุณ', 'Your work, your schedule.'], [2.3, 4.8, 'เริ่มสร้างรายได้กับ SiamEZ วันนี้', 'Start earning with SiamEZ today.']],
  ev: [[0.2, 'whoosh'], [1.0, 'chord']],
  f(t) {
    const out = P(t, 0, 0.6), w = P(t, 0.3, 0.9);
    const a = k => P(t, 0.8 + k * 0.2, 1.3 + k * 0.2);
    const full = `<div style="position:absolute;left:0;top:${1920 * (1 - w)}px;width:1080px;height:1920px;background:radial-gradient(circle at 50% 35%,#3E69E0,${B} 55%,${BD})">
      <div style="position:absolute;left:340px;top:330px;transform:scale(${mix(0.6, 1, a(0)) + 0.03 * Math.sin(t * 3)});opacity:${a(0)}">${logoImg(400)}</div>
      <div style="position:absolute;left:60px;right:60px;top:800px;text-align:center;color:#fff;font:700 92px/1.15 Prompt,sans-serif;opacity:${a(1)};transform:translateY(${30 * (1 - a(1))}px)">${L('งานของคุณ<br>เวลาของคุณ', 'Your work,<br>your schedule.')}</div>
      <div style="position:absolute;left:60px;right:60px;top:1040px;text-align:center;color:#DCE4FF;font:500 46px/1.3 'IBM Plex Sans Thai',sans-serif;opacity:${a(2)}">${L('เริ่มสร้างรายได้กับ SiamEZ วันนี้', 'Start earning with SiamEZ today.')}</div>
      <div style="position:absolute;left:240px;width:600px;top:1170px;height:120px;border-radius:60px;background:${Y};color:${INK};display:flex;align-items:center;justify-content:center;gap:18px;font:700 52px Prompt,sans-serif;opacity:${a(3)};transform:scale(${mix(0.8, 1, a(3)) + 0.04 * pulse(t, 2.6, 0.5) + 0.04 * pulse(t, 3.8, 0.5)});box-shadow:0 16px 40px rgba(0,0,0,.25)">${I('download', 52, INK, false, 3)}${L('ดาวน์โหลดเลย', 'Download now')}</div>
      <div style="position:absolute;left:0;right:0;top:1340px;display:flex;justify-content:center;gap:24px;opacity:${a(4)}">${['App Store', 'Google Play'].map(s => `<div style="border:3px solid rgba(255,255,255,.85);border-radius:22px;padding:14px 34px;color:#fff;font:600 36px 'IBM Plex Sans Thai',sans-serif">${s}</div>`).join('')}</div>
      <div style="position:absolute;left:0;right:0;top:1450px;text-align:center;color:${Y};font:600 34px 'IBM Plex Sans Thai',sans-serif;opacity:${a(4)}">${L('ภาษาไทย · English', 'English · ภาษาไทย')}</div></div>`;
    return { full, fullTop: true, ui: SC[8].f(6.99).ui, ph: { o: 1, dy: -1700 * out, s: 1 } };
  } });

// ---------- timeline ----------
const TM = MODE === 'main' && window.VO_TIMING && window.VO_TIMING.lang === LANG ? window.VO_TIMING : null;
let acc = 0;
SC.forEach((s, i) => {
  s.d0 = s.d; s.n = i + 1;
  if (TM) s.d = TM.durations[i];
  s.k = s.d0 / s.d; // scene-local animation time = real time * k
  s.a = acc; acc += s.d;
});
if (TM) { let j = 0; SC.forEach(s => (s.sub || []).forEach(c => { const [a, b] = TM.subs[j++]; c[0] = a - s.a; c[1] = b - s.a; })); }
const TOTAL = acc;

const camAt = (cam, t) => {
  if (!cam) return [1, ...DEF];
  if (t <= cam[0][0]) return cam[0].slice(1);
  for (let i = 1; i < cam.length; i++) if (t <= cam[i][0]) {
    const p = ez((t - cam[i - 1][0]) / (cam[i][0] - cam[i - 1][0]));
    return [1, 2, 3].map(k => mix(cam[i - 1][k], cam[i][k], p));
  }
  return cam[cam.length - 1].slice(1);
};

// 15-second cut: [cutStart, cutEnd, mainStart, caption th, caption en]
const CUT = [
  [0, 3, 0.0, 'มีทักษะ? เปลี่ยนเป็นรายได้', 'Got skills? Turn them into income.'],
  [3, 4.5, 23.8, 'เลือกงานที่ใช่ กดรับงาน', 'Pick a job. Tap Accept.'],
  [4.5, 6, 36.9, 'เลือกงานที่ใช่ กดรับงาน', 'Pick a job. Tap Accept.'],
  [6, 8, 48.8, 'อัปเดตลูกค้าแบบสด ทุกขั้นตอน', 'Update clients live, every step.'],
  [8, 10, 54.8, 'อัปเดตลูกค้าแบบสด ทุกขั้นตอน', 'Update clients live, every step.'],
  [10, 11.2, 61.5, 'งานเสร็จ รับเงิน', 'Finish the job. Get paid.'],
  [11.2, 13, 67.4, 'งานเสร็จ รับเงิน', 'Finish the job. Get paid.'],
  [13, 15, 81.0, null, null],
];
const CUT_TOTAL = 15;

// ---------- frame composition ----------
const PHX = 240, PHY = 430, PW = 600, PH = 1260, K = 568 / 390;
const phoneHtml = (ui, extra = '') => `<div style="position:absolute;inset:0;border-radius:84px;background:#0B0F1E;box-shadow:0 40px 90px rgba(20,40,120,.28),inset 0 0 0 3px #3B4466">
  <div style="position:absolute;left:16px;top:16px;width:568px;height:1228px;border-radius:68px;overflow:hidden;background:#fff">
  <div style="position:absolute;left:0;top:0;width:390px;height:843px;transform:scale(${K});transform-origin:0 0;overflow:hidden">${ui}${extra}</div>
  <div style="position:absolute;left:224px;top:18px;width:120px;height:34px;border-radius:20px;background:#0B0F1E"></div></div></div>`;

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

function frame(tMain, opts = {}) {
  let i = SC.findIndex(s => tMain < s.a + s.d);
  if (i < 0) i = SC.length - 1;
  const s = SC[i], tr0 = Math.min(tMain - s.a, s.d - 1e-3), t = tr0 * s.k;
  const r = s.f(t);
  const taps = tapsHtml(t, s.taps || []);
  // camera
  const [cs, fx, fy] = camAt(s.cam, t);
  const px = 16 + fx * K, py = 16 + fy * K;
  const Fx = PHX + px, Fy = PHY + py, z = cl((cs - 1) / 0.6);
  const dx = (540 - Fx) * z * 0.6, dy = (1000 - Fy) * z;
  const ph = r.ph || { o: 1, dy: 0, s: 1 };
  let body = '';
  // background
  body += `<div style="position:absolute;inset:0;background:#fff"></div>
    <div style="position:absolute;left:-260px;top:1180px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(44,84,198,.10),rgba(44,84,198,0) 70%)"></div>
    <div style="position:absolute;right:-300px;top:-120px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(255,206,45,.16),rgba(255,206,45,0) 70%)"></div>`;
  if (r.full && !r.fullTop) body += r.full;
  const sp = r.split || 0;
  if (ph.o > 0.01) {
    const s1 = mix(1, 0.78, sp), x1 = mix(0, 40 - PHX, sp), y1 = mix(0, 60, sp);
    const tr = sp > 0 ? `translate(${x1}px,${y1}px) scale(${s1})` : `translate(${dx}px,${dy + ph.dy}px) scale(${cs * ph.s})`;
    const org = sp > 0 ? '0 0' : `${px}px ${py}px`;
    body += `<div style="position:absolute;left:${PHX}px;top:${PHY}px;width:${PW}px;height:${PH}px;transform-origin:${org};transform:${tr};opacity:${ph.o}">${phoneHtml(r.ui, taps)}</div>`;
    if (r.ui2) {
      const x2 = mix(1150, 572, sp);
      body += `<div style="position:absolute;left:0;top:${PHY}px;width:${PW}px;height:${PH}px;transform-origin:0 0;transform:translate(${x2}px,60px) scale(.78)">${phoneHtml(r.ui2)}</div>`;
      if (sp > 0.5) body += ['left:60px', 'left:582px'].map((p, k) => `<div style="position:absolute;${p};top:440px;width:448px;text-align:center;opacity:${(sp - 0.5) * 2}"><span style="background:${k ? Y : B};color:${k ? INK : '#fff'};border-radius:999px;padding:8px 24px;font:700 30px Prompt,sans-serif">${k ? L('ลูกค้า', 'Client') : L('คุณ', 'You')}</span></div>`).join('');
    }
  }
  if (r.full && r.fullTop) body += r.full;
  // caption + subtitle
  if (opts.cap !== undefined) body += capHtml(opts.cap, opts.capO ?? 1);
  else body += capHtml(s.cap, P(tr0, 0.05, 0.4) * (1 - P(tr0, s.d - 0.3, s.d - 0.02)));
  if (opts.subs !== false) {
    const cue = (s.sub || []).find(c => tr0 >= c[0] && tr0 < c[1]);
    // TH version: English subtitles; EN version: Thai subtitles
    body += subHtml(cue ? (LANG === 'th' ? cue[3] : cue[2]) : '');
  }
  if (i < SC.length - 1) body += `<div style="position:absolute;left:0;right:0;top:1845px;text-align:center;font:500 22px 'IBM Plex Sans Thai',sans-serif;color:#98A2B3">${L('ภาพจำลองเพื่อสาธิต · ข้อมูลตัวอย่าง', 'Simulated demo · sample data')}</div>`;
  return body;
}

window.renderAt = async (T) => {
  let html;
  if (MODE === 'cut') {
    const c = CUT.find(c => T < c[1]) || CUT[CUT.length - 1];
    const tm = c[2] + (T - c[0]);
    const lo = T - c[0], hi = c[1] - T;
    const first = CUT.find(x => x[3] === c[3]);
    const last = [...CUT].reverse().find(x => x[3] === c[3]);
    const capO = c[3] ? (c === first ? P(lo, 0.05, 0.3) : 1) * (c === last ? 1 - P(-hi, -0.25, 0) : 1) : 0;
    html = frame(tm, { cap: c[3] ? [c[3], c[4]] : null, capO, subs: false });
  } else html = frame(T);
  const root = document.getElementById('stage');
  root.innerHTML = html;
  await Promise.all([...root.querySelectorAll('img')].map(im => im.decode().catch(() => {})));
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
};

// metadata for the renderer: duration, sound events, subtitle cues
window.META = () => {
  const ev = [];
  SC.forEach(s => {
    (s.taps || []).forEach(x => ev.push([s.a + x[0] / s.k, 'tap']));
    (s.ev || []).forEach(x => ev.push([s.a + x[0] / s.k, x[1]]));
  });
  ev.sort((a, b) => a[0] - b[0]);
  if (MODE === 'cut') {
    const out = [];
    CUT.forEach(c => ev.forEach(([t, k]) => { if (t >= c[2] && t < c[2] + (c[1] - c[0])) out.push([c[0] + t - c[2], k]); }));
    return { dur: CUT_TOTAL, ev: out, subs: [] };
  }
  const subs = [];
  SC.forEach(s => (s.sub || []).forEach(c => subs.push([s.a + c[0], s.a + c[1], c[2], c[3]])));
  return { dur: TOTAL, ev, subs, scenes: SC.map(s => [s.n, s.a, s.d, s.d0]) };
};
window.TOTAL = MODE === 'cut' ? CUT_TOTAL : TOTAL;
})();
