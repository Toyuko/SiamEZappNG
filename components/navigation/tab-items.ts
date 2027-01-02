import type MaterialIcons from '@expo/vector-icons/MaterialIcons';
import {
  Briefcase,
  Building2,
  Calendar,
  CircleUserRound,
  Gauge,
  HardHat,
  House,
  LayoutGrid,
  Megaphone,
  Menu,
  type LucideIcon,
} from 'lucide-react-native';
import type { ComponentProps } from 'react';
import type { SFSymbol } from 'sf-symbols-typescript';

import type { TabRoute } from '../../lib/navigation/tab-config';

type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];

export type TabItem = {
  /** i18n key for the tab label. */
  labelKey: string;
  /** iOS tab bar: SF Symbols, outline when idle and filled when selected. */
  sf: { default: SFSymbol; selected: SFSymbol };
  /** Android tab bar: Material icon rendered from the bundled MaterialIcons font. */
  material: MaterialIconName;
  /** Web tab bar (JS tabs): Lucide, like the rest of the app. */
  lucide: LucideIcon;
};

/**
 * Icon and label for every tab. Native tab bars take platform icons (SF Symbols / Material),
 * not SVG, so Lucide is used only on web — approved in the Phase 3 tab mapping.
 */
export const TAB_ITEMS: Record<TabRoute, TabItem> = {
  home: {
    labelKey: 'tabs.home',
    sf: { default: 'house', selected: 'house.fill' },
    material: 'home',
    lucide: House,
  },
  services: {
    labelKey: 'tabs.services',
    sf: { default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' },
    material: 'grid-view',
    lucide: LayoutGrid,
  },
  book: {
    labelKey: 'tabs.book',
    sf: { default: 'calendar', selected: 'calendar' },
    material: 'event',
    lucide: Calendar,
  },
  cases: {
    // 'My cases' / 'เคสของฉัน' (same as the home quick action): 'My Services' / 'บริการของฉัน'
    // was cut to 'My Servi…' / 'บริการขอ…' in a five-tab bar.
    labelKey: 'home.quick.cases',
    sf: { default: 'briefcase', selected: 'briefcase.fill' },
    material: 'work-outline',
    lucide: Briefcase,
  },
  more: {
    labelKey: 'tabs.more',
    sf: { default: 'line.3.horizontal', selected: 'line.3.horizontal' },
    material: 'menu',
    lucide: Menu,
  },
  account: {
    labelKey: 'tabs.account',
    sf: { default: 'person.crop.circle', selected: 'person.crop.circle.fill' },
    material: 'account-circle',
    lucide: CircleUserRound,
  },
  freelancer: {
    labelKey: 'tabs.freelancer',
    sf: { default: 'wrench.and.screwdriver', selected: 'wrench.and.screwdriver.fill' },
    material: 'engineering',
    lucide: HardHat,
  },
  corporate: {
    labelKey: 'tabs.corporate',
    sf: { default: 'gauge.with.needle', selected: 'gauge.with.needle.fill' },
    material: 'speed',
    lucide: Gauge,
  },
  'corporate-jobs': {
    labelKey: 'tabs.corporateJobs',
    sf: { default: 'briefcase', selected: 'briefcase.fill' },
    material: 'work-outline',
    lucide: Briefcase,
  },
  'corporate-ads': {
    labelKey: 'tabs.corporateAds',
    sf: { default: 'megaphone', selected: 'megaphone.fill' },
    material: 'campaign',
    lucide: Megaphone,
  },
  'corporate-profile': {
    labelKey: 'tabs.corporateProfile',
    sf: { default: 'building.2', selected: 'building.2.fill' },
    material: 'business',
    lucide: Building2,
  },
};
