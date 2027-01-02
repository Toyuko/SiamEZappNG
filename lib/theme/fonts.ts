/**
 * App typography families and the language rules applied to every `Text`.
 *
 * Latin: Geist (matches the SiamEZ website). Thai: IBM Plex Sans Thai, which also
 * carries Latin glyphs, so mixed Thai/English strings render in one family.
 * The family is chosen by the active app language, never per component: see
 * `install-default-font.ts` and the siamez-ui skill (§2, Thai text).
 *
 * Kept free of React Native imports so it can be unit-tested.
 */

import { textStyles } from './tokens';

export type TypographyLanguage = 'en' | 'th';

export const fontFamilies = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  bold: 'Geist_700Bold',
} as const;

export const thaiFontFamilies = {
  regular: 'IBMPlexSansThai_400Regular',
  medium: 'IBMPlexSansThai_500Medium',
  semibold: 'IBMPlexSansThai_600SemiBold',
  bold: 'IBMPlexSansThai_700Bold',
} as const;

/**
 * Web font stacks. On web the families come from global.css (Google Fonts), so the
 * real weight is resolved from `fontWeight`; the stack order picks Thai or Latin first.
 */
export const webFontStacks: Record<TypographyLanguage, string> = {
  en: "Geist, 'IBM Plex Sans Thai', system-ui, sans-serif",
  th: "'IBM Plex Sans Thai', Geist, system-ui, sans-serif",
};

type WeightKey = keyof typeof fontFamilies;

function weightKey(weight?: string | number | null): WeightKey {
  switch (weight == null ? '400' : String(weight)) {
    case '500':
      return 'medium';
    case '600':
      return 'semibold';
    case '700':
    case '800':
    case '900':
    case 'bold':
      return 'bold';
    default:
      return 'regular';
  }
}

/** Maps a React Native `fontWeight` to the loaded family for the active language. */
export function fontFamilyForWeight(
  weight?: string | number | null,
  language: TypographyLanguage = 'en',
): string {
  const families = language === 'th' ? thaiFontFamilies : fontFamilies;
  return families[weightKey(weight)];
}

/** Thai stacked vowels and tone marks need at least 1.5× line height. */
export const THAI_MIN_LINE_HEIGHT_RATIO = 1.5;

/**
 * Extra space (pt) between an iOS tab bar icon and its label. UIKit lays the label out for
 * Latin ascenders, so Thai upper vowels and tone marks would touch the icon.
 */
export function tabLabelOffset(language: TypographyLanguage): number {
  return language === 'th' ? 3 : 0;
}

/** React Native's default font size when a style does not set one. */
const DEFAULT_FONT_SIZE = 14;

export type AdaptableTextStyle = {
  fontSize?: number;
  lineHeight?: number;
  letterSpacing?: number;
  textTransform?: string;
  fontWeight?: string | number;
};

/**
 * Returns only the overrides a text style needs for the language, or `null` when none:
 * in Thai, line height ≥ 1.5× font size, no negative letter-spacing, and no uppercase
 * transform (an `overline` becomes `label` size and weight instead).
 */
export function languageTextOverrides(
  style: AdaptableTextStyle,
  language: TypographyLanguage,
): AdaptableTextStyle | null {
  if (language !== 'th') {
    return null;
  }
  const overrides: AdaptableTextStyle = {};
  let fontSize = typeof style.fontSize === 'number' ? style.fontSize : DEFAULT_FONT_SIZE;

  if (style.textTransform === 'uppercase') {
    overrides.textTransform = 'none';
    if (fontSize < textStyles.label.fontSize) {
      fontSize = textStyles.label.fontSize;
      overrides.fontSize = fontSize;
    }
    overrides.fontWeight = textStyles.label.fontWeight;
  }
  if (typeof style.letterSpacing === 'number' && style.letterSpacing < 0) {
    overrides.letterSpacing = 0;
  }
  if (typeof style.lineHeight === 'number') {
    const minLineHeight = Math.ceil(fontSize * THAI_MIN_LINE_HEIGHT_RATIO);
    if (style.lineHeight < minLineHeight) {
      overrides.lineHeight = minLineHeight;
    }
  }
  return Object.keys(overrides).length > 0 ? overrides : null;
}
