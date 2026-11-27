import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Auth (blank layout) — matched before the layout shells
  { path: 'login', loadComponent: () => import('./pages/public/login.component').then((m) => m.LoginPageComponent) },
  { path: 'registro', loadComponent: () => import('./pages/public/register.component').then((m) => m.RegisterPageComponent) },

  // App (guarded, sidebar layout)
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./components/layout/app-layout.component').then((m) => m.AppLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/app/dashboard.component').then((m) => m.DashboardPageComponent) },
      { path: 'ativos', loadComponent: () => import('./pages/app/assets.component').then((m) => m.AssetsPageComponent) },
      { path: 'incidentes', loadComponent: () => import('./pages/app/incidents.component').then((m) => m.IncidentsPageComponent) },
      { path: 'mudancas', loadComponent: () => import('./pages/app/changes.component').then((m) => m.ChangesPageComponent) },
      { path: 'licencas', loadComponent: () => import('./pages/app/licenses.component').then((m) => m.LicensesPageComponent) },
      { path: 'inventario', loadComponent: () => import('./pages/app/inventory.component').then((m) => m.InventoryPageComponent) },
      { path: 'configuracoes', loadComponent: () => import('./pages/app/settings.component').then((m) => m.SettingsPageComponent) },
    ],
  },

  // Public site (navbar + footer)
  {
    path: '',
    loadComponent: () => import('./components/layout/public-layout.component').then((m) => m.PublicLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/public/home.component').then((m) => m.HomePageComponent) },
      { path: 'recursos', loadComponent: () => import('./pages/public/features.component').then((m) => m.FeaturesPageComponent) },
      { path: 'precos', loadComponent: () => import('./pages/public/pricing.component').then((m) => m.PricingPageComponent) },
      { path: 'sobre', loadComponent: () => import('./pages/public/about.component').then((m) => m.AboutPageComponent) },
      { path: 'contato', loadComponent: () => import('./pages/public/contact.component').then((m) => m.ContactPageComponent) },
    ],
  },

  // 404
  { path: '**', loadComponent: () => import('./pages/app/not-found.component').then((m) => m.NotFoundPageComponent) },
];
