import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgxEchartsDirective } from 'ngx-echarts';
import { EChartsOption } from 'echarts';
import { DashboardFilterService } from '../../../../core/services/dashboard-filter.service';

@Component({
  selector: 'app-posts-trend',
  standalone: true,
  imports: [NgxEchartsDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <h3 class="card-title">Posts Trend</h3>
      @if (hasData()) {
        <div echarts
             [options]="option()"
             (chartClick)="onPointClick($event)"
             style="height:280px"></div>
      } @else {
        <div class="empty-state">
          <div class="y-axis-label">Posts</div>
          <p class="empty-msg">No posts data available</p>
        </div>
      }
    </div>
  `,
  styles: [`
    .card { background:#fff; border-radius:12px; padding:20px; box-shadow:0 1px 4px rgba(0,0,0,.08); height:100%; }
    .card-title { margin:0 0 8px; font-size:14px; font-weight:600; color:#333; }
    .empty-state { display:flex; align-items:center; justify-content:center; min-height:240px; position:relative; }
    .y-axis-label { writing-mode:vertical-rl; transform:rotate(180deg); font-size:11px; color:#bbb; position:absolute; left:0; }
    .empty-msg { color:#ccc; font-size:13px; }
  `],
})
export class PostsTrendComponent {
  private filter = inject(DashboardFilterService);

  readonly hasData = computed(() => this.filter.postTrendsOriginal().length > 0);

  readonly option = computed<EChartsOption>(() => {
    const original = this.filter.postTrendsOriginal();
    const filtered = this.filter.postTrendsFiltered();
    const filteredByDate = new Map(filtered.map((t) => [t.date, t.posts]));
    const selectedDate = this.filter.selectedPostDate();
    const filterActive = this.filter.hasActiveFilter();

    const dates = original.map((t) => t.date);
    const values = original.map((t) =>
      filterActive ? (filteredByDate.get(t.date) ?? 0) : t.posts
    );

    const markPointData = selectedDate
      ? [{
          name: 'Selected',
          coord: [selectedDate, values[dates.indexOf(selectedDate)] ?? 0],
          itemStyle: { color: '#d81b60' },
          label: { formatter: selectedDate, color: '#fff', fontSize: 10 },
        }]
      : [];

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          const arr = Array.isArray(params) ? params : [params];
          const p = arr[0];
          if (!p) return '';
          return `<strong>${p.axisValue}</strong><br>Posts: ${p.value}<br><small>Click to filter</small>`;
        },
      },
      grid: { left: 50, right: 20, top: 20, bottom: 50 },
      xAxis: {
        type: 'category',
        data: dates,
        boundaryGap: false,
        axisLabel: {
          fontSize: 10,
          color: '#666',
          interval: Math.max(0, Math.floor(dates.length / 8) - 1),
          formatter: (val: string) => {
            const d = new Date(val);
            const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            return `${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
          },
        },
        name: 'Year',
        nameLocation: 'middle',
        nameGap: 32,
      },
      yAxis: {
        type: 'value',
        name: 'Posts',
        nameLocation: 'middle',
        nameGap: 36,
        minInterval: 1,
      },
      series: [
        {
          type: 'line',
          data: values,
          smooth: false,
          showSymbol: false,
          symbol: 'circle',
          symbolSize: 6,
          triggerLineEvent: true,
          sampling: 'lttb',
          itemStyle: { color: '#1f4e8c' },
          lineStyle: { color: '#1f4e8c', width: 1 },
          areaStyle: { opacity: 0.12, color: '#1f4e8c' },
          emphasis: { focus: 'series', itemStyle: { color: '#d81b60' } },
          markPoint: markPointData.length
            ? { data: markPointData, symbol: 'pin', symbolSize: 36 }
            : undefined,
        },
      ],
    };
  });

  onPointClick(event: any) {
    if (event?.componentType !== 'series') return;
    const date = event?.name as string | undefined;
    if (!date) return;
    this.filter.togglePostDate(date);
  }
}
