import NetInfo from '@react-native-community/netinfo';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, Text } from 'react-native';

import { AuthScreenLayout } from '../../components/auth/AuthScreenLayout';
import {
  AuthBrandHeader,
  AuthErrorBanner,
  AuthField,
  AuthHeroCopy,
  AuthPasswordToggle,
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
import { isValidEmail, resolveAuthErrorMessage } from '../../lib/auth/auth-form';
import { appConfig } from '../../lib/config';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { spacing, textStyles } from '../../lib/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const { colors } = useAuthColors();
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

  const authError = (error: unknown) =>
    resolveAuthErrorMessage(error, t('auth.loginFailedMessage'), t('auth.networkError'));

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
      setFormError(authError(error));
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
      setFormError(authError(error));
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
    <AuthScreenLayout>
      <FadeInView distance={18} scaleFrom={0.99} style={{ width: '100%', maxWidth: 440, alignSelf: 'center' }}>
        <AuthBrandHeader />

        <FadeInView delay={60} distance={14}>
          <AuthHeroCopy title={t('auth.welcome')} subtitle={t('auth.welcomeSubtitle')} />
        </FadeInView>

        <AuthErrorBanner message={formError} />

        <FadeInView delay={110} distance={12}>
          {appConfig.socialAuthEnabled ? (
            <>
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
            </>
          ) : null}
          <SocialButton
            kind="guest"
            label={t('auth.continueAsGuest')}
            onPress={() => {
              void handleGuest();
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
              <AuthPasswordToggle
                visible={showPassword}
                onToggle={() => setShowPassword((prev) => !prev)}
                showLabel={t('auth.showPassword')}
                hideLabel={t('auth.hidePassword')}
              />
            }
          />

          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t('auth.forgotPassword')}
            onPress={() => {
              void handleForgotPassword();
            }}
            hitSlop={8}
            style={{ alignSelf: 'flex-end', marginBottom: spacing.stackMd, marginTop: -2, minHeight: 44, justifyContent: 'center' }}
          >
            <Text style={{ ...textStyles.label, color: colors.primary }}>{t('auth.forgotPassword')}</Text>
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
    </AuthScreenLayout>
  );
}
