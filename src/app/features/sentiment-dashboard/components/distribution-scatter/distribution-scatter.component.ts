import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgxEchartsDirective } from 'ngx-echarts';
import { EChartsOption } from 'echarts';
import { SentimentFilterService } from '../../../../core/sentiment/sentiment-filter.service';

const CATEGORY_COLORS = ['#1aa6e6', '#0c3a44', '#7367c5', '#e8a32a', '#e84e1c', '#1ea64f', '#b2618c'];

@Component({
  selector: 'app-distribution-scatter',
  standalone: true,
  imports: [NgxEchartsDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <h3 class="card-title">Distribution by Volume and Sentiment</h3>
      <div echarts [options]="option()"
           (chartClick)="onPointClick($event)"
           style="height: 360px"></div>
    </div>
  `,
  styles: [`
    .card { background:#fff; border-radius:12px; padding:16px 20px; box-shadow:0 1px 4px rgba(0,0,0,.08); }
    .card-title { margin:0 0 8px; font-size:14px; font-weight:600; color:#333; }
  `],
})
export class DistributionScatterComponent {
  private filter = inject(SentimentFilterService);

  readonly option = computed<EChartsOption>(() => {
    // Stable positions across the full dataset; the active filter dims
    // categories that don't pass it (clicked category stays bright).
    const categories = this.filter.categoryDistributionsOriginal();
    const active = this.filter.selectedCategory();
    const filterActive = this.filter.hasActiveFilter();
    const passingCats = new Set(
      this.filter.categoryDistributionsFiltered().map((c) => c.category),
    );
    const dim = 0.25;

    const data = categories.map((c, i) => {
      const passes = passingCats.has(c.category);
      const isActive = active ? c.category === active : passes;
      const dimmed = filterActive && !isActive;
      return {
        name: c.category,
        value: [c.avgSentiment, c.reviewsShare * 100],
        symbolSize: Math.max(28, 16 + c.reviews * 16),
        itemStyle: {
          color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
          opacity: dimmed ? dim : 1,
        },
        label: {
          show: true,
          position: 'bottom' as const,
          formatter: c.category,
          color: '#555',
          fontSize: 11,
          opacity: dimmed ? dim : 1,
        },
      };
    });

    return {
      tooltip: {
        trigger: 'item',
        formatter: (p: any) => {
          const v = p.value as number[];
          return `<strong>${p.name}</strong><br>` +
                 `Avg sentiment: ${v[0].toFixed(2)}<br>` +
                 `Reviews%: ${v[1].toFixed(0)}%<br>` +
                 `<small>Click to filter</small>`;
        },
      },
      grid: { left: 60, right: 30, top: 20, bottom: 50 },
      xAxis: {
        type: 'value', name: 'Average Sentiment', nameLocation: 'middle', nameGap: 28,
        min: 0, max: 5, splitLine: { show: true, lineStyle: { type: 'dashed', color: '#eee' } },
      },
      yAxis: {
        type: 'value', name: 'Reviews%', nameLocation: 'middle', nameGap: 40,
        axisLabel: { formatter: '{value}%' },
        splitLine: { show: true, lineStyle: { type: 'dashed', color: '#eee' } },
      },
      // Shift overlapping category labels apart vertically.
      labelLayout: { hideOverlap: false, moveOverlap: 'shiftY' } as any,
      series: [
        {
          type: 'scatter',
          data,
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { color: '#bbb', type: 'dashed' },
            data: [{ xAxis: 3 } as any],
            label: { show: false },
          },
        },
      ],
    };
  });

  onPointClick(event: any) {
    if (event?.componentType !== 'series') return;
    this.filter.toggleCategory(event.name as string);
  }
}
