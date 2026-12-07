import type { Routes } from '@angular/router';
import { adminGuard } from './core/auth/auth.guards';
import { chargerCoquille, SECTIONS_A_VENIR } from './features/administration/administration.routes';
import { AUTHENTIFICATION_ROUTES } from './features/authentification/authentification.routes';

/**
 * Composition des fonctionnalités. Chaque fonctionnalité déclare ses routes dans son dossier ;
 * seul ce fichier les assemble, pour qu'aucune fonctionnalité n'en importe une autre.
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin' },
  ...AUTHENTIFICATION_ROUTES,
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: chargerCoquille,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'utilisateurs' },
      {
        path: 'utilisateurs',
        loadChildren: () =>
          import('./features/utilisateurs/utilisateurs.routes').then((m) => m.UTILISATEURS_ROUTES),
      },
      ...SECTIONS_A_VENIR,
      { path: '**', redirectTo: 'utilisateurs' },
    ],
  },
  { path: '**', redirectTo: 'admin' },
];
