import { computed, inject, Injectable, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ToastService } from '../../../shared/ui/toast/toast.service';

const CLE_PREVENIR = 'lw-prevenir-sortie';

function sectionsSuivies(): string[] {
  try {
    const valeur: unknown = JSON.parse(globalThis.localStorage?.getItem(CLE_PREVENIR) ?? '[]');
    return Array.isArray(valeur) ? valeur.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/** ViewModel d'une section pas encore livrée : lien de retour et rappel « me prévenir ». */
@Injectable()
export class BientotDisponibleViewModel {
  private readonly toasts = inject(ToastService);
  private readonly section = inject(ActivatedRoute).snapshot.routeConfig?.path ?? '';

  readonly #prevenu = signal(sectionsSuivies().includes(this.section));
  readonly prevenu = this.#prevenu.asReadonly();

  readonly retour = computed(() =>
    this.section === 'carte'
      ? { lien: '/admin/utilisateurs', libelle: 'Gérer les utilisateurs' }
      : { lien: '/admin/carte', libelle: 'Retour à la carte' },
  );

  /** Préférence gardée sur ce poste, en attendant les notifications de l'administration. */
  prevenir(): void {
    const suivies = sectionsSuivies().filter((s) => s !== this.section);
    const prevenu = !this.#prevenu();
    if (prevenu) suivies.push(this.section);
    globalThis.localStorage?.setItem(CLE_PREVENIR, JSON.stringify(suivies));
    this.#prevenu.set(prevenu);
    this.toasts.afficher(
      prevenu ? 'C’est noté : vous serez prévenu à sa sortie.' : 'Rappel retiré.',
      'info',
    );
  }
}
