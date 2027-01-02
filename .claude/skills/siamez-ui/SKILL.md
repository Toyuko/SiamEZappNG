---
name: siamez-ui
description: SiamEZ mobile design system — colour, type scale, spacing, radius, elevation, motion, glass/blur fallbacks, Thai typography and component rules. Use whenever building, restyling or reviewing any screen or component in this Expo app (app/, screens/, components/), or when adding design tokens.
---

# SiamEZ UI design system

The code is the source of truth. This skill says **which token to use and when**; the values live in:

| What | File |
|---|---|
| Colours, spacing, radius, shadows, type scale, status tones, gradients | `lib/theme/tokens.ts` |
| Light / dark / night semantic colours, `useTheme()` | `lib/theme/theme.ts` |
| Motion durations and press scales | `lib/theme/motion.ts` |
| Font families and weight mapping | `lib/theme/fonts.ts`, `lib/theme/install-default-font.ts` |
| NativeWind classes (mirror of tokens) | `tailwind.config.js` |

If you need a value that is not a token, **add the token first** (in `tokens.ts`, and in `tailwind.config.js` if it is a colour), then use it. Never introduce a new hex literal, font size or duration inline. When you touch a file that still has hex literals, migrate them to tokens in the same change.

## 1. Brand and colour

- **Blue is the brand; yellow is for conversion only.** `siam.blue.DEFAULT #0647C7` for primary actions, links, active tabs and selected states. `siam.yellow.DEFAULT #FFD500` only for the one main conversion CTA on a screen (Book, Pay, Confirm) using `Button variant="accent"`. Never use yellow for decoration, icons, borders or more than one CTA per screen.
- Text on yellow is always `accentForeground` (`#102A5E`), never white.
- Hero surfaces use `heroGradient` (navy → dark → blue). Primary buttons may use `brandGradient`; accent buttons `goldGradient`. Do not invent other gradients.
- Read colours through `useTheme().colors` (`background`, `foreground`, `card`, `muted`, `border`, `primary`, `danger`, `success`, `warning`, `header*`) so dark and night themes work. Use `link` (not `primary`) for blue **text and icons**: it equals `primary` in light and is lighter in dark / night, where `primary` text fails 4.5:1. Keep `primary` for fills and borders (white text on it needs the darker blue). Raw `siam.*` / `surfaces.*` are for brand-fixed surfaces only (hero, splash, gradient buttons).
- Status (badges, timeline dots, banners) always comes from `statusColors[tone]`: `info | pending | success | error | neutral`. Use `bg/fg` in light and `bgDark/fgDark` when `useTheme().isDark`. Pair colour with text or an icon; never signal status by colour alone.
- Contrast: body text ≥ 4.5:1, large text and icons ≥ 3:1 against their actual surface, in all three themes. `muted` text is for secondary information only, never for anything the user must read to act.

## 2. Typography

- Latin family is **Geist** (400/500/600/700), installed app-wide by `installDefaultFont()`. Set `fontWeight`; do not set `fontFamily` on ordinary text.
- Use the named scale `textStyles` from `tokens.ts`:

| Style | Size / line | Weight | Use |
|---|---|---|---|
| `display` | 28 / 34 | 700, −0.4 tracking | One per screen max: hero headline |
| `title` | 22 / 28 | 700, −0.2 | Screen title |
| `heading` | 18 / 24 | 600 | Section and card-group headings |
| `bodyStrong` | 15 / 22 | 600 | Emphasised body, list primary line |
| `body` | 15 / 22 | 400 | Default text |
| `label` | 13 / 18 | 600 | Field labels, chips, tab labels, button sm |
| `caption` | 12 / 16 | 400 | Metadata, timestamps, helper text |
| `overline` | 11 / 14 | 700, +0.8, uppercase | Section eyebrows (Latin only, see Thai rules) |

  The older `typography` object stays for existing callers; new code uses `textStyles`.
- Respect Dynamic Type / font scale: do not set `allowFontScaling={false}`. Cap with `maxFontSizeMultiplier={1.4}` only on dense, fixed-height UI (tab bar, chips, badges). Layouts must not clip at 1.4×.
- Minimum rendered size is 12 (caption). Nothing smaller.

### Thai text (both languages are first-class)

Geist has no Thai glyphs. Until a Thai family is added, Thai falls back to the system font, which mismatches Geist in weight and height. Rules that hold before and after a Thai font is added:

- **Thai needs taller lines.** Thai has stacked vowels and tone marks above and below the baseline. When the active language is `th`, line height must be at least **1.5× font size** (body 15 → 23, heading 18 → 28, display 28 → 42). Never give Thai text a fixed `height` or `overflow: 'hidden'` that can clip marks.
- **No negative letter-spacing on Thai** (`display`, `title`). Set `letterSpacing: 0` when the language is `th`.
- **No uppercase transform.** `overline` with `textTransform: 'uppercase'` is Latin-only; in Thai, show the same text in `label` weight.
- Thai strings run 20–40 % longer than English. Buttons and chips must wrap or grow; never truncate a CTA label. Test every new screen in TH.
- Thai has no spaces between words, so `numberOfLines` truncation cuts mid-word. Prefer wrapping; if you must truncate, truncate the secondary line, not the title.
- When a Thai family is added, it is mapped by weight exactly like Geist (400/500/600/700) in `fonts.ts`, and chosen by the active language, not per component. The type-scale helpers apply the Thai line-height and tracking rules above automatically; components never branch on language themselves.

## 3. Spacing, layout and touch

- 8-point grid from `spacing`: `micro 4`, `compact 8`, `small 12`, `standard 16`, `medium 20`, `section 24`, `large 32`, `hero 40`, `major 48`.
- Screen horizontal padding `spacing.screenPaddingX` (16). Card padding `cardPadding` (18) or `cardPaddingCompact` (14). Gap between sections `sectionGap` (24) or `sectionGapLg` (28).
- Every touchable is at least `touchTarget` (44 × 44). Extend small icons with `hitSlop`, not by shrinking padding.
- Respect safe areas with `react-native-safe-area-context` (`useSafeAreaInsets`), including the Android gesture bar and edge-to-edge status bar. Never hard-code status-bar or nav-bar heights.
- Lists use `FlatList` (or `FlashList` if added) with memoised rows, never `ScrollView` + `map` for more than ~20 items.

## 4. Shape and elevation

- Radius from `radius`: `sm 12` (inputs, chips), `md 14`, `lg 16` (cards, buttons via `radius.button`), `xl 22` (sheets, large cards), `hero 26` (hero panels), `full` (pills, avatars).
- Elevation by meaning, via `elevation` / `Card shadow=`: `flat` (inline content), `raised` = `cardLight` (cards on background), `floating` = `cardMedium` (sticky bars, FABs), `overlay` = `cardStrong` (sheets, modals). In dark/night themes `Card` switches to the `cardDark*` shadows automatically; on dark surfaces prefer a `border` hairline over a heavier shadow.
- Do not stack more than two elevation levels on one screen region.

## 5. Motion

- Durations from `motion` only: screen transition 220 ms, card press 120, button press 110, booking step 200, list entrance 280 with 50 ms stagger, hero entrance and success 520.
- Press feedback: scale to `motion.buttonPressScale` (0.96) for buttons, `motion.pressScale` (0.97) for cards, plus `expo-haptics` `selectionAsync` on meaningful selections (not on every tap).
- Animate **transform and opacity only**, on the UI thread with Reanimated (`useSharedValue`, `withTiming`/`withSpring`, `entering`/`exiting` layout animations). Do not animate width, height, margins or colours of large surfaces.
- Easing: `Easing.out(Easing.cubic)` for entrances; gentle springs (`damping ≥ 15`) for press and drag; no bounce on content.
- **Reduced motion is mandatory.** Read it with Reanimated `useReducedMotion()` (or `AccessibilityInfo.isReduceMotionEnabled()` outside components). When on: no entrance slides, staggers or count-ups; use an instant change or a ≤ 150 ms fade.
- **No infinite loops.** Pulses, shimmers and spinners stop when the content has loaded or after a bounded number of cycles. Skeletons (`components/ui/Skeleton.tsx`) may shimmer only while loading.
- Animation never blocks input or navigation.

## 6. Glass and blur (with fallbacks)

Glass is an accent, used only for chrome that floats over content: tab bar, sticky headers, bottom sheets, floating action bars, overlays on imagery. Never for cards in a list, body text containers or forms.

Pick the treatment at runtime, in this order, behind one shared component (e.g. `components/ui/GlassSurface.tsx`) — screens never call the blur APIs directly:

| Platform / condition | Treatment |
|---|---|
| iOS 26+ with `expo-glass-effect` and `isGlassEffectAPIAvailable()` (or `isLiquidGlassAvailable()`) true | `GlassView` (native Liquid Glass) |
| Other iOS | `expo-blur` `BlurView`, `tint="systemChromeMaterial"` (dark: `systemChromeMaterialDark`), intensity 60–80 |
| **Android (default)** | **No real-time blur.** Solid translucent surface: light `rgba(255,255,255,0.92)`, dark `rgba(22,22,25,0.92)`, night `rgba(20,29,51,0.92)`, plus a `border` hairline at the top or bottom edge and `elevation.floating`. Android blur costs GPU and battery on the mid-range phones common in Thailand, and `expo-blur` there needs an explicit blur target. Opt into `BlurView` on Android only for a single static overlay, never for a scrolling tab bar. |
| Web | `BlurView` (CSS `backdrop-filter`) with the same translucent colour as a fallback background |
| **Reduce Transparency on** (`AccessibilityInfo.isReduceTransparencyEnabled()` on iOS), Android battery saver, or low-end device | Fully opaque `colors.card` + hairline border. No blur, no translucency. |

- Text on glass must still meet the contrast rules in §1 against the **worst case** content behind it. If it cannot, use the opaque fallback.
- Translucent surfaces get the hairline border so they read as separate from content when the backdrop is plain.

## 7. Components (reuse before building)

Shared UI lives in `components/ui`. Use these instead of new one-offs:

- `Button` — `variant`: `primary | secondary | accent | ghost | danger`; `size`: `sm | md | lg` (default `lg`); `loading`, leading `icon`, `accessibilityHint`; labels wrap. One `accent` per screen.
- `Card` (`shadow`: `default | medium | strong`), `Section`, `PageHeader`, `BrandHeader`, `MenuRow`.
- State: `empty-state` (icon + action), `error-state` (localised, `inline`), `loading-state`, `Skeleton` / `SkeletonCard` / `SkeletonList`. Every data screen has loading (skeleton, not a spinner), empty and error states.
- `Badge` / `status-badge` (token tones, `compact`), `ProgressBar` (accessible `progressbar`), `Input`, `SelectField`, `ThemePicker`, `LanguageToggle`.
- Icons: **Lucide** (`lucide-react-native`) at `iconSize` (`xs 14 … xl 28`), stroke 2, colour from the theme. Do not add new Ionicons or MaterialCommunityIcons usages; migrate them when you touch a file.

## 8. Accessibility and i18n checklist (every change)

- Every touchable has `accessibilityRole` and an `accessibilityLabel` (localised). Add `accessibilityHint` when the result is not obvious. State via `accessibilityState` (`selected`, `disabled`, `busy`, `checked`).
- All user-visible strings go through `lib/i18n` with both `en` and `th` keys added in the same change. No hard-coded English in JSX.
- Check the screen in light, dark and night, in EN and TH, at font scale 1.4×, and with reduced motion on.
- Keep the web target working (see AGENTS.md): guard native-only APIs (glass, haptics, secure store) by platform.
- Images: `expo-image` with explicit size, `contentFit`, and a `placeholder`; decorative images get `accessible={false}`.

## 9. Do not

- Hex literals, ad-hoc font sizes, or durations in components.
- Yellow anywhere other than the single conversion CTA.
- Real-time blur on Android scrolling chrome; glass behind body text.
- Fixed heights on text containers (breaks Thai and large font scales).
- Infinite animations, or animation that ignores reduced motion.
- New icon libraries or second copies of existing components.
