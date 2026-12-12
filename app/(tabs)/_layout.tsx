import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';

import { TAB_ITEMS } from '../../components/navigation/tab-items';
import { useTabAudience } from '../../hooks/use-tab-audience';
import { t } from '../../lib/i18n/i18n';
import { useLanguageStore } from '../../lib/i18n/useLanguageStore';
import { fontFamilyForWeight, tabLabelOffset } from '../../lib/theme/fonts';
import { useTheme } from '../../lib/theme/theme';
import { iconWell, textStyles } from '../../lib/theme/tokens';

/**
 * Platform tab bar on iOS (UITabBar — Liquid Glass on iOS 26) and Android (Material 3
 * bottom navigation). Web uses `_layout.web.tsx`: native tabs on web are a text-only pill
 * fixed to the top of the page.
 *
 * Only the current audience's tabs are rendered (see `lib/navigation/tab-config.ts`). A tab
 * that is not rendered cannot be navigated to; the route guard redirects such links.
 */
export default function TabsLayout() {
  const { colors, isDark } = useTheme();
  // Subscribe so labels and the label font follow EN ⇄ TH.
  const language = useLanguageStore((state) => state.language);
  const { tabs } = useTabAudience();

  const labelFont = { fontFamily: fontFamilyForWeight('600', language), fontSize: textStyles.caption.fontSize };

  return (
    <NativeTabs
      tintColor={colors.link}
      iconColor={{ default: colors.mutedText, selected: colors.primary }}
      labelStyle={{
        default: { ...labelFont, color: colors.mutedText },
        selected: { ...labelFont, color: colors.link },
      }}
      titlePositionAdjustment={{ vertical: tabLabelOffset(language) }}
      // iOS keeps the system material (Liquid Glass / chrome blur, which honours Reduce
      // Transparency); Android gets the opaque M3 surface — no real-time blur (skill §6).
      backgroundColor={Platform.OS === 'android' ? colors.card : undefined}
      indicatorColor={isDark ? iconWell.dark : iconWell.light}
      rippleColor={isDark ? iconWell.dark : iconWell.light}
      labelVisibilityMode="labeled"
    >
      {tabs.map((name) => {
        const item = TAB_ITEMS[name];
        return (
          <NativeTabs.Trigger key={name} name={name}>
            <NativeTabs.Trigger.Icon
              sf={item.sf}
              src={<NativeTabs.Trigger.VectorIcon family={MaterialIcons} name={item.material} />}
            />
            <NativeTabs.Trigger.Label>{t(item.labelKey)}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        );
      })}
    </NativeTabs>
  );
}
