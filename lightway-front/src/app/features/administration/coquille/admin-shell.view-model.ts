import { computed, DestroyRef, inject, Injectable, type Signal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { LIBELLES_ROLE } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import type { NomIcone } from '../../../shared/ui/icone/icone';
import { ToastService } from '../../../shared/ui/toast/toast.service';

interface EntreeNavigation {
  chemin: string;
  libelle: string;
  icone: NomIcone;
}

export const NAVIGATION: readonly EntreeNavigation[] = [
  { chemin: 'carte', libelle: 'Carte', icone: 'carte' },
  { chemin: 'signalements', libelle: 'Signalements', icone: 'signalements' },
  { chemin: 'points-routiers', libelle: 'Points routiers', icone: 'points' },
  { chemin: 'zones-dangereuses', libelle: 'Zones dangereuses', icone: 'zones' },
  { chemin: 'statistiques', libelle: 'Statistiques', icone: 'statistiques' },
  { chemin: 'utilisateurs', libelle: 'Utilisateurs', icone: 'utilisateurs' },
  { chemin: 'journal', libelle: 'Journal', icone: 'journal' },
];

/** Préférence mémorisée : barre latérale réduite aux icônes sur grand écran. */
const CLE_BARRE_REDUITE = 'lw-barre-reduite';

/** Vrai tant que la requête média correspond ; suit les changements de taille d'écran. */
function requeteMedia(requete: string, destroyRef: DestroyRef): Signal<boolean> {
  const liste = globalThis.matchMedia?.(requete);
  const correspond = signal(liste?.matches ?? false);
  const suivre = (event: MediaQueryListEvent) => correspond.set(event.matches);
  liste?.addEventListener('change', suivre);
  destroyRef.onDestroy(() => liste?.removeEventListener('change', suivre));
  return correspond.asReadonly();
}

function feuille(snapshot: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
  let courant = snapshot;
  while (courant.firstChild) courant = courant.firstChild;
  return courant;
}

/**
 * ViewModel du cadre de l'administration : navigation, barre latérale (réduite au choix sur
 * grand écran, toujours sur tablette, en tiroir sur mobile), titre de la page, compte connecté.
 */
@Injectable()
export class AdminShellViewModel {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly navigation = NAVIGATION;

  readonly #menuOuvert = signal(false);
  /** Choix de l'utilisateur sur grand écran, mémorisé d'une visite à l'autre. */
  readonly #reduite = signal(globalThis.localStorage?.getItem(CLE_BARRE_REDUITE) === 'oui');
  readonly #sortie = signal(false);

  readonly menuOuvert = this.#menuOuvert.asReadonly();
  readonly reduite = this.#reduite.asReadonly();
  readonly sortie = this.#sortie.asReadonly();

  private readonly tablette = requeteMedia(
    '(min-width: 600px) and (max-width: 1023px)',
    this.destroyRef,
  );
  private readonly mobile = requeteMedia('(max-width: 599px)', this.destroyRef);
  /** Barre aux icônes : sur tablette, ou sur grand écran si l'utilisateur l'a réduite. */
  readonly compacte = computed(() => !this.mobile() && (this.tablette() || this.#reduite()));

  readonly nom = computed(() => {
    const u = this.auth.utilisateur();
    return u ? `${u.prenom} ${u.nom}` : '';
  });
  readonly initiale = computed(() => this.auth.utilisateur()?.prenom.charAt(0).toUpperCase() ?? '');
  readonly role = computed(() => {
    const role = this.auth.utilisateur()?.role;
    return role ? LIBELLES_ROLE[role] : '';
  });

  readonly titre = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => (feuille(this.router.routerState.snapshot.root).data['titre'] as string) ?? ''),
    ),
    { initialValue: '' },
  );

  ouvrirMenu(): void {
    this.#menuOuvert.set(true);
  }

  fermerMenu(): void {
    this.#menuOuvert.set(false);
  }

  basculerBarre(): void {
    this.#reduite.update((reduite) => !reduite);
    globalThis.localStorage?.setItem(CLE_BARRE_REDUITE, this.#reduite() ? 'oui' : 'non');
  }

  notifications(): void {
    this.toasts.afficher('Aucune nouvelle notification.', 'info');
  }

  deconnecter(): void {
    this.#sortie.set(true);
    this.auth.deconnecter().subscribe(() => void this.router.navigate(['/connexion']));
  }
}
