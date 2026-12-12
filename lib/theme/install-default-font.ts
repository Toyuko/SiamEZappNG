import { cssInterop } from 'nativewind';
import { createElement, type ComponentType } from 'react';
import { Platform, StyleSheet } from 'react-native';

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
 * Two mechanisms, depending on how the platform defines the component:
 * - Web (react-native-web): `Text` is a `forwardRef` object, so its `render` is wrapped.
 *   Needed because react-native-web applies its own system font class per text node,
 *   which overrides document-level CSS.
 * - Native (React Native 0.88+): `Text` / `TextInput` are plain function components with
 *   no `render` to wrap (the old patch silently did nothing after the SDK 58 upgrade). The
 *   `react-native` export is replaced by a thin wrapper that is registered with NativeWind,
 *   so `className` is already resolved to `style` when the wrapper adjusts it. Call sites
 *   read `require('react-native').Text` at render time (Babel's CommonJS interop), so
 *   installing this before the first render covers the app.
 */
let installed = false;

export function installDefaultFont(): void {
  if (installed) {
    return;
  }
  installed = true;
  installFor('Text');
  installFor('TextInput');
}

// `any` mirrors React Native's untyped component props that this patch forwards.
type AnyProps = any;

type PatchableComponent = ComponentType<AnyProps> & {
  render?: (props: AnyProps, ref: unknown) => unknown;
  __geistPatched?: boolean;
};

/** Returns props with the font and Thai adjustments applied, or the same props if none apply. */
function adjustTextProps(props: AnyProps): AnyProps {
  const flattened = StyleSheet.flatten(props?.style) || {};
  const language = useLanguageStore.getState().language === 'th' ? 'th' : 'en';
  const extra: Record<string, unknown> = {};
  if (!flattened.fontFamily) {
    // On web the families are web fonts (global.css) and `fontWeight` resolves the
    // real weight. On native we map to the matching loaded family.
    extra.fontFamily = isWeb ? webFontStacks[language] : fontFamilyForWeight(flattened.fontWeight, language);
  }
  const overrides = languageTextOverrides(flattened, language);
  if (overrides) {
    Object.assign(extra, overrides);
    if (!isWeb && !flattened.fontFamily && overrides.fontWeight) {
      extra.fontFamily = fontFamilyForWeight(overrides.fontWeight, language);
    }
  }
  return Object.keys(extra).length > 0 ? { ...props, style: [props?.style, extra] } : props;
}

function installFor(name: 'Text' | 'TextInput'): void {
  // The real `module.exports` object (an ES namespace import would be a copy).
  const reactNative = require('react-native') as Record<string, unknown>;
  const Original = reactNative[name] as PatchableComponent | undefined;
  if (!Original || Original.__geistPatched) {
    return;
  }

  if (typeof Original.render === 'function') {
    const originalRender = Original.render;
    Original.render = function patchedRender(props: AnyProps, ref: unknown) {
      return originalRender.call(this, adjustTextProps(props), ref);
    };
    Original.__geistPatched = true;
    return;
  }

  // React 19: `ref` is an ordinary prop on function components, so it passes through.
  const Wrapped = ((props: AnyProps) => createElement(Original, adjustTextProps(props))) as PatchableComponent;
  // Keep statics such as `TextInput.State` (focus helpers used by libraries).
  for (const key of Object.getOwnPropertyNames(Original)) {
    if (!['length', 'name', 'prototype', 'caller', 'arguments'].includes(key) && !(key in Wrapped)) {
      Object.defineProperty(Wrapped, key, Object.getOwnPropertyDescriptor(Original, key)!);
    }
  }
  Wrapped.displayName = name;
  Wrapped.__geistPatched = true;
  // Resolve `className` before `adjustTextProps` reads the style, as the original did.
  // Same mappings NativeWind registers for the originals (react-native-css-interop).
  if (name === 'TextInput') {
    cssInterop(Wrapped, { className: { target: 'style', nativeStyleToProp: { textAlign: true } } });
  } else {
    cssInterop(Wrapped, { className: 'style' });
  }
  Object.defineProperty(reactNative, name, { configurable: true, enumerable: true, get: () => Wrapped });
}
