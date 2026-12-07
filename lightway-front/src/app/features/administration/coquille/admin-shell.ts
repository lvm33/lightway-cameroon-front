import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Icone } from '../../../shared/ui/icone/icone';
import { Logo } from '../../../shared/ui/logo/logo';
import { AdminShellViewModel } from './admin-shell.view-model';

export { NAVIGATION } from './admin-shell.view-model';

/**
 * Cadre de l'espace d'administration (guide § 9, web) : barre latérale de 260 px, rétractable
 * aux icônes sur grand écran (choix mémorisé), toujours réduite sur tablette et repliée derrière
 * un bouton menu sur mobile ; fil d'Ariane, titre et cloche en tête de page.
 * Vue seule : l'état et les actions vivent dans AdminShellViewModel.
 */
@Component({
  selector: 'lw-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Logo, Icone],
  providers: [AdminShellViewModel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.menu-ouvert]': 'vm.menuOuvert()', '[class.compacte]': 'vm.compacte()' },
  template: `
    <a class="evitement" href="#contenu">Aller au contenu</a>

    <nav id="barre-laterale" class="barre-laterale" aria-label="Administration">
      <button
        type="button"
        class="replier"
        aria-controls="barre-laterale"
        [attr.aria-expanded]="!vm.reduite()"
        [attr.aria-label]="vm.reduite() ? 'Déployer le menu' : 'Réduire le menu'"
        [attr.title]="vm.reduite() ? 'Déployer le menu' : 'Réduire le menu'"
        (click)="vm.basculerBarre()"
      >
        <lw-icone [nom]="vm.reduite() ? 'suivant' : 'precedent'" [taille]="20" />
      </button>
      <div class="marque">
        <lw-logo [variante]="vm.compacte() ? 'symbole' : 'complet'" />
        <button
          type="button"
          class="fermer-menu"
          aria-label="Fermer le menu"
          (click)="vm.fermerMenu()"
        >
          <lw-icone nom="fermer" />
        </button>
      </div>
      <p class="rubrique">Administration</p>
      <ul class="liens">
        @for (entree of vm.navigation; track entree.chemin) {
          <li>
            <a
              class="lien"
              [routerLink]="entree.chemin"
              routerLinkActive="lien--actif"
              ariaCurrentWhenActive="page"
              [attr.title]="entree.libelle"
              (click)="vm.fermerMenu()"
            >
              <lw-icone [nom]="entree.icone" />
              <span class="lien__libelle">{{ entree.libelle }}</span>
            </a>
          </li>
        }
      </ul>

      <div class="compte">
        <span class="avatar" aria-hidden="true">{{ vm.initiale() }}</span>
        <span class="compte__identite">
          <strong>{{ vm.nom() }}</strong>
          <small>{{ vm.role() }}</small>
        </span>
        <button
          type="button"
          class="bouton-icone"
          aria-label="Se déconnecter"
          title="Se déconnecter"
          [disabled]="vm.sortie()"
          (click)="vm.deconnecter()"
        >
          <lw-icone nom="deconnexion" [taille]="20" />
        </button>
      </div>
    </nav>
    <div class="voile" aria-hidden="true" (click)="vm.fermerMenu()"></div>

    <div class="principal">
      <header class="entete">
        <button
          type="button"
          class="bouton-icone ouvrir-menu"
          aria-label="Ouvrir le menu"
          [attr.aria-expanded]="vm.menuOuvert()"
          (click)="vm.ouvrirMenu()"
        >
          <lw-icone nom="menu" />
        </button>
        <div class="titres">
          <nav aria-label="Fil d’Ariane">
            <ol class="ariane">
              <li>Administration</li>
              <li aria-current="page">{{ vm.titre() }}</li>
            </ol>
          </nav>
          <h1>{{ vm.titre() }}</h1>
        </div>
        <button
          type="button"
          class="bouton-icone bouton-icone--rond"
          aria-label="Notifications"
          (click)="vm.notifications()"
        >
          <lw-icone nom="cloche" />
        </button>
      </header>

      <main id="contenu" class="contenu" tabindex="-1">
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    :host {
      --largeur-barre: 260px;
      display: grid;
      grid-template-columns: var(--largeur-barre) 1fr;
      min-height: 100dvh;
      transition: grid-template-columns var(--duration-base) var(--easing);
    }
    :host(.compacte) {
      --largeur-barre: 88px;
    }
    .evitement {
      position: absolute;
      z-index: 50;
      top: var(--space-8);
      left: var(--space-8);
      padding: var(--space-8) var(--space-16);
      border-radius: var(--radius-pill);
      background: var(--color-white);
      color: var(--color-black);
      transform: translateY(-200%);
    }
    .evitement:focus {
      transform: none;
    }

    /* ---------- Barre latérale ---------- */
    .barre-laterale {
      position: sticky;
      z-index: 5;
      top: 0;
      display: flex;
      flex-flow: column;
      gap: var(--space-8);
      height: 100dvh;
      padding: var(--space-24) var(--space-16);
      border-right: 1px solid var(--color-border-dark);
      background: var(--color-night);
    }
    .marque {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 var(--space-8) var(--space-16);
    }
    .fermer-menu {
      display: none;
    }
    /* Bouton rond à cheval sur le bord de la barre, à hauteur du logo (grand écran). */
    .replier {
      position: absolute;
      top: 28px;
      right: -20px;
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border: 1px solid var(--color-border-dark);
      border-radius: 50%;
      background: var(--color-surface-dark);
      color: var(--color-white);
      cursor: pointer;
      transition: background-color var(--duration-fast) var(--easing);
    }
    .replier:hover {
      background: var(--color-surface-dark-high);
    }
    .rubrique {
      padding: var(--space-8) var(--space-12);
      color: var(--color-grey);
      font: var(--font-caption);
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .liens {
      display: grid;
      gap: var(--space-4);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .lien {
      display: flex;
      align-items: center;
      gap: var(--space-12);
      min-height: 48px;
      padding: 0 var(--space-16);
      border-radius: var(--radius-pill);
      color: var(--color-text-dark-secondary);
      font: var(--font-body);
      font-weight: 500;
      text-decoration: none;
      transition:
        background-color var(--duration-fast) var(--easing),
        color var(--duration-fast) var(--easing);
    }
    .lien:hover {
      background: var(--color-surface-dark);
      color: var(--color-white);
    }
    /* Élément actif : pastille orange, texte noir (guide § 9). */
    .lien--actif,
    .lien--actif:hover {
      background: var(--color-primary);
      color: var(--color-black);
      font-weight: 600;
    }
    .compte {
      display: flex;
      align-items: center;
      gap: var(--space-12);
      margin-top: auto;
      padding: var(--space-12);
      border: 1px solid var(--color-border-dark);
      border-radius: var(--radius-card);
      background: var(--color-surface-dark);
    }
    .avatar {
      display: grid;
      flex: none;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--color-primary);
      color: var(--color-black);
      font: var(--font-h3);
    }
    .compte__identite {
      display: grid;
      flex: 1;
      min-width: 0;
    }
    .compte__identite strong {
      overflow: hidden;
      font: var(--font-body-s);
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .compte__identite small {
      color: var(--color-text-dark-secondary);
      font: var(--font-caption);
    }
    .bouton-icone {
      display: grid;
      flex: none;
      place-items: center;
      width: 44px;
      height: 44px;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: var(--color-text-dark-secondary);
      cursor: pointer;
      transition:
        background-color var(--duration-fast) var(--easing),
        color var(--duration-fast) var(--easing);
    }
    .bouton-icone:hover:not(:disabled) {
      background: var(--color-surface-dark-high);
      color: var(--color-white);
    }
    .bouton-icone--rond {
      border: 1px solid var(--color-border-dark);
      background: var(--color-surface-dark);
      color: var(--color-white);
    }
    .voile {
      display: none;
    }

    /* ---------- En-tête et contenu ---------- */
    .principal {
      display: flex;
      flex-flow: column;
      min-width: 0;
    }
    .entete {
      display: flex;
      align-items: center;
      gap: var(--space-16);
      margin: 0 var(--space-32);
      padding: var(--space-24) 0;
      border-bottom: 1px solid var(--color-border-dark);
    }
    .ouvrir-menu {
      display: none;
    }
    .titres {
      flex: 1;
      min-width: 0;
    }
    .ariane {
      display: flex;
      gap: var(--space-8);
      margin: 0 0 var(--space-4);
      padding: 0;
      color: var(--color-grey);
      font: var(--font-body-s);
      list-style: none;
    }
    .ariane li + li::before {
      content: '/';
      margin-right: var(--space-8);
    }
    .ariane [aria-current] {
      color: var(--color-text-dark-secondary);
    }
    h1 {
      font: var(--font-display);
    }
    .contenu {
      flex: 1;
      width: 100%;
      max-width: 1440px;
      padding: var(--space-32);
      outline: none;
    }

    /* ---------- Barre réduite aux icônes : au choix sur grand écran, toujours sur tablette ---------- */
    :host(.compacte) .barre-laterale {
      align-items: center;
      padding-inline: var(--space-12);
    }
    :host(.compacte) .marque {
      padding-inline: 0;
    }
    :host(.compacte) .marque lw-logo {
      --hauteur-logo: 34px;
    }
    :host(.compacte) .rubrique,
    :host(.compacte) .lien__libelle,
    :host(.compacte) .compte__identite {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    :host(.compacte) .lien {
      justify-content: center;
      width: 56px;
      padding: 0;
    }
    :host(.compacte) .compte {
      flex-flow: column;
      padding: var(--space-8);
      border: 0;
      background: transparent;
    }
    @media (max-width: 1023px) {
      .replier {
        display: none;
      }
    }

    /* ---------- Mobile : menu en tiroir ---------- */
    @media (max-width: 599px) {
      :host {
        grid-template-columns: 1fr;
      }
      .barre-laterale {
        position: fixed;
        z-index: 40;
        inset: 0 auto 0 0;
        width: min(300px, 85vw);
        transform: translateX(-100%);
        transition: transform var(--duration-base) var(--easing);
      }
      :host(.menu-ouvert) .barre-laterale {
        transform: none;
      }
      :host(.menu-ouvert) .voile {
        position: fixed;
        z-index: 30;
        inset: 0;
        display: block;
        background: rgb(0 0 0 / 60%);
      }
      .fermer-menu {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: var(--color-white);
      }
      .ouvrir-menu {
        display: grid;
      }
      .entete {
        margin: 0 var(--space-16);
        padding: var(--space-16) 0;
      }
      h1 {
        font: var(--font-h1);
      }
      .contenu {
        padding: var(--space-16);
      }
    }
  `,
})
export class AdminShell {
  protected readonly vm = inject(AdminShellViewModel);
}
