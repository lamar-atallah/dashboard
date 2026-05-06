export type SentimentBucket = 'positive' | 'neutral' | 'negative' | 'very_negative';

export interface Review {
  id: string;
  date: string;          // yyyy-mm-dd
  brandId: string;
  locationId: string;
  storeId: string;
  category: string;
  action: string;
  sentiment: number;     // 0-5
  bucket: SentimentBucket;
}

export interface BrandHierarchy {
  id: string;
  name: string;
  locations: Array<{
    id: string;
    name: string;
    stores: Array<{ id: string; name: string }>;
  }>;
}

export interface SentimentData {
  reviews: Review[];
  brands: BrandHierarchy[];
}

export const SENTIMENT_BUCKET_COLORS: Record<SentimentBucket, string> = {
  positive: '#1ea64f',
  neutral: '#f1a118',
  negative: '#e84e1c',
  very_negative: '#b22222',
};

export const SENTIMENT_BUCKET_DIM_COLORS: Record<SentimentBucket, string> = {
  positive: '#a4d8b3',
  neutral: '#f4cf99',
  negative: '#f0b89e',
  very_negative: '#dba8a8',
};
