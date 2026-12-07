import { computed, inject, Injectable, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService, type ResultatConnexion } from '../../../core/auth/auth.service';
import { messageErreur } from '../../../core/erreurs/messages-erreur';

export type EtapeConnexion = 'identifiants' | 'code';

/** Masque l'adresse pour l'écran du code : ad•••@lightway.cm. */
export function masquerEmail(email: string): string {
  const [local, domaine] = email.split('@');
  return domaine ? `${local.slice(0, 2)}•••@${domaine}` : email;
}

/**
 * ViewModel de la connexion à l'administration (administrateurs uniquement), en deux étapes :
 * identifiants, puis code de second facteur envoyé par e-mail (algorithme A3).
 */
@Injectable()
export class ConnexionViewModel {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly #etape = signal<EtapeConnexion>('identifiants');
  readonly #chargement = signal(false);
  readonly #erreur = signal<string | null>(null);
  readonly #information = signal<string | null>(
    this.route.snapshot.queryParamMap.get('compte') === 'active'
      ? 'Votre compte est activé. Connectez-vous avec votre nouveau mot de passe.'
      : this.route.snapshot.queryParamMap.get('session') === 'expiree'
        ? 'Votre session a expiré. Reconnectez-vous.'
        : null,
  );
  readonly #motDePasseVisible = signal(false);
  readonly #emailSaisi = signal('');

  readonly etape = this.#etape.asReadonly();
  readonly chargement = this.#chargement.asReadonly();
  readonly erreur = this.#erreur.asReadonly();
  readonly information = this.#information.asReadonly();
  readonly motDePasseVisible = this.#motDePasseVisible.asReadonly();
  readonly emailMasque = computed(() => masquerEmail(this.#emailSaisi()));
  readonly annee = new Date().getFullYear();

  readonly identifiants = this.fb.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    motDePasse: ['', [Validators.required, Validators.maxLength(128)]],
  });

  readonly verification = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  champInvalide(nom: 'email' | 'motDePasse'): boolean {
    const champ = this.identifiants.controls[nom];
    return champ.invalid && (champ.touched || champ.dirty);
  }

  codeInvalide(): boolean {
    const champ = this.verification.controls.code;
    return champ.invalid && champ.touched;
  }

  basculerMotDePasse(): void {
    this.#motDePasseVisible.update((v) => !v);
  }

  soumettreIdentifiants(): void {
    if (this.identifiants.invalid || this.#chargement()) {
      this.identifiants.markAllAsTouched();
      return;
    }
    const { email, motDePasse } = this.identifiants.getRawValue();
    const identifiant = email.trim().toLowerCase();
    this.demarrer();
    this.auth
      .connecter(identifiant, motDePasse)
      .pipe(finalize(() => this.#chargement.set(false)))
      .subscribe({
        next: (resultat) => this.apresConnexion(resultat, identifiant),
        error: (e: unknown) => this.#erreur.set(messageErreur(e).message),
      });
  }

  soumettreCode(): void {
    if (this.verification.invalid || this.#chargement()) {
      this.verification.markAllAsTouched();
      return;
    }
    this.demarrer();
    this.auth
      .validerSecondFacteur(this.#emailSaisi(), this.verification.controls.code.value)
      .pipe(finalize(() => this.#chargement.set(false)))
      .subscribe({
        next: () => this.allerAdministration(),
        error: (e: unknown) => {
          this.#erreur.set(messageErreur(e).message);
          this.verification.reset();
        },
      });
  }

  /** Renvoie un code en rejouant l'étape 1 (le mot de passe n'a pas quitté le formulaire). */
  renvoyerCode(): void {
    if (this.#chargement()) return;
    const { motDePasse } = this.identifiants.getRawValue();
    this.demarrer();
    this.auth
      .connecter(this.#emailSaisi(), motDePasse)
      .pipe(finalize(() => this.#chargement.set(false)))
      .subscribe({
        next: (resultat) => {
          this.#information.set('Un nouveau code vient de vous être envoyé.');
          this.apresConnexion(resultat, this.#emailSaisi());
        },
        error: (e: unknown) => this.#erreur.set(messageErreur(e).message),
      });
  }

  changerDeCompte(): void {
    this.#etape.set('identifiants');
    this.verification.reset();
    this.identifiants.controls.motDePasse.reset();
    this.#erreur.set(null);
    this.#information.set(null);
  }

  private demarrer(): void {
    this.#chargement.set(true);
    this.#erreur.set(null);
  }

  private apresConnexion(resultat: ResultatConnexion, identifiant: string): void {
    if (resultat === 'connecte') {
      this.allerAdministration();
      return;
    }
    this.#emailSaisi.set(identifiant);
    this.verification.reset();
    this.#etape.set('code');
  }

  private allerAdministration(): void {
    this.identifiants.reset();
    const retour = this.route.snapshot.queryParamMap.get('retour');
    // Seuls les chemins internes sont acceptés comme destination de retour.
    const destination = retour?.startsWith('/admin') ? retour : '/admin';
    void this.router.navigateByUrl(destination);
  }
}
