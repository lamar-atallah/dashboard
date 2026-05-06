import { Injectable, computed, signal } from '@angular/core';
import {
  BrandHierarchy, Review, SENTIMENT_BUCKET_COLORS, SENTIMENT_BUCKET_DIM_COLORS,
  SentimentBucket, SentimentData,
} from './sentiment.model';

export interface CategoryAggregate {
  category: string;
  reviews: number;
  distribution: number;     // 0..1, share of filtered total
  sentiment: number;        // 0..5
  trend: 'up' | 'down' | 'flat';
}

export interface ActionAggregate {
  action: string;
  reviews: number;
  share: number;
}

export interface DayBucket {
  date: string;             // yyyy-mm-dd
  reviews: number;
  bucket: SentimentBucket;
}

export interface CategoryDistribution {
  category: string;
  reviewsShare: number;     // 0..1
  avgSentiment: number;     // 0..5
  reviews: number;
}

// Cross-filter store for the sentiment dashboard. Provided at the route
// component so state is torn down when the user navigates away.
@Injectable()
export class SentimentFilterService {
  private readonly _data = signal<SentimentData | null>(null);

  private readonly _selectedDateBuckets = signal<Set<string>>(new Set());      // 'yyyy-mm-dd'
  private readonly _selectedYears       = signal<Set<number>>(new Set());
  private readonly _selectedMonths      = signal<Set<string>>(new Set());      // 'yyyy-mm'
  private readonly _selectedBrandIds    = signal<Set<string>>(new Set());
  private readonly _selectedLocationIds = signal<Set<string>>(new Set());
  private readonly _selectedStoreIds    = signal<Set<string>>(new Set());
  private readonly _selectedCategory    = signal<string | null>(null);
  private readonly _selectedAction      = signal<string | null>(null);

  readonly selectedDateBuckets  = this._selectedDateBuckets.asReadonly();
  readonly selectedYears        = this._selectedYears.asReadonly();
  readonly selectedMonths       = this._selectedMonths.asReadonly();
  readonly selectedBrandIds     = this._selectedBrandIds.asReadonly();
  readonly selectedLocationIds  = this._selectedLocationIds.asReadonly();
  readonly selectedStoreIds     = this._selectedStoreIds.asReadonly();
  readonly selectedCategory     = this._selectedCategory.asReadonly();
  readonly selectedAction       = this._selectedAction.asReadonly();

  readonly brands = computed<BrandHierarchy[]>(() => this._data()?.brands ?? []);

  readonly hasActiveFilter = computed(() =>
    this._selectedDateBuckets().size > 0 ||
    this._selectedYears().size > 0 ||
    this._selectedMonths().size > 0 ||
    this._selectedBrandIds().size > 0 ||
    this._selectedLocationIds().size > 0 ||
    this._selectedStoreIds().size > 0 ||
    !!this._selectedCategory() ||
    !!this._selectedAction()
  );

  readonly activeFilterChips = computed(() => {
    const chips: { axis: string; label: string }[] = [];
    if (this._selectedYears().size)       chips.push({ axis: 'years',     label: `Year: ${[...this._selectedYears()].join(', ')}` });
    if (this._selectedMonths().size)      chips.push({ axis: 'months',    label: `Month: ${this._selectedMonths().size}` });
    if (this._selectedDateBuckets().size) chips.push({ axis: 'days',      label: `Day: ${this._selectedDateBuckets().size}` });
    if (this._selectedBrandIds().size)    chips.push({ axis: 'brands',    label: `Brand: ${this._selectedBrandIds().size}` });
    if (this._selectedLocationIds().size) chips.push({ axis: 'locations', label: `Location: ${this._selectedLocationIds().size}` });
    if (this._selectedStoreIds().size)    chips.push({ axis: 'stores',    label: `Store: ${this._selectedStoreIds().size}` });
    if (this._selectedCategory())         chips.push({ axis: 'category',  label: `Category: ${this._selectedCategory()}` });
    if (this._selectedAction())           chips.push({ axis: 'action',    label: `Action: ${this._selectedAction()}` });
    return chips;
  });

  readonly filteredReviews = computed<Review[]>(() => {
    const data = this._data();
    if (!data) return [];
    const days   = this._selectedDateBuckets();
    const years  = this._selectedYears();
    const months = this._selectedMonths();
    const brands = this._selectedBrandIds();
    const locs   = this._selectedLocationIds();
    const stores = this._selectedStoreIds();
    const cat    = this._selectedCategory();
    const act    = this._selectedAction();

    return data.reviews.filter((r) => {
      const year = Number(r.date.slice(0, 4));
      const month = r.date.slice(0, 7);
      if (years.size  && !years.has(year))                  return false;
      if (months.size && !months.has(month))                return false;
      if (days.size   && !days.has(r.date))                 return false;
      if (brands.size && !brands.has(r.brandId))            return false;
      if (locs.size   && !locs.has(r.locationId))           return false;
      if (stores.size && !stores.has(r.storeId))            return false;
      if (cat && r.category !== cat)                        return false;
      if (act && r.action   !== act)                        return false;
      return true;
    });
  });

  readonly allDayBuckets = computed<string[]>(() => {
    const data = this._data();
    if (!data) return [];
    const set = new Set(data.reviews.map((r) => r.date));
    return [...set].sort();
  });

  readonly categoryAggregates = computed<CategoryAggregate[]>(() => {
    const reviews = this.filteredReviews();
    const total = reviews.length;
    if (!total) return [];

    const byCat = new Map<string, Review[]>();
    for (const r of reviews) {
      if (!byCat.has(r.category)) byCat.set(r.category, []);
      byCat.get(r.category)!.push(r);
    }

    // Trend is each category's sentiment delta vs the overall average for
    // the active filter — gives a meaningful arrow even with no slicer set.
    const overallAvg = reviews.reduce((s, r) => s + r.sentiment, 0) / total;
    const out: CategoryAggregate[] = [];
    for (const [cat, rs] of byCat) {
      const sentiment = rs.reduce((s, r) => s + r.sentiment, 0) / rs.length;
      const delta = sentiment - overallAvg;
      out.push({
        category: cat,
        reviews: rs.length,
        distribution: rs.length / total,
        sentiment,
        trend: delta > 0.4 ? 'up' : delta < -0.4 ? 'down' : 'flat',
      });
    }
    return out.sort((a, b) => b.distribution - a.distribution);
  });

  readonly categoryTotals = computed(() => {
    const reviews = this.filteredReviews();
    const total = reviews.length;
    const avgSent = total
      ? reviews.reduce((s, r) => s + r.sentiment, 0) / total
      : 0;
    return { reviews: total, distribution: total ? 1 : 0, sentiment: avgSent };
  });

  // Stable scatter positions across the full dataset; used together with
  // categoryDistributionsFiltered to drive the dim/highlight effect.
  readonly categoryDistributionsOriginal = computed<CategoryDistribution[]>(() => {
    const data = this._data();
    if (!data) return [];
    return this.aggregateCategoryDistributions(data.reviews);
  });

  readonly categoryDistributionsFiltered = computed<CategoryDistribution[]>(() =>
    this.aggregateCategoryDistributions(this.filteredReviews())
  );

  readonly actionAggregates = computed<ActionAggregate[]>(() => {
    const reviews = this.filteredReviews();
    const total = reviews.length;
    if (!total) return [];
    const counts = new Map<string, number>();
    for (const r of reviews) counts.set(r.action, (counts.get(r.action) ?? 0) + 1);
    return [...counts.entries()]
      .map(([action, n]) => ({ action, reviews: n, share: n / total }))
      .sort((a, b) => b.share - a.share);
  });

  readonly allActions = computed<string[]>(() => {
    const data = this._data();
    if (!data) return [];
    return [...new Set(data.reviews.map((r) => r.action))].sort();
  });

  readonly dayBucketsOriginal = computed<DayBucket[]>(() => {
    const data = this._data();
    if (!data) return [];
    return this.aggregateDays(data.reviews);
  });

  readonly dayBucketsFiltered = computed<DayBucket[]>(() =>
    this.aggregateDays(this.filteredReviews())
  );

  setData(data: SentimentData)   { this._data.set(data); }

  toggleYear(year: number)       { this.toggleInSet(this._selectedYears, year); }
  toggleMonth(month: string)     { this.toggleInSet(this._selectedMonths, month); }
  toggleDay(date: string)        { this.toggleInSet(this._selectedDateBuckets, date); }
  toggleBrand(id: string)        { this.toggleInSet(this._selectedBrandIds, id); }
  toggleLocation(id: string)     { this.toggleInSet(this._selectedLocationIds, id); }
  toggleStore(id: string)        { this.toggleInSet(this._selectedStoreIds, id); }

  setYears(years: number[])      { this._selectedYears.set(new Set(years)); }
  setMonths(months: string[])    { this._selectedMonths.set(new Set(months)); }
  setDays(days: string[])        { this._selectedDateBuckets.set(new Set(days)); }
  setBrands(ids: string[])       { this._selectedBrandIds.set(new Set(ids)); }
  setLocations(ids: string[])    { this._selectedLocationIds.set(new Set(ids)); }
  setStores(ids: string[])       { this._selectedStoreIds.set(new Set(ids)); }

  toggleCategory(category: string) {
    this._selectedCategory.update((cur) => (cur === category ? null : category));
  }
  toggleAction(action: string) {
    this._selectedAction.update((cur) => (cur === action ? null : action));
  }

  clearAxis(axis: string): void {
    switch (axis) {
      case 'years':     this._selectedYears.set(new Set()); break;
      case 'months':    this._selectedMonths.set(new Set()); break;
      case 'days':      this._selectedDateBuckets.set(new Set()); break;
      case 'brands':    this._selectedBrandIds.set(new Set()); break;
      case 'locations': this._selectedLocationIds.set(new Set()); break;
      case 'stores':    this._selectedStoreIds.set(new Set()); break;
      case 'category':  this._selectedCategory.set(null); break;
      case 'action':    this._selectedAction.set(null); break;
    }
  }

  clearAll(): void {
    this._selectedYears.set(new Set());
    this._selectedMonths.set(new Set());
    this._selectedDateBuckets.set(new Set());
    this._selectedBrandIds.set(new Set());
    this._selectedLocationIds.set(new Set());
    this._selectedStoreIds.set(new Set());
    this._selectedCategory.set(null);
    this._selectedAction.set(null);
  }

  private toggleInSet<T>(sig: { update: (fn: (s: Set<T>) => Set<T>) => void }, value: T) {
    sig.update((cur) => {
      const next = new Set(cur);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });
  }

  private aggregateCategoryDistributions(reviews: Review[]): CategoryDistribution[] {
    const total = reviews.length;
    if (!total) return [];
    const grouped = new Map<string, Review[]>();
    for (const r of reviews) {
      if (!grouped.has(r.category)) grouped.set(r.category, []);
      grouped.get(r.category)!.push(r);
    }
    return [...grouped.entries()].map(([cat, rs]) => ({
      category: cat,
      reviews: rs.length,
      reviewsShare: rs.length / total,
      avgSentiment: rs.reduce((s, r) => s + r.sentiment, 0) / rs.length,
    }));
  }

  private aggregateDays(reviews: Review[]): DayBucket[] {
    const grouped = new Map<string, Review[]>();
    for (const r of reviews) {
      if (!grouped.has(r.date)) grouped.set(r.date, []);
      grouped.get(r.date)!.push(r);
    }
    return [...grouped.entries()]
      .map(([date, rs]) => ({
        date,
        reviews: rs.length,
        bucket: this.dominantBucket(rs),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private dominantBucket(reviews: Review[]): SentimentBucket {
    const counts: Record<SentimentBucket, number> = {
      positive: 0, neutral: 0, negative: 0, very_negative: 0,
    };
    for (const r of reviews) counts[r.bucket]++;
    let best: SentimentBucket = 'neutral';
    let bestN = -1;
    (Object.keys(counts) as SentimentBucket[]).forEach((k) => {
      if (counts[k] > bestN) { best = k; bestN = counts[k]; }
    });
    return best;
  }
}

export { SENTIMENT_BUCKET_COLORS, SENTIMENT_BUCKET_DIM_COLORS };
