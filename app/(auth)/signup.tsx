import { useState } from 'react';
import { Alert, Keyboard, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ApiError } from '../../lib/api';
import { AuthScreenLayout } from '../../components/auth/AuthScreenLayout';
import {
  AUTH_CARD_MAX_WIDTH,
  AuthCard,
  AuthChoiceGroup,
  AuthField,
  AuthHeading,
  AuthSubmitButton,
  AuthSwitchLink,
  OrDivider,
  SocialButton,
} from '../../components/auth/auth-ui';
import { FadeInView } from '../../components/ui/FadeInView';
import { LanguageToggle } from '../../components/ui/LanguageToggle';
import { useAuth } from '../../hooks/use-auth';
import { useSoftLaunch } from '../../hooks/use-soft-launch';
import { t } from '../../lib/i18n/i18n';
import { spacing } from '../../lib/theme/tokens';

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

export default function SignUpScreen() {
  const router = useRouter();
  const softLaunch = useSoftLaunch();
  const { signUpMutation, loginWithProvider, continueAsGuest } = useAuth();
  const [accountType, setAccountType] = useState<AccountType>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const availableAccountTypes: AccountType[] = softLaunch.enabled
    ? [
        'customer' as const,
        ...(softLaunch.showFreelancers ? (['freelancer'] as const) : []),
        ...(softLaunch.showCompanies ? (['corporate'] as const) : []),
      ]
    : (['customer', 'freelancer', 'corporate'] as const);
  const showAccountTypePicker = availableAccountTypes.length > 1;

  const handleSignUp = async () => {
    if (signUpMutation.isPending) {
      return;
    }
    Keyboard.dismiss();
    if (!name.trim()) {
      Alert.alert(t('auth.signupFailed'), t('contact.fullNameRequired'));
      return;
    }
    if (!email.trim()) {
      Alert.alert(t('auth.signupFailed'), t('contact.emailRequired'));
      return;
    }
    if (!isValidEmail(email)) {
      Alert.alert(t('auth.signupFailed'), t('contact.emailInvalid'));
      return;
    }
    if (password.length < 8) {
      Alert.alert(t('auth.signupFailed'), t('auth.passwordTooShort'));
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
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : error instanceof Error ? error.message : '';
      Alert.alert(t('auth.signupFailed'), message || t('auth.signupFailedMessage'));
    }
  };

  return (
    <AuthScreenLayout>
      <FadeInView distance={22} scaleFrom={0.98} style={{ width: '100%', alignSelf: 'center', maxWidth: AUTH_CARD_MAX_WIDTH }}>
        <AuthCard>
          <View style={{ alignItems: 'flex-end', marginBottom: spacing.micro }}>
            <LanguageToggle />
          </View>
          <AuthHeading title={t('auth.createAccount')} subtitle={t('auth.welcomeSubtitle')} />

          <SocialButton kind="google" label={t('auth.continueWithGoogle')} onPress={() => loginWithProvider('google')} />
          <SocialButton kind="line" label={t('auth.continueWithLine')} onPress={() => loginWithProvider('line')} />
          <SocialButton kind="facebook" label={t('auth.continueWithFacebook')} onPress={() => loginWithProvider('facebook')} />
          <SocialButton
            kind="guest"
            label={t('auth.continueAsGuest')}
            onPress={() => {
              void continueAsGuest().then(() => {
                router.replace('/(tabs)/home');
              });
            }}
          />

          <OrDivider label={t('auth.orContinueWith')} />

          {showAccountTypePicker ? (
            <AuthChoiceGroup
              label={t('auth.accountType')}
              options={availableAccountTypes.map((type) => ({ value: type, label: accountTypeLabel(type) }))}
              value={accountType}
              onChange={setAccountType}
            />
          ) : null}

          <AuthField label={t('auth.fullName')} placeholder={t('auth.fullName')} value={name} onChangeText={setName} />
          <AuthField
            label={t('auth.email')}
            placeholder={t('auth.email')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
          />
          <AuthField
            label={t('auth.phone')}
            placeholder={t('auth.phone')}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <AuthField
            label={t('auth.password')}
            placeholder={t('auth.password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
          />

          <AuthSubmitButton
            label={signUpMutation.isPending ? t('auth.creatingAccount') : t('auth.createAccount')}
            onPress={handleSignUp}
            loading={signUpMutation.isPending}
          />

          <AuthSwitchLink
            prompt={t('auth.haveAccountPrompt')}
            actionLabel={t('auth.signIn')}
            onPress={() => router.replace('/(auth)/login')}
          />
        </AuthCard>
      </FadeInView>
    </AuthScreenLayout>
  );
}
