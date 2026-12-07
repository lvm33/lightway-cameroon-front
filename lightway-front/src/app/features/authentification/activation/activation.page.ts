import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Icone } from '../../../shared/ui/icone/icone';
import { Logo } from '../../../shared/ui/logo/logo';
import { ActivationViewModel } from './activation.view-model';

export { lireJeton, REGLE_MOT_DE_PASSE } from './activation.view-model';

/** Vue de l'activation d'un compte : affiche ActivationViewModel. Aucune logique ici. */
@Component({
  selector: 'lw-activation-page',
  imports: [ReactiveFormsModule, RouterLink, Logo, Icone],
  providers: [ActivationViewModel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './activation.page.html',
  styleUrl: './activation.page.css',
})
export class ActivationPage {
  protected readonly vm = inject(ActivationViewModel);
}
