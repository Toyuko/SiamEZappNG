import { describe, expect, it } from 'vitest';

import { getBookingFieldsForSlug } from '../../features/bookings/booking-fields';
import { fuzzySearchServices, resolveVoiceIntent } from '../../features/services/service-search';
import { getServicesByCategory } from '../../features/services/services.data';

describe('fuzzySearchServices', () => {
  it('returns all services for empty query', () => {
    expect(fuzzySearchServices('')).toHaveLength(14);
  });

  it('matches title with typos', () => {
    const results = fuzzySearchServices('marige');
    expect(results.some((item) => item.slug === 'marriage-registration')).toBe(true);
  });

  it('matches category', () => {
    const results = fuzzySearchServices('driving');
    expect(results.some((item) => item.category === 'driving-vehicle')).toBe(true);
  });

  it('matches keyword aliases', () => {
    const results = fuzzySearchServices('airport transfer');
    expect(results.some((item) => item.slug === 'transportation-services')).toBe(true);
  });

  it('matches real estate aliases', () => {
    const results = fuzzySearchServices('อสังหาริมทรัพย์');
    expect(results.some((item) => item.slug === 'real-estate-services')).toBe(true);
  });
});

describe('teacher-support', () => {
  it.each(['tefl', 'teacher', 'ครูต่างชาติ'])('is found by "%s"', (query) => {
    expect(fuzzySearchServices(query)[0]?.slug).toBe('teacher-support');
  });

  it('is an active immigration & legal service with a detail page and no invented rating', () => {
    const service = getServicesByCategory('immigration-legal').find((item) => item.slug === 'teacher-support');
    expect(service?.pricingPackages?.length).toBeGreaterThan(0);
    expect(service?.rating).toBeUndefined();
    expect(service?.priceFrom).toBeUndefined();
  });

  it('asks who is booking and what they need', () => {
    expect(getBookingFieldsForSlug('teacher-support').map((field) => field.id)).toEqual(['applicantType', 'helpNeeded']);
  });
});

describe('resolveVoiceIntent', () => {
  it('routes directly for a clear service phrase', () => {
    const intent = resolveVoiceIntent("driver's license");
    expect(intent.type).toBe('direct');
    if (intent.type === 'direct') {
      expect(intent.service.slug).toBe('driver-license');
    }
  });

  it('routes directly for vehicle registration', () => {
    const intent = resolveVoiceIntent('vehicle registration');
    expect(intent.type).toBe('direct');
    if (intent.type === 'direct') {
      expect(intent.service.slug).toBe('vehicle-registration');
    }
  });

  it('falls back to ambiguous results for broad queries', () => {
    const intent = resolveVoiceIntent('help with documents');
    expect(intent.type).toBe('ambiguous');
    if (intent.type === 'ambiguous') {
      expect(intent.results.length).toBeGreaterThan(0);
    }
  });
});
