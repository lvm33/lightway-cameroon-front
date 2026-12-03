import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Logo Lightway Cameroon (charte § 2) : symbole orange à gauche, « Lightway » au-dessus de
 * « Cameroon ». Texte noir sur fond clair, blanc sur fond sombre.
 */
@Component({
  selector: 'lw-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.lw-logo--clair]': "fond() === 'clair'",
    role: 'img',
    '[attr.aria-label]': '"Lightway Cameroon"',
  },
  template: `
    <svg class="symbole" viewBox="0 0 36 36" aria-hidden="true">
      <path
        d="M27 25A13 13 0 1 1 20 5.5"
        fill="none"
        stroke="#FA7E02"
        stroke-width="3.2"
        stroke-linecap="round"
      />
      <path d="M34 2 23 29l-4-12-11-4z" fill="#FA7E02" />
    </svg>
    <span class="mots" aria-hidden="true">
      <span class="lightway">Lightway</span>
      <span class="cameroon">Cameroon</span>
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: flex-start;
      gap: 6px;
      color: var(--color-white);
    }
    :host(.lw-logo--clair) {
      color: var(--color-black);
    }
    .symbole {
      width: 36px;
      height: 36px;
      flex: none;
    }
    .mots {
      display: grid;
      margin-top: 1px;
    }
    .lightway {
      font: 500 22px/22px var(--font-family);
      letter-spacing: -0.2px;
    }
    .cameroon {
      font: 400 12px/16px var(--font-family);
    }
  `,
})
export class Logo {
  readonly fond = input<'clair' | 'sombre'>('sombre');
}
