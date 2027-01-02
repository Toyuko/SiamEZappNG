import { useState, type ComponentType } from 'react';
import { Platform, type GestureResponderEvent, type PressableProps } from 'react-native';

/**
 * Makes `<Pressable style={({ pressed }) => …}>` work on iOS/Android.
 *
 * NativeWind's interop (react-native-css-interop) treats `Pressable`'s inline `style` as
 * rule input, so a style *function* is dropped before React Native ever calls it: rows lost
 * `flexDirection`, the voice FAB lost its size and colour (seen on SDK 58, 2026-12-09).
 * Web is unaffected (different interop path), so this installs on native only.
 *
 * The `react-native` `Pressable` export is replaced by a thin wrapper that tracks the pressed
 * state itself and passes a plain, already-resolved `style` to the original Pressable, which
 * NativeWind still interops (so `className` keeps working). Call sites read
 * `require('react-native').Pressable` at render time (Babel's CommonJS interop), so installing
 * this before the first render covers the whole app. Children functions are untouched: React
 * Native resolves those itself.
 */
let installed = false;

// `any` mirrors React Native's untyped static members copied onto the wrapper.
type AnyComponent = ComponentType<any> & { __styleFnFixed?: boolean };

export function installPressableStyleFix(): void {
  if (installed || Platform.OS === 'web') {
    return;
  }
  installed = true;

  // The real `module.exports` object (an ES namespace import would be a copy).
  const reactNative = require('react-native') as Record<string, unknown>;
  const OriginalPressable = reactNative.Pressable as AnyComponent;
  if (!OriginalPressable || OriginalPressable.__styleFnFixed) {
    return;
  }

  function Pressable(props: PressableProps) {
    const { style, onPressIn, onPressOut, ...rest } = props;
    const [pressed, setPressed] = useState(false);

    if (typeof style !== 'function') {
      return <OriginalPressable {...props} />;
    }
    return (
      <OriginalPressable
        {...rest}
        onPressIn={(event: GestureResponderEvent) => {
          setPressed(true);
          onPressIn?.(event);
        }}
        onPressOut={(event: GestureResponderEvent) => {
          setPressed(false);
          onPressOut?.(event);
        }}
        style={style({ pressed })}
      />
    );
  }

  const Wrapped = Pressable as AnyComponent;
  for (const key of Object.getOwnPropertyNames(OriginalPressable)) {
    if (!['length', 'name', 'prototype', 'caller', 'arguments'].includes(key) && !(key in Wrapped)) {
      Object.defineProperty(Wrapped, key, Object.getOwnPropertyDescriptor(OriginalPressable, key)!);
    }
  }
  Wrapped.displayName = 'Pressable';
  Wrapped.__styleFnFixed = true;
  Object.defineProperty(reactNative, 'Pressable', { configurable: true, enumerable: true, get: () => Wrapped });
}
