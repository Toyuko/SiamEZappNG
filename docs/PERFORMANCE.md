# SiamEZ Performance Audit & Optimization

Engineering targets (release builds, mid-range Android): cold start &lt; 1.5s JS-ready, TTI &lt; 3s, navigation &lt; 1s, consistent 60 FPS, no duplicate API bursts, no idle polling.

## Initial findings (before)

| Area | Bottleneck |
|------|------------|
| Startup | Dual `useFonts` + unused MaterialCommunityIcons; `getMe` blocked `isBootstrapping`; Chatwoot + voice/Fuse on critical path; 5.3 MB launch video |
| Network | React Query default focus refetch + 20s `staleTime`; marketplace search undebounced; chat polled every 5s while Pusher live; listing view invalidated engagement hub |
| Lists | Real estate & sales rendered all cards in `ScrollView` + `map()` + per-row `FadeInView` |
| Images | `react-native` `Image` without disk cache; no `expo-image` |
| Memory | Toast timers uncleared; nested job `FlatList` with `scrollEnabled={false}` |
| Battery | Chat 5s poll; GPS `distanceInterval: 0` |
| Build | Android release minify disabled |

Hermes: enabled (Expo 55 default). Expo Observe: evaluate after EAS profile builds; lightweight `lib/perf/marks.ts` added for bootstrap/launch marks in `__DEV__`.

## Changes shipped

### Startup
- Single `useFonts` (Geist + Ionicons only)
- Token-first bootstrap (`restoreToken`) — UI unblocks before `/me`
- Defer `VoiceFirstProvider` + `SupportChatHost` until launch completes
- Lazy-load Chatwoot widget only when support opens
- Auth store field selectors in root layout / `useAuth`
- `end-session` imports support modules directly (avoid barrel)
- Android `enableMinifyInReleaseBuilds: true`
- Perf marks: `app_js_start` → `bootstrap_token_ready` → `launch_complete` → `first_interactive`

### Network / data
- QueryClient: `staleTime` 60s, `gcTime` 30m, `refetchOnWindowFocus: false`
- Debounced search (300ms) on Sales & Real Estate
- Chat poll only when Pusher not live (30s fallback)
- Listing view mutations no longer invalidate engagement
- Dashboard secondary queries deferred via `InteractionManager`
- Tracking `silentRefetch` uses React Query `fetchQuery`

### Lists / images / render
- Virtualized `FlatList` on Sales & Real Estate feeds (windowing props)
- Removed list-row `FadeInView` stagger on those feeds
- `CachedImage` (`expo-image`, memory-disk) on marketplace cards, detail hero, saved rows
- `React.memo` on `MarketplaceListingCard`
- Cases FlatList windowing props
- Freelancer job board: bounded height + virtualization when nested
- Evaluated FlashList v2 — requires New Architecture only; deferred until New Arch is verified on all targets

### Battery / memory
- GPS watch `distanceInterval` = 50 m (matches broadcast gate)
- Job board + tracking toast timers cleared on unmount

## Dependencies

| Package | Action | Why |
|---------|--------|-----|
| `expo-image` | Added | Disk/memory cache, recycling for list images |
| `@shopify/flash-list` | Not kept | v2 hard-requires New Architecture; use tuned FlatList until New Arch is confirmed across builds |
| None removed | — | Unused MaterialCommunityIcons font preload removed from code only |

## Measurement notes

- Dev Metro + web are **not** valid for cold-start targets; use release/`npx expo run:android --variant release` and Instruments / Android Studio Profiler.
- In `__DEV__`, watch `[perf]` console marks for bootstrap/launch deltas.
- Before/after device numbers should be filled after real-device profiling on mid-range Android + iPhone.

## Remaining work

1. Profile launch video cost; consider static splash / shorter brief path for all returning users (including before token hydrate on disk)
2. `expo-splash-screen` coordination with native splash
3. Virtualize Services directory / all-services `map()` catalogs
4. CDN thumbnail query params for list heroes (backend/CDN)
5. Dynamic i18n locale imports (~175 KB JSON)
6. Real-device battery + memory soak tests; wire Expo Observe if SDK-compatible on EAS builds
7. React Compiler evaluation once Expo documents stable support for this RN version
