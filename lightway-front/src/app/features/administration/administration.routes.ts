import type { Route } from '@angular/router';

const bientot = () =>
  import('./bientot-disponible/bientot-disponible.page').then((m) => m.BientotDisponiblePage);

const sectionAVenir = (path: string, titre: string): Route => ({
  path,
  title: `${titre} · Lightway Administration`,
  data: { titre },
  loadComponent: bientot,
});

/** Coquille de l'administration (barre latérale, en-tête) : chargée paresseusement. */
export const chargerCoquille = () => import('./coquille/admin-shell').then((m) => m.AdminShell);

/** Sections de l'administration pas encore livrées : écran « Bientôt disponible ». */
export const SECTIONS_A_VENIR: Route[] = [
  sectionAVenir('carte', 'Carte'),
  sectionAVenir('signalements', 'Signalements'),
  sectionAVenir('points-routiers', 'Points routiers'),
  sectionAVenir('zones-dangereuses', 'Zones dangereuses'),
  sectionAVenir('statistiques', 'Statistiques'),
  sectionAVenir('journal', 'Journal'),
];
