import { inject, Injectable, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { finalize, Subject } from 'rxjs';
import { messageErreur } from '../../../core/erreurs/messages-erreur';
import type { CompteCree, Langue, RoleAdministration } from '../model/comptes.models';
import { ComptesService } from '../model/comptes.service';

const NOM = [Validators.required, Validators.minLength(2), Validators.maxLength(60)];

/**
 * ViewModel de la création d'un compte administrateur (RG-AUTH-07 : super-administrateur
 * uniquement). Le compte attend son activation : la personne reçoit un lien valable 72 h.
 */
@Injectable()
export class CreationAdministrateurViewModel {
  private readonly comptes = inject(ComptesService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly #envoi = signal(false);
  readonly #erreur = signal<string | null>(null);
  readonly envoi = this.#envoi.asReadonly();
  readonly erreur = this.#erreur.asReadonly();

  /** Compte créé : le parent l'apprend, puis la vue se ferme. */
  readonly cree$ = new Subject<CompteCree>();

  readonly formulaire = this.fb.group({
    prenom: ['', NOM],
    nom: ['', NOM],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    // Un seul super-administrateur : tout compte créé ici est administrateur.
    role: ['ADMINISTRATEUR' as RoleAdministration],
    langue: ['fr' as Langue, Validators.required],
  });

  invalide(nom: 'prenom' | 'nom' | 'email'): boolean {
    const champ = this.formulaire.controls[nom];
    return champ.invalid && champ.touched;
  }

  creer(): void {
    if (this.formulaire.invalid || this.#envoi()) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const valeur = this.formulaire.getRawValue();
    this.#envoi.set(true);
    this.#erreur.set(null);
    this.comptes
      .creerAdministrateur({
        ...valeur,
        prenom: valeur.prenom.trim(),
        nom: valeur.nom.trim(),
        email: valeur.email.trim().toLowerCase(),
      })
      .pipe(finalize(() => this.#envoi.set(false)))
      .subscribe({
        next: (compte) => this.cree$.next(compte),
        error: (e: unknown) =>
          this.#erreur.set(messageErreur(e, 'La création n’a pas abouti. Réessayez.').message),
      });
  }
}
