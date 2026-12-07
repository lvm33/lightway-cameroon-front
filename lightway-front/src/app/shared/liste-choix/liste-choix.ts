import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Icone, type NomIcone } from '../icone/icone';

export interface OptionChoix<T> {
  valeur: T;
  libelle: string;
  icone: NomIcone;
  /** Trait de séparation sous cette option. */
  separateur?: boolean;
}

let compteur = 0;

/**
 * Liste de choix en pilule : bouton déclencheur et menu sombre à icônes (guide § 5, chips).
 * Remplace un <select> dont les options ne se stylent pas. Modèle ARIA « listbox » :
 * flèches, Début, Fin, Entrée ou Espace pour choisir, Échap pour fermer.
 */
@Component({
  selector: 'lw-liste-choix',
  imports: [Icone],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(focusout)': 'quitter($event)' },
  template: `
    <button
      #declencheur
      type="button"
      class="declencheur"
      [class.declencheur--actif]="actif()"
      aria-haspopup="listbox"
      [attr.aria-expanded]="ouvert()"
      [attr.aria-controls]="id + '-liste'"
      [attr.aria-label]="etiquette() + ' : ' + choisie().libelle"
      (click)="basculer()"
      (keydown)="clavierDeclencheur($event)"
    >
      <lw-icone [nom]="choisie().icone" [taille]="20" />
      <span>{{ choisie().libelle }}</span>
      <lw-icone class="chevron" nom="bas" [taille]="20" />
    </button>
    @if (ouvert()) {
      <ul
        #liste
        class="menu"
        role="listbox"
        tabindex="-1"
        [id]="id + '-liste'"
        [attr.aria-label]="etiquette()"
        [attr.aria-activedescendant]="id + '-' + surbrillance()"
        (keydown)="clavierListe($event)"
      >
        @for (option of options(); track option.libelle; let i = $index) {
          <li
            role="option"
            class="option"
            [id]="id + '-' + i"
            [class.option--survol]="i === surbrillance()"
            [attr.aria-selected]="option.valeur === valeur()"
            (mouseenter)="surbrillance.set(i)"
            (mousedown)="$event.preventDefault()"
            (click)="choisir(option)"
          >
            <lw-icone [nom]="option.icone" [taille]="20" />
            <span>{{ option.libelle }}</span>
            @if (option.valeur === valeur()) {
              <lw-icone class="coche" nom="coche" [taille]="20" />
            }
          </li>
          @if (option.separateur) {
            <li role="presentation" class="separateur"></li>
          }
        }
      </ul>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: inline-block;
    }
    /* Déclencheur : marges intérieures égales de chaque côté, icône, libellé, chevron. */
    .declencheur {
      display: inline-flex;
      align-items: center;
      gap: var(--space-8);
      height: var(--control-height);
      padding: 0 var(--space-16);
      border: 1px solid var(--color-border-dark);
      border-radius: var(--radius-pill);
      background: var(--color-surface-dark);
      color: var(--color-white);
      font: var(--font-body-s);
      font-weight: 500;
      white-space: nowrap;
      cursor: pointer;
      transition: border-color var(--duration-fast) var(--easing);
    }
    .declencheur:hover {
      border-color: var(--color-grey);
    }
    .declencheur--actif {
      border-color: var(--color-primary);
      background: var(--color-primary);
      color: var(--color-black);
    }
    .chevron {
      transition: transform var(--duration-base) var(--easing);
    }
    [aria-expanded='true'] .chevron {
      transform: rotate(180deg);
    }
    /* Menu : surface sombre, bordure fine, options arrondies (référence fournie). */
    .menu {
      position: absolute;
      top: calc(100% + var(--space-8));
      right: 0;
      z-index: 10;
      display: grid;
      gap: var(--space-4);
      min-width: 260px;
      margin: 0;
      padding: var(--space-8);
      border: 1px solid var(--color-border-dark);
      border-radius: var(--radius-card);
      background: var(--color-surface-dark);
      box-shadow: var(--shadow-floating);
      list-style: none;
      outline: none;
      animation: apparition var(--duration-base) var(--easing);
    }
    .option {
      display: flex;
      align-items: center;
      gap: var(--space-12);
      min-height: var(--control-height);
      padding: 0 var(--space-12);
      border-radius: var(--radius-image);
      color: var(--color-white);
      font: var(--font-body);
      cursor: pointer;
    }
    .option lw-icone:first-child {
      color: var(--color-text-dark-secondary);
    }
    .option--survol {
      background: var(--color-surface-dark-high);
    }
    .option--survol lw-icone:first-child {
      color: var(--color-white);
    }
    .coche {
      margin-left: auto;
      color: var(--color-primary);
    }
    .separateur {
      height: 1px;
      margin: var(--space-4) var(--space-12);
      background: var(--color-border-dark);
    }
    @keyframes apparition {
      from {
        opacity: 0;
        transform: translateY(-4px);
      }
    }
  `,
})
export class ListeChoix<T> {
  readonly options = input.required<readonly OptionChoix<T>[]>();
  readonly valeur = input<T>();
  /** Nom accessible de la liste, par exemple « Filtrer par rôle ». */
  readonly etiquette = input.required<string>();
  /** Pilule orange quand un filtre est appliqué. */
  readonly actif = input(false);
  readonly choix = output<T>();

  protected readonly id = `lw-choix-${++compteur}`;
  protected readonly ouvert = signal(false);
  /** Option mise en évidence (survol ou flèches). */
  protected readonly surbrillance = signal(0);
  protected readonly choisie = computed(
    () => this.options().find((o) => o.valeur === this.valeur()) ?? this.options()[0],
  );

  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly declencheur = viewChild.required<ElementRef<HTMLButtonElement>>('declencheur');
  private readonly liste = viewChild<ElementRef<HTMLUListElement>>('liste');

  protected basculer(): void {
    if (this.ouvert()) this.fermer();
    else this.ouvrir(this.indexChoisi());
  }

  protected clavierDeclencheur(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.ouvrir(event.key === 'ArrowUp' ? this.options().length - 1 : this.indexChoisi());
    }
  }

  protected clavierListe(event: KeyboardEvent): void {
    const dernier = this.options().length - 1;
    const deplacements: Record<string, number> = {
      ArrowDown: Math.min(this.surbrillance() + 1, dernier),
      ArrowUp: Math.max(this.surbrillance() - 1, 0),
      Home: 0,
      End: dernier,
    };
    if (event.key in deplacements) {
      event.preventDefault();
      this.surbrillance.set(deplacements[event.key]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.choisir(this.options()[this.surbrillance()]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.fermer(true);
    } else if (event.key === 'Tab') {
      this.fermer();
    }
  }

  protected choisir(option: OptionChoix<T>): void {
    this.fermer(true);
    if (option.valeur !== this.valeur()) this.choix.emit(option.valeur);
  }

  /** Le focus sort du composant : le menu se ferme. */
  protected quitter(event: FocusEvent): void {
    const cible = event.relatedTarget as Node | null;
    if (this.ouvert() && !(cible && this.hote.nativeElement.contains(cible)))
      this.ouvert.set(false);
  }

  private ouvrir(index: number): void {
    this.surbrillance.set(index);
    this.ouvert.set(true);
    // Le menu existe après le rendu : il reçoit alors le focus pour les flèches.
    afterNextRender(() => this.liste()?.nativeElement.focus(), { injector: this.injector });
  }

  private fermer(rendreFocus = false): void {
    this.ouvert.set(false);
    if (rendreFocus) this.declencheur().nativeElement.focus();
  }

  private indexChoisi(): number {
    return Math.max(
      this.options().findIndex((o) => o.valeur === this.valeur()),
      0,
    );
  }
}
