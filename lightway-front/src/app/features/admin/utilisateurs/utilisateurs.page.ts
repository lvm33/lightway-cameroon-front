import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, of, Subject, switchMap, tap } from 'rxjs';
import type { Role } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { messageErreur } from '../../../core/auth/messages-erreur';
import {
  type CompteCree,
  initiales,
  LIBELLES_ROLE,
  nomComplet,
  type PageUtilisateurs,
  type StatutCompte,
  type UtilisateurAdmin,
} from '../../../core/comptes/comptes.models';
import { ComptesService } from '../../../core/comptes/comptes.service';
import { DatePipe } from '../../../shared/format/date.pipe';
import { Icone } from '../../../shared/icone/icone';
import { ListeChoix, type OptionChoix } from '../../../shared/liste-choix/liste-choix';
import { ToastService } from '../../../shared/toast/toast.service';
import { CreationAdministrateurDialog } from './creation-administrateur.dialog';
import { FicheUtilisateur } from './fiche-utilisateur';
import { StatutCompteBadge } from './statut-compte';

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

type Etat =
  | { type: 'chargement' }
  | { type: 'erreur'; message: string }
  | { type: 'pret'; page: PageUtilisateurs };

/**
 * Comptes de la plateforme (UC-ADM-08) : recherche, filtres, pagination et fiche de chaque
 * compte. Seul le super-administrateur voit « Nouvel administrateur » (RG-AUTH-07).
 */
@Component({
  selector: 'lw-utilisateurs-page',
  imports: [
    Icone,
    ListeChoix,
    DatePipe,
    StatutCompteBadge,
    FicheUtilisateur,
    CreationAdministrateurDialog,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './utilisateurs.page.html',
  styleUrl: './utilisateurs.page.css',
})
export class UtilisateursPage {
  private readonly comptes = inject(ComptesService);
  private readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);

  /** Le super-administrateur est invisible pour les administrateurs : pas de filtre pour lui. */
  protected readonly filtresRole = computed(() =>
    this.superAdministrateur()
      ? FILTRES_ROLE
      : FILTRES_ROLE.filter((f) => f.valeur !== 'SUPER_ADMINISTRATEUR'),
  );
  protected readonly filtresStatut = FILTRES_STATUT;
  protected readonly libellesRole = LIBELLES_ROLE;
  protected readonly squelettes = Array.from({ length: 6 }, (_, i) => i);

  protected readonly role = signal<Role | undefined>(undefined);
  protected readonly statut = signal<StatutCompte | undefined>(undefined);
  protected readonly saisie = signal('');
  private readonly recherche = signal('');
  protected readonly page = signal(1);
  private readonly essai = signal(0);

  protected readonly etat = signal<Etat>({ type: 'chargement' });
  protected readonly selection = signal<UtilisateurAdmin | null>(null);
  protected readonly creationOuverte = signal(false);

  protected readonly acteur = computed(() => {
    const u = this.auth.utilisateur();
    return u ? { id: u.id, role: u.role } : null;
  });
  protected readonly superAdministrateur = computed(
    () => this.acteur()?.role === 'SUPER_ADMINISTRATEUR',
  );
  protected readonly filtresActifs = computed(
    () => !!this.role() || !!this.statut() || !!this.recherche(),
  );
  protected readonly elements = computed(() => {
    const etat = this.etat();
    return etat.type === 'pret' ? etat.page.elements : null;
  });
  protected readonly erreurListe = computed(() => {
    const etat = this.etat();
    return etat.type === 'erreur' ? etat.message : '';
  });
  protected readonly total = computed(() => {
    const etat = this.etat();
    return etat.type === 'pret' ? etat.page.total : null;
  });
  protected readonly resume = computed(() => {
    const etat = this.etat();
    if (etat.type !== 'pret' || etat.page.total === 0) return '';
    const { page, taille, total, elements } = etat.page;
    const debut = (page - 1) * taille + 1;
    return `${debut}–${debut + elements.length - 1} sur ${total}`;
  });
  protected readonly dernierePage = computed(() => {
    const etat = this.etat();
    return etat.type !== 'pret' || etat.page.page * etat.page.taille >= etat.page.total;
  });

  private readonly frappes = new Subject<string>();

  constructor() {
    this.frappes.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((texte) => {
      this.recherche.set(texte.trim());
      this.page.set(1);
    });

    const filtre = computed(() => ({
      role: this.role(),
      statut: this.statut(),
      recherche: this.recherche(),
      page: this.page(),
      taille: TAILLE_PAGE,
      essai: this.essai(),
    }));
    toObservable(filtre)
      .pipe(
        tap(() => this.etat.set({ type: 'chargement' })),
        switchMap(({ essai: _essai, ...f }) =>
          this.comptes.lister(f).pipe(
            map((page): Etat => ({ type: 'pret', page })),
            catchError((e: unknown) =>
              of<Etat>({
                type: 'erreur',
                message: messageErreur(e, 'La liste des comptes n’a pas pu être chargée.').message,
              }),
            ),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((etat) => this.etat.set(etat));
  }

  protected nom = nomComplet;
  protected initiales = initiales;

  protected rechercher(texte: string): void {
    this.saisie.set(texte);
    this.frappes.next(texte);
  }

  protected filtrerRole(role: Role | undefined): void {
    this.role.set(role);
    this.page.set(1);
  }

  /** Numéro de la ligne dans l'ensemble des résultats, sur deux chiffres (01, 02…). */
  protected numero(index: number): string {
    const etat = this.etat();
    const debut = etat.type === 'pret' ? (etat.page.page - 1) * etat.page.taille : 0;
    return String(debut + index + 1).padStart(2, '0');
  }

  protected filtrerStatut(statut: StatutCompte | undefined): void {
    this.statut.set(statut);
    this.page.set(1);
  }

  protected effacerFiltres(): void {
    this.role.set(undefined);
    this.statut.set(undefined);
    this.saisie.set('');
    this.recherche.set('');
    this.page.set(1);
  }

  protected changerPage(delta: number): void {
    this.page.update((p) => Math.max(1, p + delta));
  }

  protected reessayer(): void {
    this.essai.update((n) => n + 1);
  }

  protected ouvrir(utilisateur: UtilisateurAdmin): void {
    this.selection.set(utilisateur);
  }

  protected apresMiseAJour(compte: UtilisateurAdmin): void {
    this.etat.update((etat) =>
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

  protected apresSuppression(): void {
    this.reessayer();
  }

  protected apresCreation({ utilisateur, invitationEnvoyee }: CompteCree): void {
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
