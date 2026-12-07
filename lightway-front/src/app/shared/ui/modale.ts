/** Ouvre une boîte de dialogue modale ; jsdom (tests) ne connaît pas toujours showModal. */
export function ouvrirModale(dialog: HTMLDialogElement): void {
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}

/**
 * Ferme la boîte : l'événement « close » natif prévient alors le parent. Sans dialogue natif,
 * `sansNatif` le fait à sa place.
 */
export function fermerModale(dialog: HTMLDialogElement, sansNatif: () => void): void {
  if (typeof dialog.close === 'function') {
    dialog.close();
    return;
  }
  dialog.removeAttribute('open');
  sansNatif();
}
