import type { Role } from '../auth/auth.models';

/** Types du contrat identite-service, étiquette « Comptes » (docs/api/openapi.yaml). */
export type StatutCompte = 'EN_ATTENTE' | 'ACTIF' | 'SUSPENDU' | 'SUPPRIME';
export type Langue = 'fr' | 'en';
export type RoleAdministration = Extract<Role, 'ADMINISTRATEUR' | 'SUPER_ADMINISTRATEUR'>;

export interface UtilisateurAdmin {
  id: string;
  nom: string;
  prenom: string;
  email: string | null;
  telephone: string | null;
  role: Role;
  statut: StatutCompte;
  langue: Langue;
  emailVerifie: boolean;
  telephoneVerifie: boolean;
  derniereConnexion: string | null;
  creeLe: string;
  modifieLe: string;
}

export interface PageUtilisateurs {
  elements: UtilisateurAdmin[];
  total: number;
  page: number;
  taille: number;
}

export interface FiltreUtilisateurs {
  role?: Role;
  statut?: StatutCompte;
  recherche?: string;
  page: number;
  taille: number;
}

export interface NouvelAdministrateur {
  prenom: string;
  nom: string;
  email: string;
  role: RoleAdministration;
  langue: Langue;
}

export interface ModificationUtilisateur {
  prenom?: string;
  nom?: string;
  role?: RoleAdministration;
  langue?: Langue;
}

export interface CompteCree {
  utilisateur: UtilisateurAdmin;
  invitationEnvoyee: boolean;
}

export const LIBELLES_ROLE: Record<Role, string> = {
  CONDUCTEUR: 'Conducteur',
  ADMINISTRATEUR: 'Administrateur',
  SUPER_ADMINISTRATEUR: 'Super-administrateur',
};

export const LIBELLES_STATUT: Record<StatutCompte, string> = {
  ACTIF: 'Actif',
  EN_ATTENTE: 'En attente',
  SUSPENDU: 'Suspendu',
  SUPPRIME: 'Supprimé',
};

export const LIBELLES_LANGUE: Record<Langue, string> = { fr: 'Français', en: 'English' };

export const estRoleAdministration = (role: Role): role is RoleAdministration =>
  role === 'ADMINISTRATEUR' || role === 'SUPER_ADMINISTRATEUR';

/** Acteur connecté, tel que la session le décrit. */
export interface Acteur {
  id: string;
  role: Role;
}

/**
 * Actions permises, miroir des règles du serveur (RG-AUTH-07 et RG-AUTH-08) pour n'afficher
 * que ce qui aboutira. Le serveur reste seul juge : il relit les droits à chaque appel.
 */
export interface DroitsSurCompte {
  modifier: boolean;
  changerRole: boolean;
  suspendre: boolean;
  reactiver: boolean;
  supprimer: boolean;
  renvoyerInvitation: boolean;
}

export function droitsSur(acteur: Acteur | null, cible: UtilisateurAdmin): DroitsSurCompte {
  const aucun: DroitsSurCompte = {
    modifier: false,
    changerRole: false,
    suspendre: false,
    reactiver: false,
    supprimer: false,
    renvoyerInvitation: false,
  };
  if (!acteur || !estRoleAdministration(acteur.role) || cible.statut === 'SUPPRIME') return aucun;
  const superAdmin = acteur.role === 'SUPER_ADMINISTRATEUR';
  const cibleAdmin = estRoleAdministration(cible.role);
  const soi = acteur.id === cible.id;
  // Un administrateur gère les conducteurs ; les comptes d'administration relèvent du super-administrateur.
  const gere = !cibleAdmin || superAdmin;
  return {
    modifier: gere,
    changerRole: superAdmin && cibleAdmin && !soi,
    suspendre: gere && !soi && (cible.statut === 'ACTIF' || cible.statut === 'EN_ATTENTE'),
    reactiver: gere && !soi && cible.statut === 'SUSPENDU',
    supprimer: gere && !soi,
    renvoyerInvitation: superAdmin && cibleAdmin && cible.statut === 'EN_ATTENTE',
  };
}

export function nomComplet(u: Pick<UtilisateurAdmin, 'prenom' | 'nom'>): string {
  return `${u.prenom} ${u.nom}`.trim();
}

export function initiales(u: Pick<UtilisateurAdmin, 'prenom' | 'nom'>): string {
  return `${u.prenom.charAt(0)}${u.nom.charAt(0)}`.toUpperCase();
}
