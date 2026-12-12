import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_ITEMS } from '../../components/navigation/tab-items';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { VOICE_FAB_TAB_BAR_HEIGHT } from '../../components/voice/voice-fab-layout';
import { useTabAudience } from '../../hooks/use-tab-audience';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { ALL_TAB_ROUTES } from '../../lib/navigation/tab-config';
import { useTheme } from '../../lib/theme/theme';
import { iconSize, spacing, textStyles } from '../../lib/theme/tokens';

/**
 * Web tab bar. iOS and Android use the platform bar in `_layout.tsx`; on web, native tabs
 * render as a text-only pill pinned to the top of the page, so web keeps a JS tab bar with
 * the same per-audience tabs (`lib/navigation/tab-config.ts`) and Lucide icons.
 */
export default function TabsLayoutWeb() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // Subscribe so tab labels re-render when the user switches EN ⇄ TH.
  useLanguageStore((state) => state.language);
  const { tabs } = useTabAudience();
  // Bar order follows declaration order: this audience's tabs first, the rest hidden.
  const ordered = [...tabs, ...ALL_TAB_ROUTES.filter((name) => !tabs.includes(name))];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarBackground: () => <GlassSurface edge="top" style={StyleSheet.absoluteFill} />,
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopWidth: 0,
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
              tabBarIcon: ({ color }) => <Icon size={iconSize.lg} color={color} strokeWidth={2} />,
              ...(tabs.includes(name) ? {} : { href: null }),
            }}
          />
        );
      })}
    </Tabs>
  );
}
