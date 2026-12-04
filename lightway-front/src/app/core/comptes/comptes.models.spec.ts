import { compte } from '../../../testing/comptes.fixtures';
import { droitsSur } from './comptes.models';

const admin = { id: 'a1', role: 'ADMINISTRATEUR' as const };
const superAdmin = { id: 's1', role: 'SUPER_ADMINISTRATEUR' as const };

describe('droitsSur', () => {
  it('laisse un administrateur gérer un conducteur', () => {
    expect(droitsSur(admin, compte())).toEqual({
      modifier: true,
      changerRole: false,
      suspendre: true,
      reactiver: false,
      supprimer: true,
      renvoyerInvitation: false,
    });
    expect(droitsSur(admin, compte({ statut: 'SUSPENDU' }))).toMatchObject({
      suspendre: false,
      reactiver: true,
    });
  });

  it('réserve les comptes d’administration au super-administrateur (RG-AUTH-07)', () => {
    const cible = compte({ id: 'a2', role: 'ADMINISTRATEUR', statut: 'EN_ATTENTE' });
    expect(Object.values(droitsSur(admin, cible)).some(Boolean)).toBe(false);
    expect(droitsSur(superAdmin, cible)).toEqual({
      modifier: true,
      changerRole: true,
      suspendre: true,
      reactiver: false,
      supprimer: true,
      renvoyerInvitation: true,
    });
  });

  it('interdit d’agir sur son propre compte, sauf pour le modifier', () => {
    const soi = compte({ id: 's1', role: 'SUPER_ADMINISTRATEUR' });
    expect(droitsSur(superAdmin, soi)).toEqual({
      modifier: true,
      changerRole: false,
      suspendre: false,
      reactiver: false,
      supprimer: false,
      renvoyerInvitation: false,
    });
  });

  it('ne propose rien sur un compte supprimé ou sans session', () => {
    expect(Object.values(droitsSur(superAdmin, compte({ statut: 'SUPPRIME' }))).some(Boolean)).toBe(
      false,
    );
    expect(Object.values(droitsSur(null, compte())).some(Boolean)).toBe(false);
  });
});
