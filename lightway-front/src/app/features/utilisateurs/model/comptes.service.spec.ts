import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { compte, page } from '../../../../testing/comptes.fixtures';
import { ComptesService } from './comptes.service';

describe('ComptesService', () => {
  let http: HttpTestingController;
  let service: ComptesService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ComptesService);
  });
  afterEach(() => http.verify());

  it('liste avec les seuls filtres renseignés', async () => {
    const resultat = firstValueFrom(
      service.lister({ page: 2, taille: 20, role: 'ADMINISTRATEUR', recherche: '  awa ' }),
    );
    const req = http.expectOne((r) => r.url === '/api/v1/users');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.toString()).toBe(
      'page=2&taille=20&role=ADMINISTRATEUR&recherche=awa',
    );
    req.flush(page([compte()]));
    expect((await resultat).elements).toHaveLength(1);
  });

  it('crée un administrateur', async () => {
    const donnees = {
      prenom: 'Awa',
      nom: 'Ngono',
      email: 'awa@lightway.cm',
      role: 'ADMINISTRATEUR' as const,
      langue: 'fr' as const,
    };
    const resultat = firstValueFrom(service.creerAdministrateur(donnees));
    const req = http.expectOne('/api/v1/users');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(donnees);
    req.flush({ utilisateur: compte({ role: 'ADMINISTRATEUR' }), invitationEnvoyee: true });
    expect((await resultat).invitationEnvoyee).toBe(true);
  });

  it('appelle les actions sur un compte', async () => {
    const suspension = firstValueFrom(service.suspendre('c1', 'Abus'));
    const s = http.expectOne('/api/v1/users/c1/suspension');
    expect(s.request.body).toEqual({ motif: 'Abus' });
    s.flush(compte({ statut: 'SUSPENDU' }));
    await suspension;

    const reactivation = firstValueFrom(service.reactiver('c1'));
    http.expectOne('/api/v1/users/c1/reactivation').flush(compte());
    await reactivation;

    const modification = firstValueFrom(service.modifier('c1', { nom: 'Ndi' }));
    const m = http.expectOne('/api/v1/users/c1');
    expect(m.request.method).toBe('PATCH');
    m.flush(compte({ nom: 'Ndi' }));
    await modification;

    const invitation = firstValueFrom(service.renvoyerInvitation('c1'));
    http.expectOne('/api/v1/users/c1/invitation').flush({ invitationEnvoyee: false });
    expect(await invitation).toBe(false);

    const suppression = firstValueFrom(service.supprimer('c1'));
    const d = http.expectOne('/api/v1/users/c1');
    expect(d.request.method).toBe('DELETE');
    d.flush(null, { status: 204, statusText: 'No Content' });
    await suppression;
  });
});
