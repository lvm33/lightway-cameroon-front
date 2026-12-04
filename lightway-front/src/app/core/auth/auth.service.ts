import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import {
  catchError,
  finalize,
  map,
  type Observable,
  of,
  shareReplay,
  switchMap,
  throwError,
} from 'rxjs';
import {
  estAdministrateur,
  type JetonsDto,
  type SecondFacteurRequisDto,
  type Session,
} from './auth.models';

export const URL_AUTH = '/api/v1/auth';

/** Levée quand un compte non administrateur se connecte sur l'espace d'administration. */
export class AccesReserveError extends Error {
  constructor() {
    super('Cet espace est réservé aux administrateurs.');
    this.name = 'AccesReserveError';
  }
}

export type ResultatConnexion = 'connecte' | 'second-facteur';

/** Libellé de l'appareil affiché dans la liste des sessions (128 caractères au plus). */
export function decrireAppareil(userAgent: string = globalThis.navigator?.userAgent ?? ''): string {
  const navigateur = /Edg\//.test(userAgent)
    ? 'Edge'
    : /Firefox\//.test(userAgent)
      ? 'Firefox'
      : /Chrome\//.test(userAgent)
        ? 'Chrome'
        : /Safari\//.test(userAgent)
          ? 'Safari'
          : 'Navigateur';
  const systeme = /Windows/.test(userAgent)
    ? 'Windows'
    : /Mac OS X/.test(userAgent)
      ? 'macOS'
      : /Android/.test(userAgent)
        ? 'Android'
        : /Linux/.test(userAgent)
          ? 'Linux'
          : 'web';
  return `Administration web – ${navigateur} – ${systeme}`.slice(0, 128);
}

/**
 * Session de l'espace d'administration. Le jeton d'accès reste en mémoire (jamais dans le
 * stockage du navigateur) ; le jeton de rafraîchissement est un cookie HttpOnly posé par
 * le serveur, ce qui permet de restaurer la session au rechargement de la page.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly etat = signal<Session | null>(null);
  private renouvellementEnCours: Observable<boolean> | null = null;

  readonly session = this.etat.asReadonly();
  readonly utilisateur = computed(() => this.etat()?.utilisateur ?? null);
  readonly estConnecte = computed(() => estAdministrateur(this.etat()?.utilisateur.role));

  get jetonAcces(): string | null {
    return this.etat()?.accessToken ?? null;
  }

  /** Étape 1 : identifiants. Un administrateur reçoit ensuite un code par e-mail. */
  connecter(identifiant: string, motDePasse: string): Observable<ResultatConnexion> {
    return this.http
      .post<JetonsDto | SecondFacteurRequisDto>(`${URL_AUTH}/login`, {
        identifiant,
        motDePasse,
        appareil: decrireAppareil(),
      })
      .pipe(
        switchMap((reponse) =>
          'secondFacteurRequis' in reponse
            ? of<ResultatConnexion>('second-facteur')
            : this.ouvrir(reponse),
        ),
      );
  }

  /** Étape 2 : code de second facteur reçu par e-mail. */
  validerSecondFacteur(identifiant: string, code: string): Observable<ResultatConnexion> {
    return this.http
      .post<JetonsDto>(`${URL_AUTH}/login/second-factor`, {
        identifiant,
        code,
        appareil: decrireAppareil(),
      })
      .pipe(switchMap((jetons) => this.ouvrir(jetons)));
  }

  /**
   * Renouvelle le jeton d'accès avec le cookie de rafraîchissement. Les appels simultanés
   * partagent la même requête (le jeton est à usage unique côté serveur).
   */
  rafraichir(): Observable<boolean> {
    this.renouvellementEnCours ??= this.http.post<JetonsDto>(`${URL_AUTH}/refresh`, {}).pipe(
      map((jetons) => {
        if (!estAdministrateur(jetons.utilisateur.role)) {
          this.etat.set(null);
          return false;
        }
        this.etat.set({ accessToken: jetons.accessToken, utilisateur: jetons.utilisateur });
        return true;
      }),
      catchError(() => {
        this.etat.set(null);
        return of(false);
      }),
      finalize(() => (this.renouvellementEnCours = null)),
      shareReplay(1),
    );
    return this.renouvellementEnCours;
  }

  /**
   * Active un compte d'administrateur avec le jeton du lien reçu par e-mail : l'administrateur
   * choisit son mot de passe, puis se connecte normalement (second facteur compris).
   */
  activerCompte(jeton: string, motDePasse: string): Observable<void> {
    return this.http.post<void>(`${URL_AUTH}/invitation/accept`, { jeton, motDePasse });
  }

  /** Ferme la session côté serveur (le cookie est supprimé), puis localement. */
  deconnecter(): Observable<void> {
    return this.http.post<void>(`${URL_AUTH}/logout`, {}).pipe(
      catchError(() => of(undefined)),
      map(() => undefined),
      finalize(() => this.etat.set(null)),
    );
  }

  private ouvrir(jetons: JetonsDto): Observable<ResultatConnexion> {
    if (!estAdministrateur(jetons.utilisateur.role)) {
      // Un conducteur n'a rien à faire ici : sa session tout juste ouverte est refermée.
      return this.http.post<void>(`${URL_AUTH}/logout`, {}).pipe(
        catchError(() => of(undefined)),
        switchMap(() => throwError(() => new AccesReserveError())),
      );
    }
    this.etat.set({ accessToken: jetons.accessToken, utilisateur: jetons.utilisateur });
    return of<ResultatConnexion>('connecte');
  }
}
