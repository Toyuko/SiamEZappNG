import type { ServiceCategoryId } from '../../features/services/services.types';
import { accentTint, type AccentHue } from '../../lib/theme/tokens';

/** One accent hue per service category (icon colour). */
export const SERVICE_CATEGORY_HUE: Record<ServiceCategoryId, AccentHue> = {
  'driving-vehicle': 'royal',
  'immigration-legal': 'blue',
  'translation-documents': 'violet',
  'home-property': 'fuchsia',
  'transport-private-driver': 'teal',
  'events-lifestyle': 'pink',
  'business-services': 'orange',
};

/** Category-tinted icon wells, derived from the category hue. */
export const SERVICE_ICON_SURFACE: Record<ServiceCategoryId, { light: string; dark: string }> = Object.fromEntries(
  Object.entries(SERVICE_CATEGORY_HUE).map(([id, hue]) => [id, { light: accentTint(hue, 0.12), dark: accentTint(hue, 0.24) }]),
) as Record<ServiceCategoryId, { light: string; dark: string }>;
