// Tree-shaken echarts build. Add modules here when introducing new chart types.
import * as echarts from 'echarts/core';
import { GaugeChart, BarChart, LineChart, ScatterChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  AxisPointerComponent,
  TitleComponent,
  MarkLineComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([
  GaugeChart,
  BarChart,
  LineChart,
  ScatterChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  AxisPointerComponent,
  TitleComponent,
  MarkLineComponent,
  CanvasRenderer,
]);

export default echarts;
