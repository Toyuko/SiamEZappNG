import NetInfo from '@react-native-community/netinfo';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard } from 'react-native';

import { AuthScreenLayout } from '../../components/auth/AuthScreenLayout';
import {
  AuthBrandHeader,
  AuthChoiceGroup,
  AuthErrorBanner,
  AuthField,
  AuthHeroCopy,
  AuthPasswordToggle,
  AuthSecondaryAction,
  AuthSubmitButton,
  AuthSwitchLink,
  OrDivider,
  SocialButton,
} from '../../components/auth/auth-ui';
import { FadeInView } from '../../components/ui/FadeInView';
import { useAuth } from '../../hooks/use-auth';
import { useSoftLaunch } from '../../hooks/use-soft-launch';
import { isValidEmail, resolveAuthErrorMessage } from '../../lib/auth/auth-form';
import { appConfig } from '../../lib/config';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';

type AccountType = 'customer' | 'freelancer' | 'corporate';

function accountTypeLabel(type: AccountType) {
  if (type === 'customer') {
    return t('auth.accountTypeCustomer');
  }
  if (type === 'freelancer') {
    return t('auth.accountTypeFreelancer');
  }
  return t('auth.accountTypeCorporate');
}

export default function SignUpScreen() {
  const router = useRouter();
  useLanguageStore((state) => state.language);
  const softLaunch = useSoftLaunch();
  const { signUpMutation, loginWithProvider, continueAsGuest } = useAuth();
  const [accountType, setAccountType] = useState<AccountType>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [providerLoading, setProviderLoading] = useState<'google' | 'facebook' | 'line' | null>(null);

  const availableAccountTypes: AccountType[] = softLaunch.enabled
    ? [
        'customer' as const,
        ...(softLaunch.showFreelancers ? (['freelancer'] as const) : []),
        ...(softLaunch.showCompanies ? (['corporate'] as const) : []),
      ]
    : (['customer', 'freelancer', 'corporate'] as const);
  const showAccountTypePicker = availableAccountTypes.length > 1;

  const clearErrors = () => {
    setNameError(null);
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
    resolveAuthErrorMessage(error, t('auth.signupFailedMessage'), t('auth.networkError'));

  const handleSignUp = async () => {
    if (signUpMutation.isPending) {
      return;
    }
    Keyboard.dismiss();
    clearErrors();

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    let hasFieldError = false;
    if (!trimmedName) {
      setNameError(t('auth.fullNameRequired'));
      hasFieldError = true;
    }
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
    } else if (password.length < 8) {
      setPasswordError(t('auth.passwordTooShort'));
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
      let resolvedType: AccountType = accountType;
      if (softLaunch.enabled) {
        if (accountType === 'freelancer' && softLaunch.showFreelancers) {
          resolvedType = 'freelancer';
        } else if (accountType === 'corporate' && softLaunch.showCompanies) {
          resolvedType = 'corporate';
        } else {
          resolvedType = 'customer';
        }
      }
      await signUpMutation.mutateAsync({
        name: trimmedName,
        email: trimmedEmail,
        phone,
        password,
        accountType: resolvedType,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch (error) {
      setFormError(authError(error));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
    }
  };

  const handleProvider = async (provider: 'google' | 'facebook' | 'line') => {
    if (providerLoading || signUpMutation.isPending) {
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

  const handleGuest = async () => {
    await continueAsGuest();
    router.replace('/(tabs)/home');
  };

  return (
    <AuthScreenLayout>
      <FadeInView distance={18} scaleFrom={0.99} style={{ width: '100%', maxWidth: 440, alignSelf: 'center' }}>
        <AuthBrandHeader />

        <FadeInView delay={60} distance={14}>
          <AuthHeroCopy title={t('auth.createAccount')} subtitle={t('auth.signupSubtitle')} />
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
          {showAccountTypePicker ? (
            <AuthChoiceGroup
              label={t('auth.accountType')}
              options={availableAccountTypes.map((type) => ({ value: type, label: accountTypeLabel(type) }))}
              value={accountType}
              onChange={setAccountType}
            />
          ) : null}

          <AuthField
            label={t('auth.fullName')}
            placeholder={t('auth.fullNamePlaceholder')}
            value={name}
            onChangeText={(value) => {
              setName(value);
              if (nameError) setNameError(null);
              if (formError) setFormError(null);
            }}
            leftIcon="person-outline"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            error={nameError}
          />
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
            label={t('auth.phone')}
            placeholder={t('auth.phonePlaceholder')}
            value={phone}
            onChangeText={setPhone}
            leftIcon="call-outline"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
          />
          <AuthField
            label={t('auth.password')}
            placeholder={t('auth.newPasswordPlaceholder')}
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
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={() => {
              void handleSignUp();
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

          <AuthSubmitButton
            label={signUpMutation.isPending ? t('auth.creatingAccount') : t('auth.createAccount')}
            onPress={() => {
              void handleSignUp();
            }}
            loading={signUpMutation.isPending}
            disabled={Boolean(providerLoading)}
          />

          <AuthSwitchLink
            prompt={t('auth.haveAccountPrompt')}
            actionLabel={t('auth.signIn')}
            onPress={() => router.replace('/(auth)/login')}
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
