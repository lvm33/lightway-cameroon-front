import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, type Observable } from 'rxjs';
import { messageErreur } from '../../../core/auth/messages-erreur';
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
  type RoleAdministration,
  type UtilisateurAdmin,
} from '../../../core/comptes/comptes.models';
import { ComptesService } from '../../../core/comptes/comptes.service';
import { DatePipe } from '../../../shared/format/date.pipe';
import { Icone } from '../../../shared/icone/icone';
import { fermerModale, ouvrirModale } from '../../../shared/modale';
import { ToastService } from '../../../shared/toast/toast.service';
import { StatutCompteBadge } from './statut-compte';

type Vue = 'consultation' | 'modification' | 'suspension' | 'suppression';

const NOM = [Validators.required, Validators.minLength(2), Validators.maxLength(60)];

/**
 * Fiche d'un compte, en tiroir latéral : consultation, puis modification, suspension,
 * réactivation, renvoi du lien d'activation ou suppression selon les droits de l'acteur.
 * Les actions sensibles demandent une confirmation explicite (guide § 7).
 */
@Component({
  selector: 'lw-fiche-utilisateur',
  imports: [ReactiveFormsModule, Icone, StatutCompteBadge, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fiche-utilisateur.html',
  styleUrl: './fiche-utilisateur.css',
})
export class FicheUtilisateur {
  private readonly comptes = inject(ComptesService);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogue = viewChild.required<ElementRef<HTMLDialogElement>>('dialogue');

  readonly utilisateur = input.required<UtilisateurAdmin>();
  readonly acteur = input<Acteur | null>(null);

  readonly ferme = output<void>();
  readonly misAJour = output<UtilisateurAdmin>();
  readonly supprime = output<UtilisateurAdmin>();

  protected readonly compte = linkedSignal(() => this.utilisateur());
  protected readonly vue = signal<Vue>('consultation');
  protected readonly envoi = signal(false);
  protected readonly erreur = signal<string | null>(null);

  protected readonly libellesRole = LIBELLES_ROLE;
  protected readonly libellesLangue = LIBELLES_LANGUE;
  protected readonly nom = computed(() => nomComplet(this.compte()));
  protected readonly initiales = computed(() => initiales(this.compte()));
  protected readonly droits = computed(() => droitsSur(this.acteur(), this.compte()));
  protected readonly soi = computed(() => this.acteur()?.id === this.compte().id);
  protected readonly aucuneAction = computed(() => {
    const d = this.droits();
    return !d.modifier && !d.suspendre && !d.reactiver && !d.supprimer && !d.renvoyerInvitation;
  });
  /** Pourquoi aucune action n'est proposée : le dire plutôt que laisser deviner. */
  protected readonly raisonLectureSeule = computed(() => {
    const compte = this.compte();
    if (compte.statut === 'SUPPRIME')
      return 'Ce compte est supprimé : il reste visible pour l’historique.';
    if (estRoleAdministration(compte.role) && this.acteur()?.role !== 'SUPER_ADMINISTRATEUR')
      return 'Seul un super-administrateur gère les comptes d’administration.';
    return null;
  });

  protected readonly modification = this.fb.group({
    prenom: ['', NOM],
    nom: ['', NOM],
    langue: ['fr' as Langue, Validators.required],
    role: ['ADMINISTRATEUR' as RoleAdministration],
  });

  protected readonly suspension = this.fb.group({
    motif: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(500)]],
  });

  constructor() {
    afterNextRender(() => ouvrirModale(this.dialogue().nativeElement));
  }

  protected fermer(): void {
    fermerModale(this.dialogue().nativeElement, () => this.ferme.emit());
  }

  protected afficher(vue: Vue): void {
    this.erreur.set(null);
    if (vue === 'modification') {
      const c = this.compte();
      this.modification.reset({
        prenom: c.prenom,
        nom: c.nom,
        langue: c.langue,
        role: estRoleAdministration(c.role) ? c.role : 'ADMINISTRATEUR',
      });
    }
    if (vue === 'suspension') this.suspension.reset();
    this.vue.set(vue);
  }

  protected champInvalide(nom: 'prenom' | 'nom'): boolean {
    const champ = this.modification.controls[nom];
    return champ.invalid && champ.touched;
  }

  protected motifInvalide(): boolean {
    const champ = this.suspension.controls.motif;
    return champ.invalid && champ.touched;
  }

  protected enregistrer(): void {
    if (this.modification.invalid || this.modification.pristine) return;
    const valeur = this.modification.getRawValue();
    const c = this.compte();
    const changements: ModificationUtilisateur = {};
    if (valeur.prenom.trim() !== c.prenom) changements.prenom = valeur.prenom.trim();
    if (valeur.nom.trim() !== c.nom) changements.nom = valeur.nom.trim();
    if (valeur.langue !== c.langue) changements.langue = valeur.langue;
    if (this.droits().changerRole && valeur.role !== c.role) changements.role = valeur.role;
    if (Object.keys(changements).length === 0) {
      this.vue.set('consultation');
      return;
    }
    this.executer(this.comptes.modifier(c.id, changements), (compte) => {
      this.appliquer(compte, `Compte de ${nomComplet(compte)} mis à jour.`);
    });
  }

  protected suspendre(): void {
    if (this.suspension.invalid) {
      this.suspension.markAllAsTouched();
      return;
    }
    const motif = this.suspension.controls.motif.value.trim();
    this.executer(this.comptes.suspendre(this.compte().id, motif), (compte) =>
      this.appliquer(compte, `Compte de ${nomComplet(compte)} suspendu.`),
    );
  }

  protected reactiver(): void {
    this.executer(this.comptes.reactiver(this.compte().id), (compte) =>
      this.appliquer(compte, `Compte de ${nomComplet(compte)} réactivé.`),
    );
  }

  protected renvoyerInvitation(): void {
    const compte = this.compte();
    this.executer(this.comptes.renvoyerInvitation(compte.id), (envoyee) => {
      if (envoyee) this.toasts.afficher(`Lien d’activation renvoyé à ${compte.email}.`);
      else this.erreur.set('L’e-mail n’a pas pu partir. Réessayez dans un instant.');
    });
  }

  protected supprimer(): void {
    const compte = this.compte();
    this.executer(this.comptes.supprimer(compte.id), () => {
      this.toasts.afficher(`Compte de ${nomComplet(compte)} supprimé.`);
      this.supprime.emit(compte);
      this.fermer();
    });
  }

  private appliquer(compte: UtilisateurAdmin, message: string): void {
    this.compte.set(compte);
    this.vue.set('consultation');
    this.misAJour.emit(compte);
    this.toasts.afficher(message);
  }

  private executer<T>(action: Observable<T>, succes: (resultat: T) => void): void {
    if (this.envoi()) return;
    this.envoi.set(true);
    this.erreur.set(null);
    action.pipe(finalize(() => this.envoi.set(false))).subscribe({
      next: succes,
      error: (e: unknown) =>
        this.erreur.set(messageErreur(e, 'L’action n’a pas abouti. Réessayez.').message),
    });
  }
}
