# SiamEZ Mobile 2.0 — Implementation Report

**Date:** 8 December 2026 · **Base commit:** `07f9093` · **Status:** uncommitted working tree
**Audit:** see [`AUDIT_2.0.md`](./AUDIT_2.0.md) for the full severity-rated findings and decisions.

> Branch note: `claude/siamez-mobile-2-redesign` was created at `07f9093`. The checkout was later switched to
> `chore/claude-code-setup`, which points to the **same commit**, so all 2.0 work is still uncommitted in the working tree.
> Run `git switch claude/siamez-mobile-2-redesign` before committing. Uncommitted changes move with the switch.

---

## 1. Initial audit findings (summary)

| Severity | Finding | Status |
| --- | --- | --- |
| Critical | Cold start with no network or a flaky one logged the user out and wiped local data | **Fixed** |
| High | App case/document types did not match the backend contract: empty titles, unrecognised statuses, Documents tab always errored | **Fixed** (normalisation layer + fallback) |
| High | Switching EN ⇄ TH did not re-render most screens | **Fixed** |
| High | Document uploads timed out after 15 s on mobile networks | **Fixed** (120 s, case-linked) |
| High | Case detail showed only a raw status string | **Rebuilt** |
| High | Profile had 9 "coming soon" dead ends | **Rebuilt**: no dead ends |
| Medium | Whole-store Zustand reads, retry of 4xx, no online/focus managers, no request cancellation, hard-coded English, weak Documents/Cases lists, no Home search, no autofill on Booking, design-token gaps, infinite pulse animation | **Fixed** |
| Medium | Password `.trim()` on login only; `webBaseUrl` → broken `siam-ez.com` DNS | **Not changed**: needs owner/backend decision |
| Low | 30 dead modules, 1024 px PNGs, two icon systems | Dead modules removed; the other two remain |

## 2. Screens redesigned

| Screen | What changed |
| --- | --- |
| **Home (member)** | Time-based greeting with a status-aware subtitle, search bar (opens the existing offline service search), four quick actions (Book / My cases with a count / Documents / Support), resume-draft card, spotlight of up to two cases (needs-attention first), popular services, trust strip. The bell shows a red dot when a case needs action. |
| **Home (guest)** | Search bar added under the hero. |
| **Services** | Left as the owner curated it (recent commits deliberately removed sections). |
| **Booking** | Store selectors, shared upload flow with an in-flight row, `autoComplete`/`textContentType` on name/email/phone, a help card for each step, and "Track case" opens the new case directly. |
| **Cases list** | Active/Completed segmented control with counts, case cards with reference, progress bar, status badge and an action banner, pull-to-refresh, skeleton loading, empty state with a Book action. |
| **Case detail** | Reference card, "what happens next", five-stage timeline, payment panel (outstanding invoices, due/rejected), case documents (open securely), upload straight into this case (Files/Camera), help via chat/WhatsApp. |
| **Documents** | Upload card (accepted types, Files/Camera, in-flight row), chips to filter by case or "Not linked yet", rows with type, date and case number, a status badge only when the backend provides one, an "Upload new version" action on rejection, pull-to-refresh, skeletons. |
| **Profile / Settings** | Identity card, grouped sections (Activity, Preferences, Account, Help & legal, Privacy & security). Notifications open system settings; "Update personal details" goes to support. Log-out confirms and shows a loading state. App version shown. All strings localised. |
| **All of the above** | Fully localised EN/TH (117 new keys each, parity 1225/1225), verified switching live on the web build. |

## 3. Components improved / added

- **Design tokens** (`lib/theme/tokens.ts`): font weights, text styles (display→overline), icon sizes, 44 px touch target, elevation scale, status colour tones (light + dark), brand aliases.
- **Button**: variants primary/secondary/accent/ghost/danger, sizes sm/md/lg, `loading`, leading `icon`, `accessibilityHint`, wrapping labels.
- **Badge / StatusBadge**: driven by token tones, `compact`, localised status labels.
- **EmptyState** (icon + action), **ErrorState** (localised, `inline`), **LoadingState** (localised).
- **New:** `Skeleton`/`SkeletonCard`/`SkeletonList`, `ProgressBar` (accessible progressbar), `CaseCard` (memoised), `CaseTimeline`, `HomeSearchBar`, `QuickActions`.
- **HomeHeader**: attention dot with an accessible label. **TrackingStepper**: static ring replaces the infinite pulse.

## 4. Performance improvements

- Per-field Zustand selectors in the root layout, tab layout, index, booking, profile and case detail. Unrelated auth-store writes no longer re-render the navigator.
- TanStack Query:
  - `onlineManager` ↔ NetInfo and `focusManager` ↔ AppState.
  - `networkMode: 'offlineFirst'`.
  - Retries only status 0/408/429/5xx (max 2, exponential backoff capped at 8 s); never retries 4xx or aborts.
  - Mutations do not retry.
  - `gcTime` is 10 min, with a `staleTime` per query.
- Request cancellation: the query `signal` is threaded through `api.request`, so leaving a screen cancels in-flight fetches.
- Case detail renders instantly from the list cache (`placeholderData`).
- FlatList tuning on the Cases list; memoised rows.
- Removed an infinite `Animated.loop` (battery).
- 30 dead modules deleted (~import-graph verified).

## 5. New functionality

- **Offline-tolerant sessions.** A minimal cached profile (id, email, name, phone, role) is stored in SecureStore. On a network or 5xx failure at cold start the user stays signed in and the profile is re-verified once the device is back online. Only a 401/403 ends the session.
- **Case-linked uploads**, from both Case detail and Booking.
- **Case progress model**: five stages, "next step" guidance and "waiting on you" detection across the app.
- **Outstanding-payment visibility** on Case detail (amounts converted from satang).
- **Live language switching** without losing the current route.

## 6. Dependencies

- **Added:** `expo-asset ~55.0.20` (via `npx expo install`). This is the missing peer dependency that `expo-audio` requires and that Expo Doctor reported. Expo added it to the `app.json` plugins automatically.
- **Removed:** none. Unused-looking modules that are infrastructure (`real-estate.data`, `sales.data`, `use-invoices`, `use-submit-payment`) were kept.

## 7. Security improvements

- Session ends only on a real auth rejection (401/403), never on transport errors. A 401 during the deferred re-check still logs the user out.
- The cached user stores only non-sensitive identity fields, in SecureStore, and is cleared by `endSession()`.
- Document links open only if they are `https:` URLs. `mock://` or other schemes are never opened.
- No change to auth flows, token storage, API URLs, identifiers or signing. No secrets added. `EXPO_PUBLIC_ALLOW_MOCKS` handling unchanged.

## 8. Tests executed

| Check | Result |
| --- | --- |
| `npm run typecheck` | **Pass** (clean) |
| `npm test` | **Pass**: 38 files / 178 tests (baseline 33 / 145). New: case-normalize, case-progress, bootstrap-session, query-client, documents.api. Updated: cases integration, end-session. |
| Web export (`expo export --platform web`) | **Pass** (~6.3 MB JS) |
| Manual web check (375×812, guest flow) | Home, Cases, Documents and Account render; EN ⇄ TH switch re-renders the Account screen and stays on `/account` |
| `npx expo-doctor` | 18/20 before the `expo-asset` fix. Remaining: patch-version mismatches for `expo`, `expo-auth-session`, `expo-location`, `expo-updates` (left for the owner to decide) |
| Playwright e2e | **Not run to completion**: the config's webServer command uses POSIX `VAR=value` syntax, which fails on Windows |
| Native Android / iOS builds | **Not run** |
| Signed-in flows on device | **Not verified**: needs a real account on a device or emulator |

## 9. Remaining issues

- Password `.trim()` applies on login but not sign-up (needs a backend behaviour check).
- `webBaseUrl` defaults to `siam-ez.com`, whose DNS is broken (production URL decision).
- `Alert.alert` is a no-op on react-native-web, so log-out confirm and upload errors are silent in the web build.
- Brand PNGs are 1024² (~500 KB each); the second icon set (Ionicons/MCI) is still in about 40 files.
- 150+ hex literals remain outside the redesigned screens (e.g. `BookingServicePicker`).
- The Playwright webServer command should use `cross-env` or a Node script so it runs on Windows.
- Expo Doctor patch mismatches (see §8).

## 10. Features requiring backend changes (SiamEZwebNG)

1. `GET /api/documents`: a member's documents across cases (the app already calls it first and falls back to the documents embedded in cases).
2. A document review status field (`pending/verified/rejected`) with a rejection reason. The UI already supports it.
3. Profile edit (name, phone) and change-password endpoints, to replace "contact support".
4. A payment link or checkout endpoint for a member's outstanding invoice.
5. Optional: case activity feed / timeline events, so the timeline can show dates for each stage.

## 11. Features requiring paid services

None were added. Possible future items, not implemented and needing a cost estimate and approval: OCR or auto-classification of uploaded documents (cloud vision API), AI assistant in support chat, SMS one-time codes.

## 12. Recommended next phase

1. Commit this work on `claude/siamez-mobile-2-redesign`. Test signed-in flows on an Android dev build (`npm run android`) and an EAS preview build (needs approval).
2. Ship the backend items in §10, starting with `GET /api/documents` and document status.
3. Make the Playwright config work on Windows; add an e2e test for the case and document journeys.
4. Migrate remaining screens (Booking service picker, auth screens) onto tokens and Lucide; shrink PNG assets.
5. Add a web-safe confirm dialog to replace `Alert.alert` on web.

---

## Before → after

| Area | Before | After |
| --- | --- | --- |
| Session | Any network blip at launch logged you out | Stays signed in offline; re-verifies once online |
| Case tracking | Empty title, raw `IN_PROGRESS` text | Reference, progress bar, timeline, next step, payments, documents, upload |
| Documents | Always errored (endpoint missing) | Lists documents from your cases, grouped and filterable, case-linked uploads with a 120 s timeout |
| Profile | 9 "coming soon" dialogs, English only | Every row does something; fully localised |
| Language | Most screens ignored the switch | Whole app switches instantly, same screen |
| Data layer | Retried 404s, no cancellation, no offline awareness | Smart retry, cancellation, offline-first, focus refresh |
| Design system | No icon, weight, elevation or status scales; Button lacked variants | Complete token set; Button, Badge and state components rebuilt |
| Code health | 30 dead modules; 145 tests | Dead code removed; 178 tests, typecheck clean |
