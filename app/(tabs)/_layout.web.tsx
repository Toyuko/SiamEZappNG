import { AppTabsLayout } from '../../components/navigation/AppTabsLayout';

/**
 * Web tab bar. Native tabs render as a text-only pill on web, so web uses the same JS
 * tab bar as iOS and Android, including the yellow Book well.
 */
export default function TabsLayoutWeb() {
  return <AppTabsLayout />;
}
