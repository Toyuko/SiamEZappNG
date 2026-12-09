import { Platform, StyleSheet, Text, TextInput } from 'react-native';

import { useLanguageStore } from '../i18n/useLanguageStore';
import { fontFamilyForWeight, languageTextOverrides, webFontStacks } from './fonts';

const isWeb = Platform.OS === 'web';

/**
 * Applies the app font and the Thai text rules to every `Text` / `TextInput`.
 *
 * - Font: Geist in English, IBM Plex Sans Thai in Thai, picked by weight. Components
 *   that set their own `fontFamily` (e.g. icon fonts) are left untouched.
 * - Thai rules (`languageTextOverrides`): line height ≥ 1.5× font size, no negative
 *   letter-spacing, no uppercase transform. Components never branch on language.
 *
 * The language is read at render time. The root navigator is keyed by language
 * (app/_layout.tsx), so switching EN ⇄ TH remounts screens and re-applies this.
 *
 * This is needed on web too: react-native-web otherwise applies its own system
 * font stack (as a generated class) to each text node, which overrides
 * document-level CSS. We patch the component's `render` and adjust the *input*
 * props (where styles are still plain RN objects).
 */
let installed = false;

export function installDefaultFont(): void {
  if (installed) {
    return;
  }
  installed = true;
  patchComponent(Text as unknown as PatchableComponent);
  patchComponent(TextInput as unknown as PatchableComponent);
}

type PatchableComponent = {
  // `any` mirrors React Native's untyped internal render signature that this patch wraps.
  render?: (props: any, ref: unknown) => any;
  __geistPatched?: boolean;
};

function patchComponent(Component: PatchableComponent): void {
  if (!Component || typeof Component.render !== 'function' || Component.__geistPatched) {
    return;
  }
  const originalRender = Component.render;
  Component.render = function patchedRender(props: any, ref: unknown) {
    const flattened = StyleSheet.flatten(props?.style) || {};
    const language = useLanguageStore.getState().language === 'th' ? 'th' : 'en';
    const extra: Record<string, unknown> = {};
    if (!flattened.fontFamily) {
      // On web the families are web fonts (global.css) and `fontWeight` resolves the
      // real weight. On native we map to the matching loaded family.
      extra.fontFamily = isWeb
        ? webFontStacks[language]
        : fontFamilyForWeight(flattened.fontWeight, language);
    }
    const overrides = languageTextOverrides(flattened, language);
    if (overrides) {
      Object.assign(extra, overrides);
      if (!isWeb && !flattened.fontFamily && overrides.fontWeight) {
        extra.fontFamily = fontFamilyForWeight(overrides.fontWeight, language);
      }
    }
    if (Object.keys(extra).length > 0) {
      props = { ...props, style: [props?.style, extra] };
    }
    return originalRender.call(this, props, ref);
  };
  Component.__geistPatched = true;
}
