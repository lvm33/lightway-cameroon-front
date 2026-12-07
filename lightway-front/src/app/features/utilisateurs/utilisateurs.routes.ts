import type { Routes } from '@angular/router';

/** Fonctionnalité « Utilisateurs » : gestion des comptes de la plateforme (UC-ADM-08). */
export const UTILISATEURS_ROUTES: Routes = [
  {
    path: '',
    title: 'Utilisateurs · Lightway Administration',
    data: { titre: 'Utilisateurs' },
    loadComponent: () => import('./liste/utilisateurs.page').then((m) => m.UtilisateursPage),
  },
];
