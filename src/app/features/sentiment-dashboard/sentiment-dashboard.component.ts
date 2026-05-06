import {
  ChangeDetectionStrategy, Component, OnInit, computed, inject, signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatChipsModule } from '@angular/material/chips';

import { SentimentService } from '../../core/sentiment/sentiment.service';
import { SentimentFilterService } from '../../core/sentiment/sentiment-filter.service';

import { SidebarComponent } from '../dashboard/components/sidebar/sidebar.component';
import { HierarchySlicerComponent, SlicerNode } from './components/hierarchy-slicer/hierarchy-slicer.component';
import { CategoryTableComponent } from './components/category-table/category-table.component';
import { DistributionScatterComponent } from './components/distribution-scatter/distribution-scatter.component';
import { TopActionsComponent } from './components/top-actions/top-actions.component';
import { SentimentTrendComponent } from './components/sentiment-trend/sentiment-trend.component';

@Component({
  selector: 'app-sentiment-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatChipsModule,
    SidebarComponent,
    HierarchySlicerComponent,
    CategoryTableComponent,
    DistributionScatterComponent,
    TopActionsComponent,
    SentimentTrendComponent,
  ],
  providers: [SentimentFilterService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sentiment-dashboard.component.html',
  styleUrls: ['./sentiment-dashboard.component.scss'],
})
export class SentimentDashboardComponent implements OnInit {
  private service = inject(SentimentService);
  filter = inject(SentimentFilterService);

  isLoading = signal(true);

  readonly dateNodes = computed<SlicerNode[]>(() => {
    const days = this.filter.allDayBuckets();
    const byYear = new Map<number, Map<string, Set<string>>>();
    for (const d of days) {
      const [y, m] = d.split('-');
      const year = Number(y);
      const ym = `${y}-${m}`;
      if (!byYear.has(year)) byYear.set(year, new Map());
      const months = byYear.get(year)!;
      if (!months.has(ym)) months.set(ym, new Set());
      months.get(ym)!.add(d);
    }
    const monthLabel = (ym: string) => {
      const [, m] = ym.split('-');
      const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      return months[Number(m) - 1];
    };
    return [...byYear.entries()]
      .sort((a, b) => a[0] - b[0])
      .map<SlicerNode>(([year, months]) => ({
        id: `Y:${year}`,
        label: String(year),
        children: [...months.entries()]
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map<SlicerNode>(([ym, daySet]) => ({
            id: `M:${ym}`,
            label: monthLabel(ym),
            children: [...daySet]
              .sort()
              .map<SlicerNode>((d) => ({ id: `D:${d}`, label: d.slice(8) })),
          })),
      }));
  });

  readonly brandNodes = computed<SlicerNode[]>(() =>
    this.filter.brands().map<SlicerNode>((b) => ({
      id: `B:${b.id}`, label: b.name,
      children: b.locations.map<SlicerNode>((l) => ({
        id: `L:${l.id}`, label: l.name,
        children: l.stores.map<SlicerNode>((s) => ({ id: `S:${s.id}`, label: s.name })),
      })),
    }))
  );

  readonly dateSelection = computed<string[]>(() => {
    const days = [...this.filter.selectedDateBuckets()].map((d) => `D:${d}`);
    const months = [...this.filter.selectedMonths()].map((m) => `M:${m}`);
    const years = [...this.filter.selectedYears()].map((y) => `Y:${y}`);
    return [...days, ...months, ...years];
  });

  readonly brandSelection = computed<string[]>(() => {
    const stores = [...this.filter.selectedStoreIds()].map((s) => `S:${s}`);
    return stores;
  });

  ngOnInit() {
    this.service.loadDashboard().subscribe((data) => {
      this.filter.setData(data);
      this.isLoading.set(false);
    });
  }

  onDateSelectionChange(ids: string[]) {
    // Slicer emits leaf ids (D:yyyy-mm-dd) only; the leaves alone are
    // enough to filter, so the year/month axes are cleared.
    const days = ids.filter((id) => id.startsWith('D:')).map((id) => id.slice(2));
    this.filter.setDays(days);
    this.filter.setMonths([]);
    this.filter.setYears([]);
  }

  onBrandSelectionChange(ids: string[]) {
    const stores = ids.filter((id) => id.startsWith('S:')).map((id) => id.slice(2));
    this.filter.setStores(stores);
    this.filter.setBrands([]);
    this.filter.setLocations([]);
  }

  clearChip(axis: string) {
    this.filter.clearAxis(axis);
  }
}
