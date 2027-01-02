import { describe, expect, it } from 'vitest';

import {
  fontFamilyForWeight,
  languageTextOverrides,
  THAI_MIN_LINE_HEIGHT_RATIO,
} from '../../lib/theme/fonts';
import { textStyles } from '../../lib/theme/tokens';

describe('fontFamilyForWeight', () => {
  it('maps weights to Geist in English', () => {
    expect(fontFamilyForWeight(undefined)).toBe('Geist_400Regular');
    expect(fontFamilyForWeight('600', 'en')).toBe('Geist_600SemiBold');
    expect(fontFamilyForWeight('bold', 'en')).toBe('Geist_700Bold');
  });

  it('maps weights to IBM Plex Sans Thai in Thai', () => {
    expect(fontFamilyForWeight(null, 'th')).toBe('IBMPlexSansThai_400Regular');
    expect(fontFamilyForWeight(500, 'th')).toBe('IBMPlexSansThai_500Medium');
    expect(fontFamilyForWeight('800', 'th')).toBe('IBMPlexSansThai_700Bold');
  });
});

describe('languageTextOverrides', () => {
  it('changes nothing in English', () => {
    expect(languageTextOverrides(textStyles.display, 'en')).toBeNull();
    expect(languageTextOverrides({ ...textStyles.overline, textTransform: 'uppercase' }, 'en')).toBeNull();
  });

  it('raises every type-scale line height to 1.5x in Thai', () => {
    for (const style of Object.values(textStyles)) {
      const overrides = languageTextOverrides(style, 'th');
      const lineHeight = overrides?.lineHeight ?? style.lineHeight;
      expect(lineHeight).toBeGreaterThanOrEqual(style.fontSize * THAI_MIN_LINE_HEIGHT_RATIO);
    }
    expect(languageTextOverrides(textStyles.body, 'th')?.lineHeight).toBe(23);
    expect(languageTextOverrides(textStyles.heading, 'th')?.lineHeight).toBe(27);
    expect(languageTextOverrides(textStyles.display, 'th')?.lineHeight).toBe(42);
  });

  it('removes negative letter-spacing in Thai but keeps positive tracking', () => {
    expect(languageTextOverrides(textStyles.title, 'th')?.letterSpacing).toBe(0);
    expect(languageTextOverrides({ fontSize: 13, letterSpacing: 0.5 }, 'th')).toBeNull();
  });

  it('turns an uppercase overline into label size and weight in Thai', () => {
    const overrides = languageTextOverrides({ ...textStyles.overline, textTransform: 'uppercase' }, 'th');
    expect(overrides).toMatchObject({
      textTransform: 'none',
      fontSize: textStyles.label.fontSize,
      fontWeight: textStyles.label.fontWeight,
      lineHeight: Math.ceil(textStyles.label.fontSize * THAI_MIN_LINE_HEIGHT_RATIO),
    });
  });

  it('leaves line height alone when the style does not set one', () => {
    expect(languageTextOverrides({ fontSize: 16 }, 'th')).toBeNull();
  });
});
