import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatChipsModule } from '@angular/material/chips';

import { DashboardService } from '../../core/services/dashboard.service';
import { DashboardFilterService } from '../../core/services/dashboard-filter.service';
import { DashboardData } from '../../core/models/dashboard.model';

import { SidebarComponent } from './components/sidebar/sidebar.component';
import { VerificationStatusComponent } from './components/verification-status/verification-status.component';
import { CompletionScoreComponent } from './components/completion-score/completion-score.component';
import { PublishedStatsComponent } from './components/published-stats/published-stats.component';
import { ProfileElementsChartComponent } from './components/profile-elements-chart/profile-elements-chart.component';
import { PostsTrendComponent } from './components/posts-trend/posts-trend.component';
import { LocationsTableComponent } from './components/locations-table/locations-table.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatChipsModule,
    SidebarComponent,
    VerificationStatusComponent,
    CompletionScoreComponent,
    PublishedStatsComponent,
    ProfileElementsChartComponent,
    PostsTrendComponent,
    LocationsTableComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent implements OnInit {
  private dashboardService = inject(DashboardService);
  filter = inject(DashboardFilterService);

  rawData = signal<DashboardData | null>(null);
  isLoading = signal(true);

  ngOnInit() {
    this.dashboardService.loadDashboard().subscribe((data) => {
      this.rawData.set(data);
      this.filter.setData(data.locationGroups, data.profileElements, data.postTrends);
      this.isLoading.set(false);
    });
  }
}
