import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { AccesReserveError } from '../auth/auth.service';
import { formaterDelai, messageErreur } from './messages-erreur';

const probleme = (status: number, code: string, headers?: HttpHeaders) =>
  new HttpErrorResponse({
    status,
    error: { status, code, title: '', type: 'about:blank' },
    headers,
  });

describe('messageErreur', () => {
  it('signale un compte non administrateur', () => {
    expect(messageErreur(new AccesReserveError()).code).toBe('ROLE_NON_AUTORISE');
  });

  it('signale l’absence de réseau', () => {
    expect(messageErreur(new HttpErrorResponse({ status: 0 })).code).toBe('HORS_CONNEXION');
  });

  it('ne distingue pas e-mail et mot de passe', () => {
    expect(messageErreur(probleme(401, 'IDENTIFIANTS_INCORRECTS')).message).toBe(
      'Adresse e-mail ou mot de passe incorrect.',
    );
  });

  it('indique le délai d’attente', () => {
    const erreur = probleme(429, 'TROP_DE_TENTATIVES', new HttpHeaders({ 'Retry-After': '840' }));
    expect(messageErreur(erreur).message).toBe('Trop de tentatives. Réessayez dans 14 minutes.');
    expect(messageErreur(probleme(429, 'TROP_DE_TENTATIVES')).message).toContain(
      'quelques minutes',
    );
  });

  it('couvre les codes du second facteur', () => {
    expect(messageErreur(probleme(400, 'CODE_INVALIDE')).message).toContain('Code incorrect');
    expect(messageErreur(probleme(400, 'CODE_EXPIRE')).message).toContain('expiré');
  });

  it('couvre la gestion des comptes', () => {
    expect(messageErreur(probleme(403, 'ACCES_INTERDIT')).message).toContain(
      'super-administrateur',
    );
    expect(messageErreur(probleme(409, 'IDENTIFIANT_EXISTANT')).message).toContain('déjà');
    expect(messageErreur(probleme(409, 'DERNIER_SUPER_ADMINISTRATEUR')).message).toContain(
      'ni suspendu, ni supprimé',
    );
    expect(messageErreur(probleme(409, 'SUPER_ADMINISTRATEUR_UNIQUE')).message).toContain(
      'qu’un super-administrateur',
    );
    expect(messageErreur(probleme(410, 'INVITATION_INVALIDE')).message).toContain('expiré');
  });

  it('accepte un message par défaut propre à l’écran', () => {
    expect(messageErreur(probleme(400, 'AUTRE'), 'Échec.').message).toBe('Échec.');
  });

  it('retombe sur un message générique', () => {
    expect(messageErreur(probleme(502, 'PASSERELLE')).message).toContain('indisponible');
    expect(messageErreur(new HttpErrorResponse({ status: 418 })).code).toBe('HTTP_418');
    expect(messageErreur(new Error('x')).code).toBe('INCONNUE');
  });
});

describe('formaterDelai', () => {
  it('arrondit à la minute supérieure', () => {
    expect(formaterDelai(30)).toBe('1 minute');
    expect(formaterDelai(61)).toBe('2 minutes');
  });
});
