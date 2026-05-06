import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgxEchartsDirective } from 'ngx-echarts';
import { EChartsOption } from 'echarts';
import {
  SENTIMENT_BUCKET_COLORS, SENTIMENT_BUCKET_DIM_COLORS,
  SentimentFilterService,
} from '../../../../core/sentiment/sentiment-filter.service';

@Component({
  selector: 'app-sentiment-trend',
  standalone: true,
  imports: [NgxEchartsDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <h3 class="card-title">Reviews and Sentiment Trend</h3>
      <div echarts [options]="option()"
           (chartClick)="onBarClick($event)"
           style="height: 320px"></div>
    </div>
  `,
  styles: [`
    .card { background:#fff; border-radius:12px; padding:16px 20px; box-shadow:0 1px 4px rgba(0,0,0,.08); }
    .card-title { margin:0 0 8px; font-size:14px; font-weight:600; color:#333; }
  `],
})
export class SentimentTrendComponent {
  private filter = inject(SentimentFilterService);

  readonly option = computed<EChartsOption>(() => {
    // All days stay visible; bars that don't pass the active filter dim.
    const allDays = this.filter.dayBucketsOriginal();
    const filteredDays = new Map(this.filter.dayBucketsFiltered().map((d) => [d.date, d]));
    const selectedDays = this.filter.selectedDateBuckets();
    const filterActive = this.filter.hasActiveFilter();

    const data = allDays.map((d) => {
      const filtered = filteredDays.get(d.date);
      const passesFilter = !filterActive || !!filtered;
      const isSelected = selectedDays.size === 0 ? passesFilter : selectedDays.has(d.date);
      const dimmed = filterActive && !isSelected;

      const bucket = (filtered?.bucket ?? d.bucket);
      const color = dimmed
        ? SENTIMENT_BUCKET_DIM_COLORS[bucket]
        : SENTIMENT_BUCKET_COLORS[bucket];

      return {
        value: filtered?.reviews ?? d.reviews,
        itemStyle: { color, borderRadius: [4, 4, 0, 0] },
        label: { show: true, opacity: dimmed ? 0.4 : 1 },
        _date: d.date,
      } as any;
    });

    const labels = allDays.map((d) => formatDay(d.date));

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: any) => {
          const arr = Array.isArray(params) ? params : [params];
          return arr
            .map((p: any) => {
              const v = (p.value && typeof p.value === 'object') ? p.value.value : p.value;
              return `<strong>${p.axisValue}</strong><br>Reviews: ${v}`;
            })
            .join('') + `<br><small>Click to filter</small>`;
        },
      },
      grid: { left: 50, right: 20, top: 30, bottom: 50 },
      xAxis: {
        type: 'category', data: labels,
        axisLabel: { fontSize: 11, color: '#444' },
        name: 'Day', nameLocation: 'middle', nameGap: 32,
      },
      yAxis: {
        type: 'value', name: 'Reviews', nameLocation: 'middle', nameGap: 28,
        minInterval: 1,
      },
      series: [
        {
          type: 'bar',
          data,
          barMaxWidth: 80,
          label: {
            show: true, position: 'top',
            formatter: (p: any) => {
              const v = (p.value && typeof p.value === 'object') ? p.value.value : p.value;
              return v ? String(v) : '';
            },
          },
        },
      ],
    };
  });

  onBarClick(event: any) {
    if (event?.componentType !== 'series') return;
    const date = event?.data?._date as string | undefined;
    if (!date) return;
    this.filter.toggleDay(date);
  }
}

function formatDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  return `${d}\n${months[m - 1]}\n${y}`;
}
