import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { jetons } from '../../../testing/auth.fixtures';
import {
  AccesReserveError,
  AuthService,
  decrireAppareil,
  type ResultatConnexion,
} from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('demande le second facteur pour un administrateur', async () => {
    const resultat = firstValueFrom(auth.connecter('admin@lightway.cm', 'secret'));
    const req = http.expectOne('/api/v1/auth/login');
    expect(req.request.body).toMatchObject({
      identifiant: 'admin@lightway.cm',
      motDePasse: 'secret',
    });
    expect(req.request.body.appareil).toMatch(/^Administration web/);
    req.flush({ secondFacteurRequis: true, canal: 'EMAIL' });

    expect(await resultat).toBe<ResultatConnexion>('second-facteur');
    expect(auth.estConnecte()).toBe(false);
  });

  it('ouvre la session après le code', async () => {
    const resultat = firstValueFrom(auth.validerSecondFacteur('admin@lightway.cm', '123456'));
    const req = http.expectOne('/api/v1/auth/login/second-factor');
    expect(req.request.body).toMatchObject({ identifiant: 'admin@lightway.cm', code: '123456' });
    req.flush(jetons('SUPER_ADMINISTRATEUR'));

    expect(await resultat).toBe('connecte');
    expect(auth.estConnecte()).toBe(true);
    expect(auth.jetonAcces).toBe('jeton-acces');
    expect(auth.utilisateur()?.prenom).toBe('Awa');
  });

  it('refuse un conducteur et referme sa session', async () => {
    const resultat = firstValueFrom(auth.connecter('conducteur@exemple.cm', 'secret'));
    http.expectOne('/api/v1/auth/login').flush(jetons('CONDUCTEUR'));
    http.expectOne('/api/v1/auth/logout').flush(null, { status: 204, statusText: 'No Content' });

    await expect(resultat).rejects.toBeInstanceOf(AccesReserveError);
    expect(auth.session()).toBeNull();
  });

  it('partage un seul renouvellement entre appels simultanés', async () => {
    const a = firstValueFrom(auth.rafraichir());
    const b = firstValueFrom(auth.rafraichir());
    http.expectOne('/api/v1/auth/refresh').flush(jetons('ADMINISTRATEUR', 'neuf'));

    expect(await a).toBe(true);
    expect(await b).toBe(true);
    expect(auth.jetonAcces).toBe('neuf');

    // La requête suivante repart au serveur (le cookie est à usage unique).
    const c = firstValueFrom(auth.rafraichir());
    http.expectOne('/api/v1/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(await c).toBe(false);
    expect(auth.session()).toBeNull();
  });

  it('ne restaure pas la session d’un conducteur', async () => {
    const ok = firstValueFrom(auth.rafraichir());
    http.expectOne('/api/v1/auth/refresh').flush(jetons('CONDUCTEUR'));
    expect(await ok).toBe(false);
    expect(auth.estConnecte()).toBe(false);
  });

  it('se déconnecte même si le serveur échoue', async () => {
    const ouverture = firstValueFrom(auth.validerSecondFacteur('a@b.cm', '123456'));
    http.expectOne('/api/v1/auth/login/second-factor').flush(jetons());
    await ouverture;

    const sortie = firstValueFrom(auth.deconnecter(), { defaultValue: undefined });
    http.expectOne('/api/v1/auth/logout').flush(null, { status: 503, statusText: 'Unavailable' });
    await sortie;
    expect(auth.session()).toBeNull();
  });
});

describe('decrireAppareil', () => {
  it('reconnaît le navigateur et le système', () => {
    const edge =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 Edg/130.0';
    expect(decrireAppareil(edge)).toBe('Administration web – Edge – Windows');
    expect(decrireAppareil('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Firefox/130.0')).toBe(
      'Administration web – Firefox – macOS',
    );
    expect(decrireAppareil('')).toBe('Administration web – Navigateur – web');
  });
});
