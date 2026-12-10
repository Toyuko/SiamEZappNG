# SiamEZ redesign — final report (Phases 0–5)

Branch `redesign/modern-ui`, baseline `65b6ceb` (before Phase 1) → `358e138`. Nothing is pushed.

Before/after screenshots (14 screens × light/dark × EN/TH, web export at 390 × 844) are in a private
artifact: https://claude.ai/artifact/SoyqVR6VpVTq4wUT8bU1nC. The images are not committed to the repo.

## Done-when checklist

| Criterion | Result | Evidence |
|---|---|---|
| Expo SDK 58; expo-doctor passes | Pass | SDK 58.1.2. expo-doctor 20/20 after bumping react-native 0.88.1 → 0.88.2 |
| Typecheck: no new errors | Pass | `npm run typecheck` → 0 errors |
| `npm test` green | Pass | 42 files, 212 tests |
| `npm run test:e2e` green | Pass | 1/1. Run on installed Chromium 1234; the pinned Chromium 1217 download stalled |
| Raw hex in `app/`, `components/`, `screens/`, `features/` = 0 | Pass | 0 matches (theme files excluded), ~94 at Phase 0 |
| ≤ 5 tabs per role via NativeTabs | Pass | Phase 3 |
| Every existing route still opens | Partly | All 14 report screens open; routes outside the ranked list not all re-opened after Phases 4–5 |
| Screenshots light/dark, EN/TH, before/after | Pass | 56 pairs in the artifact |

## Commits

| Commit | Phase | What |
|---|---|---|
| 69d3c59 | 1 | Expo SDK 55 → 58 (RN 0.88, React 19.3) |
| 5719428 | 1 | compileSdk 36 → 37 |
| 52cd536 | 2 | Design-system foundation: tokens, type scale, motion, fonts |
| 158b4b1 | 3 | Native navigation: NativeTabs, ≤ 5 tabs per role |
| fe8e2ee | 4 | Pressable pressed-state fix on RN 0.88 |
| 8ecc7a1 | 4 | Login and signup |
| 0b7578a | 4 | Home |
| 3c468bf | 4 | Services, categories and search |
| 8026c9f | 4 | Booking wizard |
| 0f956cf | 4 | Cases, tracking and chat |
| be4f6c0 | 4 | Profile, More and Account |
| e8e7293 | 4 | Shared headers and controls on tokens |
| b394547 | 5 | Labels, 44pt targets, Reduce Motion, AA contrast |
| b0f888a | 5 | Zero raw hex |
| 0105bbb | 5 | Thai wrapping for case titles and profile names |
| 358e138 | 5 | Untruncated cases tab label; readable tracking status |

## Phase 5 summary

- **Labels:** the 7 icon-only touchables now have localised `accessibilityLabel`s (new keys `common.remove`, `common.share`).
- **Touch targets:** 8 controls raised to 44pt; compact language/theme segments use vertical `hitSlop`.
- **Reduce Motion:** CountUp and list `LayoutAnimation` skip when `useReducedMotion()` is on; the live dot pulses 3 times, not forever.
- **Contrast:** new `colors.link` theme key (light `#0647C7`, dark/night `#6B9BFF`) for blue text and icons; `primary` stays for fills.
  Blue text on dark card 2.92 → 6.67:1. `textSecondary` 4.19 → 4.84:1. Pending badge 4.42 → 5.32:1. All text pairs pass AA in light, dark and night.
- **Thai:** case titles and profile names wrap; cases tab label changed to `home.quick.cases` ("My cases" / "เคสของฉัน") because
  "My Services" / "บริการของฉัน" was truncated in the 5-tab native bar; tracking shows the step name instead of the raw enum.
- **New tokens:** `siam.blue.onDark`, `siam.blue.splash`, `letterbox`, `lightboxScrim`, `adGradients`.

## Decisions for the owner

1. ~~Bump react-native 0.88.1 → 0.88.2~~ — approved and done 2026-12-10; expo-doctor 20/20.
2. Input/card border hairlines are ~1.2–1.3:1 (decorative; fields are identified by fill and label). Darken or keep?
3. Delete unused `components/services/PopularServicesGrid.tsx` and `ServiceDiscoveryCard.tsx`?
4. The `ez_trumpet.wav` notification sound needs a native rebuild (EAS) — not run without permission.
5. Hardcoded English remains outside the ranked screens: Contact (Email/Phone), Smart Match, CreateJob.
6. Still open from Phase 3: corporate users redirected from client tabs; off-bar link risk; iOS 26 tab-bar height unmeasured;
   per-screen native headers; "Swipe to explore" chip contrast; `ImageBackground` deprecation; voice require cycles.

## Not verified

- iOS (no Mac in this setup).
- The react-native 0.88.2 patch on a native Android build (web, unit and e2e checks only).
- Android checked by hand for login, home, services, book and More only.
- Font scale 1.4× on device.
- Member screens used mocked API responses (fixture data); chat had no message fixture.
