import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Icone, type NomIcone } from '../icone/icone';
import { ToastService, type TonToast } from './toast.service';

const ICONES: Record<TonToast, NomIcone> = { succes: 'succes', info: 'info', erreur: 'erreur' };

/** Pile de toasts, en bas de l'écran ; chaque message reste 3 secondes. */
@Component({
  selector: 'lw-toasts',
  imports: [Icone],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pile" role="status" aria-live="polite">
      @for (toast of toasts(); track toast.id) {
        <div class="toast" [class]="'toast--' + toast.ton">
          <lw-icone [nom]="icones[toast.ton]" [taille]="20" />
          <span>{{ toast.message }}</span>
          <button
            type="button"
            class="fermer"
            aria-label="Fermer le message"
            (click)="service.fermer(toast.id)"
          >
            <lw-icone nom="fermer" [taille]="18" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .pile {
      position: fixed;
      z-index: 100;
      bottom: var(--space-24);
      left: 50%;
      display: grid;
      gap: var(--space-8);
      width: min(480px, calc(100vw - 2 * var(--space-16)));
      transform: translateX(-50%);
      pointer-events: none;
    }
    .toast {
      display: flex;
      align-items: center;
      gap: var(--space-12);
      padding: var(--space-12) var(--space-12) var(--space-12) var(--space-16);
      border: 1px solid var(--color-border-dark);
      border-radius: var(--radius-image);
      background: var(--color-surface-dark-high);
      box-shadow: var(--shadow-floating);
      color: var(--color-white);
      font: var(--font-body-s);
      pointer-events: auto;
      animation: entree var(--duration-base) var(--easing);
    }
    .toast span {
      flex: 1;
    }
    .toast--succes lw-icone {
      color: var(--color-success);
    }
    .toast--info lw-icone {
      color: var(--color-info);
    }
    .toast--erreur lw-icone {
      color: var(--color-error);
    }
    .fermer {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: var(--color-text-dark-secondary);
      cursor: pointer;
    }
    .fermer lw-icone {
      color: inherit;
    }
    @keyframes entree {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
  `,
})
export class Toasts {
  protected readonly service = inject(ToastService);
  protected readonly toasts = this.service.toasts;
  protected readonly icones = ICONES;
}
