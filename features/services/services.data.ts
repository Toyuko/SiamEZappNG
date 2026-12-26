/**
 * SiamEZ service catalog — static source of truth for browse, search, detail, and booking.
 *
 * HOW TO ADD A NEW SERVICE:
 * 1. Copy an existing object in `rawServiceCatalog` below and update slug, copy, icon, pricing, etc.
 * 2. Register metadata in `service-catalog-meta.ts` (category, Thai copy, badges, featured).
 * 3. Extend `SEARCH_ALIASES` in `service-search.ts` for fuzzy/voice search.
 * 4. Add booking fields in `booking-fields.ts` when the wizard needs custom inputs.
 */
import { LAUNCHER_SERVICE_SEEDS, LAUNCHER_SHORT_TITLES, type LauncherServiceSeed } from './launcher-catalog';
import { SERVICE_CATALOG_META } from './service-catalog-meta';
import type { ServiceBadgeId, ServiceCatalogIconName, ServiceCategoryId, ServiceItem } from './services.types';

export type { ServiceCatalogIconName, ServiceCategoryId, ServiceItem } from './services.types';
export { SERVICE_CATEGORIES, SERVICE_CATEGORY_ORDER } from './services.types';

/** Raw catalog row before metadata enrichment — see service-catalog-meta.ts to extend */
type RawServiceItem = {
  slug: string;
  icon: ServiceCatalogIconName;
  title: string;
  shortDescription: string;
  fullDescription: string;
  benefits: string[];
  steps: string[];
  requirements?: string[];
  requiredDocuments?: string[];
  overviewHighlights?: { title: string; description: string }[];
  pricingPackages?: {
    name: string;
    price: string;
    isPopular?: boolean;
    ctaLabel: string;
    features: string[];
  }[];
  faqs?: { question: string; answer: string }[];
  processingTime?: string;
  rating?: string;
  consultationNote?: string;
  disclaimer?: string;
  cardPriceBaht?: string;
  cardBadge?: 'popular' | 'fast';
};

function legacyBadgeToIds(cardBadge?: 'popular' | 'fast'): ServiceBadgeId[] {
  if (cardBadge === 'popular') {
    return ['popular'];
  }
  if (cardBadge === 'fast') {
    return ['sameDay'];
  }
  return [];
}

function enrichServiceItem(raw: RawServiceItem): ServiceItem {
  const meta = SERVICE_CATALOG_META[raw.slug];
  if (!meta) {
    throw new Error(`Missing SERVICE_CATALOG_META for slug: ${raw.slug}`);
  }
  const badges = meta.badges.length > 0 ? meta.badges : legacyBadgeToIds(raw.cardBadge);
  const short = LAUNCHER_SHORT_TITLES[raw.slug];
  return {
    ...raw,
    id: raw.slug,
    category: meta.category,
    titleEn: raw.title,
    titleTh: meta.titleTh,
    shortTitleEn: short?.en ?? raw.title,
    shortTitleTh: short?.th ?? meta.titleTh,
    descriptionEn: raw.shortDescription,
    descriptionTh: meta.descriptionTh,
    priceFrom: raw.cardPriceBaht,
    estimatedTime: raw.processingTime,
    badges,
    featured: meta.featured,
    active: meta.active,
  };
}

function buildLauncherServiceItem(seed: LauncherServiceSeed): ServiceItem {
  return {
    id: seed.slug,
    slug: seed.slug,
    category: seed.category,
    titleEn: seed.titleEn,
    titleTh: seed.titleTh,
    shortTitleEn: seed.shortTitleEn,
    shortTitleTh: seed.shortTitleTh,
    title: seed.titleEn,
    shortDescription: seed.descriptionEn,
    descriptionEn: seed.descriptionEn,
    descriptionTh: seed.descriptionTh,
    fullDescription: seed.descriptionEn,
    benefits: [seed.descriptionEn],
    steps: [
      'Contact SiamEZ for a free consultation',
      'Submit required documents',
      'We coordinate processing and keep you updated',
    ],
    requirements: seed.requirements,
    icon: seed.icon,
    priceFrom: seed.priceFrom,
    estimatedTime: seed.estimatedTime,
    badges: seed.badges,
    featured: seed.featured,
    active: seed.active,
  };
}

const rawServiceCatalog: RawServiceItem[] = [
  {
    slug: 'marriage-registration',
    icon: 'heart-outline',
    title: 'Marriage Registration',
    shortDescription: 'Complete support for Thai marriage registration and legal paperwork.',
    fullDescription:
      'Navigate Thai bureaucracy with confidence from document preparation to district office registration, so you can focus on what matters most.',
    benefits: ['Document checklist prepared upfront', 'Bilingual coordination support', 'Faster district office processing'],
    overviewHighlights: [
      {
        title: 'Document preparation',
        description:
          'Expert translation and certification of passports, affirmations, and supporting documents for Embassy, MFA, and Amphur submission.',
      },
      {
        title: 'Embassy and MFA liaison',
        description: 'We coordinate with your Embassy and the Thai Ministry of Foreign Affairs to secure attestations and MFA legalization.',
      },
      {
        title: 'Appointment and registration',
        description: 'We help schedule your Amphur appointment and accompany you for a smooth registration experience.',
      },
    ],
    requirements: [
      'Both partners must appear in person at the District Office (Amphur).',
      'Two witnesses are required (typically Thai nationals) with valid identification.',
      'Embassy-issued affirmation documents must be prepared and legalized before registration.',
      'Non-Thai documents must be translated into Thai before MFA submission.',
    ],
    requiredDocuments: [
      'Passport copies for both partners',
      'Embassy-issued Affirmation of Freedom to Marry',
      'Thai translations of foreign-language documents',
      'MFA legalization confirmation for required documents',
      'Divorce decree or death certificate (if previously married/widowed)',
    ],
    steps: [
      'Initial consultation and eligibility review',
      'Document preparation and translation',
      'Embassy and MFA legalization coordination',
      'District office appointment and registration support',
    ],
    pricingPackages: [
      {
        name: 'Basic assistance',
        price: 'THB 8,500 + fees',
        ctaLabel: 'Get started',
        features: [
          'Document checklist and preparation guide',
          'Translation referral and review',
          'Email support',
          'MFA submission support',
        ],
      },
      {
        name: 'Full service',
        price: 'THB 18,500 + fees',
        isPopular: true,
        ctaLabel: 'Start your application',
        features: [
          'Everything in Basic',
          'Full document preparation and translation coordination',
          'Embassy and MFA liaison',
          'Amphur appointment booking and accompaniment',
          'Dedicated case manager',
        ],
      },
      {
        name: 'Premium / VIP wedding',
        price: 'THB 45,000 + fees',
        ctaLabel: 'Inquire now',
        features: [
          'Everything in Full Service',
          'Priority processing and expedited appointments',
          'VIP Amphur experience',
          'Wedding day coordination (ceremony and legal)',
          'Certificate apostille support',
        ],
      },
    ],
    faqs: [
      {
        question: 'What is MFA legalization, and why do I need it for marriage registration?',
        answer:
          'MFA legalization verifies Embassy-issued and supporting documents at the Thai Ministry of Foreign Affairs so they can be accepted for official use in Thailand.',
      },
      {
        question: 'How long does MFA legalization and the full marriage process take?',
        answer:
          'MFA legalization usually takes 2-5 business days, while the full journey from preparation to Amphur registration often takes 2-4 weeks.',
      },
      {
        question: 'Can I handle the process myself, or should I use a service?',
        answer:
          'You can do it yourself, but the process is complex and time-consuming. Professional support helps reduce delays, document errors, and rejections.',
      },
      {
        question: 'Do both partners need to be present at the Amphur?',
        answer: 'Yes. Thai law requires both parties to appear in person with the required documents and witnesses.',
      },
    ],
    processingTime: 'MFA about 2-5 business days; full journey often 2-4 weeks (expedited options available).',
    rating: '4.9 / 5.0 based on 150+ reviews',
    consultationNote: 'Free initial 15-minute consultation available.',
    disclaimer:
      'SiamEZ offers professional assistance and consultancy services as an independent company and is not connected to or endorsed by the Thai government.',
    cardPriceBaht: '8,500',
    cardBadge: 'popular',
  },
  {
    slug: 'translation-services',
    icon: 'document-text-outline',
    title: 'Translation Services',
    shortDescription: 'Certified translations for official documents, legal paperwork, and government submissions with accuracy and speed.',
    fullDescription:
      'Whether you need documents translated for visa applications, legal proceedings, business contracts, or personal matters, SiamEZ provides certified translation services recognized by Thai government agencies. Our team of professional translators ensures accuracy, proper formatting, and timely delivery for all your translation needs.',
    benefits: ['Certified translations accepted by Thai government agencies', 'Fast turnaround with express service for urgent cases'],
    overviewHighlights: [
      {
        title: 'Certified translations',
        description: 'All translations are certified and accepted by Thai government agencies.',
      },
      {
        title: 'Fast turnaround',
        description: 'Express service is available for urgent document translations.',
      },
    ],
    steps: ['Share your document and requirements', 'Translation and certification by our team', 'Receive your completed certified translation for submission'],
    requirements: ['Documents must be legible and complete', 'Provide source language and target language requirements', 'Tell us your expected submission deadline for standard or express processing'],
    requiredDocuments: ['Source document(s) to be translated', 'Any supporting pages required for official submission', 'Preferred spelling for names and key terms (if applicable)'],
    pricingPackages: [
      {
        name: 'Standard translation service',
        price: 'Quote-based',
        ctaLabel: 'Request custom quote',
        features: ['Certified translation for official use', 'Pricing based on language pair and document complexity', 'Standard turnaround: 2 - 5 business days'],
      },
    ],
    processingTime: '2 - 5 business days',
    rating: '4.9 / 5.0 based on 150+ reviews',
    consultationNote: 'Free initial 15-minute call with our experts.',
    cardBadge: 'fast',
  },
  {
    slug: 'driver-license',
    icon: 'car-outline',
    title: "Driver's License",
    shortDescription:
      'Fast-track appointments, group packages, and exam preparation handled by our bilingual team.',
    fullDescription:
      'Whether you are converting a foreign license, renewing, applying new for car or motorcycle, or need an International Driving Permit (IDP), SiamEZ coordinates schools, documents, and DLT appointments. We stay current with 2026 rules on health certificates, proof of address, and theory exam content so you avoid surprises at the office.',
    benefits: [
      'Coordinators on the ground in Bangkok',
      'English + Thai support via WhatsApp',
      'Updated for 2026 color-blind, reaction, and health checks',
      'Fixed package lines with optional add-ons only when needed',
    ],
    overviewHighlights: [
      {
        title: 'DLT-aligned process',
        description: 'We follow Department of Land Transport (DLT) requirements and office-specific cut-off times.',
      },
      {
        title: 'English + Thai support',
        description: 'Coordinators in Bangkok with WhatsApp updates so you always know the next step.',
      },
      {
        title: 'FastTrack & groups',
        description: 'Optional expedited booking plus coordinated slots for families and corporate groups.',
      },
      {
        title: '2026 health & vision checks',
        description: 'Guidance on medical certificates and color-blind / reaction tests used at Thai DLT offices.',
      },
      {
        title: 'Transparent packages',
        description: 'Clear base prices and add-ons with no hidden extra forms after you book.',
      },
      {
        title: 'Recognized school partners',
        description: 'We work with DLT-recognized driving schools used to foreign applicants.',
      },
      {
        title: 'Trusted by expats & digital nomads',
        description: 'We focus on Bangkok offices and keep communication in one thread from first question to licensed.',
      },
    ],
    steps: [
      'Choose your license service (conversion, renewal, new application, or IDP).',
      'Coordinator confirms checklist, package total, and available appointment windows.',
      'Complete required tests/classes and attend your DLT visit with guided support.',
    ],
    requirements: [
      'Allow at least three business days before your preferred date.',
      'Weekends are usually unavailable for DLT processing.',
      'If processing car and motorcycle together, expect a longer appointment block.',
      'Checklist can include health certificate, proof of address, and theory exam requirements under 2026 rules.',
    ],
    requiredDocuments: [
      'Passport and visa/entry documents',
      'Proof of address in Thailand',
      'Medical certificate (as required by DLT)',
      'Current foreign or Thai license (for conversion/renewal cases)',
      'Any supporting forms requested for your selected package/add-ons',
    ],
    pricingPackages: [
      {
        name: 'Conversion (foreign license)',
        price: 'Bike THB 4,500 | Car THB 6,000',
        ctaLabel: 'Book this package',
        features: ['DLT coordination and checklist support', 'Appointment planning', 'Guidance for required tests and documents'],
      },
      {
        name: 'Renewal',
        price: 'Bike THB 3,500 | Car THB 4,500',
        ctaLabel: 'Book this package',
        features: ['Renewal requirement review', 'Scheduling support', 'Document verification before office visit'],
      },
      {
        name: 'Apply new',
        price: 'Bike THB 3,500 | Car THB 5,000 | Both THB 7,500',
        isPopular: true,
        ctaLabel: 'Start your booking',
        features: ['New application checklist', 'School/mandatory session coordination', 'DLT visit support'],
      },
      {
        name: 'International Driving Permit (IDP)',
        price: 'THB 3,500',
        ctaLabel: 'Request this service',
        features: ['IDP eligibility and document guidance', 'Submission coordination', 'Status updates from your coordinator'],
      },
      {
        name: 'Optional add-ons',
        price: 'As selected',
        ctaLabel: 'Request custom quote',
        features: ['FastTrack booking: +THB 1,500', 'Translation letter: +THB 2,500', 'Address certificate assistance: +THB 2,500'],
      },
    ],
    processingTime: 'Varies by service (typically 1-3 visits).',
    rating: '4.9 / 5.0 based on 150+ reviews',
    consultationNote: 'Free initial 15-minute call. Payment supported via KBank transfer or PromptPay after coordinator confirmation.',
    disclaimer:
      'SiamEZ offers professional assistance as an independent company and is not connected to or endorsed by the Thai government or the DLT.',
    cardPriceBaht: '3,500',
    cardBadge: 'popular',
  },
  {
    slug: 'visa-services',
    icon: 'airplane-outline',
    title: 'Visa Services',
    shortDescription: 'Comprehensive visa assistance including applications, extensions, and conversions for all visa types in Thailand.',
    fullDescription:
      "Thailand's visa system can be complex and ever-changing. SiamEZ provides expert guidance and assistance for all types of visas including tourist visas, business visas, retirement visas, education visas, and family visas. We help you understand requirements, prepare documents, and navigate the immigration process smoothly.",
    benefits: ['Up-to-date guidance on Thai immigration laws and regulations', 'Timely processing support to help keep applications on schedule'],
    overviewHighlights: [
      {
        title: 'Expert Knowledge',
        description: 'Up-to-date knowledge of Thai immigration laws and regulations.',
      },
      {
        title: 'Timely Processing',
        description: 'Ensure your visa applications are submitted on time.',
      },
    ],
    steps: ['Consultation and visa type assessment', 'Document preparation and application support', 'Submission, follow-up, and status guidance'],
    requirements: [
      'Visa requirements vary by visa category and applicant profile.',
      'Applicants should provide complete and accurate personal and travel details.',
      'Timelines and required documents depend on the selected visa type.',
    ],
    requiredDocuments: [
      'Passport and relevant immigration history documents',
      'Supporting financial or sponsor documents (as required)',
      'Additional category-specific forms for the selected visa type',
    ],
    pricingPackages: [
      {
        name: 'Visa services package',
        price: 'Quote-based',
        ctaLabel: 'Request custom quote',
        features: ['Support for applications, extensions, and conversions', 'Document review and preparation guidance', 'Process follow-up assistance'],
      },
    ],
    processingTime: '1 - 4 Weeks (varies by visa type)',
    rating: '4.9 / 5.0 based on 150+ reviews',
    consultationNote: 'Free initial 15-minute call with our visa experts.',
    cardBadge: 'fast',
  },
  {
    slug: 'police-clearance',
    icon: 'shield-checkmark-outline',
    title: 'Police Clearance',
    shortDescription: 'Professional assistance obtaining police clearance certificates and background checks required for visas and work permits.',
    fullDescription:
      'Police clearance certificates are often required for visa applications, work permits, and various official purposes in Thailand. SiamEZ assists you in obtaining these certificates efficiently, handling the application process at the Royal Thai Police Headquarters and ensuring all requirements are met.',
    benefits: ['Official certification from Royal Thai Police Headquarters', 'Complete support from application to certificate collection'],
    overviewHighlights: [
      {
        title: 'Official Certification',
        description: 'Certificates are issued by Royal Thai Police Headquarters.',
      },
      {
        title: 'Complete Support',
        description: 'Full assistance from application to certificate collection.',
      },
    ],
    steps: ['Initial consultation and requirement check', 'Application preparation and submission support', 'Certificate collection and handover'],
    requirements: [
      'Police clearance requirements vary by destination country and purpose.',
      'Applicants must provide complete and accurate identity details.',
      'Processing timelines can vary based on official verification steps.',
    ],
    requiredDocuments: [
      'Passport copy and identification details',
      'Any supporting visa/work permit request documents',
      'Additional forms requested during police certificate processing',
    ],
    pricingPackages: [
      {
        name: 'Police clearance service',
        price: 'Quote-based',
        ctaLabel: 'Request custom quote',
        features: ['Application assistance', 'Royal Thai Police process coordination', 'Certificate collection support'],
      },
    ],
    processingTime: '2 - 4 Weeks',
    rating: '4.9 / 5.0 based on 150+ reviews',
    consultationNote: 'Free initial 15-minute call with our experts.',
  },
  {
    slug: 'vehicle-registration',
    icon: 'bicycle-outline',
    title: 'Vehicle Registration',
    shortDescription: 'Professional car and motorcycle registration in Bangkok with one-day processing for qualifying BKK-plated vehicles.',
    fullDescription:
      'SiamEZ provides professional vehicle registration assistance across Thailand. Whether you need to transfer ownership, renew your tax and insurance, change plates, or update your registration book, our team handles the paperwork and DLT process so you can focus on what matters.',
    benefits: [
      'Bangkok one-day processing for qualifying BKK-plated vehicles',
      'DLT paperwork, submissions, and coordination handled end-to-end',
      'Online document inspection before your visit',
    ],
    overviewHighlights: [
      {
        title: 'Bangkok one-day processing',
        description: 'For BKK plates, we can often complete registration in one working day when requirements are met.',
      },
      {
        title: 'DLT paperwork handled',
        description: 'We manage forms, submissions, and coordination with the Department of Land Transport on your behalf.',
      },
      {
        title: 'Online document inspection',
        description: 'Submit your documents for review before you visit so we can confirm everything is in order.',
      },
    ],
    steps: ['Share your vehicle type and registration requirement', 'Team reviews documents and confirms Bangkok/province timeline', 'DLT processing is completed and status is updated to you'],
    requirements: [
      'Car requirements: original condition, no modifications, no black smoke.',
      'Motorcycle requirements: original condition, no loud exhaust.',
      'Vehicles from other provinces may require additional processing time.',
      'DLT government fees are separate from service fees.',
    ],
    requiredDocuments: [
      'Vehicle registration book and owner identification documents',
      'Supporting transfer/renewal/change paperwork depending on request',
      'Additional evidence for special cases (for example engine change invoice)',
    ],
    pricingPackages: [
      {
        name: 'Car registration service fees (Bangkok process)',
        price: 'BKK plate THB 3,500',
        ctaLabel: 'Book this service',
        features: ['Other province plate: +THB 1,500', 'Swap plate: THB 1,500', 'Not including DLT fees'],
      },
      {
        name: 'Motorcycle registration service fees (Bangkok process)',
        price: 'BKK plate THB 2,000',
        ctaLabel: 'Book this service',
        features: [
          'Different province: +THB 1,000',
          'Renew tax/insurance under 5 years: THB 700',
          'Renew tax/insurance over 5 years: THB 1,200',
          'Not including DLT fees',
        ],
      },
      {
        name: 'Additional services',
        price: 'As required',
        ctaLabel: 'Request custom quote',
        features: [
          'Change color: THB 1,000',
          'Change engine: THB 1,000 (invoice required)',
          'Lost book (green/blue): THB 1,500',
          'Exhaust over 95 dB: THB 1,500 - 2,500',
          'Missing documents: staff inspection required',
        ],
      },
    ],
    processingTime: 'Bangkok (BKK plates): often 1 business day; other provinces: timeline on inquiry',
    rating: '4.9 / 5.0 based on 150+ reviews',
    consultationNote: 'Free initial 15-minute call with our experts.',
    disclaimer:
      'SiamEZ offers professional assistance and consultancy services as an independent company and is not connected to or endorsed by the Thai government.',
    cardPriceBaht: '2,000',
  },
  {
    slug: 'construction-handyman',
    icon: 'construct-outline',
    title: 'Construction & Handyman',
    shortDescription:
      'Professional home repairs, renovations, and construction services for residential and commercial properties in Thailand.',
    fullDescription:
      'From minor repairs to major renovations, SiamEZ connects you with skilled, licensed contractors and handymen. We handle everything from finding the right professionals to project management, ensuring quality workmanship and timely completion. Our network includes electricians, plumbers, carpenters, painters, and general contractors.',
    benefits: ['Licensed and insured professionals', 'Quality workmanship with project follow-up'],
    overviewHighlights: [
      {
        title: 'Licensed Professionals',
        description: 'All contractors are licensed and insured for your peace of mind.',
      },
      {
        title: 'Quality Guaranteed',
        description: 'We ensure quality workmanship and follow-up on all projects.',
      },
    ],
    steps: ['Share your repair or renovation requirements', 'Get matched with qualified professionals and project scope', 'Start work with coordinated updates and quality follow-up'],
    requirements: [
      'Project scope, location, and timeline should be shared during consultation.',
      'Final timelines depend on project size and contractor availability.',
      'Any building or property permissions should be prepared when required.',
    ],
    requiredDocuments: [
      'Property/location details for the requested work',
      'Photos or measurements of the repair/renovation area (if available)',
      'Any relevant building management or owner approvals',
    ],
    pricingPackages: [
      {
        name: 'Construction & handyman service',
        price: 'Quote-based',
        ctaLabel: 'Request custom quote',
        features: ['Access to licensed contractors and handymen', 'Project coordination support', 'Quality follow-up after work completion'],
      },
    ],
    processingTime: 'Varies by Project',
    rating: '4.9 / 5.0 based on 150+ reviews',
    consultationNote: 'Free initial 15-minute call with our experts.',
  },
  {
    slug: 'real-estate-services',
    icon: 'business-outline',
    title: 'Real Estate Services',
    shortDescription:
      'Your property, our priority — buy, sell, rent, or invest with a trusted real estate partner in Thailand.',
    fullDescription:
      'SiamEZ Real Estate Services makes property simple, safe, and stress-free. Whether you want to buy, sell, rent, or invest, our bilingual Thai & English speaking team guides you from first viewing through negotiation and transfer. We cover Bangkok and properties nationwide, with transparent service and local know-how so you can find your next dream property with confidence.',
    benefits: [
      'Bilingual Thai & English coordinators from viewing to transfer',
      'Nationwide coverage with transparent, trusted support',
    ],
    overviewHighlights: [
      {
        title: 'Property Sales',
        description: 'Find the perfect property for you — homes, condos, and more matched to your goals and budget.',
      },
      {
        title: 'Property Rentals',
        description: 'Wide selection of homes and condos for rent, with viewing support and lease guidance.',
      },
      {
        title: 'Investment Advice',
        description: 'Smart guidance for high-return opportunities across Bangkok and Thailand.',
      },
      {
        title: 'Full Support',
        description: 'From viewing to transfer, we handle the process so you avoid stress and costly missteps.',
      },
      {
        title: 'Nationwide Coverage',
        description: 'Properties in Bangkok and all over Thailand — local reach with one trusted partner.',
      },
      {
        title: 'Trusted & Reliable',
        description: 'Professional, transparent service from a team that puts your satisfaction first.',
      },
    ],
    steps: [
      'Share your property goals — buy, sell, rent, or invest — plus budget, location preferences, and timeline',
      'We match suitable listings or qualified buyers/tenants, then arrange viewings and market feedback',
      'We negotiate on your behalf and coordinate contracts, deposits, and transfer preparation',
      'From final checks to key handover or transfer day, we stay with you until the deal is done',
    ],
    requirements: [
      'Tell us whether you want to buy, sell, rent, or invest — and your preferred timeline.',
      'Share budget range, preferred areas (Bangkok or other provinces), and property type.',
      'For sellers/landlords: property details, photos, ownership or lease documents, and target price.',
      'Valid contact details (phone / LINE @siamez / WhatsApp) for viewings and offers.',
      'Be ready for property viewings or document checks when needed.',
    ],
    requiredDocuments: [
      'Passport / ID and contact details',
      'Budget and preferred areas / property type',
      'For buyers/investors: proof of funds when requested',
      'For sellers/landlords: title deed (Chanote) or ownership documents, floor plans, and photos',
      'Any existing listing agreements or agency paperwork',
    ],
    pricingPackages: [
      {
        name: 'Real estate services',
        price: 'Quote-based',
        ctaLabel: 'Request custom quote',
        features: [
          'Buy, sell, rent, or invest support',
          'Shortlisting, viewings, and negotiation',
          'Paperwork and transfer coordination',
        ],
      },
    ],
    processingTime: 'Quote within 24 hours',
    rating: '4.9 / 5.0 based on 150+ reviews',
    consultationNote: 'Free initial 15-minute call with our experts.',
  },
  {
    slug: 'private-driver-service',
    icon: 'person-circle-outline',
    title: 'Private Driver Service',
    shortDescription: 'Professional private drivers for daily use, business trips, or special occasions with flexible packages.',
    fullDescription:
      'Need a reliable driver for daily commutes, business meetings, or special events? SiamEZ offers private driver services with flexible packages. Our professional drivers are experienced, punctual, and familiar with Bangkok and surrounding areas. Choose from hourly, daily, or monthly packages.',
    benefits: ['Licensed, experienced, and background-checked drivers', 'Flexible hourly, daily, or monthly packages'],
    overviewHighlights: [
      {
        title: 'Professional Drivers',
        description: 'All drivers are licensed, experienced, and background-checked.',
      },
      {
        title: 'Flexible Packages',
        description: 'Hourly, daily, or monthly packages to suit your needs.',
      },
    ],
    steps: ['Share your schedule and transport requirements', 'Select the package and service duration', 'Driver assignment and trip coordination'],
    requirements: [
      'Booking details should include pickup points, schedule, and service duration.',
      'Package selection depends on your travel frequency and use case.',
      'Availability may vary based on date, location, and demand.',
    ],
    pricingPackages: [
      {
        name: 'Private driver service',
        price: 'Quote-based',
        ctaLabel: 'Request custom quote',
        features: ['Daily use, business trip, and event support', 'Flexible package options', 'Professional and punctual drivers'],
      },
    ],
    processingTime: '1 - 3 Business Days',
    rating: '4.9 / 5.0 based on 150+ reviews',
    consultationNote: 'Free initial 15-minute call with our experts.',
  },
  {
    slug: 'transportation-services',
    icon: 'bus-outline',
    title: 'Transportation Services',
    shortDescription: 'Reliable airport transfers, city tours, and inter-city transportation with comfortable, well-maintained vehicles.',
    fullDescription:
      'SiamEZ provides professional transportation services throughout Thailand. From airport pickups to city tours and inter-city travel, we offer comfortable vehicles with experienced drivers. Our fleet includes sedans, SUVs, vans, and buses to accommodate any group size.',
    benefits: ['Safe, well-maintained vehicles with licensed experienced drivers', 'Punctual pickups and drop-offs'],
    overviewHighlights: [
      {
        title: 'Safe & Reliable',
        description: 'All vehicles are well-maintained and drivers are licensed and experienced.',
      },
      {
        title: 'Punctual Service',
        description: 'On-time pickups and drop-offs guaranteed.',
      },
    ],
    steps: ['Share route, date, and passenger details', 'Receive recommended vehicle and booking confirmation', 'Pickup and transportation service completion'],
    requirements: [
      'Provide pickup and drop-off locations with preferred timing.',
      'Select vehicle size based on passenger count and luggage.',
      'Advance booking is recommended for peak periods and larger groups.',
    ],
    pricingPackages: [
      {
        name: 'Transportation service',
        price: 'Quote-based',
        ctaLabel: 'Request custom quote',
        features: ['Airport transfers, city tours, and inter-city travel', 'Sedans, SUVs, vans, and buses available', 'Flexible booking support'],
      },
    ],
    processingTime: 'Same Day - Advance Booking',
    rating: '4.9 / 5.0 based on 150+ reviews',
    consultationNote: 'Free initial 15-minute call with our experts.',
  },
  {
    slug: 'event-planning-venue-services',
    icon: 'sparkles-outline',
    title: 'Bespoke Event Planning & Exclusive Venue Hire',
    shortDescription:
      "Elevate your celebrations at Bangkok's premier speakeasy with curated event experiences.",
    fullDescription:
      'From corporate gatherings to private celebrations and exclusive VIP experiences, SiamEZ and The Red Door Bkk combine professional coordination with an intimate venue in the heart of Bangkok. Tell us your vision and we handle the details so you can enjoy the moment.',
    benefits: [
      'Corporate events with full support',
      'Private celebrations with end-to-end coordination',
      'VIP table bookings with premium service and ambiance',
    ],
    overviewHighlights: [
      {
        title: 'Corporate events',
        description: 'Product launches, team offsites, and client entertaining in a distinguished setting with full event support.',
      },
      {
        title: 'Private celebrations',
        description: 'Birthdays, anniversaries, and intimate gatherings with complete coordination.',
      },
      {
        title: 'VIP table bookings',
        description: 'Reserve exclusive space for a premium night out experience.',
      },
    ],
    steps: ['Share your event vision, guest count, and preferred dates', 'Receive a tailored proposal for planning and venue setup', 'Confirm booking and execute event with SiamEZ coordination'],
    requirements: [
      'Event concept, expected attendance, and date options are needed for planning.',
      'Complex events may require longer planning and response times.',
      'Venue setup and service details are finalized during consultation.',
    ],
    pricingPackages: [
      {
        name: 'Event planning and venue hire',
        price: 'Quote-based',
        ctaLabel: 'Request custom quote',
        features: ['SiamEZ planning and coordination', 'Exclusive venue options with The Red Door Bkk', 'Tailored event experiences for corporate and private occasions'],
      },
    ],
    processingTime: 'We typically reply within 2-5 business days (complex events may take longer)',
    rating: '4.9 / 5.0 based on 150+ reviews',
    consultationNote: 'Free initial 15-minute call with our experts.',
  },
  {
    slug: 'teacher-support',
    icon: 'school-outline',
    title: 'Teacher Support',
    shortDescription:
      'Document checks, degree legalization, and permit, visa, and work permit paperwork for foreign teachers and the schools hiring them.',
    fullDescription:
      'SiamEZ helps foreign teachers who want to work in Thailand, and the schools hiring them. We check the documents you have, tell you what is missing, and help prepare the paperwork. We work with genuine documents only.',
    benefits: [
      'Document check before you spend money on courses or paperwork',
      'Degree legalization, teaching permit, visa, and work permit support',
      'Help for both foreign teachers and the schools hiring them',
    ],
    overviewHighlights: [
      {
        title: 'Document Check',
        description: 'We review your documents and tell you what is missing.',
      },
      {
        title: 'Degree Legalization',
        description: 'Translation and legalization support for your genuine degree.',
      },
      {
        title: 'Teaching Permit & License',
        description: 'Paperwork support, working with your school.',
      },
      {
        title: 'Visa & Work Permit',
        description: 'Paperwork preparation and school coordination.',
      },
      {
        title: 'TEFL Courses',
        description: 'Enrollment in a course that you complete yourself.',
      },
      {
        title: 'TOEIC & IELTS',
        description: 'Preparation and booking for the official exam, which you take yourself.',
      },
      {
        title: 'Job Placement',
        description: 'Connecting qualified teachers with schools.',
      },
      {
        title: 'For schools',
        description:
          'Hiring a foreign teacher? We can help you find qualified teachers and prepare the paperwork your school needs to submit.',
      },
    ],
    steps: [
      'Message us — tell us about your situation on LINE, by phone or email, or book online',
      'Document check — we review the documents you have and tell you what is missing',
      'Receive your plan and full quote — next steps, our service fee, and any outside costs before you decide',
      'We help with the paperwork — prepare your documents and coordinate with your school',
    ],
    requirements: [
      'All documents must be genuine. We cannot help with altered or false documents.',
      'Requirements depend on your situation. We confirm your list after the document check.',
      'Teaching permit requests are submitted by the school, so you need a school that is willing to do this.',
      'You complete courses and take official exams yourself.',
    ],
    requiredDocuments: [
      'Passport',
      'Degree certificate and transcript, if you have them',
      'Current visa or entry stamp, if you are in Thailand',
      'TEFL, TOEIC or IELTS certificates, if you already have them',
      'Job offer or contract, if you have one',
      'For the school: school name and contact person',
      'For the school: position, subject and planned start date',
    ],
    pricingPackages: [
      {
        name: 'Teacher Support',
        price: 'Quote-based',
        ctaLabel: 'Request custom quote',
        features: [
          'SiamEZ service fee shown separately from outside costs',
          'Government, translation, course, or exam fees listed on the quote',
          'Plan confirmed after the document review',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can SiamEZ provide a degree or certificate?',
        answer:
          'No. We only work with genuine documents. We can help you enroll in a course or prepare for an official exam.',
      },
      {
        question: 'Do you guarantee approval?',
        answer: 'No. The relevant authority makes the decision.',
      },
      {
        question: 'Who applies for a temporary teaching permit?',
        answer: 'The school submits the request. We help prepare the paperwork.',
      },
      {
        question: "What if I don't have a degree?",
        answer:
          'Your options may be more limited. Contact us before you spend money on courses or documents.',
      },
    ],
    processingTime: 'Confirmed after document review',
    consultationNote: 'Ask about your documents, permits or hiring a teacher before you book.',
    disclaimer:
      'SiamEZ offers professional assistance and consultancy services as an independent company. We are not connected to or endorsed by the Thai government.',
  },
];

function mergeSeedWithFull(full: ServiceItem, seed: LauncherServiceSeed): ServiceItem {
  return {
    ...full,
    category: seed.category,
    titleEn: seed.titleEn,
    titleTh: seed.titleTh,
    shortTitleEn: seed.shortTitleEn,
    shortTitleTh: seed.shortTitleTh,
    title: seed.titleEn,
    descriptionEn: seed.descriptionEn,
    descriptionTh: seed.descriptionTh,
    shortDescription: seed.descriptionEn,
    priceFrom: seed.priceFrom ?? full.priceFrom,
    estimatedTime: seed.estimatedTime ?? full.estimatedTime,
    badges: seed.badges,
    featured: seed.featured,
    active: seed.active,
    requirements: seed.requirements ?? full.requirements,
  };
}

const fullServiceCatalog = rawServiceCatalog.map(enrichServiceItem);
const fullBySlug = new Map(fullServiceCatalog.map((item) => [item.slug, item]));

/** Web-aligned catalog — only active launcher seeds, merged with full detail pages when available */
export const serviceCatalog: ServiceItem[] = LAUNCHER_SERVICE_SEEDS.filter((seed) => seed.active)
  .sort((a, b) => a.sortOrder - b.sortOrder)
  .map((seed) => {
    const full = fullBySlug.get(seed.slug);
    return full ? mergeSeedWithFull(full, seed) : buildLauncherServiceItem(seed);
  });

export function getActiveServices(): ServiceItem[] {
  return serviceCatalog.filter((item) => item.active);
}

export function getFeaturedServices(): ServiceItem[] {
  return getActiveServices().filter((item) => item.featured);
}

export function getServicesByCategory(categoryId: ServiceCategoryId): ServiceItem[] {
  return getActiveServices().filter((item) => item.category === categoryId);
}

