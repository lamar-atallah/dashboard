import { ChangeDetectionStrategy, Component, Input, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VerificationStatus } from '../../../../core/models/dashboard.model';
import { DashboardFilterService } from '../../../../core/services/dashboard-filter.service';

@Component({
  selector: 'app-verification-status',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <table class="verify-table">
        <thead>
          <tr>
            <th>Verification Status</th>
            <th class="right">Locations</th>
          </tr>
        </thead>
        <tbody>
          @for (item of statuses; track item.status) {
            <tr class="clickable"
                [class.selected]="filter.selectedVerificationStatus() === item.status"
                (click)="filter.toggleVerification(item.status)">
              <td>
                <span class="dot"></span>
                {{ item.status }}
              </td>
              <td class="right count">{{ item.count }}</td>
            </tr>
          }
          <tr class="total-row">
            <td><strong>Total</strong></td>
            <td class="right count"><strong>{{ total() }}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    .card { background:#fff; border-radius:12px; padding:20px; box-shadow:0 1px 4px rgba(0,0,0,.08); height:100%; }
    .verify-table { width:100%; border-collapse:collapse; font-size:13px; }
    th { text-align:left; color:#888; font-weight:500; border-bottom:1px solid #eee; padding:4px 0 8px; }
    th.right, td.right { text-align:right; }
    td { padding:6px 0; }
    .count { color:#1976d2; font-weight:600; }
    .dot { display:inline-block; width:8px; height:8px; border-radius:50%; background:#e0e0e0; margin-right:6px; }
    .clickable { cursor:pointer; border-radius:6px; }
    .clickable:hover td { background:#f0f4ff; }
    .selected td { background:#e3f0ff; }
    .total-row td { border-top:1px solid #eee; padding-top:8px; }
  `],
})
export class VerificationStatusComponent {
  @Input() statuses: VerificationStatus[] = [];
  filter = inject(DashboardFilterService);

  readonly total = computed(() =>
    this.statuses.reduce((s, v) => s + v.count, 0)
  );
}
