import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService, URL_AUTH } from './auth.service';

/**
 * Ajoute le jeton d'accès aux appels de l'API. Sur un 401, renouvelle une fois la session
 * avec le cookie de rafraîchissement et rejoue la requête ; sinon, retour à la connexion.
 * Les routes d'authentification ne sont jamais rejouées.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/') || req.url.startsWith(URL_AUTH)) return next(req);

  const auth = inject(AuthService);
  const router = inject(Router);
  const avecJeton = (jeton: string | null) =>
    jeton ? req.clone({ setHeaders: { Authorization: `Bearer ${jeton}` } }) : req;

  return next(avecJeton(auth.jetonAcces)).pipe(
    catchError((erreur: unknown) => {
      if (!(erreur instanceof HttpErrorResponse) || erreur.status !== 401)
        return throwError(() => erreur);
      return auth.rafraichir().pipe(
        switchMap((renouvele) => {
          if (!renouvele) {
            void router.navigate(['/connexion'], { queryParams: { session: 'expiree' } });
            return throwError(() => erreur);
          }
          return next(avecJeton(auth.jetonAcces));
        }),
      );
    }),
  );
};
