import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'locations', pathMatch: 'full' },
  {
    path: 'locations',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(
        (m) => m.DashboardComponent
      ),
  },
  {
    path: 'sentiment',
    loadComponent: () =>
      import('./features/sentiment-dashboard/sentiment-dashboard.component').then(
        (m) => m.SentimentDashboardComponent
      ),
  },
];
