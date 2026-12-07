import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DatePipe } from '../../../shared/format/date.pipe';
import { Icone } from '../../../shared/ui/icone/icone';
import { ListeChoix } from '../../../shared/ui/liste-choix/liste-choix';
import { CreationAdministrateurDialog } from '../creation/creation-administrateur.dialog';
import { FicheUtilisateur } from '../fiche/fiche-utilisateur';
import { StatutCompteBadge } from '../ui/statut-compte';
import { UtilisateursViewModel } from './utilisateurs.view-model';

export { TAILLE_PAGE } from './utilisateurs.view-model';

/**
 * Vue de la liste des comptes : affiche l'état de UtilisateursViewModel et lui transmet les
 * gestes de l'utilisateur. Aucune logique ici.
 */
@Component({
  selector: 'lw-utilisateurs-page',
  imports: [
    Icone,
    ListeChoix,
    DatePipe,
    StatutCompteBadge,
    FicheUtilisateur,
    CreationAdministrateurDialog,
  ],
  providers: [UtilisateursViewModel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './utilisateurs.page.html',
  styleUrl: './utilisateurs.page.css',
})
export class UtilisateursPage {
  protected readonly vm = inject(UtilisateursViewModel);
}
