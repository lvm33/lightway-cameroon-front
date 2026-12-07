import type { Routes } from '@angular/router';
import { inviteGuard } from '../../core/auth/auth.guards';

/** Fonctionnalité « Authentification » : pages publiques de connexion et d'activation. */
export const AUTHENTIFICATION_ROUTES: Routes = [
  {
    path: 'connexion',
    title: 'Connexion · Lightway Administration',
    canActivate: [inviteGuard],
    loadComponent: () => import('./connexion/connexion.page').then((m) => m.ConnexionPage),
  },
  {
    // Public : la personne n'a pas encore de mot de passe.
    path: 'activation',
    title: 'Activation du compte · Lightway Administration',
    loadComponent: () => import('./activation/activation.page').then((m) => m.ActivationPage),
  },
];
