import type { PageUtilisateurs, UtilisateurAdmin } from '../app/features/utilisateurs/model/comptes.models';

export function compte(modif: Partial<UtilisateurAdmin> = {}): UtilisateurAdmin {
  return {
    id: 'c1',
    nom: 'Mballa',
    prenom: 'Jean',
    email: 'jean.mballa@exemple.cm',
    telephone: null,
    role: 'CONDUCTEUR',
    statut: 'ACTIF',
    langue: 'fr',
    emailVerifie: true,
    telephoneVerifie: false,
    derniereConnexion: '2026-12-01T09:30:00.000Z',
    creeLe: '2026-11-02T08:00:00.000Z',
    modifieLe: '2026-11-02T08:00:00.000Z',
    ...modif,
  };
}

export function page(
  elements: UtilisateurAdmin[],
  total = elements.length,
  numero = 1,
): PageUtilisateurs {
  return { elements, total, page: numero, taille: 20 };
}
