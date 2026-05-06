import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { DashboardData, PostTrend } from '../models/dashboard.model';
import { LocationGroup } from '../models/location.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  loadDashboard(): Observable<DashboardData> {
    return of(this.getMockData());
  }

  private getMockData(): DashboardData {
    const groups: LocationGroup[] = [
      {
        name: 'ALAmeen',
        verificationStatus: 'VERIFIED',
        subLocations: [
          {
            code: 'sat - 1234',
            primaryCategory: true,
            extraCategories: true,
            phone: true,
            website: false,
            description: true,
            openingHours: true,
            logoPhoto: true,
            coverPhoto: false,
            photos: true,
            storeCode: true,
          },
          {
            code: 'sat - 5678',
            primaryCategory: true,
            extraCategories: false,
            phone: true,
            website: false,
            description: true,
            openingHours: true,
            logoPhoto: true,
            coverPhoto: false,
            photos: true,
            storeCode: true,
          },
        ],
      },
      {
        name: 'New Business',
        verificationStatus: 'VERIFIED',
        subLocations: [
          {
            code: '10372490050480372045',
            primaryCategory: true,
            extraCategories: true,
            phone: true,
            website: true,
            description: true,
            openingHours: true,
            logoPhoto: true,
            coverPhoto: true,
            photos: true,
            storeCode: true,
          },
        ],
      },
    ];

    return {
      title: 'SPL_UAT',
      subtitle: 'LOCATIONS_EN_DESKTOP',
      verificationStatuses: [{ status: 'VERIFIED', count: groups.length }],
      publishedStats: { publishedPosts: null, reviewRequests: 0, photos: 21 },
      profileElements: [
        { attribute: 'Primary Category', fieldKey: 'primaryCategory', yes: 0, no: 0 },
        { attribute: 'Extra Categories', fieldKey: 'extraCategories', yes: 0, no: 0 },
        { attribute: 'Phone',            fieldKey: 'phone',           yes: 0, no: 0 },
        { attribute: 'Website',          fieldKey: 'website',         yes: 0, no: 0 },
        { attribute: 'Description',      fieldKey: 'description',     yes: 0, no: 0 },
        { attribute: 'Opening Hours',    fieldKey: 'openingHours',    yes: 0, no: 0 },
        { attribute: 'Logo Photo',       fieldKey: 'logoPhoto',       yes: 0, no: 0 },
        { attribute: 'Cover Photo',      fieldKey: 'coverPhoto',      yes: 0, no: 0 },
        { attribute: 'Photos',           fieldKey: 'photos',          yes: 0, no: 0 },
        { attribute: 'Store Code',       fieldKey: 'storeCode',       yes: 0, no: 0 },
      ],
      postTrends: this.generatePostTrends(groups),
      locationGroups: groups,
    };
  }

  // ~18 months of daily mock data — most days are quiet, ~25% have activity,
  // with rare large spikes. Each day records the sub-locations that contributed
  // so a click on a point can cross-filter the rest of the dashboard.
  private generatePostTrends(groups: LocationGroup[]): PostTrend[] {
    const codes = groups.flatMap((g) => g.subLocations.map((s) => s.code));
    if (codes.length === 0) return [];

    // Seeded LCG so reloads produce identical data.
    let seed = 0xC0FFEE;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };

    const start = new Date(Date.UTC(2024, 6, 1));
    const end   = new Date(Date.UTC(2026, 0, 31));
    const trends: PostTrend[] = [];

    for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
      const r = rnd();
      let posts = 0;
      let contributors: string[] = [];
      if (r < 0.25) {
        const burst = rnd();
        const magnitude =
          burst > 0.97 ? 550 + Math.floor(rnd() * 80)
          : burst > 0.90 ? 250 + Math.floor(rnd() * 200)
          : burst > 0.70 ? 80  + Math.floor(rnd() * 120)
          :                10  + Math.floor(rnd() * 60);
        posts = magnitude;
        const contribCount = 1 + Math.floor(rnd() * codes.length);
        contributors = shuffle(codes, rnd).slice(0, contribCount);
      }
      trends.push({
        date: isoDate(d),
        posts,
        subLocationCodes: contributors,
      });
    }
    return trends;
  }
}

function isoDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
