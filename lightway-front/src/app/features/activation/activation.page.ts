import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  type AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { messageErreur } from '../../core/auth/messages-erreur';
import { Icone } from '../../shared/icone/icone';
import { Logo } from '../../shared/logo/logo';

/** Règle du contrat : 10 caractères au moins, une majuscule, une minuscule, un chiffre. */
export const REGLE_MOT_DE_PASSE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,128}$/;
const FORMAT_JETON = /^[A-Za-z0-9_-]{43}$/;

/** Jeton du lien d'activation, porté par le fragment (#jeton=…) : il n'atteint aucun serveur. */
export function lireJeton(fragment: string | null): string | null {
  const jeton = new URLSearchParams(fragment ?? '').get('jeton');
  return jeton && FORMAT_JETON.test(jeton) ? jeton : null;
}

const confirmationIdentique = (groupe: AbstractControl): ValidationErrors | null =>
  groupe.get('motDePasse')?.value === groupe.get('confirmation')?.value
    ? null
    : { differents: true };

/**
 * Activation d'un compte d'administrateur (UC-AUTH-10) : la personne ouvre le lien reçu par
 * e-mail, choisit son mot de passe, puis se connecte (second facteur compris).
 */
@Component({
  selector: 'lw-activation-page',
  imports: [ReactiveFormsModule, RouterLink, Logo, Icone],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './activation.page.html',
  styleUrl: './activation.page.css',
})
export class ActivationPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  private readonly jeton = lireJeton(inject(ActivatedRoute).snapshot.fragment);
  protected readonly lienInvalide = signal(this.jeton === null);
  protected readonly chargement = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly visible = signal(false);

  protected readonly formulaire = this.fb.group(
    {
      motDePasse: ['', [Validators.required, Validators.pattern(REGLE_MOT_DE_PASSE)]],
      confirmation: ['', Validators.required],
    },
    { validators: confirmationIdentique },
  );

  private readonly saisie = toSignal(this.formulaire.controls.motDePasse.valueChanges, {
    initialValue: '',
  });
  protected readonly criteres = computed(() => {
    const mdp = this.saisie();
    return [
      { libelle: '10 caractères au moins', ok: mdp.length >= 10 },
      { libelle: 'Une majuscule', ok: /[A-Z]/.test(mdp) },
      { libelle: 'Une minuscule', ok: /[a-z]/.test(mdp) },
      { libelle: 'Un chiffre', ok: /\d/.test(mdp) },
    ];
  });

  constructor() {
    // Le jeton ne reste ni dans la barre d'adresse ni dans l'historique.
    if (this.jeton) inject(Location).replaceState('/activation');
  }

  protected confirmationInvalide(): boolean {
    const champ = this.formulaire.controls.confirmation;
    return champ.touched && !!champ.value && this.formulaire.hasError('differents');
  }

  protected activer(): void {
    if (!this.jeton || this.formulaire.invalid || this.chargement()) {
      this.formulaire.markAllAsTouched();
      return;
    }
    this.chargement.set(true);
    this.erreur.set(null);
    this.auth
      .activerCompte(this.jeton, this.formulaire.controls.motDePasse.value)
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: () => {
          this.formulaire.reset();
          void this.router.navigate(['/connexion'], { queryParams: { compte: 'active' } });
        },
        error: (e: unknown) => {
          const { code, message } = messageErreur(e, 'L’activation n’a pas abouti. Réessayez.');
          if (code === 'INVITATION_INVALIDE') this.lienInvalide.set(true);
          else this.erreur.set(message);
        },
      });
  }
}
