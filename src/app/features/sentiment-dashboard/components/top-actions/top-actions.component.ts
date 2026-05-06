import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActionAggregate, SentimentFilterService } from '../../../../core/sentiment/sentiment-filter.service';

interface ActionRow {
  action: string;
  share: number;
  active: boolean;
  dim: boolean;
}

@Component({
  selector: 'app-top-actions',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <h3 class="card-title">Top Actions to take</h3>

      @if (rows().length === 0) {
        <div class="empty">No actions for the current filter</div>
      } @else {
        <ul class="action-list">
          @for (row of rows(); track row.action) {
            <li class="action-item"
                [class.active]="row.active"
                [class.dim]="row.dim"
                (click)="onActionClick(row.action)">
              <span class="bar"></span>
              <div class="content">
                <div class="action-text">{{ row.action }}</div>
                <div class="action-share">{{ formatPct(row.share) }}</div>
              </div>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: [`
    .card {
      background:#fff; border-radius:12px;
      box-shadow:0 1px 4px rgba(0,0,0,.08);
      padding: 16px 20px;
      min-height: 360px;
    }
    .card-title { margin:0 0 12px; font-size:14px; font-weight:600; color:#333; }

    .empty { color:#aaa; font-style: italic; padding: 24px 0; text-align:center; font-size: 13px; }

    .action-list { list-style:none; margin:0; padding:0; }
    .action-item {
      display:flex; align-items:stretch;
      padding: 8px 0; cursor: pointer;
      border-bottom: 1px solid #f0f0f0;
      transition: opacity 0.15s;
    }
    .action-item:last-child { border-bottom: none; }
    .action-item .bar {
      width: 3px; background: #f1a118; border-radius: 2px;
      margin-right: 10px; flex-shrink: 0;
    }
    .action-item .content { flex: 1; }
    .action-text { font-size: 13px; color: #222; line-height: 1.3; }
    .action-share { font-size: 12px; color: #666; margin-top: 2px; }

    .action-item:hover .action-text { color: #1976d2; }

    .action-item.dim { opacity: 0.4; }
    .action-item.dim .bar { background: #f0d4a8; }
    .action-item.active .action-text { font-weight: 600; }
    .action-item.active .bar { background: #1976d2; }
  `],
})
export class TopActionsComponent {
  filter = inject(SentimentFilterService);

  readonly rows = computed<ActionRow[]>(() => {
    const aggs = this.filter.actionAggregates();
    const active = this.filter.selectedAction();
    return aggs.map<ActionRow>((a) => ({
      action: a.action,
      share: a.share,
      active: active === a.action,
      dim: !!active && active !== a.action,
    }));
  });

  onActionClick(action: string) {
    this.filter.toggleAction(action);
  }

  formatPct(v: number): string {
    return `${(v * 100).toFixed(2)}%`;
  }
}
