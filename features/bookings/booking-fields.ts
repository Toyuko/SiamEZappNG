import type { ServiceItem } from '../services/services.data';
import type { SelectOption } from '../../components/ui/SelectField';

export type BookingReqFieldId =
  | 'documentType'
  | 'targetLanguage'
  | 'visaType'
  | 'visaStatus'
  | 'nationality'
  | 'maritalStatus'
  | 'licenseType'
  | 'licenseStatus'
  | 'clearancePurpose'
  | 'destination'
  | 'requestType'
  | 'propertyType';

export type BookingFieldDef = {
  id: BookingReqFieldId;
  labelKey: string;
  optionKeys: readonly string[];
};

const GENERIC_DOC_KEYS = [
  'book.opt.doc.passport',
  'book.opt.doc.birth',
  'book.opt.doc.marriage',
  'book.opt.doc.legal',
  'book.opt.doc.academic',
  'book.opt.doc.other',
] as const;

const LANG_KEYS = [
  'book.opt.lang.en',
  'book.opt.lang.th',
  'book.opt.lang.zh',
  'book.opt.lang.ja',
  'book.opt.lang.ko',
  'book.opt.lang.fr',
  'book.opt.lang.de',
  'book.opt.lang.es',
  'book.opt.lang.other',
] as const;

const VISA_TYPE_KEYS = [
  'book.opt.visa.tourist',
  'book.opt.visa.nonb',
  'book.opt.visa.ed',
  'book.opt.visa.marriage',
  'book.opt.visa.retirement',
  'book.opt.visa.dependent',
  'book.opt.visa.elite',
  'book.opt.visa.extension',
  'book.opt.visa.other',
] as const;

const VISA_STATUS_KEYS = [
  'book.opt.visaStat.first',
  'book.opt.visaStat.extend',
  'book.opt.visaStat.overstay',
  'book.opt.visaStat.stamp',
  'book.opt.visaStat.other',
] as const;

const NATIONALITY_KEYS = [
  'book.opt.nat.th',
  'book.opt.nat.us',
  'book.opt.nat.uk',
  'book.opt.nat.eu',
  'book.opt.nat.au',
  'book.opt.nat.cn',
  'book.opt.nat.jp',
  'book.opt.nat.other',
] as const;

const MARITAL_KEYS = [
  'book.opt.marital.single',
  'book.opt.marital.married',
  'book.opt.marital.divorced',
  'book.opt.marital.widowed',
  'book.opt.marital.other',
] as const;

const LICENSE_TYPE_KEYS = [
  'book.opt.lic.car',
  'book.opt.lic.moto',
  'book.opt.lic.idp',
  'book.opt.lic.renew',
  'book.opt.lic.other',
] as const;

const LICENSE_STATUS_KEYS = [
  'book.opt.licStat.valid',
  'book.opt.licStat.expired',
  'book.opt.licStat.lost',
  'book.opt.licStat.convert',
  'book.opt.licStat.other',
] as const;

const CLEARANCE_PURPOSE_KEYS = [
  'book.opt.clear.visa',
  'book.opt.clear.work',
  'book.opt.clear.immigration',
  'book.opt.clear.personal',
  'book.opt.clear.other',
] as const;

const DESTINATION_KEYS = [
  'book.opt.dest.th',
  'book.opt.dest.us',
  'book.opt.dest.uk',
  'book.opt.dest.eu',
  'book.opt.dest.au',
  'book.opt.dest.jp',
  'book.opt.dest.other',
] as const;

const REQUEST_TYPE_KEYS = [
  'book.opt.request.buy',
  'book.opt.request.sell',
  'book.opt.request.rent',
  'book.opt.request.invest',
] as const;

const PROPERTY_TYPE_KEYS = [
  'book.opt.property.condo',
  'book.opt.property.house',
  'book.opt.property.townhouse',
  'book.opt.property.land',
  'book.opt.property.commercial',
  'book.opt.property.villa',
] as const;

const VEHICLE_REQUEST_KEYS = [
  'book.opt.vehicleReq.find',
  'book.opt.vehicleReq.sell',
  'book.opt.vehicleReq.both',
] as const;

const VEHICLE_TYPE_KEYS = [
  'book.opt.vehicleType.car',
  'book.opt.vehicleType.motorbike',
  'book.opt.vehicleType.both',
] as const;

const CONSTRUCTION_KEYS = [
  'book.opt.construction.renovation',
  'book.opt.construction.repair',
  'book.opt.construction.new',
  'book.opt.construction.handyman',
  'book.opt.construction.other',
] as const;

const TRANSPORT_KEYS = [
  'book.opt.transport.airport',
  'book.opt.transport.city',
  'book.opt.transport.intercity',
  'book.opt.transport.hourly',
  'book.opt.transport.other',
] as const;

const EVENT_KEYS = [
  'book.opt.event.wedding',
  'book.opt.event.corporate',
  'book.opt.event.private',
  'book.opt.event.venue',
  'book.opt.event.other',
] as const;

const FIELDS_BY_SLUG: Record<string, BookingFieldDef[]> = {
  'translation-services': [
    { id: 'documentType', labelKey: 'book.documentType', optionKeys: GENERIC_DOC_KEYS },
    { id: 'targetLanguage', labelKey: 'book.targetLanguage', optionKeys: LANG_KEYS },
  ],
  'visa-services': [
    { id: 'visaType', labelKey: 'book.visaType', optionKeys: VISA_TYPE_KEYS },
    { id: 'visaStatus', labelKey: 'book.visaStatus', optionKeys: VISA_STATUS_KEYS },
  ],
  'marriage-registration': [
    { id: 'nationality', labelKey: 'book.nationality', optionKeys: NATIONALITY_KEYS },
    { id: 'maritalStatus', labelKey: 'book.maritalStatus', optionKeys: MARITAL_KEYS },
  ],
  'driver-license': [
    { id: 'licenseType', labelKey: 'book.licenseType', optionKeys: LICENSE_TYPE_KEYS },
    { id: 'licenseStatus', labelKey: 'book.licenseStatus', optionKeys: LICENSE_STATUS_KEYS },
  ],
  'police-clearance': [
    { id: 'clearancePurpose', labelKey: 'book.clearancePurpose', optionKeys: CLEARANCE_PURPOSE_KEYS },
    { id: 'destination', labelKey: 'book.destinationCountry', optionKeys: DESTINATION_KEYS },
  ],
  'real-estate-services': [
    { id: 'requestType', labelKey: 'book.requestType', optionKeys: REQUEST_TYPE_KEYS },
    { id: 'propertyType', labelKey: 'book.propertyType', optionKeys: PROPERTY_TYPE_KEYS },
  ],
  'vehicle-registration': [
    { id: 'documentType', labelKey: 'book.vehicleType', optionKeys: VEHICLE_TYPE_KEYS },
    { id: 'requestType', labelKey: 'book.requestType', optionKeys: VEHICLE_REQUEST_KEYS },
  ],
  'car-motorbike-finding-selling': [
    { id: 'requestType', labelKey: 'book.requestType', optionKeys: VEHICLE_REQUEST_KEYS },
    { id: 'documentType', labelKey: 'book.vehicleType', optionKeys: VEHICLE_TYPE_KEYS },
  ],
  'construction-handyman': [
    { id: 'requestType', labelKey: 'book.constructionType', optionKeys: CONSTRUCTION_KEYS },
    { id: 'propertyType', labelKey: 'book.propertyType', optionKeys: PROPERTY_TYPE_KEYS },
  ],
  'transportation-services': [
    { id: 'requestType', labelKey: 'book.transportType', optionKeys: TRANSPORT_KEYS },
  ],
  'private-driver-service': [
    { id: 'requestType', labelKey: 'book.transportType', optionKeys: TRANSPORT_KEYS },
  ],
  'event-planning-venue-services': [
    { id: 'requestType', labelKey: 'book.eventType', optionKeys: EVENT_KEYS },
  ],
};

const FALLBACK_FIELDS: BookingFieldDef[] = [
  { id: 'documentType', labelKey: 'book.documentType', optionKeys: GENERIC_DOC_KEYS },
];

const FIELD_SLUG_ALIASES: Record<string, string> = {
  'basic-translation-fixed-price': 'translation-services',
};

export function getBookingFieldsForSlug(slug: string): BookingFieldDef[] {
  const key = FIELD_SLUG_ALIASES[slug] ?? slug;
  return FIELDS_BY_SLUG[key] ?? FALLBACK_FIELDS;
}

export function toSelectOptions(keys: readonly string[], t: (key: string) => string): SelectOption[] {
  return keys.map((key) => ({
    value: t(key),
    label: t(key),
  }));
}

/** Human-readable starting price line for the booking header */
export function getServiceStartingPriceLine(service: ServiceItem, t: (key: string, opts?: Record<string, unknown>) => string): string {
  const amount = service.priceFrom ?? service.cardPriceBaht;
  if (amount != null && amount.length > 0) {
    return t('services.priceFromBaht', { amount });
  }
  return t('book.pricingQuote');
}
