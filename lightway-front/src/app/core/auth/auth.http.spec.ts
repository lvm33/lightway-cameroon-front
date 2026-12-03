import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, type UrlTree } from '@angular/router';
import { firstValueFrom, isObservable, type Observable } from 'rxjs';
import { jetons } from '../../../testing/auth.fixtures';
import { adminGuard, inviteGuard } from './auth.guards';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor et gardes', () => {
  let http: HttpTestingController;
  let client: HttpClient;
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });
  afterEach(() => http.verify());

  async function connecter(accessToken = 'ancien'): Promise<void> {
    const ouverture = firstValueFrom(auth.validerSecondFacteur('a@lightway.cm', '123456'));
    const req = http.expectOne('/api/v1/auth/login/second-factor');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush(jetons('ADMINISTRATEUR', accessToken));
    await ouverture;
  }

  it('ajoute le jeton et rejoue une fois après renouvellement', async () => {
    await connecter();
    const reponse = firstValueFrom(client.get<{ ok: boolean }>('/api/v1/utilisateurs/moi'));

    const premier = http.expectOne('/api/v1/utilisateurs/moi');
    expect(premier.request.headers.get('Authorization')).toBe('Bearer ancien');
    premier.flush(null, { status: 401, statusText: 'Unauthorized' });

    http.expectOne('/api/v1/auth/refresh').flush(jetons('ADMINISTRATEUR', 'neuf'));
    const second = http.expectOne('/api/v1/utilisateurs/moi');
    expect(second.request.headers.get('Authorization')).toBe('Bearer neuf');
    second.flush({ ok: true });

    expect(await reponse).toEqual({ ok: true });
  });

  it('renvoie à la connexion quand la session ne peut être renouvelée', async () => {
    await connecter();
    const navigation = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const reponse = firstValueFrom(client.get('/api/v1/utilisateurs/moi'));

    http
      .expectOne('/api/v1/utilisateurs/moi')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/v1/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });

    await expect(reponse).rejects.toMatchObject({ status: 401 });
    expect(navigation).toHaveBeenCalledWith(['/connexion'], {
      queryParams: { session: 'expiree' },
    });
  });

  it('ne touche pas aux autres erreurs ni aux URL externes', async () => {
    await connecter();
    const reponse = firstValueFrom(client.get('/api/v1/alertes'));
    http.expectOne('/api/v1/alertes').flush(null, { status: 403, statusText: 'Forbidden' });
    await expect(reponse).rejects.toMatchObject({ status: 403 });

    void firstValueFrom(client.get('https://tuiles.exemple.cm/1/2/3.png'));
    expect(
      http.expectOne('https://tuiles.exemple.cm/1/2/3.png').request.headers.has('Authorization'),
    ).toBe(false);
  });

  const executer = (garde: typeof adminGuard, url = '/admin') =>
    TestBed.runInInjectionContext(() => garde({} as never, { url } as never)) as
      boolean | UrlTree | Observable<boolean | UrlTree>;

  it('adminGuard restaure la session ou renvoie à la connexion avec le retour', async () => {
    const refus = executer(adminGuard, '/admin/alertes');
    expect(isObservable(refus)).toBe(true);
    const resultat = firstValueFrom(refus as Observable<boolean | UrlTree>);
    http.expectOne('/api/v1/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(router.serializeUrl((await resultat) as UrlTree)).toBe(
      '/connexion?retour=%2Fadmin%2Falertes',
    );

    await connecter();
    expect(executer(adminGuard)).toBe(true);
  });

  it('inviteGuard envoie un administrateur connecté vers l’administration', async () => {
    expect(executer(inviteGuard)).toBe(true);
    await connecter();
    expect(router.serializeUrl(executer(inviteGuard) as UrlTree)).toBe('/admin');
  });
});
