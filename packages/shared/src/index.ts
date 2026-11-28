export type Locale = 'en' | 'fr' | 'nl' | 'de' | 'ar' | 'ary';
export type Currency = 'EUR' | 'MAD' | 'USD' | 'GBP';
export const LOCALES: Locale[] = ['en', 'fr', 'nl', 'de', 'ar', 'ary'];
export const RTL_LOCALES: Locale[] = ['ar', 'ary'];

export * from './schemas/property.js';
export * from './schemas/lead.js';
export * from './schemas/auth.js';
export * from './schemas/admin.js';
export * from './schemas/project.js';
export * from './schemas/viewing.js';
export * from './schemas/reservation.js';
