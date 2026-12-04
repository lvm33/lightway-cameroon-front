import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LIBELLES_STATUT, type StatutCompte } from '../../../core/comptes/comptes.models';
import { Icone, type NomIcone } from '../../../shared/icone/icone';

const ICONES: Record<StatutCompte, NomIcone> = {
  ACTIF: 'succes',
  EN_ATTENTE: 'attente',
  SUSPENDU: 'interdit',
  SUPPRIME: 'poubelle',
};

/** Statut d'un compte : icône et texte, jamais la couleur seule (guide § 8). */
@Component({
  selector: 'lw-statut-compte',
  imports: [Icone],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"statut statut--" + statut().toLowerCase()' },
  template: `<lw-icone [nom]="icone()" [taille]="16" />{{ libelle() }}`,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px var(--space-12) 2px var(--space-8);
      border-radius: var(--radius-pill);
      font: var(--font-caption);
      white-space: nowrap;
    }
    :host(.statut--actif) {
      background: rgb(47 179 107 / 16%);
    }
    :host(.statut--actif) lw-icone {
      color: var(--color-success);
    }
    :host(.statut--en_attente) {
      background: rgb(245 197 24 / 18%);
    }
    :host(.statut--en_attente) lw-icone {
      color: #c79c00;
    }
    :host(.statut--suspendu) {
      background: rgb(217 45 32 / 16%);
    }
    :host(.statut--suspendu) lw-icone {
      color: var(--color-error);
    }
    :host(.statut--supprime) {
      background: rgb(138 138 138 / 20%);
    }
    :host(.statut--supprime) lw-icone {
      color: var(--color-grey);
    }
  `,
})
export class StatutCompteBadge {
  readonly statut = input.required<StatutCompte>();
  protected readonly icone = computed(() => ICONES[this.statut()]);
  protected readonly libelle = computed(() => LIBELLES_STATUT[this.statut()]);
}
