import { ChangeDetectionStrategy, Component, computed, inject, Input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { LocationGroup, PROFILE_FIELDS, ProfileField, SubLocation } from '../../../../core/models/location.model';
import { DashboardFilterService } from '../../../../core/services/dashboard-filter.service';

interface BooleanColumn {
  field: ProfileField;
  header: string;
}

type ParentRow = { kind: 'parent'; group: LocationGroup };
type ChildRow = { kind: 'child'; parent: LocationGroup; sub: SubLocation };
type Row = ParentRow | ChildRow;

type SortDir = 'asc' | 'desc' | null;
interface SortState {
  field: ProfileField | 'name' | null;
  dir: SortDir;
}

@Component({
  selector: 'app-locations-table',
  standalone: true,
  imports: [CommonModule, MatTableModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card table-card">
      <table mat-table
             [dataSource]="rows()"
             [trackBy]="trackRow"
             class="locations-mat-table">

        <ng-container matColumnDef="name" sticky>
          <th mat-header-cell *matHeaderCellDef
              [class.clickable-header]="headerFilterEnabled || sortEnabled"
              (click)="onHeaderClicked('name')">
            Location Name
            @if (sortEnabled && currentSort().field === 'name') {
              <span class="sort-arrow">{{ currentSort().dir === 'asc' ? '▲' : currentSort().dir === 'desc' ? '▼' : '' }}</span>
            }
          </th>
          <td mat-cell *matCellDef="let row" class="name-cell">
            @if (row.kind === 'parent') {
              <button
                type="button"
                class="expand-btn"
                [attr.aria-label]="isExpanded(row.group) ? 'Collapse' : 'Expand'"
                (click)="toggleExpand(row.group); $event.stopPropagation()">
                <span class="chevron">{{ isExpanded(row.group) ? '⊟' : '⊞' }}</span>
              </button>
              <strong class="parent-name">{{ row.group.name }}</strong>
            } @else {
              <span class="child-indent" aria-hidden="true"></span>
              <span class="child-code">{{ row.sub.code }}</span>
            }
          </td>
        </ng-container>

        @for (col of booleanColumns; track col.field) {
          <ng-container [matColumnDef]="col.field">
            <th mat-header-cell *matHeaderCellDef
                [class.clickable-header]="headerFilterEnabled || sortEnabled"
                (click)="onHeaderClicked(col.field)">
              {{ col.header }}
              @if (sortEnabled && currentSort().field === col.field) {
                <span class="sort-arrow">{{ currentSort().dir === 'asc' ? '▲' : currentSort().dir === 'desc' ? '▼' : '' }}</span>
              }
            </th>
            <td mat-cell *matCellDef="let row"
                [class.clickable-cell]="cellFilterEnabled && row.kind === 'child'"
                (click)="onCellClicked(col, row, $event)">
              @if (row.kind === 'child') {
                <span [class]="row.sub[col.field] ? 'badge-yes' : 'badge-no'">
                  {{ row.sub[col.field] ? 'Yes' : 'No' }}
                </span>
              }
            </td>
          </ng-container>
        }

        <tr mat-header-row *matHeaderRowDef="displayedColumns; sticky: true"></tr>

        <tr mat-row
            *matRowDef="let row; columns: displayedColumns; when: isParent"
            class="parent-row"
            [class.selected]="isParentSelected(row.group)"
            (click)="onParentClick(row.group)">
        </tr>

        <tr mat-row
            *matRowDef="let row; columns: displayedColumns; when: isChild"
            class="child-row"
            [class.selected]="isChildSelected(row)"
            (click)="onChildClick(row)">
        </tr>

        <tr class="mat-row no-data-row" *matNoDataRow>
          <td class="mat-cell" [attr.colspan]="displayedColumns.length">
            No locations match the current filter
          </td>
        </tr>
      </table>
    </div>
  `,
  styles: [`
    .card { background:#fff; border-radius:12px; box-shadow:0 1px 4px rgba(0,0,0,.08); overflow:hidden; }
    .table-card { overflow:auto; max-height: 360px; }

    table.locations-mat-table {
      width: 100%;
      font-size: 13px;
      border-collapse: collapse;
    }

    th.mat-mdc-header-cell {
      background: #fff;
      color: #666;
      font-weight: 500;
      font-size: 12px;
      white-space: nowrap;
      padding: 10px 14px;
      border-bottom: 1px solid #eee;
    }
    td.mat-mdc-cell {
      padding: 8px 14px;
      border-bottom: 1px solid #f3f3f3;
    }

    th.clickable-header {
      cursor: pointer;
      user-select: none;
    }
    th.clickable-header:hover {
      color: #1976d2;
      text-decoration: underline;
    }
    .sort-arrow {
      margin-left: 4px;
      color: #1976d2;
      font-size: 10px;
    }

    td.clickable-cell {
      cursor: pointer;
    }
    td.clickable-cell:hover {
      background: #f0f4ff;
    }

    tr.parent-row {
      cursor: pointer;
      background: #fff;
    }
    tr.parent-row:hover td { background: #fafbfd; }
    tr.parent-row.selected td { background: #e3f0ff; }
    tr.parent-row .name-cell { padding-left: 8px; }
    .expand-btn {
      background: none;
      border: 1px solid #d0d0d0;
      width: 16px;
      height: 16px;
      border-radius: 2px;
      padding: 0;
      margin-right: 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      vertical-align: middle;
      color: #666;
    }
    .expand-btn:hover { background: #f0f4ff; border-color: #1976d2; color: #1976d2; }
    .chevron { font-size: 12px; line-height: 1; font-family: monospace; }
    .parent-name { color: #222; font-weight: 600; vertical-align: middle; }

    tr.child-row {
      cursor: pointer;
      background: #fafafa;
    }
    tr.child-row:hover td { background: #f0f4ff; }
    tr.child-row.selected td { background: #e3f0ff; }
    .child-indent { display: inline-block; width: 28px; }
    .child-code { color: #1976d2; font-size: 13px; }

    .badge-yes { color:#2e7d32; font-weight:500; font-size:13px; white-space: nowrap; }
    .badge-no  { color:#c62828; font-weight:500; font-size:13px; white-space: nowrap; }

    .no-data-row td {
      text-align: center;
      color: #aaa;
      padding: 24px;
      font-style: italic;
    }
  `],
})
export class LocationsTableComponent {
  private filter = inject(DashboardFilterService);

  @Input() headerFilterEnabled = false;
  @Input() cellFilterEnabled = false;
  @Input() sortEnabled = false;

  readonly booleanColumns: BooleanColumn[] = [
    { field: 'primaryCategory', header: 'Primary Category' },
    { field: 'extraCategories', header: 'Extra Categories' },
    { field: 'phone',           header: 'Phone' },
    { field: 'website',         header: 'Website' },
    { field: 'description',     header: 'Description' },
    { field: 'openingHours',    header: 'Opening Hours' },
    { field: 'logoPhoto',       header: 'Logo Photo' },
    { field: 'coverPhoto',      header: 'Cover Photo' },
    { field: 'photos',          header: 'Photos' },
    { field: 'storeCode',       header: 'Store Code' },
  ];

  readonly displayedColumns: string[] = ['name', ...PROFILE_FIELDS];

  // Groups manually collapsed by the user. An active cross-filter overrides
  // this so matching rows stay visible.
  private readonly collapsed = signal<Set<string>>(new Set());

  private readonly sortState = signal<SortState>({ field: null, dir: null });
  readonly currentSort = this.sortState.asReadonly();

  readonly rows = computed<Row[]>(() => {
    const groups = this.filter.filteredGroups();
    const filterActive = this.filter.hasActiveFilter();
    const collapsed = this.collapsed();
    const sort = this.sortState();
    const out: Row[] = [];
    for (const g of groups) {
      out.push({ kind: 'parent', group: g });
      const open = filterActive || !collapsed.has(g.name);
      if (open) {
        const subs = sort.field && sort.dir
          ? this.sortSubs(g.subLocations, sort.field, sort.dir)
          : g.subLocations;
        for (const sub of subs) {
          out.push({ kind: 'child', parent: g, sub });
        }
      }
    }
    return out;
  });

  isParent = (_: number, row: Row): row is ParentRow => row.kind === 'parent';
  isChild  = (_: number, row: Row): row is ChildRow  => row.kind === 'child';

  isExpanded(group: LocationGroup): boolean {
    return this.filter.hasActiveFilter() || !this.collapsed().has(group.name);
  }

  toggleExpand(group: LocationGroup): void {
    // No-op while a cross-filter is forcing groups open.
    if (this.filter.hasActiveFilter()) return;
    this.collapsed.update((set) => {
      const next = new Set(set);
      if (next.has(group.name)) next.delete(group.name);
      else next.add(group.name);
      return next;
    });
  }

  isChildSelected(row: ChildRow): boolean {
    return this.filter.selectedSubLocationCode() === row.sub.code;
  }

  isParentSelected(group: LocationGroup): boolean {
    return this.filter.selectedLocationGroup() === group.name;
  }

  onChildClick(row: ChildRow): void {
    this.filter.toggleSubLocation(row.sub.code);
  }

  onParentClick(group: LocationGroup): void {
    this.filter.toggleLocationGroup(group.name);
  }

  onHeaderClicked(field: ProfileField | 'name') {
    // Filter wins over sort when both are enabled; in practice each dashboard
    // turns on only one of these at a time.
    if (this.headerFilterEnabled && field !== 'name') {
      const col = this.booleanColumns.find((c) => c.field === field);
      if (!col) return;
      this.filter.toggleAttributeFilter({
        attribute: col.header,
        fieldKey: col.field,
        status: 'yes',
      });
      return;
    }
    if (this.sortEnabled) {
      this.cycleSort(field);
    }
  }

  onCellClicked(col: BooleanColumn, row: Row, event: MouseEvent): void {
    if (!this.cellFilterEnabled || row.kind !== 'child') return;
    event.stopPropagation();
    const value = row.sub[col.field];
    this.filter.toggleAttributeFilter({
      attribute: col.header,
      fieldKey: col.field,
      status: value ? 'yes' : 'no',
    });
  }

  private cycleSort(field: ProfileField | 'name') {
    this.sortState.update((cur) => {
      if (cur.field !== field) return { field, dir: 'asc' };
      if (cur.dir === 'asc')   return { field, dir: 'desc' };
      return { field: null, dir: null };
    });
  }

  private sortSubs(subs: SubLocation[], field: ProfileField | 'name', dir: NonNullable<SortDir>): SubLocation[] {
    const sign = dir === 'asc' ? 1 : -1;
    return [...subs].sort((a, b) => {
      const av = field === 'name' ? a.code : a[field];
      const bv = field === 'name' ? b.code : b[field];
      if (av === bv) return 0;
      if (typeof av === 'boolean' && typeof bv === 'boolean') {
        return ((av ? 1 : 0) - (bv ? 1 : 0)) * sign;
      }
      return String(av).localeCompare(String(bv)) * sign;
    });
  }

  trackRow = (_: number, row: Row): string =>
    row.kind === 'parent'
      ? `p:${row.group.name}`
      : `c:${row.parent.name}/${row.sub.code}`;
}
