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
  textSecondary: '#60789C',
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
  pending: { bg: '#FEF3C7', fg: '#A16207', bgDark: '#78350F', fgDark: '#FDE68A' },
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

/** Dimmed backdrop behind sheets and modals. */
export const scrim = 'rgba(5,15,40,0.45)';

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
