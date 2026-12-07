import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, of, Subject, switchMap, tap } from 'rxjs';
import type { Role } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { messageErreur } from '../../../core/erreurs/messages-erreur';
import type { OptionChoix } from '../../../shared/ui/liste-choix/liste-choix';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import {
  type CompteCree,
  initiales,
  LIBELLES_ROLE,
  nomComplet,
  type PageUtilisateurs,
  type StatutCompte,
  type UtilisateurAdmin,
} from '../model/comptes.models';
import { ComptesService } from '../model/comptes.service';

export const TAILLE_PAGE = 20;

interface Filtre<T> {
  valeur: T | undefined;
  libelle: string;
}

const FILTRES_ROLE: readonly OptionChoix<Role | undefined>[] = [
  { valeur: undefined, libelle: 'Tous les rôles', icone: 'utilisateurs', separateur: true },
  { valeur: 'CONDUCTEUR', libelle: 'Conducteurs', icone: 'volant' },
  { valeur: 'ADMINISTRATEUR', libelle: 'Administrateurs', icone: 'bouclier' },
  { valeur: 'SUPER_ADMINISTRATEUR', libelle: 'Super-administrateur', icone: 'couronne' },
];

const FILTRES_STATUT: readonly Filtre<StatutCompte>[] = [
  { valeur: undefined, libelle: 'Tous les statuts' },
  { valeur: 'ACTIF', libelle: 'Actifs' },
  { valeur: 'EN_ATTENTE', libelle: 'En attente' },
  { valeur: 'SUSPENDU', libelle: 'Suspendus' },
  { valeur: 'SUPPRIME', libelle: 'Supprimés' },
];

export type EtatListe =
  | { type: 'chargement' }
  | { type: 'erreur'; message: string }
  | { type: 'pret'; page: PageUtilisateurs };

/**
 * ViewModel de la liste des comptes (UC-ADM-08) : recherche, filtres, pagination, sélection
 * d'une fiche et création d'un administrateur. Seul le super-administrateur voit
 * « Nouvel administrateur » (RG-AUTH-07).
 */
@Injectable()
export class UtilisateursViewModel {
  private readonly comptes = inject(ComptesService);
  private readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);

  readonly #role = signal<Role | undefined>(undefined);
  readonly #statut = signal<StatutCompte | undefined>(undefined);
  readonly #saisie = signal('');
  readonly #recherche = signal('');
  readonly #page = signal(1);
  readonly #essai = signal(0);
  readonly #etat = signal<EtatListe>({ type: 'chargement' });
  readonly #selection = signal<UtilisateurAdmin | null>(null);
  readonly #creationOuverte = signal(false);

  readonly role = this.#role.asReadonly();
  readonly statut = this.#statut.asReadonly();
  readonly saisie = this.#saisie.asReadonly();
  readonly page = this.#page.asReadonly();
  readonly etat = this.#etat.asReadonly();
  readonly selection = this.#selection.asReadonly();
  readonly creationOuverte = this.#creationOuverte.asReadonly();

  readonly filtresStatut = FILTRES_STATUT;
  readonly libellesRole = LIBELLES_ROLE;
  readonly squelettes = Array.from({ length: 6 }, (_, i) => i);
  readonly nom = nomComplet;
  readonly initiales = initiales;

  readonly acteur = computed(() => {
    const u = this.auth.utilisateur();
    return u ? { id: u.id, role: u.role } : null;
  });
  readonly superAdministrateur = computed(() => this.acteur()?.role === 'SUPER_ADMINISTRATEUR');
  /** Le super-administrateur est invisible pour les administrateurs : pas de filtre pour lui. */
  readonly filtresRole = computed(() =>
    this.superAdministrateur()
      ? FILTRES_ROLE
      : FILTRES_ROLE.filter((f) => f.valeur !== 'SUPER_ADMINISTRATEUR'),
  );
  readonly filtresActifs = computed(
    () => !!this.#role() || !!this.#statut() || !!this.#recherche(),
  );
  readonly elements = computed(() => {
    const etat = this.#etat();
    return etat.type === 'pret' ? etat.page.elements : null;
  });
  readonly erreurListe = computed(() => {
    const etat = this.#etat();
    return etat.type === 'erreur' ? etat.message : '';
  });
  readonly total = computed(() => {
    const etat = this.#etat();
    return etat.type === 'pret' ? etat.page.total : null;
  });
  readonly resume = computed(() => {
    const etat = this.#etat();
    if (etat.type !== 'pret' || etat.page.total === 0) return '';
    const { page, taille, total, elements } = etat.page;
    const debut = (page - 1) * taille + 1;
    return `${debut}–${debut + elements.length - 1} sur ${total}`;
  });
  readonly dernierePage = computed(() => {
    const etat = this.#etat();
    return etat.type !== 'pret' || etat.page.page * etat.page.taille >= etat.page.total;
  });

  readonly #frappes = new Subject<string>();

  constructor() {
    this.#frappes.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((texte) => {
      this.#recherche.set(texte.trim());
      this.#page.set(1);
    });

    const filtre = computed(() => ({
      role: this.#role(),
      statut: this.#statut(),
      recherche: this.#recherche(),
      page: this.#page(),
      taille: TAILLE_PAGE,
      essai: this.#essai(),
    }));
    toObservable(filtre)
      .pipe(
        tap(() => this.#etat.set({ type: 'chargement' })),
        switchMap(({ essai: _essai, ...f }) =>
          this.comptes.lister(f).pipe(
            map((page): EtatListe => ({ type: 'pret', page })),
            catchError((e: unknown) =>
              of<EtatListe>({
                type: 'erreur',
                message: messageErreur(e, 'La liste des comptes n’a pas pu être chargée.').message,
              }),
            ),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((etat) => this.#etat.set(etat));
  }

  /** Numéro de la ligne dans l'ensemble des résultats, sur deux chiffres (01, 02…). */
  numero(index: number): string {
    const etat = this.#etat();
    const debut = etat.type === 'pret' ? (etat.page.page - 1) * etat.page.taille : 0;
    return String(debut + index + 1).padStart(2, '0');
  }

  rechercher(texte: string): void {
    this.#saisie.set(texte);
    this.#frappes.next(texte);
  }

  filtrerRole(role: Role | undefined): void {
    this.#role.set(role);
    this.#page.set(1);
  }

  filtrerStatut(statut: StatutCompte | undefined): void {
    this.#statut.set(statut);
    this.#page.set(1);
  }

  effacerFiltres(): void {
    this.#role.set(undefined);
    this.#statut.set(undefined);
    this.#saisie.set('');
    this.#recherche.set('');
    this.#page.set(1);
  }

  changerPage(delta: number): void {
    this.#page.update((p) => Math.max(1, p + delta));
  }

  reessayer(): void {
    this.#essai.update((n) => n + 1);
  }

  ouvrir(utilisateur: UtilisateurAdmin): void {
    this.#selection.set(utilisateur);
  }

  fermerFiche(): void {
    this.#selection.set(null);
  }

  ouvrirCreation(): void {
    this.#creationOuverte.set(true);
  }

  fermerCreation(): void {
    this.#creationOuverte.set(false);
  }

  apresMiseAJour(compte: UtilisateurAdmin): void {
    this.#etat.update((etat) =>
      etat.type === 'pret'
        ? {
            ...etat,
            page: {
              ...etat.page,
              elements: etat.page.elements.map((u) => (u.id === compte.id ? compte : u)),
            },
          }
        : etat,
    );
  }

  apresSuppression(): void {
    this.reessayer();
  }

  apresCreation({ utilisateur, invitationEnvoyee }: CompteCree): void {
    if (invitationEnvoyee)
      this.toasts.afficher(`Compte créé. Lien d’activation envoyé à ${utilisateur.email}.`);
    else
      this.toasts.afficher(
        'Compte créé, mais l’e-mail n’est pas parti. Renvoyez le lien depuis sa fiche.',
        'erreur',
      );
    this.reessayer();
  }
}
