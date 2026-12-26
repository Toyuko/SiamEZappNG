import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_ITEMS } from './tab-items';
import { TabBarIcon } from './TabBarIcon';
import { VOICE_FAB_TAB_BAR_HEIGHT } from '../voice/voice-fab-layout';
import { useTabAudience } from '../../hooks/use-tab-audience';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { ALL_TAB_ROUTES } from '../../lib/navigation/tab-config';
import { useTheme } from '../../lib/theme/theme';
import { spacing, textStyles } from '../../lib/theme/tokens';

/**
 * JS tab bar used on iOS, Android, and web so Book can keep the yellow well from the
 * phone UI. NativeTabs cannot paint that accent. Audience tabs still come from
 * `lib/navigation/tab-config.ts`.
 */
export function AppTabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  useLanguageStore((state) => state.language);
  const { tabs } = useTabAudience();
  const ordered = [...tabs, ...ALL_TAB_ROUTES.filter((name) => !tabs.includes(name))];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: VOICE_FAB_TAB_BAR_HEIGHT + insets.bottom,
          paddingTop: spacing.compact,
          paddingBottom: spacing.small + insets.bottom,
        },
        tabBarLabelStyle: {
          fontSize: textStyles.label.fontSize,
          fontWeight: textStyles.label.fontWeight,
          marginTop: spacing.micro,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedText,
      }}
    >
      {ordered.map((name) => {
        const item = TAB_ITEMS[name];
        const Icon = item.lucide;
        return (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title: t(item.labelKey),
              tabBarAccessibilityLabel: t(item.labelKey),
              tabBarIcon: ({ focused }) => (
                <TabBarIcon focused={focused} Icon={Icon} accent={name === 'book'} />
              ),
              ...(tabs.includes(name) ? {} : { href: null }),
            }}
          />
        );
      })}
    </Tabs>
  );
}
