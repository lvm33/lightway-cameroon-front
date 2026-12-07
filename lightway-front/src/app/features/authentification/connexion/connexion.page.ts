import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { Icone } from '../../../shared/ui/icone/icone';
import { Logo } from '../../../shared/ui/logo/logo';
import { ConnexionViewModel } from './connexion.view-model';

export { masquerEmail } from './connexion.view-model';

/** Vue de la connexion : affiche l'étape courante de ConnexionViewModel. Aucune logique ici. */
@Component({
  selector: 'lw-connexion-page',
  imports: [ReactiveFormsModule, Icone, Logo],
  providers: [ConnexionViewModel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './connexion.page.html',
  styleUrl: './connexion.page.css',
})
export class ConnexionPage {
  protected readonly vm = inject(ConnexionViewModel);
}
