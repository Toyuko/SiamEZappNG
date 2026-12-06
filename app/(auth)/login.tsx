import { Ionicons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoginPhoneFrame } from '../../components/auth/LoginPhoneFrame';
import {
  AuthBackgroundAccent,
  AuthErrorBanner,
  AuthField,
  AuthLanguageToggle,
  AuthLogo,
  AuthSecondaryAction,
  AuthSubmitButton,
  AuthSwitchLink,
  OrDivider,
  SocialButton,
  useAuthColors,
} from '../../components/auth/auth-ui';
import { FadeInView } from '../../components/ui/FadeInView';
import { useAuth } from '../../hooks/use-auth';
import { useSoftLaunch } from '../../hooks/use-soft-launch';
import { ApiError } from '../../lib/api';
import { appConfig } from '../../lib/config';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { spacing } from '../../lib/theme/tokens';

function isValidEmail(value: string) {
  const trimmed = value.trim();
  return trimmed.includes('@') && trimmed.includes('.') && !trimmed.startsWith('@');
}

function resolveAuthErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 0 || /network|fetch|timeout|offline/i.test(error.message)) {
      return t('auth.networkError');
    }
    return error.message || t('auth.loginFailedMessage');
  }
  if (error instanceof Error) {
    if (/network|fetch|timeout|offline/i.test(error.message)) {
      return t('auth.networkError');
    }
    return error.message || t('auth.loginFailedMessage');
  }
  return t('auth.loginFailedMessage');
}

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, pageBackground } = useAuthColors();
  // Subscribe so EN/TH toggles re-render translated copy.
  useLanguageStore((state) => state.language);
  const softLaunch = useSoftLaunch();
  const { loginMutation, loginWithProvider, continueAsGuest } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [providerLoading, setProviderLoading] = useState<'google' | 'facebook' | 'line' | null>(null);

  const clearErrors = () => {
    setEmailError(null);
    setPasswordError(null);
    setFormError(null);
  };

  const ensureOnline = async () => {
    try {
      const state = await NetInfo.fetch();
      if (state.isConnected === false) {
        setFormError(t('auth.networkError'));
        return false;
      }
    } catch {
      // If NetInfo fails, allow the request and surface API errors instead.
    }
    return true;
  };

  const handleLogin = async () => {
    if (loginMutation.isPending) {
      return;
    }
    Keyboard.dismiss();
    clearErrors();

    const trimmedEmail = email.trim();
    let hasFieldError = false;
    if (!trimmedEmail) {
      setEmailError(t('auth.emailRequired'));
      hasFieldError = true;
    } else if (!isValidEmail(trimmedEmail)) {
      setEmailError(t('contact.emailInvalid'));
      hasFieldError = true;
    }
    if (!password) {
      setPasswordError(t('auth.passwordRequired'));
      hasFieldError = true;
    }
    if (hasFieldError) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
      return;
    }

    if (!(await ensureOnline())) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      return;
    }

    try {
      await loginMutation.mutateAsync({ email: trimmedEmail, password });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch (error) {
      setFormError(resolveAuthErrorMessage(error));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
    }
  };

  const handleProvider = async (provider: 'google' | 'facebook' | 'line') => {
    if (providerLoading || loginMutation.isPending) {
      return;
    }
    clearErrors();
    if (!(await ensureOnline())) {
      return;
    }
    setProviderLoading(provider);
    try {
      await loginWithProvider(provider);
    } catch (error) {
      setFormError(resolveAuthErrorMessage(error));
    } finally {
      setProviderLoading(null);
    }
  };

  const handleForgotPassword = async () => {
    const url = `${appConfig.webBaseUrl}/forgot-password`;
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      setFormError(t('auth.forgotPasswordUnavailable'));
    }
  };

  const handleGuest = async () => {
    await continueAsGuest();
    router.replace('/(tabs)/home');
  };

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
            style={{ flex: 1 }}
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
            <FadeInView distance={18} scaleFrom={0.99} style={{ width: '100%', maxWidth: 440, alignSelf: 'center' }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: spacing.section,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <AuthLogo size={44} />
                  <Text
                    style={{
                      fontSize: 20,
                      fontWeight: '700',
                      letterSpacing: -0.4,
                      color: colors.foreground,
                    }}
                  >
                    SiamEZ
                  </Text>
                </View>
                <AuthLanguageToggle />
              </View>

              <FadeInView delay={60} distance={14}>
                <Text
                  style={{
                    fontSize: 28,
                    fontWeight: '700',
                    letterSpacing: -0.6,
                    lineHeight: 34,
                    color: colors.foreground,
                  }}
                >
                  {t('auth.welcome')}
                </Text>
                <Text
                  style={{
                    marginTop: 6,
                    fontSize: 17,
                    fontWeight: '600',
                    letterSpacing: -0.2,
                    color: colors.primary,
                  }}
                >
                  {t('auth.tagline')}
                </Text>
                <Text
                  style={{
                    marginTop: 8,
                    marginBottom: spacing.section,
                    fontSize: 14,
                    lineHeight: 21,
                    color: colors.muted,
                  }}
                >
                  {t('auth.welcomeSubtitle')}
                </Text>
              </FadeInView>

              <AuthErrorBanner message={formError} />

              <FadeInView delay={110} distance={12}>
                <SocialButton
                  kind="google"
                  label={t('auth.continueWithGoogle')}
                  loading={providerLoading === 'google'}
                  onPress={() => {
                    void handleProvider('google');
                  }}
                />
                <SocialButton
                  kind="line"
                  label={t('auth.continueWithLine')}
                  loading={providerLoading === 'line'}
                  onPress={() => {
                    void handleProvider('line');
                  }}
                />
                <SocialButton
                  kind="facebook"
                  label={t('auth.continueWithFacebook')}
                  loading={providerLoading === 'facebook'}
                  onPress={() => {
                    void handleProvider('facebook');
                  }}
                />
              </FadeInView>

              <OrDivider label={t('auth.orContinueWith')} />

              <FadeInView delay={160} distance={12}>
                <AuthField
                  label={t('auth.email')}
                  placeholder={t('auth.emailPlaceholder')}
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    if (emailError) setEmailError(null);
                    if (formError) setFormError(null);
                  }}
                  leftIcon="mail-outline"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  error={emailError}
                />
                <AuthField
                  label={t('auth.password')}
                  placeholder={t('auth.passwordPlaceholder')}
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    if (passwordError) setPasswordError(null);
                    if (formError) setFormError(null);
                  }}
                  leftIcon="lock-closed-outline"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={() => {
                    void handleLogin();
                  }}
                  error={passwordError}
                  rightElement={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                      hitSlop={10}
                      onPress={() => setShowPassword((prev) => !prev)}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={colors.muted}
                      />
                    </Pressable>
                  }
                />

                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={t('auth.forgotPassword')}
                  onPress={() => {
                    void handleForgotPassword();
                  }}
                  hitSlop={8}
                  style={{ alignSelf: 'flex-end', marginBottom: spacing.stackMd, marginTop: -2 }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: colors.primary }}>
                    {t('auth.forgotPassword')}
                  </Text>
                </Pressable>

                <AuthSubmitButton
                  label={loginMutation.isPending ? t('auth.signingIn') : t('auth.signIn')}
                  onPress={() => {
                    void handleLogin();
                  }}
                  loading={loginMutation.isPending}
                  disabled={Boolean(providerLoading)}
                />

                <AuthSwitchLink
                  prompt={t('auth.noAccountPrompt')}
                  actionLabel={t('auth.createAccount')}
                  onPress={() => router.push('/(auth)/signup')}
                />

                <AuthSecondaryAction
                  label={t('auth.continueAsGuest')}
                  onPress={() => {
                    void handleGuest();
                  }}
                />

                {softLaunch.showSmartMatch ? (
                  <AuthSecondaryAction
                    label={t('auth.tryAiMatching')}
                    icon="sparkles-outline"
                    onPress={() => {
                      void continueAsGuest().then(() => {
                        router.replace('/(tabs)/home');
                        router.push('/smart-match');
                      });
                    }}
                  />
                ) : null}
              </FadeInView>
            </FadeInView>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </LoginPhoneFrame>
  );
}
