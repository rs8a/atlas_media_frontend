import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { ConfirmDialogComponent } from './dialog/confirm-dialog.component';
import { UrlsDialogComponent } from './dialog/urls-dialog.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, ConfirmDialogComponent, UrlsDialogComponent],
  template: `
    <div class="layout-wrapper">
      <!-- Sidebar -->
      <aside class="sidebar" [class.collapsed]="isSidebarCollapsed">
        <div class="sidebar-header">
          <div class="logo">
            <img 
              *ngIf="!isSidebarCollapsed" 
              src="/atlas_logo.svg" 
              alt="Atlas Logo" 
              class="logo-img logo-full"
            />
            <img 
              *ngIf="isSidebarCollapsed" 
              src="/atlas_isot.svg" 
              alt="Atlas" 
              class="logo-img logo-icon"
            />
          </div>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/dashboard" routerLinkActive="active" class="nav-item">
            <i class="fa-solid fa-chart-line icon"></i>
            <span class="label" *ngIf="!isSidebarCollapsed">Dashboard</span>
          </a>
          <a routerLink="/channels" routerLinkActive="active" class="nav-item">
            <i class="fa-solid fa-satellite-dish icon"></i>
            <span class="label" *ngIf="!isSidebarCollapsed">Canales</span>
          </a>
          <a routerLink="/users" routerLinkActive="active" class="nav-item">
            <i class="fa-solid fa-users icon"></i>
            <span class="label" *ngIf="!isSidebarCollapsed">Usuarios</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <button class="collapse-btn" (click)="toggleSidebar()">
             <i class="fa-solid icon" [class.fa-angles-left]="!isSidebarCollapsed" [class.fa-angles-right]="isSidebarCollapsed"></i>
             <span *ngIf="!isSidebarCollapsed">Colapsar</span>
          </button>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="main-content">
        <header class="topbar">
          <div class="topbar-left">
            <div class="breadcrumbs">
              <span class="muted">Atlas</span>
              <span class="separator">/</span>
              <span class="current">{{ getPageTitle() }}</span>
            </div>
          </div>
          <div class="topbar-right">
            <button class="icon-btn" (click)="themeService.toggleTheme()">
              <i class="fa-solid" [class.fa-moon]="!themeService.isDarkMode()" [class.fa-sun]="themeService.isDarkMode()"></i>
            </button>
            <button class="icon-btn logout" (click)="authService.logout()" title="Cerrar Sesión">
              <i class="fa-solid fa-power-off"></i>
            </button>
            <div class="user-profile">
              <div class="user-info">
                <span class="user-name">{{ authService.currentUser()?.username }}</span>
                <span class="user-role">{{ authService.currentUser()?.role || 'Admin' }}</span>
              </div>
              <div class="avatar-wrapper">
                 <div class="avatar">{{ authService.currentUser()?.username?.[0]?.toUpperCase() }}</div>
                 <span class="chevron">▾</span>
              </div>
            </div>
          </div>
        </header>

        <div class="content-view">
          <router-outlet></router-outlet>
        </div>
      </main>

      <app-confirm-dialog></app-confirm-dialog>
      <app-urls-dialog></app-urls-dialog>
    </div>
  `,
  styles: [`
    .layout-wrapper {
      display: flex;
      height: 100vh;
      overflow: hidden;
    }

    .sidebar {
      width: 260px;
      background: var(--surface);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      transition: width 0.3s ease;
      z-index: 100;

      &.collapsed {
        width: 80px;
      }
    }

    .sidebar-header {
      padding: 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border);
    }

    .logo {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      font-weight: 700;
      color: var(--primary);
      padding-left: 0.5rem;
      width: 100%;
      
      .logo-img {
        height: auto;
        max-width: 100%;
        transition: opacity 0.3s ease;
        object-fit: contain;
        
        &.logo-full {
          height: 35px;
          width: auto;
          max-width: 140px;
        }
        
        &.logo-icon {
          height: 35px;
          width: auto;
          max-width: 50px;
        }
      }
    }

    .sidebar.collapsed .logo {
      padding-left: 0;
      justify-content: center;
    }

    .dark .logo .logo-img {
      filter: brightness(1.3) contrast(1.1);
    }

    .collapse-btn {
      background: transparent;
      color: var(--text-muted);
      font-size: 1rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      &:hover { color: var(--text); }
    }

    .sidebar-nav {
      flex: 1;
      padding: 1.5rem 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 0.85rem 1.25rem;
      color: #64748b;
      text-decoration: none;
      border-radius: 12px;
      transition: all 0.2s ease;
      font-weight: 500;
      font-size: 0.95rem;

      .icon { width: 1.25rem; font-size: 1.1rem; display: flex; align-items: center; justify-content: center; opacity: 0.7; }
      
      &:hover {
        background: #f1f5f9;
        color: #1e293b;
      }

      &.active {
        background: #f1f5f9;
        color: #0f172a;
        font-weight: 600;
        .icon { opacity: 1; }
      }
    }

    .dark .nav-item:hover { background: #1e293b; color: white; }
    .dark .nav-item.active { background: #1e293b; color: white; }

    .sidebar-footer {
      padding: 1.5rem;
      border-top: 1px solid var(--border);
    }

    .btn-logout {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      background: transparent;
      color: var(--danger);
      font-weight: 500;
      &:hover { background: rgba(239, 68, 68, 0.1); }
    }

    .main-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: var(--bg);
    }

    .topbar {
      height: 70px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 2rem;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
    }

    .breadcrumbs {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.9rem;
      font-weight: 500;
      .muted { color: var(--text-muted); }
      .current { color: var(--text); font-weight: 600; }
      .separator { color: #cbd5e1; }
    }

    .topbar-right {
      display: flex;
      align-items: center;
      gap: 1.25rem;
    }

    .icon-btn {
      background: transparent;
      border: none;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
      color: var(--text-muted);
      border-radius: 8px;
      position: relative;
      &:hover { background: var(--bg); color: var(--text); }

      &.logout {
        color: var(--danger);
        &:hover { background: rgba(239, 68, 68, 0.1); }
      }
    }

    .user-profile {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding-left: 0.5rem;
      cursor: pointer;
      
      .user-info {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        .user-name { font-weight: 600; font-size: 0.9rem; line-height: 1.2; }
        .user-role { font-size: 0.75rem; color: var(--text-muted); font-weight: 500; }
      }

      .avatar-wrapper {
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }

      .avatar {
        width: 36px;
        height: 36px;
        background: #ffedd5;
        color: #ea580c;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 700;
        font-size: 0.9rem;
      }

      .chevron { color: var(--text-muted); font-size: 0.8rem; }
    }

    .content-view {
      flex: 1;
      padding: 2.5rem 3rem;
      overflow-y: auto;
      max-width: 1600px;
      width: 100%;
      margin: 0 auto;
    }
  `]
})
export class MainLayoutComponent {
  isSidebarCollapsed = false;

  constructor(
    public authService: AuthService,
    public themeService: ThemeService,
    private router: Router
  ) {}

  toggleSidebar() {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  getPageTitle(): string {
    const url = this.router.url;
    if (url.includes('dashboard')) return 'Dashboard';
    if (url.includes('channels/new')) return 'Nuevo Canal';
    if (url.includes('channels/')) return 'Detalles del Canal';
    if (url.includes('channels')) return 'Canales';
    if (url.includes('users')) return 'Usuarios';
    if (url.includes('settings')) return 'Configuración';
    return 'Panel de Control';
  }
}
