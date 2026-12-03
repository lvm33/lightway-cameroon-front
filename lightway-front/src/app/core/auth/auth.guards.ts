import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

/** Espace d'administration : session d'administrateur exigée, sinon page de connexion. */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.estConnecte()) return true;
  return auth
    .rafraichir()
    .pipe(
      map(
        (ok) => ok || router.createUrlTree(['/connexion'], { queryParams: { retour: state.url } }),
      ),
    );
};

/** Page de connexion : un administrateur déjà connecté va directement à l'administration. */
export const inviteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.estConnecte() ? inject(Router).createUrlTree(['/admin']) : true;
};
