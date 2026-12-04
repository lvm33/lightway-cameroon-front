import type { Routes } from '@angular/router';
import { adminGuard, inviteGuard } from './core/auth/auth.guards';

const bientot = () =>
  import('./features/admin/bientot-disponible.page').then((m) => m.BientotDisponiblePage);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin' },
  {
    path: 'connexion',
    title: 'Connexion · Lightway Administration',
    canActivate: [inviteGuard],
    loadComponent: () => import('./features/connexion/connexion.page').then((m) => m.ConnexionPage),
  },
  {
    // Public : la personne n'a pas encore de mot de passe.
    path: 'activation',
    title: 'Activation du compte · Lightway Administration',
    loadComponent: () =>
      import('./features/activation/activation.page').then((m) => m.ActivationPage),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/admin-shell').then((m) => m.AdminShell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'utilisateurs' },
      {
        path: 'utilisateurs',
        title: 'Utilisateurs · Lightway Administration',
        data: { titre: 'Utilisateurs' },
        loadComponent: () =>
          import('./features/admin/utilisateurs/utilisateurs.page').then((m) => m.UtilisateursPage),
      },
      {
        path: 'carte',
        title: 'Carte · Lightway Administration',
        data: { titre: 'Carte' },
        loadComponent: bientot,
      },
      {
        path: 'signalements',
        title: 'Signalements · Lightway Administration',
        data: { titre: 'Signalements' },
        loadComponent: bientot,
      },
      {
        path: 'points-routiers',
        title: 'Points routiers · Lightway Administration',
        data: { titre: 'Points routiers' },
        loadComponent: bientot,
      },
      {
        path: 'zones-dangereuses',
        title: 'Zones dangereuses · Lightway Administration',
        data: { titre: 'Zones dangereuses' },
        loadComponent: bientot,
      },
      {
        path: 'statistiques',
        title: 'Statistiques · Lightway Administration',
        data: { titre: 'Statistiques' },
        loadComponent: bientot,
      },
      {
        path: 'journal',
        title: 'Journal · Lightway Administration',
        data: { titre: 'Journal' },
        loadComponent: bientot,
      },
      { path: '**', redirectTo: 'utilisateurs' },
    ],
  },
  { path: '**', redirectTo: 'admin' },
];
