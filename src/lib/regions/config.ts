export type WorldRegionGroup =
  | 'South Asia'
  | 'Southeast Asia'
  | 'East Asia'
  | 'Middle East'
  | 'Europe'
  | 'North America'
  | 'South America'
  | 'Africa'
  | 'Oceania';

export type DistanceUnit = 'km' | 'mi';

export interface CityAnchor {
  name: string;
  adminArea: string;
  lat: number;
  lng: number;
}

export interface CountryRegionConfig {
  code: string;
  slug: string;
  name: string;
  flag: string;
  regionGroup: WorldRegionGroup;
  adminHierarchyLabel: string; // e.g., "Province → District → City"
  defaultDistanceUnit: DistanceUnit;
  timeZone: string;
  supportedLanguages: Array<'en' | 'ne'>;
  defaultCenter: { lat: number; lng: number };
  cities: CityAnchor[];
  isEnabled: boolean;
}

export const WORLD_REGION_GROUPS: WorldRegionGroup[] = [
  'South Asia',
  'Southeast Asia',
  'East Asia',
  'Middle East',
  'Europe',
  'North America',
  'South America',
  'Africa',
  'Oceania',
];

export const GLOBAL_COUNTRIES: CountryRegionConfig[] = [
  {
    code: 'NP',
    slug: 'nepal',
    name: 'Nepal',
    flag: '🇳🇵',
    regionGroup: 'South Asia',
    adminHierarchyLabel: 'Province → District → Municipality/City',
    defaultDistanceUnit: 'km',
    timeZone: 'Asia/Kathmandu',
    supportedLanguages: ['en', 'ne'],
    defaultCenter: { lat: 27.7172, lng: 85.324 },
    cities: [
      { name: 'Kathmandu', adminArea: 'Bagmati Province', lat: 27.7172, lng: 85.324 },
      { name: 'Lalitpur', adminArea: 'Bagmati Province', lat: 27.6588, lng: 85.3247 },
      { name: 'Pokhara', adminArea: 'Gandaki Province', lat: 28.2096, lng: 83.9856 },
      { name: 'Biratnagar', adminArea: 'Koshi Province', lat: 26.4525, lng: 87.2718 },
      { name: 'Chitwan', adminArea: 'Bagmati Province', lat: 27.5291, lng: 84.3542 },
    ],
    isEnabled: true,
  },
  {
    code: 'IN',
    slug: 'india',
    name: 'India',
    flag: '🇮🇳',
    regionGroup: 'South Asia',
    adminHierarchyLabel: 'State/UT → District → City',
    defaultDistanceUnit: 'km',
    timeZone: 'Asia/Kolkata',
    supportedLanguages: ['en'],
    defaultCenter: { lat: 12.9716, lng: 77.5946 },
    cities: [
      { name: 'Bengaluru', adminArea: 'Karnataka', lat: 12.9716, lng: 77.5946 },
      { name: 'Mumbai', adminArea: 'Maharashtra', lat: 19.076, lng: 72.8777 },
      { name: 'New Delhi', adminArea: 'Delhi NCT', lat: 28.6139, lng: 77.209 },
      { name: 'Pune', adminArea: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
    ],
    isEnabled: true,
  },
  {
    code: 'SG',
    slug: 'singapore',
    name: 'Singapore',
    flag: '🇸🇬',
    regionGroup: 'Southeast Asia',
    adminHierarchyLabel: 'Region → Planning Area',
    defaultDistanceUnit: 'km',
    timeZone: 'Asia/Singapore',
    supportedLanguages: ['en'],
    defaultCenter: { lat: 1.3521, lng: 103.8198 },
    cities: [{ name: 'Singapore', adminArea: 'Central Region', lat: 1.3521, lng: 103.8198 }],
    isEnabled: true,
  },
  {
    code: 'JP',
    slug: 'japan',
    name: 'Japan',
    flag: '🇯🇵',
    regionGroup: 'East Asia',
    adminHierarchyLabel: 'Prefecture → City/Ward',
    defaultDistanceUnit: 'km',
    timeZone: 'Asia/Tokyo',
    supportedLanguages: ['en'],
    defaultCenter: { lat: 35.6762, lng: 139.6503 },
    cities: [
      { name: 'Tokyo', adminArea: 'Tokyo Metropolis', lat: 35.6762, lng: 139.6503 },
      { name: 'Osaka', adminArea: 'Osaka Prefecture', lat: 34.6937, lng: 135.5023 },
    ],
    isEnabled: true,
  },
  {
    code: 'AE',
    slug: 'uae',
    name: 'United Arab Emirates',
    flag: '🇦🇪',
    regionGroup: 'Middle East',
    adminHierarchyLabel: 'Emirate → City',
    defaultDistanceUnit: 'km',
    timeZone: 'Asia/Dubai',
    supportedLanguages: ['en'],
    defaultCenter: { lat: 25.2048, lng: 55.2708 },
    cities: [
      { name: 'Dubai', adminArea: 'Dubai', lat: 25.2048, lng: 55.2708 },
      { name: 'Abu Dhabi', adminArea: 'Abu Dhabi', lat: 24.4539, lng: 54.3773 },
    ],
    isEnabled: true,
  },
  {
    code: 'GB',
    slug: 'united-kingdom',
    name: 'United Kingdom',
    flag: '🇬🇧',
    regionGroup: 'Europe',
    adminHierarchyLabel: 'Country → County → City',
    defaultDistanceUnit: 'mi',
    timeZone: 'Europe/London',
    supportedLanguages: ['en'],
    defaultCenter: { lat: 51.5072, lng: -0.1276 },
    cities: [
      { name: 'London', adminArea: 'England', lat: 51.5072, lng: -0.1276 },
      { name: 'Manchester', adminArea: 'England', lat: 53.4808, lng: -2.2426 },
      { name: 'Edinburgh', adminArea: 'Scotland', lat: 55.9533, lng: -3.1883 },
    ],
    isEnabled: true,
  },
  {
    code: 'US',
    slug: 'united-states',
    name: 'United States',
    flag: '🇺🇸',
    regionGroup: 'North America',
    adminHierarchyLabel: 'State → County → City',
    defaultDistanceUnit: 'mi',
    timeZone: 'America/New_York',
    supportedLanguages: ['en'],
    defaultCenter: { lat: 40.7128, lng: -74.006 },
    cities: [
      { name: 'New York', adminArea: 'New York', lat: 40.7128, lng: -74.006 },
      { name: 'San Francisco', adminArea: 'California', lat: 37.7749, lng: -122.4194 },
      { name: 'Austin', adminArea: 'Texas', lat: 30.2672, lng: -97.7431 },
    ],
    isEnabled: true,
  },
  {
    code: 'BR',
    slug: 'brazil',
    name: 'Brazil',
    flag: '🇧🇷',
    regionGroup: 'South America',
    adminHierarchyLabel: 'State → Municipality',
    defaultDistanceUnit: 'km',
    timeZone: 'America/Sao_Paulo',
    supportedLanguages: ['en'],
    defaultCenter: { lat: -23.5505, lng: -46.6333 },
    cities: [{ name: 'São Paulo', adminArea: 'São Paulo', lat: -23.5505, lng: -46.6333 }],
    isEnabled: true,
  },
  {
    code: 'KE',
    slug: 'kenya',
    name: 'Kenya',
    flag: '🇰🇪',
    regionGroup: 'Africa',
    adminHierarchyLabel: 'County → City/Town',
    defaultDistanceUnit: 'km',
    timeZone: 'Africa/Nairobi',
    supportedLanguages: ['en'],
    defaultCenter: { lat: -1.2921, lng: 36.8219 },
    cities: [{ name: 'Nairobi', adminArea: 'Nairobi County', lat: -1.2921, lng: 36.8219 }],
    isEnabled: true,
  },
  {
    code: 'AU',
    slug: 'australia',
    name: 'Australia',
    flag: '🇦🇺',
    regionGroup: 'Oceania',
    adminHierarchyLabel: 'State/Territory → City',
    defaultDistanceUnit: 'km',
    timeZone: 'Australia/Sydney',
    supportedLanguages: ['en'],
    defaultCenter: { lat: -33.8688, lng: 151.2093 },
    cities: [
      { name: 'Sydney', adminArea: 'New South Wales', lat: -33.8688, lng: 151.2093 },
      { name: 'Melbourne', adminArea: 'Victoria', lat: -37.8136, lng: 144.9631 },
    ],
    isEnabled: true,
  },
];

export function getCountryByCode(code: string): CountryRegionConfig {
  return (
    GLOBAL_COUNTRIES.find((c) => c.code.toUpperCase() === code.toUpperCase()) ||
    GLOBAL_COUNTRIES[0]
  );
}

export function getCountryBySlug(slug: string): CountryRegionConfig | undefined {
  return GLOBAL_COUNTRIES.find((c) => c.slug.toLowerCase() === slug.toLowerCase());
}
