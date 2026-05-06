import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgxEchartsDirective } from 'ngx-echarts';
import { EChartsOption } from 'echarts';
import { DashboardFilterService } from '../../../../core/services/dashboard-filter.service';

@Component({
  selector: 'app-completion-score',
  standalone: true,
  imports: [NgxEchartsDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <h3 class="card-title">Average Completion Score</h3>
      <div echarts [options]="option()" style="height:180px"></div>
    </div>
  `,
  styles: [`
    .card { background:#fff; border-radius:12px; padding:20px; box-shadow:0 1px 4px rgba(0,0,0,.08); }
    .card-title { margin:0 0 8px; font-size:14px; font-weight:600; color:#333; }
  `],
})
export class CompletionScoreComponent {
  private filter = inject(DashboardFilterService);

  readonly option = computed<EChartsOption>(() => {
    const value = this.filter.filteredScore();
    const color = this.colorForScore(value);
    return {
      series: [{
        type: 'gauge',
        startAngle: 180,
        endAngle: 0,
        min: 0,
        max: 100,
        radius: '100%',
        center: ['50%', '80%'],
        axisLine: {
          lineStyle: {
            width: 18,
            color: [[1, '#eeeeee']],
          },
        },
        progress: {
          show: true,
          width: 18,
          itemStyle: { color },
        },
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: {
          distance: -45,
          color: '#999',
          fontSize: 11,
          formatter: (v: number) => (v === 0 ? '0%' : v === 100 ? '100%' : ''),
        },
        detail: {
          valueAnimation: true,
          formatter: '{value}%',
          fontSize: 26,
          fontWeight: 'bold',
          color,
          offsetCenter: [0, '-10%'],
        },
        data: [{ value }],
      }],
    };
  });

  private colorForScore(value: number): string {
    if (value < 30) return '#ef5350';
    if (value < 50) return '#ff9800';
    if (value < 75) return '#ffd54f';
    return '#66bb6a';
  }
}
