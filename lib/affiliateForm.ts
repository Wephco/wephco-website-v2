// Options for the partner application form on /affiliates. Shared by the form
// and the server action so both validate against the same lists.

export const AFFILIATE_CATEGORIES = [
  {
    value: 'agent',
    label: 'Registered Real Estate Agent',
    description: 'Agents bring property business and help facilitate transactions.',
  },
  {
    value: 'affiliate',
    label: 'Affiliate Partner',
    description: 'Affiliates bring market reach, relationships and business opportunities.',
  },
  {
    value: 'referral',
    label: 'Referral Partner',
    description:
      'Referral Partners bring qualified introductions and connect WEPHCO to potential clients or institutions.',
  },
] as const;

export type AffiliateCategory = (typeof AFFILIATE_CATEGORIES)[number]['value'];

export const AFFILIATE_EXPERIENCE_OPTIONS = [
  'Less than 1 year',
  '1–3 years',
  '4–7 years',
  '8–10 years',
  'More than 10 years',
] as const;

export const AFFILIATE_NETWORK_SIZE_OPTIONS = [
  '1–5 active prospects',
  '6–20 active prospects',
  '21–50 active prospects',
  'More than 50',
  'Building my network',
] as const;

export const AFFILIATE_SERVICES = [
  'Property Brokerage',
  'International Property Acquisition',
  'Property Management',
  'Private Real Estate Advisory',
  'Investment Intelligence',
  'Developer & Institutional Partnerships',
  'WEPHCO Signature',
  'WIMOA Magazine',
] as const;

export const AFFILIATE_HEARD_ABOUT_OPTIONS = [
  'Website',
  'Social media',
  'WhatsApp',
  'Referral from a friend or colleague',
  'Event',
  'Search engine',
  'Other',
] as const;

export const AFFILIATE_STEPS = [
  'Category',
  'Personal',
  'Profile',
  'Markets',
  'Motivation',
  'Consent',
] as const;

export interface IAffiliateApplication {
  category: AffiliateCategory;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  company?: string;
  position: string;
  experience: string;
  // Agents only
  licenseDetails?: string;
  operatingAreas?: string;
  propertyCategories?: string;
  clientNetworkSize?: string;
  // Markets and services
  primaryMarket?: string;
  services: string[];
  // Motivation
  motivation: string;
  profileUrl?: string;
  heardAbout?: string;
  // Consent
  consentProcessing: boolean;
  consentAccuracy: boolean;
}
