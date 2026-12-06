import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '../../lib/theme/tokens';
import { AuthBackgroundAccent, useAuthColors } from './auth-ui';
import { LoginPhoneFrame } from './LoginPhoneFrame';

type AuthScreenLayoutProps = {
  children: ReactNode;
  footer?: ReactNode;
};

/** Shared scrollable auth shell — soft brand wash, centered content, web phone frame. */
export function AuthScreenLayout({ children, footer }: AuthScreenLayoutProps) {
  const insets = useSafeAreaInsets();
  const { pageBackground } = useAuthColors();

  return (
    <LoginPhoneFrame>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: pageBackground }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 4 : 0}
      >
        <View style={{ flex: 1 }}>
          <AuthBackgroundAccent />
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
              paddingHorizontal: spacing.screenPaddingX + 4,
              // Top safe-area is handled by LoginPhoneFrame; keep a compact content inset.
              paddingTop: spacing.standard,
              paddingBottom: spacing.section + insets.bottom,
            }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}
          >
            {children}
            {footer}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </LoginPhoneFrame>
  );
}
