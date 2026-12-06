import { Ionicons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';

import { AuthScreenLayout } from '../../components/auth/AuthScreenLayout';
import {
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
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { radius, spacing } from '../../lib/theme/tokens';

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

function isValidEmail(value: string) {
  const trimmed = value.trim();
  return trimmed.includes('@') && trimmed.includes('.') && !trimmed.startsWith('@');
}

function resolveAuthErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 0 || /network|fetch|timeout|offline/i.test(error.message)) {
      return t('auth.networkError');
    }
    return error.message || t('auth.signupFailed');
  }
  if (error instanceof Error) {
    if (/network|fetch|timeout|offline/i.test(error.message)) {
      return t('auth.networkError');
    }
    return error.message || t('auth.signupFailed');
  }
  return t('auth.signupFailed');
}

export default function SignUpScreen() {
  const router = useRouter();
  const softLaunch = useSoftLaunch();
  const { colors, inputFill } = useAuthColors();
  // Subscribe so EN/TH toggles re-render translated copy.
  useLanguageStore((state) => state.language);
  const { signUpMutation, loginWithProvider, continueAsGuest } = useAuth();
  const [accountType, setAccountType] = useState<AccountType>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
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
    setFormError(null);
    setNameError(null);
    setEmailError(null);
    setPasswordError(null);
  };

  const ensureOnline = async () => {
    try {
      const state = await NetInfo.fetch();
      if (state.isConnected === false) {
        setFormError(t('auth.networkError'));
        return false;
      }
    } catch {
      // Allow request if connectivity check fails.
    }
    return true;
  };

  const handleSignUp = async () => {
    if (signUpMutation.isPending) {
      return;
    }
    Keyboard.dismiss();
    clearErrors();

    let hasFieldError = false;
    if (!name.trim()) {
      setNameError(t('contact.fullNameRequired'));
      hasFieldError = true;
    }
    if (!email.trim()) {
      setEmailError(t('contact.emailRequired'));
      hasFieldError = true;
    } else if (!isValidEmail(email)) {
      setEmailError(t('contact.emailInvalid'));
      hasFieldError = true;
    }
    if (password.length < 8) {
      setPasswordError(t('auth.passwordTooShort'));
      hasFieldError = true;
    }
    if (hasFieldError) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
      return;
    }

    if (!(await ensureOnline())) {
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
      await signUpMutation.mutateAsync({ name, email, phone, password, accountType: resolvedType });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch (error) {
      setFormError(resolveAuthErrorMessage(error));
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
      setFormError(resolveAuthErrorMessage(error));
    } finally {
      setProviderLoading(null);
    }
  };

  return (
    <AuthScreenLayout>
      <FadeInView distance={18} scaleFrom={0.99} style={{ width: '100%', alignSelf: 'center', maxWidth: 440 }}>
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
            <Text style={{ fontSize: 20, fontWeight: '700', letterSpacing: -0.4, color: colors.foreground }}>
              SiamEZ
            </Text>
          </View>
          <AuthLanguageToggle />
        </View>

        <Text
          style={{
            fontSize: 28,
            fontWeight: '700',
            letterSpacing: -0.6,
            lineHeight: 34,
            color: colors.foreground,
            marginBottom: 6,
          }}
        >
          {t('auth.createAccount')}
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 21, color: colors.muted, marginBottom: spacing.section }}>
          {t('auth.welcomeSubtitle')}
        </Text>

        <AuthErrorBanner message={formError} />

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

        <OrDivider label={t('auth.orContinueWith')} />

        {showAccountTypePicker ? (
          <>
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.foreground, marginBottom: 8 }}>
              {t('auth.accountType')}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              {availableAccountTypes.map((type) => {
                const selected = accountType === type;
                return (
                  <Pressable
                    key={type}
                    onPress={() => setAccountType(type)}
                    style={{
                      flexGrow: 1,
                      flexBasis: '30%',
                      minHeight: 48,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      borderRadius: radius.md,
                      borderWidth: selected ? 1.5 : 1,
                      borderColor: selected ? colors.primary : colors.border,
                      backgroundColor: selected ? `${colors.primary}12` : inputFill,
                      paddingHorizontal: 12,
                    }}
                  >
                    <View
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 8,
                        borderWidth: 2,
                        borderColor: selected ? colors.primary : colors.border,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {selected ? (
                        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary }} />
                      ) : null}
                    </View>
                    <Text
                      style={{ fontSize: 13, fontWeight: '600', color: selected ? colors.primary : colors.muted }}
                      numberOfLines={1}
                    >
                      {accountTypeLabel(type)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        <AuthField
          label={t('auth.fullName')}
          placeholder={t('auth.fullName')}
          value={name}
          onChangeText={(value) => {
            setName(value);
            if (nameError) setNameError(null);
          }}
          leftIcon="person-outline"
          autoComplete="name"
          textContentType="name"
          error={nameError}
        />
        <AuthField
          label={t('auth.email')}
          placeholder={t('auth.emailPlaceholder')}
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            if (emailError) setEmailError(null);
          }}
          leftIcon="mail-outline"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          error={emailError}
        />
        <AuthField
          label={t('auth.phone')}
          placeholder={t('auth.phone')}
          value={phone}
          onChangeText={setPhone}
          leftIcon="call-outline"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
        />
        <AuthField
          label={t('auth.password')}
          placeholder={t('auth.passwordPlaceholder')}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            if (passwordError) setPasswordError(null);
          }}
          leftIcon="lock-closed-outline"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          error={passwordError}
          rightElement={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
              hitSlop={10}
              onPress={() => setShowPassword((prev) => !prev)}
            >
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
            </Pressable>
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

        <AuthSecondaryAction
          label={t('auth.continueAsGuest')}
          onPress={() => {
            void continueAsGuest().then(() => {
              router.replace('/(tabs)/home');
            });
          }}
        />
      </FadeInView>
    </AuthScreenLayout>
  );
}
