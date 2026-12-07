import { Injectable, signal } from '@angular/core';

export type TonToast = 'succes' | 'info' | 'erreur';

export interface Toast {
  id: number;
  message: string;
  ton: TonToast;
}

/** Durée d'affichage d'un toast après une action (guide § 7 : 3 secondes). */
export const DUREE_TOAST_MS = 3000;

/** Confirmations brèves après une action, annoncées aux lecteurs d'écran. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private suivant = 1;
  private readonly liste = signal<Toast[]>([]);
  readonly toasts = this.liste.asReadonly();

  afficher(message: string, ton: TonToast = 'succes'): void {
    const id = this.suivant++;
    this.liste.update((toasts) => [...toasts.slice(-2), { id, message, ton }]);
    setTimeout(() => this.fermer(id), DUREE_TOAST_MS);
  }

  fermer(id: number): void {
    this.liste.update((toasts) => toasts.filter((t) => t.id !== id));
  }
}
