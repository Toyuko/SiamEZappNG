# SiamEZ Mobile App (SiamEZappNG)

Part of the **SiamEZ platform**: this Expo app is the mobile client; the website/API is the sibling repo
`G:\Users\touy_\Documents\GitHub\SiamEZwebNG` (Next.js + Prisma), readable from this project via
`.claude/settings.json` → `additionalDirectories`.

@AGENTS.md

## Stack
- Expo SDK 55, React Native 0.83, React 19.2, TypeScript ~5.9, **Expo Router** (`app/`, entry `expo-router/entry`)
- Styling: NativeWind 4 + Tailwind 3 (`tailwind.config.js`, `global.css`)
- State/data: Zustand (`store/`), TanStack Query (`lib/query`), API client `lib/api.ts`
- Realtime: Pusher (`services/pusherService.ts`); notifications: expo-notifications (`lib/notifications`, `services/notificationService.ts`)
- Auth: tokens in `expo-secure-store` (`lib/auth`), OAuth via expo-auth-session (`lib/auth/oauth.ts`)
- i18n: i18n-js (`lib/i18n`)
- Builds: EAS (`eas.json` profiles development / preview / production), custom plugin `plugins/with-android-release-signing.js`
- Package manager: **npm** (package-lock.json). Install Expo-managed packages with `npx expo install <pkg>`.

## Layout
- `app/` routes (groups `(auth)`, `(tabs)`), `screens/` screen bodies, `components/` (shared UI in `components/ui`)
- `features/<domain>/*.api.ts` — one API module per backend domain; keep fetch logic here, not in components
- `lib/` cross-cutting (api, auth, config, theme, i18n), `services/` device/realtime services, `hooks/`, `types/`
- Tests: `tests/unit`, `tests/integration` (Vitest, node env), `tests/e2e` (Playwright against web export)

## Checks (used by /test, /audit, /review-changes, /deploy-check)
| Check | Command | Notes |
|---|---|---|
| Typecheck | `npm run typecheck` | passes as of 2026-12-08 |
| Unit/integration | `npm test` | 33 files / 145 tests pass |
| Coverage | `npm run test:coverage` | thresholds in vitest.config.ts |
| E2E | `npm run test:e2e` | needs `npx playwright install chromium`; builds web export |
| Lint | — | **no ESLint configured**; typecheck is the static check |
| Expo health | `npx expo-doctor` | 2026-12-08: missing peer `expo-asset` (required by expo-audio) + 4 patch mismatches — pending owner decision |
| Native run | `npm run android` | Android SDK + JDK 17 present; iOS needs a Mac/EAS |

## Rules
- Never run `eas build`, `eas submit` or `eas update` without explicit permission. Never read `credentials/`, keystores or `.env`.
- `EXPO_PUBLIC_*` values ship inside the app bundle — never put secrets there.
- Keep the web target working (see AGENTS.md gotchas) — it is how e2e tests and headless demos run.
- Mocks are gated by `EXPO_PUBLIC_ALLOW_MOCKS`; production/preview profiles must keep it `false`.
- Use `accessibilityLabel`/`accessibilityRole` on touchables; reuse `components/ui` (Button, Badge, empty-state…).

## Platform contract (shared with SiamEZwebNG)
- Base URL: `EXPO_PUBLIC_API_URL` (currently `https://siam-e-zweb-ng.vercel.app` while `siam-ez.com` DNS is restored).
- Responses may be wrapped as `{ success, data, error }` — always go through `unwrapApiData` in `lib/api.ts`.
- Bearer token auth for mobile (`/api/auth/login`, `/api/auth/me`, `/api/auth/oauth/exchange`).
- The backend routes this app calls (`/api/v1/*`, `/api/freelancer*`, `/api/corporate*`, `/api/auth/me`, …) live on
  SiamEZwebNG **`origin/main`**. Before reading backend code, make sure the sibling checkout is up to date with
  `origin/main` (on 2026-12-08 the local copy was 266 commits behind and lacked these routes).
- When changing a request/response shape, update both repos and note it in both CLAUDE.md files.
- Expo push payloads must carry `"sound": "ez_trumpet.wav"` and `"channelId": "ez-alerts"` (added 2026-12-09;
  see README "Push notifications"). Constants live in `lib/notifications/sounds.ts`.
