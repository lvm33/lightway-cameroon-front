import type { JetonsDto, Role } from '../app/core/auth/auth.models';

export function jetons(role: Role = 'ADMINISTRATEUR', accessToken = 'jeton-acces'): JetonsDto {
  return {
    accessToken,
    tokenType: 'Bearer',
    expiresIn: 900,
    utilisateur: { id: 'u1', nom: 'Ngono', prenom: 'Awa', role, emailVerifie: true },
  };
}
