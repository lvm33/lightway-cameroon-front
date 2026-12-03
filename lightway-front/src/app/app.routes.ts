import type { Routes } from '@angular/router';
import { adminGuard, inviteGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin' },
  {
    path: 'connexion',
    title: 'Connexion · Lightway Administration',
    canActivate: [inviteGuard],
    loadComponent: () => import('./features/connexion/connexion.page').then((m) => m.ConnexionPage),
  },
  {
    path: 'admin',
    title: 'Administration · Lightway Cameroon',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/accueil-admin.page').then((m) => m.AccueilAdminPage),
  },
  { path: '**', redirectTo: 'admin' },
];
