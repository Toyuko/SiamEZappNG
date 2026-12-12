# SiamEZ Mobile 2.0 — Application Audit

**Date:** 8 December 2026
**Branch:** `claude/siamez-mobile-2-redesign` (from `cursor/production-readiness`)
**Baseline:** `npm test` 33 files / 145 tests pass · `npm run typecheck` clean
**Stack:** Expo SDK 55 · RN 0.83 · expo-router 55 · Zustand 5 · TanStack Query 5 · NativeWind 4 · ~35.5k lines TS/TSX

Severity: **Critical** = data loss / users locked out · **High** = core journey broken or badly degraded · **Medium** = quality, perf or consistency problem users notice · **Low** = hygiene.

---

## 1. Architecture & navigation

| Sev | Finding | Where |
| --- | --- | --- |
| Medium | Root and tab layouts read the whole auth store (`useAuthStore()` with no selector) — they re-render on *every* auth-store write, including `isBootstrapping` flips. 18 call sites do this. | `app/_layout.tsx:43`, `app/(tabs)/_layout.tsx`, `app/(tabs)/book.tsx`, `app/(tabs)/profile.tsx`, `screens/**` |
| Medium | Route guarding is a single 80-line effect with string comparisons; works, but every new route must be added by hand to `isSensitiveRoute`. | `app/_layout.tsx:96-184` |
| Low | 29 tab routes registered, most hidden with `href: null`; tab layout is 550 lines of repeated `TabBarIcon` boilerplate. | `app/(tabs)/_layout.tsx` |

## 2. Authentication & session

| Sev | Finding | Where |
| --- | --- | --- |
| **Critical** | **Cold start with no / flaky network logs the user out.** `bootstrapSession` calls `getMe()`; *any* failure (timeout, DNS, 5xx) runs `endSession()`, which deletes the SecureStore token, drafts and local data. A customer opening the app on a plane or in a lift loses their session. | `hooks/use-auth.ts:100-113` |
| Medium | Login trims the password (`password.trim()`) but sign-up does not — a password with leading/trailing spaces can be registered but never used to sign in. Not changed here: needs confirmation of web-backend behaviour before touching. | `features/auth/auth.api.ts` |
| Medium | `webBaseUrl` defaults to `siam-ez.com`, whose DNS is currently broken (see `lib/config.ts`). OAuth, privacy/terms, delete-account and guest checkout links all depend on it. Not changed — production URL decision. | `lib/config.ts` |
| Low | Concurrent 401s each trigger a full `endSession()` (idempotent, but N push-token unregister calls). | `lib/api.ts` |

## 3. Data fetching & networking

| Sev | Finding | Where |
| --- | --- | --- |
| High | Document uploads use the default 15 s request timeout. A 10 MB PDF on 3G/4G in Thailand routinely exceeds that and fails with "Request timed out". | `features/documents/documents.api.ts`, `lib/api/request-timeout.ts` |
| Medium | QueryClient retries **all** errors once, including 400/401/403/404 — wasted round-trips and delayed error UI. | `lib/query/query-client.ts` |
| Medium | TanStack Query's `onlineManager` / `focusManager` are not wired to NetInfo / AppState, so queries neither pause offline nor refresh when the app returns to the foreground. | `lib/query/query-client.ts` |
| Medium | `api.request` ignores the AbortSignal TanStack passes to `queryFn`, so obsolete requests (leaving a screen, fast filter changes) are never cancelled. | `lib/api.ts` |
| Low | No `gcTime` / per-query `staleTime` strategy; everything is 20 s stale. | — |
| **High** | **The app's case/document types do not match the backend.** SiamEZwebNG `GET /api/cases` returns Prisma `Case` rows: lowercase status enum (`new`, `under_review`, `quoted`, `awaiting_payment`, `paid`, `in_progress`, `pending_docs`, `completed`, `cancelled`), `caseNumber`, `service{name,slug}`, nested `documents` and `invoices` (amount in **satang**). The app expected `title` / `serviceType` / uppercase statuses, so titles were empty and statuses were never recognised. There is **no `GET /api/documents`**, so the Documents tab could only ever show an error. `POST /api/documents/upload` expects `caseId` + `documentType`, which the app did not send. Fixed with a normalisation layer and a fallback that reads documents embedded in cases. No backend changes were made. | `features/cases/*`, `features/documents/*` |

## 4. Internationalisation

| Sev | Finding | Where |
| --- | --- | --- |
| High | **Switching EN ⇄ TH does not update most screens.** `t()` reads a module-level `I18n` instance; only components that subscribe to `useLanguageStore` re-render. Tab labels, headers and most screen text stay in the old language until the screen remounts. | `lib/i18n/i18n.ts`, 95 importers vs 66 subscribers |
| Medium | Hard-coded English in shipped UI: Profile ("Signed in as", "Account", "Edit profile", "Change email", "Change password", "My information", "Name", "Phone", "Passport info", "Address", "Support", "Contact support", "WhatsApp chat", "FAQ", "Security", "Logout all devices", "Session management", "This feature will be available soon."), `ErrorState` ("Try again", "Something went wrong."), `LoadingState` ("Loading..."), case detail raw status (`IN_PROGRESS`). | `app/(tabs)/profile.tsx`, `components/ui/*-state.tsx`, `app/cases/[id].tsx` |
| Low | en.json and th.json are key-complete (1108 / 1108). | — |

## 5. Screens

| Sev | Screen | Finding |
| --- | --- | --- |
| High | Case detail | Shows title, service, raw status string and a date — no progress timeline, no next step, no documents, no reference formatting. Customers can't tell what is happening with their case. `useAuthStore()` whole-store read. |
| High | Profile | **9 of 16 rows open "This feature will be available soon."** dialogs (Edit profile, Change email/password, Name, Phone, Passport, Address, Logout all devices, Session management). Dead ends erode trust. No notification-preferences entry. |
| Medium | Documents | Flat list with `"{date} - PENDING"` text, no status chips, no grouping, no in-flight upload state (only disabled buttons), no pull-to-refresh, no hint about accepted types/size. |
| Medium | Cases list | No pull-to-refresh; status shown only as uppercase enum; no progress indication; full-screen spinner instead of skeleton. |
| Medium | Member home | No search on Home; "Notifications" bell routes to Cases with no explanation; recent cases have no progress; quick access to Documents/Support missing. |
| Medium | Booking | Inputs lack `autoComplete` / `textContentType` (no autofill for name/email/phone); "Track case" after success goes to the list rather than the new case; uploaded document list is not persisted with the draft. |
| Low | Services | Default "Sponsored" panel shows a fixed advertiser creative — a business decision, left as is. |

## 6. Design system & components

| Sev | Finding |
| --- | --- |
| Medium | Tokens exist (`lib/theme/tokens.ts`) but have no icon-size, font-weight, elevation or status-colour scales; `Badge` hard-codes its own palette; 150+ hex literals across components (worst: `BookingServicePicker` 15, `auth-ui` 11). |
| Medium | `Button` has no `ghost` / `danger` variants or `loading` state, so screens fake them with `borderColor`/`textColor` overrides (e.g. Profile logout). |
| Medium | `EmptyState` has no action slot; `ErrorState` / `LoadingState` are English-only and full-screen only (no inline or skeleton variant). |
| Low | Two icon systems: Lucide (tabs, headers) and Ionicons/MaterialCommunityIcons (40 files). Icon fonts must load before the launch overlay clears. |

## 7. Performance

| Sev | Finding |
| --- | --- |
| Medium | Whole-store Zustand reads (see §1) re-render the root navigator and tab bar on unrelated state changes. |
| Medium | `TrackingStepper` runs an infinite `Animated.loop` pulse on the active step for as long as the screen is mounted (battery). |
| Low | **18 dead modules** never imported anywhere: `components/services/{CategoryCarousel, ExpandableCategorySections, FeaturedServiceCarousel, FeaturedServicesStrip, FloatingLineButton, PopularServices, ServiceCarousel, ServiceDetailSheet, ServiceIconGrid, ServiceIconPager, ServicesCarousel, ServicesScreenHeader, StickyServiceCTA, SwipeCategoryPages}`, `components/search/ServiceSearchTrigger`, `components/ui/{AdSlot, TestimonialCard}`, `components/freelancer/job-feed-section`, `lib/anim/use-oscillation`, `features/services/shuffle-services`. Metro tree-shakes nothing in dev; they also mislead maintainers. |
| Low | Brand PNGs are 1024² (`icon.png`, `favicon.png`, `siamez-logo.png` ~470–550 KB each); `siamez-logo.png` is rendered at ≤96 px on the login screen. |

## 8. Offline & errors

| Sev | Finding |
| --- | --- |
| Medium | Offline banner exists, but queries still fire and fail while offline (no `onlineManager`), producing error screens instead of showing cached data. |
| Low | Error screens surface raw server messages directly (`error.message`); acceptable because `api.ts` already sanitises HTML/long bodies. |

## 9. Security & permissions

| Sev | Finding |
| --- | --- |
| OK | JWT in SecureStore with in-memory cache; 401 ends the session; release builds reject http/localhost API URLs; booking drafts (contain PII) are wiped on logout. |
| Low | Booking drafts with name/email/phone live in AsyncStorage (unencrypted) while signed in — acceptable, documented. |
| OK | Upload rules restrict to PDF/images ≤10 MB client-side (server must still enforce). |

## 10. Tests

33 Vitest files / 145 tests cover API client, auth store, session security, bookings API, matching, support, tracking mappers. No component/render tests (no RN renderer configured). One Playwright spec (`tests/e2e/auth-and-booking.spec.ts`) against the web export.

---

## Decisions for this pass

1. Fix the Critical/High items first (session bootstrap, i18n reactivity, upload timeout, case tracking, profile dead ends).
2. Extend — not replace — the existing token system; add missing scales and component variants.
3. Rebuild Case detail, Cases list, Documents and Profile on the shared primitives; upgrade member Home; tune Booking.
4. Keep Services landing as the owner recently curated it (recent commits removed sections deliberately).
5. Delete only modules proven unused by import graph.
6. Do not change backend contracts, production URLs, identifiers or signing.
