import { useRouter, type Href } from 'expo-router';
import { Briefcase, CalendarPlus, FileText, Headphones, type LucideIcon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { isChatwootEnabled, openSupportChat } from '../../features/support';
import { trackFunnel } from '../../lib/analytics/funnel';
import { t } from '../../lib/i18n/i18n';
import { iconSize, iconWell, radius, siam, spacing, surfaces, textStyles, touchTarget } from '../../lib/theme/tokens';
import { useTheme } from '../../lib/theme/theme';

type Action = {
  key: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  onPress: () => void;
  accent?: boolean;
};

/** One-tap access to the four things members do most. */
export function QuickActions({ attentionCount = 0 }: { attentionCount?: number }) {
  const router = useRouter();
  const { colors, isDark } = useTheme();

  const go = (href: Href) => () => router.push(href);

  const actions: Action[] = [
    {
      key: 'book',
      label: t('home.quick.book'),
      icon: CalendarPlus,
      accent: true,
      onPress: () => {
        trackFunnel('booking_started', { source: 'home_quick_action' });
        router.push('/(tabs)/book');
      },
    },
    { key: 'cases', label: t('home.quick.cases'), icon: Briefcase, badge: attentionCount, onPress: go('/(tabs)/cases') },
    { key: 'documents', label: t('home.quick.documents'), icon: FileText, onPress: go('/documents') },
    {
      key: 'support',
      label: t('home.quick.support'),
      icon: Headphones,
      onPress: () => {
        if (isChatwootEnabled()) {
          void openSupportChat({ source: 'profile', service: 'general' });
        } else {
          router.push('/contact');
        }
      },
    },
  ];

  return (
    <View className="flex-row" style={{ gap: spacing.stackSm }}>
      {actions.map(({ key, label, icon: Icon, badge, onPress, accent }) => (
        <Pressable
          key={key}
          accessibilityRole="button"
          accessibilityLabel={badge ? `${label}, ${t('home.quick.badge', { count: badge })}` : label}
          onPress={onPress}
          style={({ pressed }) => ({
            flex: 1,
            alignItems: 'center',
            gap: spacing.stackSm,
            paddingVertical: spacing.stackMd,
            paddingHorizontal: spacing.micro,
            borderRadius: radius.lg,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <View
            style={{
              width: touchTarget,
              height: touchTarget,
              borderRadius: radius.md,
              alignItems: 'center',
              justifyContent: 'center',
              // Book is the screen's one conversion action, so its well is the gold.
              backgroundColor: accent ? siam.yellow.DEFAULT : isDark ? iconWell.dark : iconWell.light,
            }}
          >
            <Icon size={iconSize.md} color={accent ? siam.blue.navy : colors.primary} strokeWidth={2.2} />
            {badge ? (
              <View
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -6,
                  minWidth: 20,
                  height: 20,
                  paddingHorizontal: spacing.micro,
                  borderRadius: radius.full,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.danger,
                  borderWidth: 2,
                  borderColor: colors.card,
                }}
              >
                <Text maxFontSizeMultiplier={1.4} style={{ ...textStyles.caption, fontWeight: '700', color: surfaces.white }}>
                  {badge > 9 ? '9+' : badge}
                </Text>
              </View>
            ) : null}
          </View>
          <Text numberOfLines={2} style={{ ...textStyles.label, textAlign: 'center', color: colors.foreground }}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
