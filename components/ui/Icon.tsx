import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ArrowLeft,
  ArrowRight,
  BatteryFull,
  Bell,
  Bike,
  BookOpenText,
  Briefcase,
  BriefcaseMedical,
  Building2,
  Bus,
  Calendar,
  Car,
  CarFront,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  CircleCheck,
  CircleUserRound,
  Contrast,
  Eye,
  EyeOff,
  File,
  FileText,
  Gauge,
  GraduationCap,
  Heart,
  House,
  Info,
  Languages,
  LayoutGrid,
  Lock,
  Mail,
  MessageCircleMore,
  MessagesSquare,
  Mic,
  Phone,
  Plane,
  Ribbon,
  Search,
  ShieldCheck,
  Signal,
  Sparkles,
  SquarePen,
  Trash2,
  UserRound,
  Users,
  Volume2,
  Wifi,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { iconSize } from '../../lib/theme/tokens';

/**
 * App icon names. The keys keep the names the catalog data and screens already used
 * (Ionicons-style), so data such as `features/services/services.data.ts` is unchanged;
 * each maps to a Lucide icon (siamez-ui skill §7).
 */
const LUCIDE_ICONS = {
  airplane: Plane,
  'airplane-outline': Plane,
  'apps-outline': LayoutGrid,
  'arrow-back': ArrowLeft,
  'arrow-forward': ArrowRight,
  'battery-full': BatteryFull,
  bicycle: Bike,
  'bicycle-outline': Bike,
  briefcase: Briefcase,
  'briefcase-outline': Briefcase,
  'bus-outline': Bus,
  'business-outline': Building2,
  'calendar-outline': Calendar,
  'call-outline': Phone,
  car: Car,
  'car-outline': Car,
  'car-sport': CarFront,
  'car-sport-outline': CarFront,
  cellular: Signal,
  'chatbubble-ellipses-outline': MessageCircleMore,
  'chatbubbles-outline': MessagesSquare,
  checkmark: Check,
  'checkmark-circle': CircleCheck,
  'chevron-back': ChevronLeft,
  'chevron-down': ChevronDown,
  'chevron-forward': ChevronRight,
  'chevron-up': ChevronUp,
  close: X,
  'construct-outline': Wrench,
  'contrast-outline': Contrast,
  'create-outline': SquarePen,
  'document-outline': File,
  'document-text': FileText,
  'document-text-outline': FileText,
  'ellipse-outline': Circle,
  'eye-off-outline': EyeOff,
  'eye-outline': Eye,
  'grid-outline': LayoutGrid,
  'heart-outline': Heart,
  home: House,
  'home-outline': House,
  'information-circle-outline': Info,
  language: Languages,
  'language-outline': Languages,
  'lock-closed-outline': Lock,
  'mail-outline': Mail,
  medkit: BriefcaseMedical,
  mic: Mic,
  'mic-outline': Mic,
  'notifications-outline': Bell,
  'people-outline': Users,
  'person-circle-outline': CircleUserRound,
  'person-outline': UserRound,
  'reader-outline': BookOpenText,
  'ribbon-outline': Ribbon,
  'school-outline': GraduationCap,
  search: Search,
  'search-outline': Search,
  'shield-checkmark': ShieldCheck,
  'shield-checkmark-outline': ShieldCheck,
  sparkles: Sparkles,
  'sparkles-outline': Sparkles,
  'speedometer-outline': Gauge,
  'trash-outline': Trash2,
  'volume-high-outline': Volume2,
  wifi: Wifi,
} as const satisfies Record<string, LucideIcon>;

/**
 * Brand logos. Lucide ships no brand marks, so these stay on Ionicons — the one allowed
 * exception, kept inside this component. Do not add other Ionicons here.
 */
const BRAND_ICONS = {
  'logo-facebook': 'logo-facebook',
  'logo-google': 'logo-google',
  'logo-instagram': 'logo-instagram',
  'logo-linkedin': 'logo-linkedin',
  'logo-tiktok': 'logo-tiktok',
  'logo-whatsapp': 'logo-whatsapp',
  'logo-youtube': 'logo-youtube',
} as const satisfies Record<string, keyof typeof Ionicons.glyphMap>;

export type IconName = keyof typeof LUCIDE_ICONS | keyof typeof BRAND_ICONS;

type IconProps = {
  name: IconName;
  /** Pixel size; prefer an `iconSize` token. */
  size?: number;
  color: string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
  /** iOS Smart Invert: keep coloured icons on brand surfaces from being inverted. */
  accessibilityIgnoresInvertColors?: boolean;
};

/** Decorative by default; give the touchable around it the accessibility label. */
export function Icon({
  name,
  size = iconSize.lg,
  color,
  strokeWidth = 2,
  style,
  accessibilityIgnoresInvertColors,
}: IconProps) {
  if (name in BRAND_ICONS) {
    return (
      <Ionicons
        name={BRAND_ICONS[name as keyof typeof BRAND_ICONS]}
        size={size}
        color={color}
        style={style}
        accessibilityIgnoresInvertColors={accessibilityIgnoresInvertColors}
      />
    );
  }
  const LucideComponent = LUCIDE_ICONS[name as keyof typeof LUCIDE_ICONS];
  return (
    <LucideComponent
      size={size}
      color={color}
      strokeWidth={strokeWidth}
      style={style}
      accessibilityIgnoresInvertColors={accessibilityIgnoresInvertColors}
    />
  );
}
