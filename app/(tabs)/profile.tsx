import { useRouter } from 'expo-router';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { VOICE_FAB_SCROLL_EXTRA } from '../../components/voice/voice-fab-layout';
import { BrandHeader } from '../../components/ui/BrandHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { LanguageToggle } from '../../components/ui/LanguageToggle';
import { MenuRow } from '../../components/ui/MenuRow';
import { SettingsDivider, SettingsGroup } from '../../components/ui/SettingsGroup';
import { ThemePicker } from '../../components/ui/ThemePicker';
import { publicFreelancerDirectoryHref } from '../../features/freelancer/public-directory-route';
import { SupportChatButton, isChatwootEnabled } from '../../features/support';
import { useAuth } from '../../hooks/use-auth';
import { useSoftLaunch } from '../../hooks/use-soft-launch';
import { isCorporateRole } from '../../lib/auth/role';
import { appConfig } from '../../lib/config';
import { t } from '../../lib/i18n/i18n';
import { radius, siam, spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

export default function ProfileScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const { user, isGuest, userRole } = useAuthStore();
  const softLaunch = useSoftLaunch();
  const { colors, isDark } = useTheme();
  const freelancersHref = publicFreelancerDirectoryHref({
    softLaunchEnabled: softLaunch.enabled,
    showFreelancers: softLaunch.showFreelancers,
    isFreelancer: userRole === 'freelancer' || user?.role === 'freelancer',
    isCorporate: isCorporateRole(userRole, user?.role),
  });

  const displayName = user?.name?.trim() || user?.email || t('common.unknownUser');
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const comingSoon = (title: string) => Alert.alert(title, t('profile.comingSoon'));

  const openExternal = async (url: string, fallbackTitle: string) => {
    try {
      const canOpen = await Linking.canOpenURL(url);
      if (!canOpen) {
        Alert.alert(fallbackTitle, t('serviceDetail.tryAgainLater'));
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert(fallbackTitle, t('serviceDetail.tryAgainLater'));
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(t('profile.deleteAccountTitle'), t('profile.deleteAccountMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.openDeletionPage'),
        style: 'destructive',
        onPress: () => {
          const url = `${appConfig.webBaseUrl}/en/delete-account`;
          void openExternal(url, t('profile.deleteAccount'));
        },
      },
      {
        text: t('profile.contactSupport'),
        onPress: () => void openExternal('https://wa.me/66643438768', t('profile.contactSupport')),
      },
    ]);
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.screenPaddingX,
          gap: spacing.sectionGap,
          paddingBottom: 32 + VOICE_FAB_SCROLL_EXTRA,
        }}
      >
        <BrandHeader
          title={t('tabs.profile')}
          subtitle={isGuest ? t('profile.guestSubtitle') : t('profile.heroSubtitle')}
        />

        {isGuest ? (
          <Card>
            <Text className="text-sm leading-5" style={{ color: colors.muted }}>
              {t('profile.signInLink')}
            </Text>
            <View className="mt-4">
              <Button label={t('auth.signIn')} variant="accent" gradient onPress={() => router.replace('/(auth)/login')} />
            </View>
          </Card>
        ) : (
          <>
            <Card shadow="medium">
              <View className="flex-row items-center gap-3">
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: radius.lg,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isDark ? 'rgba(21,89,214,0.28)' : siam.blue.tint,
                  }}
                >
                  <Text style={{ fontSize: 20, fontWeight: '700', color: colors.primary }}>
                    {initials || 'SZ'}
                  </Text>
                </View>
                <View className="min-w-0 flex-1">
                  <Text className="text-lg font-bold" numberOfLines={1} style={{ color: colors.foreground }}>
                    {displayName}
                  </Text>
                  {user?.name?.trim() && user?.email ? (
                    <Text className="mt-0.5 text-sm" numberOfLines={1} style={{ color: colors.muted }}>
                      {user.email}
                    </Text>
                  ) : null}
                  <View
                    style={{
                      alignSelf: 'flex-start',
                      marginTop: 8,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: radius.full,
                      backgroundColor: isDark ? 'rgba(255,213,0,0.18)' : 'rgba(255,213,0,0.28)',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: colors.foreground }}>
                      {t('profile.roleLabel')}
                    </Text>
                  </View>
                </View>
              </View>
            </Card>

            <SettingsGroup title={t('profile.accountSection')}>
              <MenuRow
                icon="person-outline"
                title={t('profile.editProfile')}
                onPress={() => comingSoon(t('profile.editProfile'))}
              />
              <SettingsDivider />
              <MenuRow
                icon="briefcase-outline"
                title={t('freelancer.publicProfile.settings.title')}
                subtitle={t('freelancer.publicProfile.settings.subtitle')}
                onPress={() => router.push('/freelancers/settings')}
              />
              <SettingsDivider />
              <MenuRow
                icon="people-outline"
                title={t('freelancer.publicProfile.directory.title')}
                subtitle={t('freelancer.publicProfile.directory.subtitle')}
                onPress={() => router.push(freelancersHref)}
              />
              <SettingsDivider />
              <MenuRow
                icon="mail-outline"
                title={t('profile.changeEmail')}
                onPress={() => comingSoon(t('profile.changeEmail'))}
              />
              <SettingsDivider />
              <MenuRow
                icon="lock-closed-outline"
                title={t('profile.changePassword')}
                onPress={() => comingSoon(t('profile.changePassword'))}
              />
            </SettingsGroup>

            <SettingsGroup title={t('settings.title')}>
              <View className="flex-row items-center justify-between gap-3 py-3">
                <Text className="text-sm font-medium" style={{ color: colors.foreground }}>
                  {t('settings.theme')}
                </Text>
                <ThemePicker />
              </View>
              <SettingsDivider />
              <View className="flex-row items-center justify-between gap-3 py-3">
                <Text className="text-sm font-medium" style={{ color: colors.foreground }}>
                  {t('settings.language')}
                </Text>
                <LanguageToggle />
              </View>
            </SettingsGroup>

            <SettingsGroup title={t('profile.myInformation')}>
              <MenuRow icon="person-circle-outline" title={t('profile.name')} onPress={() => comingSoon(t('profile.name'))} />
              <SettingsDivider />
              <MenuRow icon="call-outline" title={t('profile.phone')} onPress={() => comingSoon(t('profile.phone'))} />
              <SettingsDivider />
              <MenuRow
                icon="id-card-outline"
                title={t('profile.passportInfo')}
                onPress={() => comingSoon(t('profile.passportInfo'))}
              />
              <SettingsDivider />
              <MenuRow icon="home-outline" title={t('profile.address')} onPress={() => comingSoon(t('profile.address'))} />
            </SettingsGroup>

            <SettingsGroup title={t('profile.supportSection')}>
              {isChatwootEnabled() ? (
                <>
                  <SupportChatButton
                    variant="row"
                    context={{ source: 'profile', service: 'general' }}
                    subtitle={t('profile.chatWithSiamEZSubtitle')}
                  />
                  <SettingsDivider />
                </>
              ) : null}
              <MenuRow
                icon="help-buoy-outline"
                title={t('profile.contactSupport')}
                onPress={() => router.push('/(tabs)/contact')}
              />
              <SettingsDivider />
              <MenuRow
                icon="logo-whatsapp"
                title={t('profile.whatsappChat')}
                onPress={() => void openExternal('https://wa.me/66643438768', 'WhatsApp')}
              />
              <SettingsDivider />
              <MenuRow icon="help-circle-outline" title={t('profile.faq')} onPress={() => router.push('/(tabs)/services')} />
              <SettingsDivider />
              <MenuRow
                icon="document-text-outline"
                title={t('profile.privacyPolicy')}
                onPress={() =>
                  void openExternal(`${appConfig.webBaseUrl.replace(/\/+$/, '')}/privacy`, t('profile.privacyPolicy'))
                }
              />
              <SettingsDivider />
              <MenuRow
                icon="reader-outline"
                title={t('profile.termsOfService')}
                onPress={() =>
                  void openExternal(`${appConfig.webBaseUrl.replace(/\/+$/, '')}/terms`, t('profile.termsOfService'))
                }
              />
            </SettingsGroup>

            <SettingsGroup title={t('profile.securitySection')}>
              <MenuRow
                icon="phone-portrait-outline"
                title={t('profile.logoutAllDevices')}
                onPress={() => comingSoon(t('profile.logoutAllDevices'))}
              />
              <SettingsDivider />
              <MenuRow
                icon="shield-checkmark-outline"
                title={t('profile.sessionManagement')}
                onPress={() => comingSoon(t('profile.sessionManagement'))}
              />
              <SettingsDivider />
              <MenuRow
                icon="trash-outline"
                title={t('profile.deleteAccount')}
                onPress={handleDeleteAccount}
                showChevron={false}
                danger
              />
              <View className="mt-4">
                <Button
                  label={t('profile.logOut')}
                  variant="secondary"
                  borderColor={colors.danger}
                  textColor={colors.danger}
                  onPress={() => void handleLogout()}
                />
              </View>
            </SettingsGroup>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
