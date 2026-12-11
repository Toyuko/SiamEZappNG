"""Turn a real-app capture (capture.cjs manifest.json) into a video timeline for real.js.

Usage: python3 plan.py <capDir> <th|en> <out.json> [vo.timing.json]

Without timing it writes a first plan: each captured scene is played back at RATE x, and the
voiceover cues are anchored to the capture events they describe. tts.py reads that plan
(it is also a valid meta.json), synthesises the lines and writes vo.timing.json with the
scene lengths the voice needs. Run again with that file to get the final plan: scenes grow to
fit the voice and their capture plays slower (down to MIN_RATE) or holds its last frame.

The plan holds, in video seconds: scenes, a time warp from video time to capture time,
views (freelancer / client / split), taps, focus zooms, subtitle cues, sound events and the
15-second cut. Skip spans (skipA..skipB in the manifest) are cut out of the capture.
"""
import json, os, sys

cap, lang, out = sys.argv[1], sys.argv[2], sys.argv[3]
timing = json.load(open(sys.argv[4])) if len(sys.argv) > 4 else None
man = json.load(open(os.path.join(cap, "manifest.json")))
RATE, MIN_RATE = 1.5, 0.85
HOOK_D, END_D = 5.0, 5.0

ev = man["events"]
skips, a = [], None
for e in ev:
    if e["type"] == "skipA": a = e["t"]
    if e["type"] == "skipB" and a is not None: skips.append((a, e["t"])); a = None
cond = lambda t: t - sum(min(t, b) - a for a, b in skips if t > a)
sc = {e["n"]: e["t"] for e in ev if e["type"] == "scene"}

# Voiceover lines per scene: (anchor, th, en). An anchor is (kind, index, offset): the index-th
# event of that kind in the scene (tap / focus / view), or ("start", 0, offset).
LINES = {
    1: [("t", 0.2, "เปลี่ยนทักษะของคุณให้เป็นรายได้", "Turn your skills into income."),
        ("t", 2.4, "มาเริ่มเป็นฟรีแลนซ์กับ SiamEZ กันเลย", "Here's how to start as a SiamEZ freelancer.")],
    2: [(("start", 0, 0.2), "ดาวน์โหลด SiamEZ แล้วเลือกภาษา ไทย หรือ อังกฤษ", "Download SiamEZ and pick ไทย or English."),
        (("tap", 1, -0.5), "แตะ สมัครที่นี่ จะสมัครด้วย Google หรือ LINE ก็ได้", "Tap Sign up here. Continue with Google or LINE,"),
        (("tap", 2, -0.6), "หรือเลือกประเภทบัญชี ฟรีแลนซ์", "or choose Account type: Freelancer,"),
        (("tap", 3, -0.3), "แล้วกรอกชื่อ อีเมล เบอร์โทร และรหัสผ่าน", "and enter your name, email, phone and password.")],
    3: [(("tap", 0, -0.6), "แตะ สร้างบัญชี", "Tap Create account."),
        (("focus", 0, -0.2), "เมื่อสถานะเปลี่ยนจาก รอการยืนยัน เป็น ยืนยันแล้ว", "When your status changes from Verification pending to Verified,"),
        (("focus", 1, 0.0), "ลูกค้าก็มั่นใจในตัวคุณมากขึ้น", "clients know they can trust you.")],
    4: [(("start", 0, 0.2), "นี่คือพอร์ทัลฟรีแลนซ์ของคุณ", "This is your Freelancer portal."),
        (("focus", 0, -0.2), "ติดตามรายได้ ดูรายได้รวมและยอดรอเคลียร์ เป็นเงินบาท", "The Revenue Tracker shows Total Earned and Pending Clearance in baht."),
        (("focus", 1, -0.3), "ด้านล่างคือฟีดงานที่เปิดรับบน SiamEZ", "Below is the Job Feed of open jobs on SiamEZ.")],
    5: [(("tap", 0, -0.6), "เจองานที่ใช่ แตะดูรายละเอียด ราคา และสถานที่", "Found a good fit? Tap to see the details, price and place,"),
        (("tap", 1, -1.0), "แล้วกด รับงานนี้", "then tap Accept this job."),
        (("tap", 2, 0.2), "งานจะย้ายไปอยู่ใน ติดตามงานที่กำลังทำ ทันที", "It moves straight into your active jobs.")],
    6: [(("tap", 0, -0.4), "ระหว่างทำงาน แตะ อัปเดตความคืบหน้า", "As you work, tap Update Progress."),
        (("tap", 2, -0.4), "เลือกขั้นตอนปัจจุบัน แล้วเพิ่มหมายเหตุ", "Pick the current step and add a note,"),
        (("tap", 4, -0.5), "แนบรูปหรือใบเสร็จ เช่น ใบเสร็จกรมการขนส่ง", "attach a photo or receipt, like a DLT receipt,"),
        (("view", 0, 0.0), "แล้วลูกค้าจะเห็นความคืบหน้าทันที", "and the client sees the update right away.")],
    7: [(("focus", 0, -0.3), "บนแอปมือถือ เปิด การเดินทางแบบสด ระหว่างเดินทาง", "On your phone, turn on Live Transit while you travel:"),
        (("focus", 0, 1.5), "ระบบแชร์ตำแหน่งทุก 15 วินาที เฉพาะเมื่อคุณเคลื่อนที่", "your location is shared every 15 seconds, only when you've moved."),
        (("tap", 0, -0.3), "และคุยกับลูกค้าได้ทันทีในแชท", "And message the client right away in chat.")],
    8: [(("tap", 2, -1.4), "งานเสร็จแล้ว กด ทำเสร็จแล้ว", "All done? Tap Mark as Done."),
        (("focus", 0, 0.0), "สถานะจะเป็น รออนุมัติ", "The job shows Awaiting approval."),
        (("view", 0, -0.2), "ถ้าลูกค้าไม่ตรวจภายใน 1 ชั่วโมง ระบบปล่อยเงินให้อัตโนมัติ", "No review within an hour? Payment is released automatically."),
        (("tap", 3, 0.0), "ลูกค้ารีวิวและยืนยันได้ก่อน", "The client can review and approve sooner,"),
        (("view", 1, 0.0), "แล้วยอดเงินจะย้ายจากรอเคลียร์ไปเป็นรายได้รวม", "and your earnings move from Pending Clearance to Total Earned.")],
    9: [(("start", 0, 0.2), "อยากได้มากกว่านี้? อัปเกรดเป็นสมาชิกพิเศษ", "Ready for more? Upgrade to Special Member:"),
        (("start", 0, 2.6), "ได้แสดงก่อนในฟีดงาน", "priority placement in the job feed,"),
        (("start", 0, 4.0), "ค่าคอมมิชชั่นลดลง", "a lower platform commission,"),
        (("start", 0, 5.2), "และได้ป้ายยืนยันตัวตน", "and a verified freelancer badge.")],
    10: [("t", 0.3, "งานของคุณ เวลาของคุณ", "Your work, your schedule."),
         ("t", 2.3, "เริ่มสร้างรายได้กับ SiamEZ วันนี้", "Start earning with SiamEZ today.")],
}
CAPS = {1: ["เปลี่ยนทักษะเป็นรายได้", "Turn your skills into income"], 2: ["สมัครง่าย ในไม่กี่นาที", "Sign up in minutes"],
        3: ["ยืนยันตัวตน ลูกค้ามั่นใจ", "Get verified. Earn trust."], 4: ["งาน · งานที่ทำ · รายได้ ครบในที่เดียว", "Jobs, work and earnings in one place"],
        5: ["แตะ “รับงานนี้” เริ่มทำได้เลย", "Tap Accept this job. You're on."], 6: ["อัปเดตลูกค้าได้ทุกขั้นตอน", "Keep clients updated, step by step"],
        7: ["แชร์ตำแหน่งสด + แชทกับลูกค้า", "Live location + instant chat"], 8: ["งานเสร็จ รับเงิน", "Finish the job. Get paid."],
        9: ["อัปเกรดเป็นสมาชิกพิเศษ", "Level up: Special Member"], 10: None}

# Captured scenes 2..9 in condensed capture time.
seg = {n: (cond(sc[n]), cond(sc[n + 1])) for n in range(2, 10)}
base = {1: HOOK_D, 10: END_D, **{n: round((b - a) / RATE, 2) for n, (a, b) in seg.items()}}
D = {n: (timing["durations"][n - 1] if timing else base[n]) for n in range(1, 11)}
A, acc = {}, 0.0
for n in range(1, 11): A[n] = acc; acc += D[n]
TOTAL = acc
rate = {n: max(MIN_RATE, min(RATE * 1.25, (b - a) / D[n])) for n, (a, b) in seg.items()}

def v_of(t):
    """Capture time -> video time (inside its scene)."""
    c = cond(t)
    for n, (a, b) in seg.items():
        if a <= c < b or (n == 9 and c >= b): return A[n] + min(D[n], (c - a) / rate[n])
    return A[2]

# Warp pieces [v0, v1, c0, r]: video v -> capture time c0 + (v - v0) * r. Skip spans split a piece.
def uncond_pieces(n):
    a, b = seg[n]; r = rate[n]; pieces = []
    play = (b - a) / r
    # walk condensed time and emit pieces between skip spans (in real capture time)
    real_a = sc[n]; cur_v = A[n]; cur_c = real_a
    for sa, sb in skips:
        if sc[n] <= sa < sc[n + 1]:
            dur = (sa - cur_c) / r
            pieces.append([round(cur_v, 4), round(cur_v + dur, 4), cur_c, r]); cur_v += dur; cur_c = sb
    pieces.append([round(cur_v, 4), round(A[n] + play, 4), cur_c, r])
    if play < D[n]:  # hold the last frame
        pieces.append([round(A[n] + play, 4), round(A[n] + D[n], 4), sc[n + 1] - 0.001, 0])
    return pieces

warp = [p for n in range(2, 10) for p in uncond_pieces(n)]

def in_skip(t): return any(a <= t <= b for a, b in skips)
taps, focus, views, sfx = [], [], [], []
kinds = {}
for e in ev:
    if e["type"] in ("scene", "skipA", "skipB") or in_skip(e["t"]) and e["type"] != "view": continue
    v = v_of(e["t"])
    n = max(k for k, t in sc.items() if t <= e["t"] + 1e-6) if e["t"] >= sc[2] else 2
    kinds.setdefault(n, []).append((e["type"], v))
    if e["type"] == "tap": taps.append([round(v, 3), e["who"], e["x"], e["y"]]); sfx.append([round(v, 3), "tap"])
    if e["type"] == "focus":
        focus.append([round(v, 3), e["who"], e["x"], e["y"], e["zoom"], round(e["dur"] / rate.get(n, 1), 3)])
    if e["type"] == "view":
        views.append([round(v, 3), e["who"]])
        if len(views) > 1: sfx.append([round(v, 3), "swish"])

def anchor(n, an):
    kind, i, off = an
    if kind == "start": return A[n] + off
    hits = [v for k, v in kinds.get(n, []) if k == kind]
    return (hits[i] if i < len(hits) else A[n] + 0.2) + off

subs = []
for n in range(1, 11):
    for line in LINES[n]:
        if line[0] == "t":
            st = A[n] + line[1] * D[n] / base[n]; th, en = line[2], line[3]
        else:
            st = anchor(n, line[0]); th, en = line[1], line[2]
        st = min(max(st, A[n] + 0.15), A[n] + D[n] - 0.6)
        subs.append([round(st, 3), 0, th, en])
for i, s in enumerate(subs):
    s[1] = round(subs[i + 1][0] - 0.05 if i + 1 < len(subs) else TOTAL - 0.1, 3)
if timing:  # the voice decides the cue times
    for s, (a, b) in zip(subs, timing["subs"]): s[0], s[1] = a, b

def nth(n, kind, i, d=0.0):
    hits = [v for k, v in kinds.get(n, []) if k == kind]
    return round(hits[min(i, len(hits) - 1)] + d, 3)

# Sound accents on top of taps / view changes.
sfx += [[0, "whoosh"], [0.35 * D[1] / HOOK_D, "whoosh"], [0.7 * D[1] / HOOK_D, "whoosh"], [2.2 * D[1] / HOOK_D, "whoosh"], [2.9 * D[1] / HOOK_D, "pop"]]
sfx += [[round(A[n], 3), "swish"] for n in range(3, 10)]
sfx += [[nth(3, "focus", 1, 0.1), "success"], [nth(6, "tap", 5, 0.5), "pop"], [nth(7, "tap", 3, 0.05), "send"],
        [nth(8, "tap", 2, 0.4), "success"], [nth(8, "tap", 6, 0.5), "trumpet"], [nth(8, "view", 1, 0.5), "ding"],
        [round(A[10] + 0.2 * D[10] / END_D, 3), "whoosh"], [round(A[10] + 1.0 * D[10] / END_D, 3), "chord"]]
sfx.sort()

cut = [  # [cutStart, cutEnd, mainStart, caption th, caption en]
    [0, 3, 0.0, "มีทักษะ? เปลี่ยนเป็นรายได้", "Got skills? Turn them into income."],
    [3, 4.5, nth(5, "tap", 0, -0.3), "เลือกงานที่ใช่ กดรับงาน", "Pick a job. Tap Accept."],
    [4.5, 6, nth(5, "tap", 1, -0.7), "เลือกงานที่ใช่ กดรับงาน", "Pick a job. Tap Accept."],
    [6, 8, nth(6, "tap", 5, -1.2), "อัปเดตลูกค้าแบบสด ทุกขั้นตอน", "Update clients live, every step."],
    [8, 10, nth(6, "view", 0, 0.6), "อัปเดตลูกค้าแบบสด ทุกขั้นตอน", "Update clients live, every step."],
    [10, 11.2, nth(8, "tap", 2, -0.5), "งานเสร็จ รับเงิน", "Finish the job. Get paid."],
    [11.2, 13, nth(8, "view", 1, 0.2), "งานเสร็จ รับเงิน", "Finish the job. Get paid."],
    [13, 15, round(A[10] + 0.6, 3), None, None],
]

frames = {w: [[t, os.path.join(os.path.abspath(cap), p)] for t, p in man["frames"][w]] for w in ("f", "c")}
plan = {"lang": lang, "dur": round(TOTAL, 3), "scenes": [[n, round(A[n], 3), round(D[n], 3), base[n]] for n in range(1, 11)],
        "caps": CAPS, "subs": subs, "ev": sfx, "warp": warp, "views": views, "taps": taps, "focus": focus,
        "live": [nth(7, "focus", 0, -0.4), nth(7, "tap", 0, 0.0)], "cut": cut, "frames": frames}
json.dump(plan, open(out, "w"), ensure_ascii=False)
print(f"plan {lang}: {TOTAL:.1f}s, scenes", [round(D[n], 1) for n in range(1, 11)], "rates", {n: round(r, 2) for n, r in rate.items()})
