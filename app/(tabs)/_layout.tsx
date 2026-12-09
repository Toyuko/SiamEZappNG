import { Tabs } from 'expo-router';
import {
  Briefcase,
  Building2,
  Calendar,
  Car,
  CircleUserRound,
  FileText,
  Gauge,
  HardHat,
  Home,
  LayoutGrid,
  Mail,
  Megaphone,
  Menu,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, Text, View, type PressableProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  TAB_BAR_PADDING_BOTTOM,
  VOICE_FAB_TAB_BAR_HEIGHT,
} from '../../components/voice/voice-fab-layout';
import { useSoftLaunch } from '../../hooks/use-soft-launch';
import { isCorporateRole } from '../../lib/auth/role';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { useTheme } from '../../lib/theme/theme';
import { radius, shadows, siam } from '../../lib/theme/tokens';
import { useAuthStore } from '../../store/auth-store';

const TAB_ICON_SIZE = 24;

function TabBarIcon({
  focused,
  Icon,
  activeColor,
  inactiveColor,
  compact = false,
  accent = false,
}: {
  focused: boolean;
  Icon: LucideIcon;
  activeColor: string;
  inactiveColor: string;
  /** Soft-launch IA can show several tabs; shrink icon chrome so labels fit. */
  compact?: boolean;
  /** Gold highlight for the primary Book action. */
  accent?: boolean;
}) {
  const { isDark } = useTheme();
  const tint = accent
    ? isDark
      ? 'rgba(255, 211, 47, 0.22)'
      : 'rgba(255, 211, 47, 0.28)'
    : isDark
      ? 'rgba(53, 103, 246, 0.28)'
      : 'rgba(36, 80, 196, 0.14)';
  const color = focused ? (accent ? siam.blue.navy : activeColor) : inactiveColor;

  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: TAB_ICON_SIZE + 4,
        minHeight: TAB_ICON_SIZE + 4,
        paddingHorizontal: compact ? 4 : 14,
        paddingVertical: 5,
        borderRadius: 14,
        backgroundColor: focused ? tint : 'transparent',
      }}
    >
      <Icon size={TAB_ICON_SIZE} color={color} strokeWidth={2} />
    </View>
  );
}

/**
 * The subset of the tab bar's button props this button reads. `@react-navigation/bottom-tabs`
 * (which exported `BottomTabBarButtonProps`) is no longer a dependency as of Expo SDK 56.
 */
type BookTabButtonProps = Pick<PressableProps, 'accessibilityState' | 'onPress' | 'onLongPress'>;

/** Raised gold Book action — always the most visible path to booking. */
function BookTabButton({ accessibilityState, onPress, onLongPress }: BookTabButtonProps) {
  const focused = Boolean(accessibilityState?.selected);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={accessibilityState}
      accessibilityLabel={t('tabs.book')}
      onPress={onPress}
      onLongPress={onLongPress}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-start', top: -14 }}
    >
      <View
        style={{
          width: 58,
          height: 58,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: focused ? siam.yellow.dark : siam.yellow.DEFAULT,
          borderWidth: 3,
          borderColor: '#FFFFFF',
          ...shadows.cardMedium,
        }}
      >
        <Calendar size={26} color={siam.blue.DEFAULT} strokeWidth={2.4} />
      </View>
      <Text
        style={{
          marginTop: 4,
          fontSize: 10,
          fontWeight: '700',
          color: focused ? siam.blue.DEFAULT : siam.gray.DEFAULT,
        }}
      >
        {t('tabs.book')}
      </Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const softLaunch = useSoftLaunch();
  // Subscribe so tab labels re-render when the user switches EN ⇄ TH.
  useLanguageStore((state) => state.language);
  const isGuest = useAuthStore((state) => state.isGuest);
  const userRole = useAuthStore((state) => state.userRole);
  const apiRole = useAuthStore((state) => state.user?.role);
  const isFreelancer = userRole === 'freelancer' || apiRole === 'freelancer';
  const isCorporate = isCorporateRole(userRole, apiRole);
  const hideWhenGuest: { href: null } | Record<string, never> = isGuest ? { href: null } : {};
  const hideWhenMember: { href: null } | Record<string, never> = isGuest ? {} : { href: null };
  const hideFreelancerTabForClient: { href: null } | Record<string, never> =
    isFreelancer && !isCorporate ? {} : { href: null };
  /** Public directory — soft launch keeps it in More to protect booking-focused tabs. */
  const showPublicFreelancersTab =
    !softLaunch.enabled && softLaunch.showFreelancers && !isCorporate && !isFreelancer;
  const hidePublicFreelancersTab: { href: null } | Record<string, never> = showPublicFreelancersTab
    ? {}
    : { href: null };
  /** Keep the guest tab bar readable. Contact stays in More and Account. */
  const hideGuestContactTab: { href: null } | Record<string, never> = softLaunch.enabled
    ? { href: null }
    : showPublicFreelancersTab
      ? { href: null }
      : {};
  /** Corporate portal: Insights / Jobs / Ads / Profile — hide standard member tabs. */
  const hideForCorporate: { href: null } | Record<string, never> = isCorporate ? { href: null } : {};
  const showOnlyCorporate: { href: null } | Record<string, never> = isCorporate ? {} : { href: null };
  const hideMemberTabsForCorporate: { href: null } | Record<string, never> =
    isGuest || isCorporate ? { href: null } : {};
  /**
   * Soft-launch conversion IA: Home / Services / Book / Cases|More / Account.
   * Marketplace (Sales / RE) stays reachable via More + Home — not primary tabs.
   */
  const hideMarketplaceInSoftLaunch: { href: null } | Record<string, never> = softLaunch.enabled
    ? { href: null }
    : {};
  /** Soft launch: guests need More (Ask SiamEZ / Search / Contact / Vehicles / Property). */
  const hideMoreTab: { href: null } | Record<string, never> = isCorporate
    ? { href: null }
    : softLaunch.enabled
      ? {}
      : isGuest
        ? { href: null }
        : {};

  const compactTabs = softLaunch.enabled;
  const tabBarPaddingBottom = TAB_BAR_PADDING_BOTTOM + insets.bottom;
  const tabBarHeight = VOICE_FAB_TAB_BAR_HEIGHT + insets.bottom;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: tabBarHeight,
          paddingBottom: tabBarPaddingBottom,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: compactTabs ? 10 : 11,
          fontWeight: '600',
          marginTop: 4,
          letterSpacing: compactTabs ? 0 : 0.2,
        },
        tabBarLabel: compactTabs
          ? ({ color, children }) => (
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
                style={{
                  color,
                  fontSize: 10,
                  fontWeight: '600',
                  textAlign: 'center',
                  marginTop: 4,
                }}
              >
                {children}
              </Text>
            )
          : undefined,
        tabBarItemStyle: compactTabs ? { paddingHorizontal: 0 } : undefined,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedText,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Home}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...hideForCorporate,
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: t('tabs.services'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={LayoutGrid}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...hideForCorporate,
        }}
      />
      <Tabs.Screen
        name="book"
        options={{
          title: t('tabs.book'),
          tabBarLabel: () => null,
          tabBarIcon: () => null,
          tabBarButton: (props) => <BookTabButton {...props} />,
          /** Book stays visible for guests + members; corporate portal replaces it. */
          ...hideForCorporate,
        }}
      />
      <Tabs.Screen
        name="sales"
        options={{
          title: t('tabs.sales'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Car}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...hideForCorporate,
          ...hideMarketplaceInSoftLaunch,
        }}
      />
      <Tabs.Screen
        name="real-estate"
        options={{
          title: t('tabs.realEstate'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Building2}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...hideForCorporate,
          ...hideMarketplaceInSoftLaunch,
        }}
      />
      <Tabs.Screen
        name="freelancers"
        options={{
          title: t('tabs.freelancers'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Users}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...hideForCorporate,
          ...hidePublicFreelancersTab,
        }}
      />
      <Tabs.Screen
        name="freelancer"
        options={{
          title: t('tabs.freelancer'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={HardHat}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...hideWhenGuest,
          ...hideFreelancerTabForClient,
        }}
      />
      <Tabs.Screen
        name="corporate"
        options={{
          title: t('tabs.corporate'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Gauge}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...showOnlyCorporate,
        }}
      />
      <Tabs.Screen
        name="corporate-jobs"
        options={{
          title: t('tabs.corporateJobs'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Briefcase}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...showOnlyCorporate,
        }}
      />
      <Tabs.Screen
        name="corporate-ads"
        options={{
          title: t('tabs.corporateAds'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Megaphone}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...showOnlyCorporate,
        }}
      />
      <Tabs.Screen
        name="corporate-profile"
        options={{
          title: t('tabs.corporateProfile'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Building2}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...showOnlyCorporate,
        }}
      />
      <Tabs.Screen
        name="contact"
        options={{
          title: t('tabs.contact'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Mail}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...hideWhenMember,
          ...hideForCorporate,
          ...hideGuestContactTab,
        }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{
          title: t('tabs.dashboard'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Gauge}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          href: null,
        }}
      />
      <Tabs.Screen
        name="cases"
        options={{
          title: t('tabs.cases'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Briefcase}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...hideMemberTabsForCorporate,
        }}
      />
      <Tabs.Screen
        name="documents"
        options={{
          title: t('tabs.documents'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={FileText}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          href: null,
        }}
      />
      <Tabs.Screen
        name="goals"
        options={{
          title: 'Goals',
          href: null,
        }}
      />
      <Tabs.Screen
        name="life-events"
        options={{
          title: 'Life Events',
          href: null,
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: 'Saved',
          href: null,
        }}
      />
      <Tabs.Screen
        name="concierge"
        options={{
          title: 'Concierge',
          href: null,
        }}
      />
      <Tabs.Screen
        name="workflows"
        options={{
          title: 'Workflows',
          href: null,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'Search',
          href: null,
        }}
      />
      <Tabs.Screen
        name="seller"
        options={{
          title: 'Seller',
          href: null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={User}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          href: null,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t('tabs.more'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={Menu}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...hideMoreTab,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t('tabs.account'),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              focused={focused}
              Icon={CircleUserRound}
              activeColor={colors.primary}
              inactiveColor={colors.mutedText}
              compact={compactTabs}
            />
          ),
          ...hideWhenMember,
          ...hideForCorporate,
        }}
      />
    </Tabs>
  );
}
