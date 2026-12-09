import { useColorScheme } from 'react-native';

import { siam, surfaces } from './tokens';
import { useThemeStore } from './useThemeStore';

export type ThemeMode = 'light' | 'dark' | 'night' | 'system';
export type ResolvedTheme = 'light' | 'dark' | 'night';

export type ThemeColors = {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  /** @deprecated Prefer `foreground` */
  text: string;
  primary: string;
  /**
   * Brand blue for text and icons (links, selected labels, chevrons, spinners). Same as
   * `primary` in light; lighter in dark / night, where `primary` text is under 4.5:1.
   * Keep `primary` for fills and borders: white button text needs the darker blue.
   */
  link: string;
  /** @deprecated Prefer `muted` */
  mutedText: string;
  muted: string;
  border: string;
  danger: string;
  success: string;
  warning: string;
  headerBg: string;
  headerBorder: string;
  headerText: string;
  headerTextMuted: string;
};

export const themeColors: Record<ResolvedTheme, ThemeColors> = {
  light: {
    background: surfaces.background,
    foreground: surfaces.textPrimary,
    card: surfaces.card,
    cardForeground: surfaces.textPrimary,
    text: surfaces.textPrimary,
    primary: siam.blue.DEFAULT,
    link: siam.blue.DEFAULT,
    mutedText: surfaces.textSecondary,
    muted: surfaces.textSecondary,
    border: surfaces.border,
    danger: surfaces.error,
    success: surfaces.success,
    warning: surfaces.warning,
    headerBg: surfaces.card,
    headerBorder: surfaces.border,
    headerText: surfaces.textPrimary,
    headerTextMuted: surfaces.textSecondary,
  },
  dark: {
    background: '#0a0a0c',
    foreground: '#f4f4f5',
    card: '#161619',
    cardForeground: '#f4f4f5',
    text: '#f4f4f5',
    primary: siam.blue.bright,
    link: siam.blue.onDark,
    mutedText: '#a1a1aa',
    muted: '#a1a1aa',
    border: '#27272b',
    danger: '#f87171',
    success: '#22c55e',
    warning: '#fbbf24',
    headerBg: '#0a0a0c',
    headerBorder: '#27272b',
    headerText: '#f4f4f5',
    headerTextMuted: '#a1a1aa',
  },
  night: {
    background: '#0a0f1f',
    foreground: '#e7ecf7',
    card: '#141d33',
    cardForeground: '#e7ecf7',
    text: '#e7ecf7',
    primary: siam.blue.bright,
    link: siam.blue.onDark,
    mutedText: '#93a0bd',
    muted: '#93a0bd',
    border: '#26314f',
    danger: '#f87171',
    success: '#34d399',
    warning: '#fbbf24',
    headerBg: '#0a0f1f',
    headerBorder: '#26314f',
    headerText: '#e7ecf7',
    headerTextMuted: '#93a0bd',
  },
};

function resolveTheme(mode: ThemeMode, systemScheme: ReturnType<typeof useColorScheme>): ResolvedTheme {
  if (mode === 'system') {
    return systemScheme === 'dark' ? 'dark' : 'light';
  }
  return mode;
}

export function useTheme() {
  const systemScheme = useColorScheme();
  const themeMode = useThemeStore((state) => state.themeMode);
  const resolvedTheme = resolveTheme(themeMode, systemScheme);

  return {
    colors: themeColors[resolvedTheme],
    isDark: resolvedTheme !== 'light',
    resolvedTheme,
    themeMode,
  };
}
