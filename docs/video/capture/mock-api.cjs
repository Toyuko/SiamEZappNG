// Staged backend for capturing the real SiamEZ app screens in a browser.
// Every request to the API host is answered here; nothing reaches the real backend.
// Amounts are in satang (THB x 100), as the app expects. All people and jobs are sample data.

const iso = (msAgo) => new Date(Date.now() - msAgo).toISOString();

function createState(lang = 'th') {
  const T = (th, en) => (lang === 'th' ? th : en);
  const me = { id: 'u-free-1', email: 'somchai@example.com', name: T('สมชาย ใจดี', 'Somchai Jaidee'), phone: '0812345678', role: 'freelancer' };
  const client = { id: 'u-client-1', name: T('แอนนา ก.', 'Anna K.'), email: 'anna@example.com' };
  const job = (id, title, desc, amount, slug, svc, extra = {}) => ({
    id, title, description: desc, amount, currency: 'THB', status: 'open', trackingStatus: null, trackingNotes: null,
    isCurrentlyInTransit: false, completionSubmittedAt: null, createdAt: iso(3600e3), updatedAt: iso(3600e3),
    service: slug ? { id: 'svc-' + slug, slug, name: svc } : null, postedBy: { id: client.id, name: client.name, email: client.email },
    freelancer: null, category: svc, location: extra.location || null, ...extra,
  });
  const jobs = [
    job('job-dl-1', T('ต่อใบขับขี่ (รถยนต์)', "Driver's licence renewal (car)"), T('พาไปต่อใบขับขี่ที่ขนส่งบางนา เอกสารพร้อมแล้ว', 'Accompany client to renew a car licence at the Bang Na DLT office. Documents are ready.'), 120000, 'driver-license', T('ใบขับขี่', "Driver's licence"), { location: T('สำนักงานขนส่ง บางนา', 'DLT office, Bang Na') }),
    job('job-tr-2', T('แปลสูติบัตร ไทย → อังกฤษ', 'Translate birth certificate (Thai → English)'), T('แปลพร้อมรับรองสำหรับยื่นวีซ่า', 'Certified translation for a visa application.'), 90000, null, T('แปลเอกสาร', 'Translation'), { location: T('ออนไลน์', 'Online') }),
    job('job-hm-3', T('ซ่อมก๊อกน้ำรั่วในครัว', 'Fix a leaking kitchen tap'), T('ก๊อกน้ำรั่ว ต้องเปลี่ยนวาล์ว', 'Leaking tap, valve needs replacing.'), 60000, null, T('งานช่าง', 'Handyman'), { location: T('สุขุมวิท 24', 'Sukhumvit 24') }),
    job('job-vr-4', T('ต่อทะเบียนรถประจำปี', 'Annual vehicle registration'), T('ต่อภาษีและตรวจสภาพรถ', 'Renew road tax and inspection.'), 80000, 'vehicle-registration', T('ทะเบียนรถ', 'Vehicle registration'), { location: T('ลาดพร้าว', 'Lat Phrao') }),
    job('job-ap-5', T('รับส่งสนามบินสุวรรณภูมิ', 'Suvarnabhumi airport transfer'), T('รถตู้ 4 ที่นั่ง เช้าวันเสาร์', 'Van for 4, Saturday morning.'), 150000, null, T('คนขับส่วนตัว', 'Private driver'), { location: T('สุวรรณภูมิ', 'Suvarnabhumi') }),
  ];
  return {
    lang, me, client, jobs,
    verification: 'pending',
    revenue: { totalEarned: 1125000, pendingClearance: 0, currency: 'THB' },
    history: [], messages: [
      { id: 'm1', senderId: client.id, receiverId: me.id, content: T('สวัสดีค่ะ เอกสารพร้อมแล้วนะคะ', 'Hi! My documents are ready.'), isRead: true, createdAt: iso(20 * 60e3) },
      { id: 'm2', senderId: me.id, receiverId: client.id, content: T('รับทราบครับ เดี๋ยวไปรับเอกสารครับ', "Great, I'll come and pick them up."), isRead: true, createdAt: iso(18 * 60e3) },
    ],
    hiddenFirst: false, log: [],
  };
}

const ok = (data, status = 200) => ({ status, body: { success: true, data } });

function handle(state, method, path, body, who = 'f') {
  const S = state, J = (id) => S.jobs.find((j) => j.id === id);
  const freelancerView = (j) => ({ ...j, freelancer: j.status === 'open' ? null : { id: S.me.id, name: S.me.name, email: S.me.email } });
  const feedItem = (j) => ({ id: j.id, title: j.title, description: j.description, amount: j.amount, payoutAmount: Math.round(j.amount * 0.9), currency: 'THB', isSpecialMemberOnly: false, category: j.category, location: j.location, clientNotes: j.description, service: j.service, createdAt: j.createdAt });
  const steps = (j) => (j.service?.slug === 'driver-license'
    ? ['DOCUMENTS_PENDING', 'APPOINTMENT_SET', 'DLT_EXAM_PREP', 'LICENSE_ISSUED', 'DELIVERED'] : j.service?.slug === 'vehicle-registration'
      ? ['DOCUMENTS_PENDING', 'POR_ROR_BOR_PAID', 'DLT_INSPECTION', 'PLATES_ISSUED', 'DELIVERED'] : null);
  const STEP_TXT = { DOCUMENTS_PENDING: ['รอเอกสาร', 'Documents Pending'], APPOINTMENT_SET: ['นัดหมายแล้ว', 'Appointment Set'], DLT_EXAM_PREP: ['เตรียมสอบ / ดำเนินการที่กรมขนส่ง', 'DLT Exam & Processing'], LICENSE_ISSUED: ['ออกใบขับขี่แล้ว', 'License Issued'], DELIVERED: ['จัดส่งแล้ว / เสร็จสิ้น', 'Delivered'], POR_ROR_BOR_PAID: ['ชำระ ป.ร./ร./บ. แล้ว', 'Por Ror Bor Paid'], DLT_INSPECTION: ['ตรวจสภาพที่กรมขนส่ง', 'DLT Inspection'], PLATES_ISSUED: ['ออกป้ายทะเบียนแล้ว', 'Plates Issued'] };
  const trackingView = (j) => {
    const st = steps(j);
    return { job: { id: j.id, title: j.title, description: j.description, status: j.status, trackingStatus: j.trackingStatus, trackingNotes: j.trackingNotes, isCurrentlyInTransit: j.isCurrentlyInTransit, completionSubmittedAt: j.completionSubmittedAt, enableAutoApproval: true, updatedAt: j.updatedAt, service: j.service, freelancer: { displayName: S.me.name } },
      trackingHistory: S.history.filter((h) => h.jobId === j.id), steps: st && st.map((k) => ({ key: k, th: STEP_TXT[k][0], en: STEP_TXT[k][1] })), isTrackable: !!st };
  };
  let m;
  const p = path.replace(/\?.*$/, '');
  if (p === '/api/v1/feature-flags') return ok({ flags: {} });
  const clientUser = { id: S.client.id, email: S.client.email, name: S.client.name, role: 'customer' };
  if (p === '/api/auth/login' || p === '/api/auth/register') {
    if (who === 'c') return ok({ token: 'demo-client-token', user: clientUser });
    if (body?.name) S.me.name = body.name;
    if (body?.email) S.me.email = body.email;
    return ok({ token: 'demo-token', user: S.me });
  }
  if (p === '/api/auth/me') return ok(who === 'c' ? clientUser : S.me);
  if (p === '/api/cases') return ok([]);
  if ((m = p.match(/^\/api\/jobs\/([^/]+)\/review$/))) { S.review = body; return ok({ ok: true }); }
  if (p === '/api/users/push-token') return ok({ ok: true });
  if (p === '/api/freelancer/me') {
    return ok({ profile: { id: 'fp-1', userId: S.me.id, slug: 'somchai', isPublic: true, title: S.lang === 'th' ? 'ตัวแทนเอกสารและคนขับ' : 'Document agent & driver', bio: null, skills: S.lang === 'th' ? ['ใบขับขี่', 'แปลเอกสาร', 'คนขับส่วนตัว'] : ["Driver's licence", 'Translation', 'Private driver'], hourlyRate: null, services: [], verificationStatus: S.verification, isSpecialMember: false, averageRating: 4.9, totalReviews: 27, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), user: { id: S.me.id, name: S.me.name, image: null, email: S.me.email } }, user: { id: S.me.id, name: S.me.name, email: S.me.email, image: null, role: 'freelancer' } });
  }
  if (p === '/api/freelancer/dashboard') {
    const open = S.jobs.filter((j) => j.status === 'open' && !(S.hiddenFirst && j.id === 'job-dl-1'));
    return ok({ profile: { verificationStatus: S.verification, averageRating: 4.9, skills: [], bio: null, isSpecialMember: false }, revenue: S.revenue, openJobs: open.map(freelancerView), activeJobs: S.jobs.filter((j) => j.status !== 'open' && j.status !== 'approved').map(freelancerView) });
  }
  if (p === '/api/freelancer/jobs') return ok({ jobs: S.jobs.filter((j) => j.status === 'open' && !(S.hiddenFirst && j.id === 'job-dl-1')).map(feedItem) });
  if ((m = p.match(/^\/api\/freelancer\/jobs\/([^/]+)$/))) return J(m[1]) ? ok(freelancerView(J(m[1]))) : { status: 404, body: { error: 'not found' } };
  if ((m = p.match(/^\/api\/freelancer\/jobs\/([^/]+)\/accept$/))) {
    const j = J(m[1]); j.status = 'in_progress'; j.trackingStatus = steps(j)?.[0] ?? null; j.updatedAt = new Date().toISOString(); return ok({ ok: true });
  }
  if ((m = p.match(/^\/api\/freelancer\/jobs\/([^/]+)\/complete$/))) {
    const j = J(m[1]); j.status = 'completed_awaiting_review'; j.completionSubmittedAt = new Date().toISOString();
    // Finishing a job implies its last step: the client's approval banner needs DELIVERED.
    if (j.trackingStatus !== 'DELIVERED') { j.trackingStatus = 'DELIVERED'; S.history.push({ id: 'h' + (S.history.length + 1), jobId: j.id, status: 'DELIVERED', note: null, attachmentUrl: null, attachmentName: null, latitude: null, longitude: null, createdAt: j.completionSubmittedAt }); }
    S.revenue.pendingClearance += Math.round(j.amount * 0.9); return ok({ ok: true, completionSubmittedAt: j.completionSubmittedAt });
  }
  if ((m = p.match(/^\/api\/(?:freelancer\/|client\/)?jobs\/([^/]+)\/tracking$/))) {
    const j = J(m[1]); if (!j) return { status: 404, body: { error: 'not found' } };
    if (method === 'POST') {
      j.trackingStatus = body.status; j.trackingNotes = body.notes ?? null; j.updatedAt = new Date().toISOString();
      S.history.push({ id: 'h' + (S.history.length + 1), jobId: j.id, status: body.status, note: body.notes ?? null, attachmentUrl: body.attachmentUrl ?? null, attachmentName: body.attachmentName ?? null, latitude: null, longitude: null, createdAt: j.updatedAt });
      return ok({ ok: true, trackingStatus: j.trackingStatus, completionSubmittedAt: j.completionSubmittedAt });
    }
    return ok(trackingView(j));
  }
  if ((m = p.match(/^\/api\/(?:freelancer|client)\/jobs\/([^/]+)\/location$/))) {
    const j = J(m[1]);
    if (method === 'POST') { j.isCurrentlyInTransit = body?.inTransit !== false; return ok({ ok: true, isCurrentlyInTransit: j.isCurrentlyInTransit }); }
    if (method === 'PUT') { j.isCurrentlyInTransit = false; return ok({ ok: true, isCurrentlyInTransit: false }); }
    return ok({ jobId: j.id, trackingStatus: j.trackingStatus, isCurrentlyInTransit: j.isCurrentlyInTransit, trackingHistory: [], realtime: null });
  }
  if ((m = p.match(/^\/api\/client\/jobs\/([^/]+)\/approve$/))) {
    const j = J(m[1]); j.status = 'approved'; const amt = Math.round(j.amount * 0.9);
    S.revenue.pendingClearance = Math.max(0, S.revenue.pendingClearance - amt); S.revenue.totalEarned += amt; return ok({ ok: true, approvedAt: new Date().toISOString() });
  }
  if (p === '/api/upload') return ok({ url: 'https://demo.invalid/uploads/dlt-receipt.jpg', key: 'dlt-receipt.jpg', name: 'dlt-receipt.jpg' });
  if ((m = p.match(/^\/api\/chat\/([^/]+)$/))) {
    const j = J(m[1]);
    const participant = { jobId: j.id, jobTitle: j.title, clientId: S.client.id, clientName: S.client.name, freelancerId: S.me.id, freelancerName: S.me.name };
    if (method === 'POST') {
      const msg = { id: 'm' + (S.messages.length + 1), senderId: S.me.id, receiverId: S.client.id, content: body.content, attachmentUrl: body.attachmentUrl ?? null, isRead: false, createdAt: new Date().toISOString() };
      S.messages.push(msg); return ok({ message: msg });
    }
    return ok({ messages: S.messages, participant });
  }
  return null; // not mocked
}

module.exports = { createState, handle };
