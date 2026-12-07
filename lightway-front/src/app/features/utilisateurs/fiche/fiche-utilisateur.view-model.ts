import { computed, inject, Injectable, linkedSignal, type Signal, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { finalize, type Observable, Subject } from 'rxjs';
import { messageErreur } from '../../../core/erreurs/messages-erreur';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import {
  type Acteur,
  droitsSur,
  estRoleAdministration,
  initiales,
  type Langue,
  LIBELLES_LANGUE,
  LIBELLES_ROLE,
  type ModificationUtilisateur,
  nomComplet,
  type UtilisateurAdmin,
} from '../model/comptes.models';
import { ComptesService } from '../model/comptes.service';

export type VueFiche = 'consultation' | 'modification' | 'suspension' | 'suppression';

/** Entrées de la vue, transmises sous forme de signaux. */
export interface EntreesFiche {
  utilisateur: Signal<UtilisateurAdmin>;
  acteur: Signal<Acteur | null>;
}

const NOM = [Validators.required, Validators.minLength(2), Validators.maxLength(60)];

/**
 * ViewModel de la fiche d'un compte : consultation, puis modification, suspension,
 * réactivation, renvoi du lien d'activation ou suppression selon les droits de l'acteur.
 * Les actions sensibles passent par une vue de confirmation explicite (guide § 7).
 */
@Injectable()
export class FicheUtilisateurViewModel {
  private readonly comptes = inject(ComptesService);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  #entrees?: EntreesFiche;
  private get entrees(): EntreesFiche {
    if (!this.#entrees) throw new Error('FicheUtilisateurViewModel : appelez lier() d’abord.');
    return this.#entrees;
  }

  readonly #compte = linkedSignal(() => this.entrees.utilisateur());
  readonly #vue = signal<VueFiche>('consultation');
  readonly #envoi = signal(false);
  readonly #erreur = signal<string | null>(null);

  readonly compte = this.#compte.asReadonly();
  readonly vue = this.#vue.asReadonly();
  readonly envoi = this.#envoi.asReadonly();
  readonly erreur = this.#erreur.asReadonly();

  /** Événements pour le parent : compte modifié, compte supprimé, fermeture demandée. */
  readonly misAJour$ = new Subject<UtilisateurAdmin>();
  readonly supprime$ = new Subject<UtilisateurAdmin>();
  readonly fermeture$ = new Subject<void>();

  readonly libellesRole = LIBELLES_ROLE;
  readonly libellesLangue = LIBELLES_LANGUE;
  readonly nom = computed(() => nomComplet(this.#compte()));
  readonly initiales = computed(() => initiales(this.#compte()));
  readonly droits = computed(() => droitsSur(this.entrees.acteur(), this.#compte()));
  readonly soi = computed(() => this.entrees.acteur()?.id === this.#compte().id);
  readonly aucuneAction = computed(() => {
    const d = this.droits();
    return !d.modifier && !d.suspendre && !d.reactiver && !d.supprimer && !d.renvoyerInvitation;
  });
  /** Pourquoi aucune action n'est proposée : le dire plutôt que laisser deviner. */
  readonly raisonLectureSeule = computed(() => {
    const compte = this.#compte();
    if (compte.statut === 'SUPPRIME')
      return 'Ce compte est supprimé : il reste visible pour l’historique.';
    if (
      estRoleAdministration(compte.role) &&
      this.entrees.acteur()?.role !== 'SUPER_ADMINISTRATEUR'
    )
      return 'Seul le super-administrateur gère les comptes d’administration.';
    return null;
  });

  readonly modification = this.fb.group({
    prenom: ['', NOM],
    nom: ['', NOM],
    langue: ['fr' as Langue, Validators.required],
  });

  readonly suspension = this.fb.group({
    motif: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(500)]],
  });

  /** Relie le ViewModel aux entrées de la vue (appelé une fois, par la vue). */
  lier(entrees: EntreesFiche): void {
    this.#entrees = entrees;
  }

  afficher(vue: VueFiche): void {
    this.#erreur.set(null);
    if (vue === 'modification') {
      const c = this.#compte();
      this.modification.reset({ prenom: c.prenom, nom: c.nom, langue: c.langue });
    }
    if (vue === 'suspension') this.suspension.reset();
    this.#vue.set(vue);
  }

  champInvalide(nom: 'prenom' | 'nom'): boolean {
    const champ = this.modification.controls[nom];
    return champ.invalid && champ.touched;
  }

  motifInvalide(): boolean {
    const champ = this.suspension.controls.motif;
    return champ.invalid && champ.touched;
  }

  enregistrer(): void {
    if (this.modification.invalid || this.modification.pristine) return;
    const valeur = this.modification.getRawValue();
    const c = this.#compte();
    const changements: ModificationUtilisateur = {};
    if (valeur.prenom.trim() !== c.prenom) changements.prenom = valeur.prenom.trim();
    if (valeur.nom.trim() !== c.nom) changements.nom = valeur.nom.trim();
    if (valeur.langue !== c.langue) changements.langue = valeur.langue;
    if (Object.keys(changements).length === 0) {
      this.#vue.set('consultation');
      return;
    }
    this.executer(this.comptes.modifier(c.id, changements), (compte) => {
      this.appliquer(compte, `Compte de ${nomComplet(compte)} mis à jour.`);
    });
  }

  suspendre(): void {
    if (this.suspension.invalid) {
      this.suspension.markAllAsTouched();
      return;
    }
    const motif = this.suspension.controls.motif.value.trim();
    this.executer(this.comptes.suspendre(this.#compte().id, motif), (compte) =>
      this.appliquer(compte, `Compte de ${nomComplet(compte)} suspendu.`),
    );
  }

  reactiver(): void {
    this.executer(this.comptes.reactiver(this.#compte().id), (compte) =>
      this.appliquer(compte, `Compte de ${nomComplet(compte)} réactivé.`),
    );
  }

  renvoyerInvitation(): void {
    const compte = this.#compte();
    this.executer(this.comptes.renvoyerInvitation(compte.id), (envoyee) => {
      if (envoyee) this.toasts.afficher(`Lien d’activation renvoyé à ${compte.email}.`);
      else this.#erreur.set('L’e-mail n’a pas pu partir. Réessayez dans un instant.');
    });
  }

  supprimer(): void {
    const compte = this.#compte();
    this.executer(this.comptes.supprimer(compte.id), () => {
      this.toasts.afficher(`Compte de ${nomComplet(compte)} supprimé.`);
      this.supprime$.next(compte);
      this.fermeture$.next();
    });
  }

  private appliquer(compte: UtilisateurAdmin, message: string): void {
    this.#compte.set(compte);
    this.#vue.set('consultation');
    this.misAJour$.next(compte);
    this.toasts.afficher(message);
  }

  private executer<T>(action: Observable<T>, succes: (resultat: T) => void): void {
    if (this.#envoi()) return;
    this.#envoi.set(true);
    this.#erreur.set(null);
    action.pipe(finalize(() => this.#envoi.set(false))).subscribe({
      next: succes,
      error: (e: unknown) =>
        this.#erreur.set(messageErreur(e, 'L’action n’a pas abouti. Réessayez.').message),
    });
  }
}
