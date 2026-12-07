/** Types du contrat identite-service (docs/api/openapi.yaml). */
export type Role = 'CONDUCTEUR' | 'ADMINISTRATEUR' | 'SUPER_ADMINISTRATEUR';

/** Libellés des rôles, partagés par la coquille et les fonctionnalités. */
export const LIBELLES_ROLE: Record<Role, string> = {
  CONDUCTEUR: 'Conducteur',
  ADMINISTRATEUR: 'Administrateur',
  SUPER_ADMINISTRATEUR: 'Super-administrateur',
};

export const ROLES_ADMINISTRATION: readonly Role[] = ['ADMINISTRATEUR', 'SUPER_ADMINISTRATEUR'];

export interface UtilisateurResume {
  id: string;
  nom: string;
  prenom: string;
  role: Role;
  emailVerifie: boolean;
}

/** Réponse JetonsDto. Le client web reçoit le jeton de rafraîchissement en cookie HttpOnly. */
export interface JetonsDto {
  accessToken: string;
  refreshToken?: string;
  tokenType: 'Bearer';
  expiresIn: number;
  utilisateur: UtilisateurResume;
}

export interface SecondFacteurRequisDto {
  secondFacteurRequis: true;
  canal: 'EMAIL';
}

export interface Session {
  accessToken: string;
  utilisateur: UtilisateurResume;
}

/** Réponse d'erreur au format Problem Details (RFC 9457). */
export interface Probleme {
  type: string;
  title: string;
  status: number;
  code: string;
  detail?: string;
  traceId?: string;
  erreurs?: { champ: string; message: string }[];
}

export function estAdministrateur(role: Role | undefined): boolean {
  return !!role && ROLES_ADMINISTRATION.includes(role);
}
