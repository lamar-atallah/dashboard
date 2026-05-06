import { Injectable } from '@angular/core';
import { delay, Observable, of } from 'rxjs';
import { BrandHierarchy, Review, SentimentData } from './sentiment.model';

@Injectable({ providedIn: 'root' })
export class SentimentService {
  loadDashboard(): Observable<SentimentData> {
    return of(buildMockData()).pipe(delay(150));
  }
}

function buildMockData(): SentimentData {
  const brands: BrandHierarchy[] = [
    {
      id: 'ace', name: 'Ace Consulting',
      locations: [
        { id: 'ace-main', name: 'Main Branch', stores: [{ id: 'ace-001', name: 'Ace #001' }] },
      ],
    },
    {
      id: 'alameen', name: 'ALAmeen',
      locations: [
        { id: 'sat', name: 'sat', stores: [{ id: 'sat-1234', name: 'sat - 1234' }] },
      ],
    },
    {
      id: 'newbiz', name: 'New Business',
      locations: [
        { id: 'newbiz-hq', name: 'HQ', stores: [{ id: 'newbiz-1', name: 'NewBiz #1' }] },
      ],
    },
    {
      id: 'wok', name: 'The Wok Experience',
      locations: [
        { id: 'wok-down', name: 'Downtown', stores: [{ id: 'wok-d1', name: 'Wok Downtown' }] },
        { id: 'wok-up', name: 'Uptown',     stores: [{ id: 'wok-u1', name: 'Wok Uptown' }] },
      ],
    },
  ];

  const reviews: Review[] = [
    {
      id: 'r1', date: '2026-03-31',
      brandId: 'wok', locationId: 'wok-down', storeId: 'wok-d1',
      category: 'Food and Dining Options',
      action: 'Gather detailed feedback on experience',
      sentiment: 5.0, bucket: 'positive',
    },
    {
      id: 'r2', date: '2026-03-31',
      brandId: 'wok', locationId: 'wok-up', storeId: 'wok-u1',
      category: 'Food and Dining Options',
      action: 'Gather detailed feedback on experience',
      sentiment: 4.5, bucket: 'positive',
    },
    {
      id: 'r3', date: '2025-08-31',
      brandId: 'ace', locationId: 'ace-main', storeId: 'ace-001',
      category: 'Food and Dining Options',
      action: 'Train staff on better customer interaction',
      sentiment: 3.83, bucket: 'positive',
    },
    {
      id: 'r4', date: '2025-11-07',
      brandId: 'newbiz', locationId: 'newbiz-hq', storeId: 'newbiz-1',
      category: 'Customer Service & Staff',
      action: 'Train staff on better customer interaction',
      sentiment: 1.67, bucket: 'neutral',
    },
    {
      id: 'r5', date: '2025-08-31',
      brandId: 'alameen', locationId: 'sat', storeId: 'sat-1234',
      category: 'Location and Accessibility',
      action: 'Improve directions and access to location',
      sentiment: 1.67, bucket: 'positive',
    },
    {
      id: 'r6', date: '2025-01-15',
      brandId: 'wok', locationId: 'wok-down', storeId: 'wok-d1',
      category: 'Travel Itinerary/Package',
      action: 'Enhance parking facilities',
      sentiment: 3.33, bucket: 'very_negative',
    },
  ];

  return { reviews, brands };
}
