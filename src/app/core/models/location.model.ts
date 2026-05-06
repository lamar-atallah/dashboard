export interface SubLocation {
  code: string;
  primaryCategory: boolean;
  extraCategories: boolean;
  phone: boolean;
  website: boolean;
  description: boolean;
  openingHours: boolean;
  logoPhoto: boolean;
  coverPhoto: boolean;
  photos: boolean;
  storeCode: boolean;
}

export interface LocationGroup {
  name: string;
  verificationStatus: string;
  subLocations: SubLocation[];
}

export const PROFILE_FIELDS = [
  'primaryCategory',
  'extraCategories',
  'phone',
  'website',
  'description',
  'openingHours',
  'logoPhoto',
  'coverPhoto',
  'photos',
  'storeCode',
] as const;

export type ProfileField = typeof PROFILE_FIELDS[number];
