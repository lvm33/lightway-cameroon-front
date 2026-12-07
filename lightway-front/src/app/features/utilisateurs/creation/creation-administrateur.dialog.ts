import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  inject,
  output,
  viewChild,
} from '@angular/core';
import { outputFromObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { Icone } from '../../../shared/ui/icone/icone';
import { fermerModale, ouvrirModale } from '../../../shared/ui/modale';
import { CreationAdministrateurViewModel } from './creation-administrateur.view-model';

/**
 * Vue de la création d'un administrateur : boîte de dialogue native, ouverte à l'affichage et
 * fermée après création. L'état et la création vivent dans CreationAdministrateurViewModel.
 */
@Component({
  selector: 'lw-creation-administrateur',
  imports: [ReactiveFormsModule, Icone],
  providers: [CreationAdministrateurViewModel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialogue class="lw-dialog" aria-labelledby="titre-creation" (close)="ferme.emit()">
      <form class="corps" [formGroup]="vm.formulaire" (ngSubmit)="vm.creer()" novalidate>
        <header class="entete">
          <div>
            <h2 id="titre-creation">Nouvel administrateur</h2>
            <p class="sous-titre">Il recevra un lien d’activation pour choisir son mot de passe.</p>
          </div>
          <button type="button" class="fermer" aria-label="Fermer" (click)="fermer()">
            <lw-icone nom="fermer" />
          </button>
        </header>

        @if (vm.erreur(); as message) {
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
              [attr.aria-invalid]="vm.invalide('prenom')"
              [attr.aria-describedby]="vm.invalide('prenom') ? 'creation-prenom-erreur' : null"
            />
            @if (vm.invalide('prenom')) {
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
              [attr.aria-invalid]="vm.invalide('nom')"
              [attr.aria-describedby]="vm.invalide('nom') ? 'creation-nom-erreur' : null"
            />
            @if (vm.invalide('nom')) {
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
            [attr.aria-invalid]="vm.invalide('email')"
            [attr.aria-describedby]="vm.invalide('email') ? 'creation-email-erreur' : null"
          />
          @if (vm.invalide('email')) {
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
            [disabled]="vm.formulaire.invalid || vm.envoi()"
            [attr.aria-busy]="vm.envoi()"
          >
            @if (vm.envoi()) {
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
  protected readonly vm = inject(CreationAdministrateurViewModel);
  private readonly dialogue = viewChild.required<ElementRef<HTMLDialogElement>>('dialogue');

  readonly ferme = output<void>();
  readonly cree = outputFromObservable(this.vm.cree$);

  constructor() {
    this.vm.cree$.pipe(takeUntilDestroyed()).subscribe(() => this.fermer());
    afterNextRender(() => ouvrirModale(this.dialogue().nativeElement));
  }

  protected fermer(): void {
    fermerModale(this.dialogue().nativeElement, () => this.ferme.emit());
  }
}
