/**
 * Design tokens — SiamEZ screenshot source of truth + siam-ez.com.
 * Deep royal blue dominant, yellow for conversion CTAs only.
 */

export const siam = {
  blue: {
    /** Primary brand blue (booking wizard / site) */
    DEFAULT: '#0647C7',
    /** Interactive / bright */
    light: '#1457D9',
    bright: '#1457D9',
    /** Primary dark */
    dark: '#06358E',
    /** Brand blue for text and icons on dark surfaces (≥ 6:1 on dark and night). */
    onDark: '#6B9BFF',
    /** Native splash and launch-animation background (matches app.json expo-splash-screen). */
    splash: '#052A70',
    /** Primary deep / navy */
    navy: '#062B78',
    /** Soft tint for chips / icon wells */
    tint: '#EEF4FF',
  },
  yellow: {
    /** Primary conversion yellow */
    DEFAULT: '#FFD500',
    light: '#FFDF32',
    dark: '#F0BF00',
  },
  gray: {
    DEFAULT: '#60789C',
    light: '#A5B5CC',
    dark: '#102A5E',
  },
} as const;

/** Semantic surfaces (light-mode defaults; runtime theme may override). */
export const surfaces = {
  background: '#F3F7FF',
  card: '#FFFFFF',
  textPrimary: '#102A5E',
  textSecondary: '#566E92',
  border: '#DCE6F8',
  disabled: '#A5B5CC',
  success: '#16A34A',
  warning: '#F59E0B',
  error: '#DC2626',
  white: '#FFFFFF',
} as const;

/** 8-point spacing system */
export const spacing = {
  micro: 4,
  compact: 8,
  small: 12,
  standard: 16,
  medium: 20,
  section: 24,
  large: 32,
  hero: 40,
  major: 48,
  sectionGap: 24,
  sectionGapLg: 28,
  screenPaddingX: 16,
  cardPadding: 18,
  cardPaddingCompact: 14,
  stackSm: 8,
  stackMd: 12,
  stackLg: 16,
} as const;

export const radius = {
  sm: 12,
  md: 14,
  lg: 16,
  xl: 22,
  hero: 26,
  button: 16,
  full: 9999,
} as const;

/** Foreground on yellow/accent surfaces */
export const accentForeground = '#102A5E';

export type ShadowStyle = {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
};

export const shadows = {
  cardLight: {
    shadowColor: '#052A70',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  } satisfies ShadowStyle,
  cardMedium: {
    shadowColor: '#052A70',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.09,
    shadowRadius: 18,
    elevation: 5,
  } satisfies ShadowStyle,
  cardStrong: {
    shadowColor: '#052A70',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 22,
    elevation: 8,
  } satisfies ShadowStyle,
  cardDark: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  } satisfies ShadowStyle,
  cardDarkMedium: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 8,
  } satisfies ShadowStyle,
  cardDarkStrong: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 14,
  } satisfies ShadowStyle,
} as const;

export type CardShadowLevel = 'default' | 'medium' | 'strong';

export const typography = {
  hero: { fontSize: 30, fontWeight: '700' as const, lineHeight: 36 },
  section: { fontSize: 20, fontWeight: '700' as const, lineHeight: 26 },
  cardTitle: { fontSize: 16, fontWeight: '600' as const, lineHeight: 22 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  supporting: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  button: { fontSize: 16, fontWeight: '600' as const, lineHeight: 22 },
} as const;

/** Font weights — mapped to Geist families by `install-default-font`. */
export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

/** Full type scale. `typography` above stays for existing callers. */
export const textStyles = {
  display: { fontSize: 28, fontWeight: fontWeight.bold, lineHeight: 34, letterSpacing: -0.4 },
  title: { fontSize: 22, fontWeight: fontWeight.bold, lineHeight: 28, letterSpacing: -0.2 },
  heading: { fontSize: 18, fontWeight: fontWeight.semibold, lineHeight: 24 },
  bodyStrong: { fontSize: 15, fontWeight: fontWeight.semibold, lineHeight: 22 },
  body: { fontSize: 15, fontWeight: fontWeight.regular, lineHeight: 22 },
  label: { fontSize: 13, fontWeight: fontWeight.semibold, lineHeight: 18 },
  caption: { fontSize: 12, fontWeight: fontWeight.regular, lineHeight: 16 },
  overline: { fontSize: 11, fontWeight: fontWeight.bold, lineHeight: 14, letterSpacing: 0.8 },
} as const;

export type TextStyleName = keyof typeof textStyles;

export const iconSize = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 28,
} as const;

/** Minimum accessible touch target (WCAG 2.5.5 / platform HIG). */
export const touchTarget = 44;

/** Semantic elevation aliases over `shadows`. */
export const elevation = {
  flat: null,
  raised: shadows.cardLight,
  floating: shadows.cardMedium,
  overlay: shadows.cardStrong,
} as const;

/**
 * Status palette — one source for badges, timeline dots and banners.
 * `bg`/`fg` are light-mode; `bgDark`/`fgDark` for dark/night themes.
 */
export const statusColors = {
  info: { bg: '#E6EEFF', fg: '#0647C7', bgDark: '#1E3A8A', fgDark: '#BFDBFE' },
  pending: { bg: '#FEF3C7', fg: '#8A5A06', bgDark: '#78350F', fgDark: '#FDE68A' },
  success: { bg: '#DCFCE7', fg: '#15803D', bgDark: '#14532D', fgDark: '#BBF7D0' },
  error: { bg: '#FEE2E2', fg: '#B91C1C', bgDark: '#7F1D1D', fgDark: '#FECACA' },
  neutral: { bg: '#EEF2F8', fg: '#475A7A', bgDark: '#27272B', fgDark: '#D4D4D8' },
} as const;

export type StatusTone = keyof typeof statusColors;

/**
 * Translucent fills for glass chrome where real-time blur is not used (Android by default,
 * and the web fallback). Keyed by resolved theme. See `components/ui/GlassSurface.tsx`.
 */
export const glassFill = {
  light: 'rgba(255,255,255,0.92)',
  dark: 'rgba(22,22,25,0.92)',
  night: 'rgba(20,29,51,0.92)',
} as const;

/** Soft brand well behind a row or card icon. */
export const iconWell = {
  light: siam.blue.tint,
  dark: 'rgba(21,89,214,0.2)',
} as const;

/** Soft fill behind form inputs, keyed light / dark (dark also covers night). */
export const inputFill = {
  light: '#EEF2F8',
  dark: 'rgba(255,255,255,0.06)',
} as const;

/** Auth screen wash and decorative orbs. Light-only, matching the approved login UI. */
export const authWash = {
  top: '#E8F0FF',
  input: '#F1F4F9',
  socialBorder: '#E2E8F2',
  toggleBorder: '#DCE3EF',
  orbGold: 'rgba(255, 213, 0, 0.08)',
  orbBlue: 'rgba(6, 71, 199, 0.05)',
} as const;

/**
 * Third-party sign-in buttons. These are each provider's own brand colours, fixed by their
 * brand guidelines, so they do not follow the app theme.
 */
export const socialBrand = {
  google: '#DB4437',
  facebook: '#1877F2',
  line: '#06C755',
  onBrand: '#FFFFFF',
} as const;

/** Web-only phone bezel drawn around auth screens on wide viewports (LoginPhoneFrame). */
export const deviceFrame = {
  backdrop: '#111827',
  bezel: '#1F2937',
  island: '#000000',
} as const;

/**
 * Foreground and decoration on the brand hero gradient. The hero is dark blue in every
 * theme, so these do not follow light / dark.
 */
export const onHero = {
  text: surfaces.white,
  textMuted: 'rgba(255,255,255,0.92)',
  /** The "EZ" in the headline and the eyebrow badge. */
  highlight: siam.yellow.DEFAULT,
  orbLight: 'rgba(21,89,214,0.35)',
  orbDeep: 'rgba(5,42,112,0.55)',
  /** Secondary (outline) button sitting on the hero. */
  ghostFill: 'rgba(5,42,112,0.45)',
  ghostBorder: 'rgba(255,255,255,0.28)',
  /** Small translucent pill on the gradient or a photo (e.g. "Swipe to explore"). */
  chipFill: 'rgba(255,255,255,0.18)',
  /** Round control on a photo (e.g. the arrow on a category card). */
  controlFill: 'rgba(255,255,255,0.94)',
  orbGold: 'rgba(255,212,0,0.16)',
  /** Bottom-up scrim that keeps white text readable on photos. */
  photoScrim: ['rgba(5,42,112,0.05)', 'rgba(5,42,112,0.35)', 'rgba(5,42,112,0.92)'] as const,
} as const;

/**
 * Accent hues that tell service categories apart: the icon colour and its tinted well
 * (`accentTint`). Decoration only: never for body text, CTAs or status.
 */
export const accentHues = {
  royal: '#0645B5',
  blue: '#1559D6',
  indigo: '#2563EB',
  sky: '#0284C7',
  cyan: '#0891B2',
  teal: '#0D9488',
  emerald: '#059669',
  green: '#16A34A',
  orange: '#EA580C',
  rose: '#E11D48',
  pink: '#DB2777',
  fuchsia: '#C026D3',
  violet: '#7C3AED',
} as const;

/** Two-stop gradients for the mock ad panels (EXPO_PUBLIC_ALLOW_MOCKS only). */
export const adGradients = {
  sky: ['#0ea5e9', '#0369a1'],
  violet: ['#8b5cf6', '#5b21b6'],
  emerald: ['#10b981', '#047857'],
  amber: ['#f59e0b', '#b45309'],
  indigo: ['#6366f1', '#4338ca'],
  teal: ['#14b8a6', '#0f766e'],
  pink: ['#ec4899', '#be185d'],
  purple: ['#a855f7', '#7e22ce'],
  slate: ['#64748b', '#334155'],
  /** Bottom stop shared by every ad gradient. */
  base: '#0f172a',
} as const;

export type AccentHue = keyof typeof accentHues;

/** Translucent well behind an accent icon: the hue at 10% opacity (pass more for dark themes). */
export function accentTint(hue: AccentHue, alpha = 0.1): string {
  const hex = accentHues[hue];
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Dimmed backdrop behind sheets and modals. */
export const scrim = 'rgba(5,15,40,0.45)';

/** Letterbox behind contain-fit media (ad images). */
export const letterbox = '#0A0A0A';

/** Near-black backdrop behind a full-screen image or PDF preview. */
export const lightboxScrim = 'rgba(0,0,0,0.85)';

/** Height of the drag-handle pill at the top of a sheet. */
export const sheetHandle = { width: 40, height: 5 } as const;

/** Brand aliases matching the 2.0 brief (blue / navy / gold). */
export const brand = {
  blue: siam.blue.DEFAULT,
  navy: siam.blue.navy,
  gold: siam.yellow.DEFAULT,
  goldDeep: siam.yellow.dark,
  tint: siam.blue.tint,
} as const;

/** Hero gradient — deep → dark → primary */
export const heroGradient = {
  colors: [siam.blue.navy, siam.blue.dark, siam.blue.DEFAULT] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
};

export const goldGradient = {
  colors: [siam.yellow.light, siam.yellow.DEFAULT, siam.yellow.dark] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
};

export const brandGradient = {
  colors: [siam.blue.bright, siam.blue.DEFAULT, siam.blue.dark] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
};
