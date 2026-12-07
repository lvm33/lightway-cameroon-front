import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { outputFromObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '../../../shared/format/date.pipe';
import { Icone } from '../../../shared/ui/icone/icone';
import { fermerModale, ouvrirModale } from '../../../shared/ui/modale';
import type { Acteur, UtilisateurAdmin } from '../model/comptes.models';
import { StatutCompteBadge } from '../ui/statut-compte';
import { FicheUtilisateurViewModel } from './fiche-utilisateur.view-model';

/**
 * Vue de la fiche d'un compte, en tiroir latéral. Elle ouvre et ferme la boîte de dialogue
 * native ; tout le reste (état, droits, actions) vit dans FicheUtilisateurViewModel.
 */
@Component({
  selector: 'lw-fiche-utilisateur',
  imports: [ReactiveFormsModule, Icone, StatutCompteBadge, DatePipe],
  providers: [FicheUtilisateurViewModel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fiche-utilisateur.html',
  styleUrl: './fiche-utilisateur.css',
})
export class FicheUtilisateur {
  protected readonly vm = inject(FicheUtilisateurViewModel);
  private readonly dialogue = viewChild.required<ElementRef<HTMLDialogElement>>('dialogue');

  readonly utilisateur = input.required<UtilisateurAdmin>();
  readonly acteur = input<Acteur | null>(null);

  readonly ferme = output<void>();
  readonly misAJour = outputFromObservable(this.vm.misAJour$);
  readonly supprime = outputFromObservable(this.vm.supprime$);

  constructor() {
    this.vm.lier({ utilisateur: this.utilisateur, acteur: this.acteur });
    this.vm.fermeture$.pipe(takeUntilDestroyed()).subscribe(() => this.fermer());
    afterNextRender(() => ouvrirModale(this.dialogue().nativeElement));
  }

  protected fermer(): void {
    fermerModale(this.dialogue().nativeElement, () => this.ferme.emit());
  }
}
