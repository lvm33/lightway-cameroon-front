import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Logo officiel Lightway Cameroon (charte § 2) : symbole orange, « Lightway » au-dessus de
 * « Cameroon ». Le texte suit la couleur du fond : noir sur fond clair, blanc sur fond sombre.
 * La variante `symbole` n'affiche que le symbole (barre latérale réduite).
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
    @if (variante() === 'symbole') {
      <svg viewBox="0 0 320.14 272.96" aria-hidden="true">
        <path
          class="orange"
          d="M0,158.18C105.57,106.86,213.02,59.61,320.14,11.32c-43.98,85.99-88.55,171.62-136.18,255.89-2.24-44.82-4.48-89.65-6.72-134.55-59.1,8.72-118.08,17.42-177.06,26.12-.06-.2-.12-.4-.18-.6Z"
        />
        <path
          class="orange"
          d="M239.37,23.69c-4.59,1.98-8.79,3.8-13,5.61-3.36,1.45-6.71,2.94-10.12,4.27-.74.29-1.84.29-2.56-.05-11.52-5.45-23.53-9.27-36.16-11.08-20.73-2.98-40.98-.98-60.6,6.34-21.02,7.84-38.63,20.57-52.76,37.98-12.01,14.81-19.91,31.59-23.28,50.44-.13.75-.61,1.72-1.22,2.07-6.76,3.88-13.58,7.65-20.39,11.45-.17.09-.36.13-.99.35.27-3.28.39-6.36.79-9.4,3.37-25.08,13.37-47.32,29.46-66.74C70.22,28.78,97.58,11.47,130.7,3.74c35.36-8.25,68.8-2.69,100.36,14.99,2.67,1.5,5.26,3.13,8.31,4.96Z"
        />
        <path
          class="orange"
          d="M27.49,180.33c6.74-1.35,13.33-2.65,19.91-4.02,1.4-.29,1.54.74,1.91,1.52,3.5,7.22,7.73,14.01,12.75,20.25,19.9,24.74,45.53,39.96,76.72,45.77,5.48,1.02,11.1,1.33,16.65,2.05.56.07,1.41.56,1.54,1.01,2.3,8.48,4.51,16.98,6.72,25.48.05.17-.02.38-.04.56-54.66-.15-115.95-37.04-136.16-92.63Z"
        />
      </svg>
    } @else {
      <svg viewBox="0 0 368.28 100.27" aria-hidden="true">
        <path
          class="orange"
          d="M0,60.08c30.2-14.68,60.93-28.19,91.57-42-12.58,24.6-25.33,49.09-38.95,73.19-.64-12.82-1.28-25.64-1.92-38.48-16.9,2.49-33.77,4.98-50.64,7.47-.02-.06-.03-.11-.05-.17Z"
        />
        <path
          class="orange"
          d="M68.46,21.61c-1.31.57-2.52,1.09-3.72,1.6-.96.41-1.92.84-2.89,1.22-.21.08-.53.08-.73-.01-3.29-1.56-6.73-2.65-10.34-3.17-5.93-.85-11.72-.28-17.33,1.81-6.01,2.24-11.05,5.88-15.09,10.86-3.44,4.24-5.7,9.04-6.66,14.43-.04.21-.17.49-.35.59-1.93,1.11-3.89,2.19-5.83,3.27-.05.03-.1.04-.28.1.08-.94.11-1.82.23-2.69.96-7.17,3.82-13.53,8.43-19.09,6.19-7.48,14.02-12.43,23.49-14.64,10.11-2.36,19.68-.77,28.7,4.29.76.43,1.5.9,2.38,1.42Z"
        />
        <path
          class="orange"
          d="M7.86,66.41c1.93-.39,3.81-.76,5.7-1.15.4-.08.44.21.55.43,1,2.07,2.21,4.01,3.65,5.79,5.69,7.08,13.02,11.43,21.94,13.09,1.57.29,3.17.38,4.76.59.16.02.4.16.44.29.66,2.42,1.29,4.86,1.92,7.29.01.05,0,.11-.01.16-15.63-.04-33.16-10.59-38.95-26.49Z"
        />
        <text class="lightway" transform="translate(104.22 53.68)">
          <tspan x="0" y="0">Lig</tspan>
          <tspan x="87.06" y="0">h</tspan>
          <tspan x="121.97" y="0">t</tspan>
          <tspan x="146.19" y="0" letter-spacing="-0.01em">w</tspan>
          <tspan x="193.72" y="0">ay</tspan>
        </text>
        <text class="cameroon" transform="translate(109.09 92.6)">
          <tspan x="0" y="0" letter-spacing="-0.02em">C</tspan>
          <tspan x="20.28" y="0">ame</tspan>
          <tspan x="79.83" y="0" letter-spacing="-0.03em">r</tspan>
          <tspan x="91.48" y="0">oon</tspan>
        </text>
      </svg>
    }
  `,
  styles: `
    :host {
      display: inline-block;
      flex: none;
      color: var(--color-white);
      line-height: 0;
    }
    :host(.lw-logo--clair) {
      color: var(--color-black);
    }
    svg {
      height: var(--hauteur-logo, 40px);
      width: auto;
    }
    .orange {
      fill: var(--color-primary);
    }
    text {
      fill: currentColor;
      font-family: var(--font-family);
    }
    .lightway {
      font-size: 64.06px;
      font-weight: 500;
    }
    .cameroon {
      font-size: 30.18px;
      font-weight: 400;
    }
  `,
})
export class Logo {
  readonly fond = input<'clair' | 'sombre'>('sombre');
  readonly variante = input<'complet' | 'symbole'>('complet');
}
