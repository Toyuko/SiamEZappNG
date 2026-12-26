import { AppTabsLayout } from '../../components/navigation/AppTabsLayout';

/**
 * Phone-matching tab bar: Home / Services / Book (yellow well) / More / Account for guests.
 * Web uses the same JS tabs via `_layout.web.tsx`.
 */
export default function TabsLayout() {
  return <AppTabsLayout />;
}
