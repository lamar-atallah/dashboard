import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavItem { label: string; short: string; route: string; }

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
})
export class SidebarComponent {
  collapsed = signal(true);

  navItems: NavItem[] = [
    { label: 'Locations', short: 'L', route: '/locations' },
    { label: 'Sentiment', short: 'S', route: '/sentiment' },
  ];

  toggle() { this.collapsed.set(!this.collapsed()); }
}
