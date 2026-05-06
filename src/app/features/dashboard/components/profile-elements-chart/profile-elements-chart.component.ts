import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgxEchartsDirective } from 'ngx-echarts';
import { EChartsOption } from 'echarts';
import { DashboardFilterService } from '../../../../core/services/dashboard-filter.service';
import { ProfileField } from '../../../../core/models/location.model';

@Component({
  selector: 'app-profile-elements-chart',
  standalone: true,
  imports: [NgxEchartsDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <h3 class="card-title">Number of Locations by Profile Element</h3>
      <div class="legend">
        <span class="dot red"></span> No
        <span class="dot green"></span> Yes
      </div>
      <div echarts
           [options]="option()"
           (chartClick)="onBarClick($event)"
           style="height:320px">
      </div>
    </div>
  `,
  styles: [`
    .card { background:#fff; border-radius:12px; padding:20px; box-shadow:0 1px 4px rgba(0,0,0,.08); }
    .card-title { margin:0 0 4px; font-size:14px; font-weight:600; color:#333; }
    .legend { display:flex; align-items:center; gap:12px; font-size:12px; color:#666; margin-bottom:4px; }
    .dot { width:10px; height:10px; border-radius:50%; display:inline-block; margin-right:4px; }
    .dot.red { background:#ef9a9a; }
    .dot.green { background:#66bb6a; }
  `],
})
export class ProfileElementsChartComponent {
  private filter = inject(DashboardFilterService);

  readonly option = computed<EChartsOption>(() => {
    const elements = this.filter.filteredProfileElements();
    const af = this.filter.attributeFilter();

    const buildSeriesData = (status: 'yes' | 'no') =>
      elements.map((e) => {
        const value = status === 'yes' ? e.yes : e.no;
        const isActive = af && af.attribute === e.attribute && af.status === status;
        return {
          value,
          itemStyle: isActive
            ? { borderColor: '#1976d2', borderWidth: 2 }
            : {},
        };
      });

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: ((params: any) => {
          const arr = Array.isArray(params) ? params : [params];
          return arr
            .map((p: any) => `${p.marker} ${p.seriesName}: ${p.value?.value ?? p.value}`)
            .join('<br>') + `<br><small>Click to filter</small>`;
        }) as any,
      },
      grid: { left: 120, right: 20, top: 10, bottom: 40 },
      xAxis: {
        type: 'value',
        name: 'Locations#',
        nameLocation: 'middle',
        nameGap: 28,
        minInterval: 1,
        axisLabel: { fontSize: 11 },
      },
      yAxis: {
        type: 'category',
        name: 'Attribute',
        nameLocation: 'middle',
        nameGap: 100,
        data: elements.map((e) => e.attribute),
        axisLabel: { fontSize: 11 },
        inverse: true,
      },
      series: [
        {
          name: 'No',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: '#ef9a9a' },
          emphasis: { focus: 'series' },
          label: { show: true, formatter: (p: any) => (p.value?.value ?? p.value) > 0 ? String(p.value?.value ?? p.value) : '' },
          data: buildSeriesData('no'),
        },
        {
          name: 'Yes',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: '#66bb6a' },
          emphasis: { focus: 'series' },
          label: { show: true, formatter: (p: any) => (p.value?.value ?? p.value) > 0 ? String(p.value?.value ?? p.value) : '' },
          data: buildSeriesData('yes'),
        },
      ],
    };
  });

  onBarClick(event: any) {
    const attribute = event.name as string;
    const status = event.seriesName.toLowerCase() as 'yes' | 'no';
    const el = this.filter
      .profileElementsOriginal()
      .find((e) => e.attribute === attribute);
    if (!el) return;
    this.filter.toggleAttributeFilter({
      attribute,
      fieldKey: el.fieldKey as ProfileField,
      status,
    });
  }
}
