import { ProfileField, LocationGroup } from './location.model';

export interface VerificationStatus {
  status: string;
  count: number;
}

export interface PublishedStats {
  publishedPosts: number | null;
  reviewRequests: number;
  photos: number;
}

export interface ProfileElement {
  attribute: string;
  fieldKey: ProfileField;
  yes: number;
  no: number;
}

export interface PostTrend {
  date: string;
  posts: number;
  // Sub-location codes that contributed posts on this date — drives the cross-filter.
  subLocationCodes?: string[];
}

export interface DashboardData {
  title: string;
  subtitle: string;
  verificationStatuses: VerificationStatus[];
  publishedStats: PublishedStats;
  profileElements: ProfileElement[];
  postTrends: PostTrend[];
  locationGroups: LocationGroup[];
}
