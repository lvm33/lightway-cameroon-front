import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Logo } from '../../shared/logo/logo';

const LIBELLES_ROLE: Record<string, string> = {
  ADMINISTRATEUR: 'Administrateur',
  SUPER_ADMINISTRATEUR: 'Super-administrateur',
};

/** Page d'arrivée de l'administration, en attendant le tableau de bord. */
@Component({
  selector: 'lw-accueil-admin-page',
  imports: [Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barre">
      <lw-logo />
      <div class="compte">
        <span class="avatar" aria-hidden="true">{{ initiale() }}</span>
        <span class="identite">
          <strong>{{ utilisateur()?.prenom }} {{ utilisateur()?.nom }}</strong>
          <small>{{ role() }}</small>
        </span>
        <button
          type="button"
          class="lw-button lw-button--quiet-dark"
          (click)="deconnecter()"
          [disabled]="sortie()"
        >
          Se déconnecter
        </button>
      </div>
    </header>
    <main class="contenu">
      <section class="carte" aria-labelledby="titre-accueil">
        <span class="etiquette">En chantier</span>
        <h1 id="titre-accueil">Bonjour {{ utilisateur()?.prenom }}</h1>
        <p>Le tableau de bord d’administration arrive dans une prochaine version.</p>
      </section>
    </main>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100dvh;
      padding: var(--space-32);
    }
    .barre {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-16);
      padding-bottom: var(--space-24);
      border-bottom: 1px solid var(--color-border-dark);
    }
    .compte {
      display: flex;
      align-items: center;
      gap: var(--space-12);
    }
    .avatar {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--color-primary);
      color: var(--color-black);
      font: var(--font-h3);
    }
    .identite {
      display: grid;
      margin-right: var(--space-12);
    }
    .identite small {
      font: var(--font-caption);
      color: var(--color-text-dark-secondary);
    }
    .contenu {
      max-width: 1440px;
      margin: var(--space-32) auto 0;
    }
    .carte {
      display: grid;
      justify-items: center;
      gap: var(--space-12);
      padding: var(--space-48) var(--space-24);
      border: 1px solid var(--color-border-dark);
      border-radius: var(--radius-card);
      background: var(--color-surface-dark);
      text-align: center;
    }
    .etiquette {
      padding: var(--space-4) var(--space-12);
      border: 1px solid var(--color-border-dark);
      border-radius: var(--radius-pill);
      color: var(--color-primary);
      font: var(--font-caption);
      text-transform: uppercase;
    }
    h1 {
      font: var(--font-display);
    }
    p {
      color: var(--color-text-dark-secondary);
    }
    @media (max-width: 599px) {
      :host {
        padding: var(--space-16);
      }
      .identite {
        display: none;
      }
    }
  `,
})
export class AccueilAdminPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly utilisateur = this.auth.utilisateur;
  protected readonly sortie = signal(false);
  protected readonly initiale = computed(
    () => this.utilisateur()?.prenom.charAt(0).toUpperCase() ?? '',
  );
  protected readonly role = computed(() => LIBELLES_ROLE[this.utilisateur()?.role ?? ''] ?? '');

  protected deconnecter(): void {
    this.sortie.set(true);
    this.auth.deconnecter().subscribe(() => void this.router.navigate(['/connexion']));
  }
}
