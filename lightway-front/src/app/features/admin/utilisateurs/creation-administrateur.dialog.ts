import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { messageErreur } from '../../../core/auth/messages-erreur';
import type { CompteCree, Langue, RoleAdministration } from '../../../core/comptes/comptes.models';
import { ComptesService } from '../../../core/comptes/comptes.service';
import { Icone } from '../../../shared/icone/icone';
import { fermerModale, ouvrirModale } from '../../../shared/modale';

const NOM = [Validators.required, Validators.minLength(2), Validators.maxLength(60)];

/**
 * Création d'un compte administrateur (RG-AUTH-07 : super-administrateur uniquement). Le compte
 * attend son activation : la personne reçoit un lien valable 72 h pour choisir son mot de passe.
 */
@Component({
  selector: 'lw-creation-administrateur',
  imports: [ReactiveFormsModule, Icone],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialogue class="lw-dialog" aria-labelledby="titre-creation" (close)="ferme.emit()">
      <form class="corps" [formGroup]="formulaire" (ngSubmit)="creer()" novalidate>
        <header class="entete">
          <div>
            <h2 id="titre-creation">Nouvel administrateur</h2>
            <p class="sous-titre">Il recevra un lien d’activation pour choisir son mot de passe.</p>
          </div>
          <button type="button" class="fermer" aria-label="Fermer" (click)="fermer()">
            <lw-icone nom="fermer" />
          </button>
        </header>

        @if (erreur(); as message) {
          <div class="lw-alert lw-alert--error" role="alert">
            <lw-icone class="lw-alert__icon" nom="erreur" [taille]="20" />
            <span>{{ message }}</span>
          </div>
        }

        <div class="ligne">
          <div class="lw-field">
            <label class="lw-field__label" for="creation-prenom">Prénom</label>
            <input
              id="creation-prenom"
              class="lw-input"
              formControlName="prenom"
              autocomplete="off"
              [attr.aria-invalid]="invalide('prenom')"
              [attr.aria-describedby]="invalide('prenom') ? 'creation-prenom-erreur' : null"
            />
            @if (invalide('prenom')) {
              <p id="creation-prenom-erreur" class="lw-field__error">De 2 à 60 caractères.</p>
            }
          </div>
          <div class="lw-field">
            <label class="lw-field__label" for="creation-nom">Nom</label>
            <input
              id="creation-nom"
              class="lw-input"
              formControlName="nom"
              autocomplete="off"
              [attr.aria-invalid]="invalide('nom')"
              [attr.aria-describedby]="invalide('nom') ? 'creation-nom-erreur' : null"
            />
            @if (invalide('nom')) {
              <p id="creation-nom-erreur" class="lw-field__error">De 2 à 60 caractères.</p>
            }
          </div>
        </div>

        <div class="lw-field">
          <label class="lw-field__label" for="creation-email">Adresse e-mail</label>
          <input
            id="creation-email"
            class="lw-input"
            type="email"
            formControlName="email"
            autocomplete="off"
            placeholder="prenom.nom@lightway.cm"
            [attr.aria-invalid]="invalide('email')"
            [attr.aria-describedby]="invalide('email') ? 'creation-email-erreur' : null"
          />
          @if (invalide('email')) {
            <p id="creation-email-erreur" class="lw-field__error">Adresse e-mail invalide.</p>
          }
        </div>

        <div class="role">
          <span class="lw-field__label">Rôle</span>
          <p class="role__valeur">
            <strong>Administrateur</strong>
            <small>
              Modère les contenus et gère les comptes des conducteurs. La plateforme n’a qu’un
              super-administrateur&nbsp;: vous.
            </small>
          </p>
        </div>

        <div class="lw-field">
          <label class="lw-field__label" for="creation-langue">Langue des e-mails</label>
          <select id="creation-langue" class="lw-input lw-select" formControlName="langue">
            <option value="fr">Français</option>
            <option value="en">English</option>
          </select>
        </div>

        <footer class="actions">
          <button type="button" class="lw-button lw-button--quiet" (click)="fermer()">
            Annuler
          </button>
          <button
            type="submit"
            class="lw-button lw-button--primary"
            [disabled]="formulaire.invalid || envoi()"
            [attr.aria-busy]="envoi()"
          >
            @if (envoi()) {
              <span class="lw-spinner" aria-hidden="true"></span>
              Création…
            } @else {
              Créer et envoyer le lien
            }
          </button>
        </footer>
      </form>
    </dialog>
  `,
  styles: `
    .corps {
      display: grid;
      gap: var(--space-16);
      padding: var(--space-32);
    }
    .entete {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-16);
    }
    h2 {
      font: var(--font-h1);
    }
    .sous-titre {
      margin-top: var(--space-4);
      color: var(--color-text-dark-secondary);
      font: var(--font-body-s);
    }
    .fermer {
      display: grid;
      flex: none;
      place-items: center;
      width: 44px;
      height: 44px;
      border: 0;
      border-radius: 50%;
      background: var(--color-surface-dark-high);
      color: var(--color-white);
      cursor: pointer;
    }
    .fermer:hover {
      background: var(--color-border-dark);
    }
    .ligne {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-16);
    }
    .role {
      display: grid;
      gap: var(--space-8);
    }
    .role__valeur {
      display: grid;
      margin: 0;
      padding: var(--space-12) var(--space-16);
      border: 1px solid var(--color-border-dark);
      background: var(--color-surface-dark-high);
      border-radius: var(--radius-image);
    }
    .role__valeur small {
      color: var(--color-text-dark-secondary);
      font: var(--font-body-s);
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-12);
      margin-top: var(--space-8);
    }
    @media (max-width: 599px) {
      .corps {
        padding: var(--space-24) var(--space-16);
      }
      .ligne {
        grid-template-columns: 1fr;
      }
      .actions {
        flex-flow: column-reverse;
      }
    }
  `,
})
export class CreationAdministrateurDialog {
  private readonly comptes = inject(ComptesService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogue = viewChild.required<ElementRef<HTMLDialogElement>>('dialogue');

  readonly ferme = output<void>();
  readonly cree = output<CompteCree>();

  protected readonly envoi = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly formulaire = this.fb.group({
    prenom: ['', NOM],
    nom: ['', NOM],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    // Un seul super-administrateur : tout compte créé ici est administrateur.
    role: ['ADMINISTRATEUR' as RoleAdministration],
    langue: ['fr' as Langue, Validators.required],
  });

  constructor() {
    afterNextRender(() => ouvrirModale(this.dialogue().nativeElement));
  }

  protected invalide(nom: 'prenom' | 'nom' | 'email'): boolean {
    const champ = this.formulaire.controls[nom];
    return champ.invalid && champ.touched;
  }

  protected fermer(): void {
    fermerModale(this.dialogue().nativeElement, () => this.ferme.emit());
  }

  protected creer(): void {
    if (this.formulaire.invalid || this.envoi()) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const valeur = this.formulaire.getRawValue();
    this.envoi.set(true);
    this.erreur.set(null);
    this.comptes
      .creerAdministrateur({
        ...valeur,
        prenom: valeur.prenom.trim(),
        nom: valeur.nom.trim(),
        email: valeur.email.trim().toLowerCase(),
      })
      .pipe(finalize(() => this.envoi.set(false)))
      .subscribe({
        next: (compte) => {
          this.cree.emit(compte);
          this.fermer();
        },
        error: (e: unknown) =>
          this.erreur.set(messageErreur(e, 'La création n’a pas abouti. Réessayez.').message),
      });
  }
}
