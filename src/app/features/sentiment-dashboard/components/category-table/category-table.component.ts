import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { CategoryAggregate, SentimentFilterService } from '../../../../core/sentiment/sentiment-filter.service';

type SortDir = 'asc' | 'desc' | null;
interface SortState { field: keyof CategoryAggregate | null; dir: SortDir; }

@Component({
  selector: 'app-category-table',
  standalone: true,
  imports: [CommonModule, MatTableModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <table mat-table
             [dataSource]="rows()"
             [trackBy]="trackRow"
             class="cat-table">
        <ng-container matColumnDef="category">
          <th mat-header-cell *matHeaderCellDef class="head"
              [class.clickable]="true"
              (click)="cycleSort('category')">
            Category
            <span class="sort-arrow" [class.visible]="sort().field === 'category'">
              {{ sort().dir === 'asc' ? '▲' : sort().dir === 'desc' ? '▼' : '' }}
            </span>
          </th>
          <td mat-cell *matCellDef="let row" class="cat-cell"
              [class.active]="row.category === filter.selectedCategory()"
              (click)="onCategoryClick(row.category)">
            {{ row.category }}
          </td>
          <td mat-footer-cell *matFooterCellDef class="footer-cell">Total</td>
        </ng-container>

        <ng-container matColumnDef="reviews">
          <th mat-header-cell *matHeaderCellDef class="head right"
              (click)="cycleSort('reviews')">
            Reviews
            <span class="sort-arrow" [class.visible]="sort().field === 'reviews'">
              {{ sort().dir === 'asc' ? '▲' : sort().dir === 'desc' ? '▼' : '' }}
            </span>
          </th>
          <td mat-cell *matCellDef="let row" class="right">{{ row.reviews }}</td>
          <td mat-footer-cell *matFooterCellDef class="footer-cell right">{{ totals().reviews }}</td>
        </ng-container>

        <ng-container matColumnDef="distribution">
          <th mat-header-cell *matHeaderCellDef class="head right"
              (click)="cycleSort('distribution')">
            Distribution
            <span class="sort-arrow" [class.visible]="sort().field === 'distribution'">
              {{ sort().dir === 'asc' ? '▲' : sort().dir === 'desc' ? '▼' : '' }}
            </span>
          </th>
          <td mat-cell *matCellDef="let row" class="right dist-cell">
            <span class="dist-pct">{{ formatPct(row.distribution) }}</span>
            <span class="trend"
                  [class.up]="row.trend === 'up'"
                  [class.down]="row.trend === 'down'"
                  [class.flat]="row.trend === 'flat'">
              {{ row.trend === 'up' ? '↗' : row.trend === 'down' ? '↘' : '→' }}
            </span>
          </td>
          <td mat-footer-cell *matFooterCellDef class="footer-cell right">{{ formatPct(totals().distribution) }}</td>
        </ng-container>

        <ng-container matColumnDef="sentiment">
          <th mat-header-cell *matHeaderCellDef class="head right"
              (click)="cycleSort('sentiment')">
            Sentiment
            <span class="sort-arrow" [class.visible]="sort().field === 'sentiment'">
              {{ sort().dir === 'asc' ? '▲' : sort().dir === 'desc' ? '▼' : '' }}
            </span>
          </th>
          <td mat-cell *matCellDef="let row" class="right">{{ row.sentiment.toFixed(2) }}</td>
          <td mat-footer-cell *matFooterCellDef class="footer-cell right">{{ totals().sentiment.toFixed(2) }}</td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row
            *matRowDef="let row; columns: displayedColumns"
            class="data-row"
            [class.dim]="!isRowActive(row.category)"
            [class.active]="row.category === filter.selectedCategory()"></tr>
        <tr mat-footer-row *matFooterRowDef="displayedColumns" class="totals-row"></tr>

        <tr class="mat-row no-data-row" *matNoDataRow>
          <td class="mat-cell" [attr.colspan]="displayedColumns.length">
            No data for the current filter
          </td>
        </tr>
      </table>
    </div>
  `,
  styles: [`
    .card { background:#fff; border-radius:12px; box-shadow:0 1px 4px rgba(0,0,0,.08); overflow:hidden; padding: 4px 8px; }
    .cat-table { width:100%; font-size: 13px; }
    th.head {
      background:#fff; color:#666; font-weight:500; font-size:12px;
      border-bottom: 1px solid #eee;
      padding: 10px 12px; cursor:pointer; user-select:none; white-space:nowrap;
    }
    th.head.clickable:hover { color:#1976d2; }
    th.right, td.right { text-align: right; }
    .sort-arrow { display:inline-block; margin-left:4px; color:#1976d2; font-size:10px; opacity:0; }
    .sort-arrow.visible { opacity:1; }

    td.mat-mdc-cell { padding: 8px 12px; border-bottom: 1px solid #f3f3f3; }
    .cat-cell { cursor:pointer; }
    .cat-cell:hover { color:#1976d2; }

    tr.data-row.dim td { opacity: 0.4; }
    tr.data-row.active td { background: #eef5ff; font-weight: 500; }

    .dist-cell { display:flex; align-items:center; gap:6px; justify-content:flex-end; }
    .trend.up { color:#1ea64f; }
    .trend.down { color:#e84e1c; }
    .trend.flat { color:#999; }

    tr.totals-row td.footer-cell {
      font-weight: 700;
      border-top: 1px solid #ddd;
      background: #fff;
      padding: 10px 12px;
    }

    .no-data-row td {
      text-align:center; color:#aaa; padding:24px; font-style:italic;
    }
  `],
})
export class CategoryTableComponent {
  filter = inject(SentimentFilterService);

  displayedColumns: string[] = ['category', 'reviews', 'distribution', 'sentiment'];

  private readonly _sort = signal<SortState>({ field: 'distribution', dir: 'desc' });
  readonly sort = this._sort.asReadonly();

  readonly rows = computed<CategoryAggregate[]>(() => {
    const aggs = this.filter.categoryAggregates();
    const s = this._sort();
    if (!s.field || !s.dir) return aggs;
    const field = s.field;
    const sign = s.dir === 'asc' ? 1 : -1;
    return [...aggs].sort((a, b) => {
      const av = a[field], bv = b[field];
      if (av === bv) return 0;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sign;
      return String(av).localeCompare(String(bv)) * sign;
    });
  });

  readonly totals = computed(() => this.filter.categoryTotals());

  cycleSort(field: keyof CategoryAggregate) {
    this._sort.update((cur) => {
      if (cur.field !== field) return { field, dir: 'desc' };
      if (cur.dir === 'desc')   return { field, dir: 'asc' };
      return { field: null, dir: null };
    });
  }

  onCategoryClick(category: string) {
    this.filter.toggleCategory(category);
  }

  isRowActive(category: string): boolean {
    const sel = this.filter.selectedCategory();
    return sel === null || sel === category;
  }

  formatPct(v: number): string {
    return `${Math.round(v * 100)}%`;
  }

  trackRow = (_: number, row: CategoryAggregate) => row.category;
}
