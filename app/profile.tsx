import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../components/ui/Button';
import { LanguageToggle } from '../components/ui/LanguageToggle';
import { MenuRow } from '../components/ui/MenuRow';
import { PageHeader } from '../components/ui/PageHeader';
import { ThemePicker } from '../components/ui/ThemePicker';
import { useToast } from '../components/ui/Toast';
import { VOICE_FAB_SCROLL_EXTRA } from '../components/voice/voice-fab-layout';
import { publicFreelancerDirectoryHref } from '../features/freelancer/public-directory-route';
import { isChatwootEnabled, openSupportChat } from '../features/support';
import { useAuth } from '../hooks/use-auth';
import { useSoftLaunch } from '../hooks/use-soft-launch';
import { isCorporateRole } from '../lib/auth/role';
import { appConfig } from '../lib/config';
import { t } from '../lib/i18n/i18n';
import { elevation, radius, siam, spacing, surfaces, textStyles } from '../lib/theme/tokens';
import { useTheme } from '../lib/theme/theme';
import { sendTestNotification } from '../services/notificationService';
import { useAuthStore } from '../store/auth-store';

const WHATSAPP_URL = 'https://wa.me/66643438768';

function Group({ title, children }: { title: string; children: ReactNode }) {
  const { colors, isDark } = useTheme();
  return (
    <View style={{ gap: spacing.stackSm }}>
      <Text accessibilityRole="header" style={{ ...textStyles.overline, color: colors.muted, paddingHorizontal: 4 }}>
        {title.toUpperCase()}
      </Text>
      <View
        style={{
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: radius.xl,
          paddingHorizontal: spacing.cardPaddingCompact,
          paddingVertical: 4,
          ...(isDark ? null : elevation.raised),
        }}
      >
        {children}
      </View>
    </View>
  );
}

function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border, marginLeft: 52 }} />;
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : '';
  return `${first}${last}`.toUpperCase();
}

export default function ProfileScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const user = useAuthStore((state) => state.user);
  const isGuest = useAuthStore((state) => state.isGuest);
  const userRole = useAuthStore((state) => state.userRole);
  const softLaunch = useSoftLaunch();
  const { colors, isDark } = useTheme();
  const [loggingOut, setLoggingOut] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const toast = useToast();
  const webBase = appConfig.webBaseUrl.replace(/\/+$/, '');
  const appVersion =
    (Platform.OS === 'android'
      ? Constants.expoConfig?.android?.version
      : Constants.expoConfig?.ios?.version) ??
    Constants.expoConfig?.version ??
    '';

  const freelancersHref = publicFreelancerDirectoryHref({
    softLaunchEnabled: softLaunch.enabled,
    showFreelancers: softLaunch.showFreelancers,
    isFreelancer: userRole === 'freelancer' || user?.role === 'freelancer',
    isCorporate: isCorporateRole(userRole, user?.role),
  });

  const openExternal = async (url: string, fallbackTitle: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(fallbackTitle, t('serviceDetail.tryAgainLater'));
    }
  };

  const contactSupport = () => {
    if (isChatwootEnabled()) {
      void openSupportChat({ source: 'profile', service: 'general' });
      return;
    }
    router.push('/contact');
  };

  const handleDeleteAccount = () => {
    Alert.alert(t('profile.deleteAccountTitle'), t('profile.deleteAccountMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.openDeletionPage'),
        style: 'destructive',
        onPress: () => void openExternal(`${webBase}/en/delete-account`, t('profile.deleteAccount')),
      },
      {
        text: t('profile.contactSupport'),
        onPress: () => void openExternal(WHATSAPP_URL, t('profile.contactSupport')),
      },
    ]);
  };

  const handleTestNotification = async () => {
    if (sendingTest) {
      return;
    }
    setSendingTest(true);
    try {
      const id = await sendTestNotification();
      if (id) {
        toast.show({ message: t('notifications.testScheduled'), tone: 'info' });
      } else if (Platform.OS === 'web') {
        // Alert.alert is a no-op on react-native-web, so explain with a toast.
        toast.show({ message: t('notifications.unsupportedWeb'), tone: 'error' });
      } else {
        Alert.alert(t('notifications.blockedTitle'), t('notifications.blockedMessage'), [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('notifications.openSettings'),
            onPress: () => void Linking.openSettings().catch(() => undefined),
          },
        ]);
      }
    } catch (error) {
      if (__DEV__) {
        console.warn('[push] Test notification failed', error);
      }
      toast.show({ message: t('notifications.testFailed'), tone: 'error' });
    } finally {
      setSendingTest(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(t('profile.logOutConfirmTitle'), t('profile.logOutConfirmBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.logOut'),
        style: 'destructive',
        onPress: () => {
          setLoggingOut(true);
          void logout()
            .catch(() => undefined)
            .finally(() => {
              setLoggingOut(false);
              router.replace('/(auth)/login');
            });
        },
      },
    ]);
  };

  const displayName = user?.name?.trim() || user?.email?.split('@')[0] || t('common.unknownUser');

  return (
    <SafeAreaView className="flex-1" edges={['top', 'left', 'right']} style={{ backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.screenPaddingX,
          gap: spacing.sectionGap,
          paddingBottom: 32 + VOICE_FAB_SCROLL_EXTRA,
        }}
      >
        <PageHeader
          title={t('tabs.profile')}
          subtitle={isGuest ? t('profile.guestSubtitle') : t('profile.heroSubtitle')}
          onBack={router.canGoBack() ? () => router.back() : undefined}
          backLabel={t('common.back')}
        />

        {isGuest ? (
          <View
            style={{
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: radius.xl,
              padding: spacing.cardPadding,
              gap: spacing.stackMd,
            }}
          >
            <Text style={{ ...textStyles.body, color: colors.muted }}>{t('profile.signInLink')}</Text>
            <Button label={t('auth.signIn')} onPress={() => router.replace('/(auth)/login')} />
          </View>
        ) : (
          <>
            <View
              className="flex-row items-center"
              style={{
                gap: spacing.standard,
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.xl,
                padding: spacing.cardPadding,
                ...(isDark ? null : elevation.raised),
              }}
            >
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: radius.full,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: siam.blue.DEFAULT,
                  borderWidth: 3,
                  borderColor: siam.yellow.DEFAULT,
                }}
              >
                <Text style={{ ...textStyles.heading, color: surfaces.white }}>{initialsOf(displayName)}</Text>
              </View>
              <View className="min-w-0 flex-1" style={{ gap: 2 }}>
                <Text numberOfLines={2} style={{ ...textStyles.heading, color: colors.foreground }}>
                  {displayName}
                </Text>
                {user?.email ? (
                  <Text numberOfLines={1} style={{ ...textStyles.label, fontWeight: '400', color: colors.muted }}>
                    {user.email}
                  </Text>
                ) : null}
                {user?.phone ? (
                  <Text numberOfLines={1} style={{ ...textStyles.caption, color: colors.muted }}>
                    {user.phone}
                  </Text>
                ) : null}
              </View>
            </View>

            <Group title={t('profile.groupActivity')}>
              <MenuRow icon="briefcase-outline" title={t('cases.title')} subtitle={t('profile.casesHint')} onPress={() => router.push('/(tabs)/cases')} />
              <Divider />
              <MenuRow icon="document-text-outline" title={t('documents.title')} subtitle={t('profile.documentsHint')} onPress={() => router.push('/documents')} />
              <Divider />
              <MenuRow icon="calendar-outline" title={t('home.bookService')} subtitle={t('book.selectServiceSubtitle')} onPress={() => router.push('/(tabs)/book')} />
            </Group>

            <Group title={t('settings.title')}>
              <MenuRow icon="language-outline" title={t('settings.language')} showChevron={false} rightSlot={<LanguageToggle />} />
              <Divider />
              <MenuRow icon="contrast-outline" title={t('settings.theme')} showChevron={false} rightSlot={<ThemePicker />} />
              <Divider />
              <MenuRow
                icon="notifications-outline"
                title={t('profile.notifications')}
                subtitle={t('profile.notificationsHint')}
                onPress={() => void Linking.openSettings().catch(() => undefined)}
              />
              <Divider />
              <MenuRow
                icon="volume-high-outline"
                title={t('notifications.sendTest')}
                subtitle={t('notifications.sendTestHint')}
                showChevron={false}
                onPress={() => void handleTestNotification()}
              />
            </Group>

            <Group title={t('profile.groupAccount')}>
              <MenuRow
                icon="create-outline"
                title={t('profile.updateDetails')}
                subtitle={t('profile.updateDetailsHint')}
                onPress={contactSupport}
              />
              <Divider />
              <MenuRow
                icon="briefcase-outline"
                title={t('freelancer.publicProfile.settings.title')}
                subtitle={t('freelancer.publicProfile.settings.subtitle')}
                onPress={() => router.push('/freelancers/settings')}
              />
              <Divider />
              <MenuRow
                icon="people-outline"
                title={t('freelancer.publicProfile.directory.title')}
                subtitle={t('freelancer.publicProfile.directory.subtitle')}
                onPress={() => router.push(freelancersHref)}
              />
            </Group>

            <Group title={t('profile.groupHelp')}>
              {isChatwootEnabled() ? (
                <>
                  <MenuRow
                    icon="chatbubbles-outline"
                    title={t('support.chatWithSiamEZ')}
                    subtitle={t('profile.chatWithSiamEZSubtitle')}
                    onPress={() => void openSupportChat({ source: 'profile', service: 'general' })}
                  />
                  <Divider />
                </>
              ) : null}
              <MenuRow icon="logo-whatsapp" title={t('profile.whatsapp')} onPress={() => void openExternal(WHATSAPP_URL, 'WhatsApp')} />
              <Divider />
              <MenuRow icon="mail-outline" title={t('profile.contactSupport')} onPress={() => router.push('/contact')} />
              <Divider />
              <MenuRow
                icon="shield-checkmark-outline"
                title={t('profile.privacyPolicy')}
                onPress={() => void openExternal(`${webBase}/privacy`, t('profile.privacyPolicy'))}
              />
              <Divider />
              <MenuRow
                icon="reader-outline"
                title={t('profile.termsOfService')}
                onPress={() => void openExternal(`${webBase}/terms`, t('profile.termsOfService'))}
              />
            </Group>

            <Group title={t('profile.groupSecurity')}>
              <MenuRow icon="trash-outline" title={t('profile.deleteAccount')} danger onPress={handleDeleteAccount} />
            </Group>

            <Button label={t('profile.logOut')} variant="danger" loading={loggingOut} onPress={handleLogout} />

            {appVersion ? (
              <Text style={{ ...textStyles.caption, color: colors.muted, textAlign: 'center' }}>
                {t('profile.version', { version: appVersion })}
              </Text>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
