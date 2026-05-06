import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PublishedStats } from '../../../../core/models/dashboard.model';

@Component({
  selector: 'app-published-stats',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <div class="stats-row">
        <div class="stat-item">
          <span class="stat-label">Published Posts</span>
          <span class="stat-value">{{ stats?.publishedPosts ?? '--' }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Review Requests</span>
          <span class="stat-value">{{ stats?.reviewRequests }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Photos</span>
          <span class="stat-value">{{ stats?.photos }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .card { background:#fff; border-radius:12px; padding:20px; box-shadow:0 1px 4px rgba(0,0,0,.08); height:100%; }
    .stats-row { display:flex; justify-content:space-around; align-items:center; height:100%; gap:16px; }
    .stat-item { display:flex; flex-direction:column; align-items:flex-start; gap:4px; }
    .stat-label { font-size:13px; color:#888; font-weight:400; }
    .stat-value { font-size:32px; font-weight:600; color:#222; line-height:1; }
  `],
})
export class PublishedStatsComponent {
  @Input() stats: PublishedStats | null = null;
}
