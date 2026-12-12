import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { VOICE_FAB_SCROLL_EXTRA } from '../../components/voice/voice-fab-layout';
import { BrandHeader } from '../../components/ui/BrandHeader';
import { Card } from '../../components/ui/Card';
import { MenuRow } from '../../components/ui/MenuRow';
import { publicFreelancerDirectoryHref } from '../../features/freelancer/public-directory-route';
import { useSoftLaunch } from '../../hooks/use-soft-launch';
import { isCorporateRole } from '../../lib/auth/role';
import { t } from '../../lib/i18n/i18n';
import { spacing } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';
import { useAuthStore } from '../../store/auth-store';

type MoreLink = {
  /** i18n: more.items.<key>.title / .subtitle */
  key: string;
  icon: Parameters<typeof MenuRow>[0]['icon'];
  path:
    | '/concierge'
    | '/sales'
    | '/real-estate'
    | '/search'
    | '/(tabs)/book'
    | '/contact'
    | '/documents'
    | '/dashboard'
    | '/profile'
    | '/freelancers'
    | '/smart-match';
  softLaunch?: boolean;
  memberOnly?: boolean;
};

const MORE_LINKS: MoreLink[] = [
  {
    key: 'ask',
    icon: 'chatbubbles-outline',
    path: '/concierge',
  },
  {
    key: 'book',
    icon: 'calendar-outline',
    path: '/(tabs)/book',
  },
  {
    key: 'vehicles',
    icon: 'car-outline',
    path: '/sales',
  },
  {
    key: 'property',
    icon: 'home-outline',
    path: '/real-estate',
  },
  {
    key: 'freelancers',
    icon: 'people-outline',
    path: '/freelancers',
  },
  {
    key: 'search',
    icon: 'search-outline',
    path: '/search',
  },
  {
    key: 'documents',
    icon: 'document-text-outline',
    path: '/documents',
    memberOnly: true,
  },
  {
    key: 'dashboard',
    icon: 'speedometer-outline',
    path: '/dashboard',
    memberOnly: true,
  },
  {
    key: 'smartMatch',
    icon: 'sparkles-outline',
    path: '/smart-match',
    softLaunch: false,
  },
  {
    key: 'contact',
    icon: 'mail-outline',
    path: '/contact',
  },
  {
    key: 'profile',
    icon: 'person-outline',
    path: '/profile',
    memberOnly: true,
  },
];

export default function MoreScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const softLaunch = useSoftLaunch();
  const isGuest = useAuthStore((s) => s.isGuest);
  const accessToken = useAuthStore((s) => s.accessToken);
  const userRole = useAuthStore((s) => s.userRole);
  const user = useAuthStore((s) => s.user);
  const isMember = Boolean(accessToken) && !isGuest;
  const freelancersHref = publicFreelancerDirectoryHref({
    softLaunchEnabled: softLaunch.enabled,
    showFreelancers: softLaunch.showFreelancers,
    isFreelancer: userRole === 'freelancer' || user?.role === 'freelancer',
    isCorporate: isCorporateRole(userRole, user?.role),
  });

  const links = MORE_LINKS.filter((item) => {
    if (item.memberOnly && !isMember) return false;
    if (softLaunch.enabled && item.softLaunch === false) return false;
    if (item.path === '/freelancers' && !softLaunch.showFreelancers) return false;
    if (item.path === '/smart-match' && !softLaunch.showSmartMatch) return false;
    return true;
  });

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
          title={t('tabs.more')}
          subtitle={
            softLaunch.enabled ? t('more.subtitleSoftLaunch') : t('more.subtitle')
          }
        />

        <Card>
          <View>
            {links.map((item, index) => (
              <View key={item.key}>
                {index > 0 ? (
                  <View style={{ height: 1, backgroundColor: colors.border }} />
                ) : null}
                <MenuRow
                  icon={item.icon}
                  title={t(`more.items.${item.key}.title`)}
                  subtitle={t(`more.items.${item.key}.subtitle`)}
                  onPress={() =>
                    router.push(item.path === '/freelancers' ? freelancersHref : item.path)
                  }
                />
              </View>
            ))}
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
