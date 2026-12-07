import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icone } from '../../../shared/ui/icone/icone';
import { BientotDisponibleViewModel } from './bientot-disponible.view-model';

/** Section de l'administration pas encore livrée : état « Bientôt disponible » de la maquette. */
@Component({
  selector: 'lw-bientot-disponible-page',
  imports: [RouterLink, Icone],
  providers: [BientotDisponibleViewModel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="carte" aria-labelledby="titre-chantier">
      <div class="illustration" aria-hidden="true">
        <svg viewBox="0 0 240 160" width="240" height="160">
          <defs>
            <radialGradient id="halo" cx="50%" cy="60%" r="50%">
              <stop offset="0%" stop-color="#FA7E02" stop-opacity="0.45" />
              <stop offset="100%" stop-color="#FA7E02" stop-opacity="0" />
            </radialGradient>
            <pattern
              id="rayures"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="12" height="24" fill="#FA7E02" />
              <rect x="12" width="12" height="24" fill="#FFFFFF" />
            </pattern>
          </defs>
          <ellipse cx="120" cy="96" rx="118" ry="64" fill="url(#halo)" />
          <!-- Barrière -->
          <rect x="44" y="70" width="8" height="72" rx="3" fill="#8A8A8A" />
          <rect x="140" y="70" width="8" height="72" rx="3" fill="#8A8A8A" />
          <rect x="28" y="62" width="136" height="24" rx="6" fill="url(#rayures)" />
          <rect
            x="28"
            y="62"
            width="136"
            height="24"
            rx="6"
            fill="none"
            stroke="#000"
            stroke-opacity="0.25"
          />
          <circle cx="48" cy="54" r="6" fill="#F5C518" />
          <circle cx="144" cy="54" r="6" fill="#F5C518" />
          <!-- Cône -->
          <path d="M186 64h16l14 72h-44z" fill="#FA7E02" />
          <path d="M183 82h22l3 14h-28zM178 106h32l3 14h-38z" fill="#FFFFFF" />
          <rect x="164" y="134" width="60" height="8" rx="3" fill="#262626" />
          <rect x="16" y="142" width="208" height="2" rx="1" fill="#333333" />
        </svg>
      </div>
      <span class="etiquette">En chantier</span>
      <h2 id="titre-chantier">Bientôt disponible</h2>
      <p>Cette fonctionnalité est en chantier. Elle arrive dans une prochaine version.</p>
      <div class="actions">
        <a class="lw-button lw-button--primary" [routerLink]="vm.retour().lien">
          {{ vm.retour().libelle }}
        </a>
        <button
          type="button"
          class="lw-button lw-button--secondary-dark"
          [attr.aria-pressed]="vm.prevenu()"
          (click)="vm.prevenir()"
        >
          <lw-icone [nom]="vm.prevenu() ? 'coche' : 'cloche'" [taille]="20" />
          {{ vm.prevenu() ? 'Vous serez prévenu' : 'Me prévenir à sa sortie' }}
        </button>
      </div>
    </section>
  `,
  styles: `
    .carte {
      display: grid;
      justify-items: center;
      gap: var(--space-16);
      padding: var(--space-48) var(--space-24);
      border: 1px solid var(--color-border-dark);
      border-radius: var(--radius-card);
      background: var(--color-surface-dark);
      text-align: center;
    }
    .illustration svg {
      max-width: 100%;
      height: auto;
    }
    .etiquette {
      padding: var(--space-4) var(--space-12);
      border: 1px solid var(--color-primary);
      border-radius: var(--radius-pill);
      color: var(--color-primary);
      font: var(--font-caption);
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    h2 {
      font: var(--font-display);
    }
    p {
      max-width: 44ch;
      color: var(--color-text-dark-secondary);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-12);
      margin-top: var(--space-8);
    }
    a.lw-button {
      text-decoration: none;
    }
  `,
})
export class BientotDisponiblePage {
  protected readonly vm = inject(BientotDisponibleViewModel);
}
