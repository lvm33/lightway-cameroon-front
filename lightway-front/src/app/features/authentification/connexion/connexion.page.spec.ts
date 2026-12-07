import { HttpErrorResponse } from '@angular/common/http';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import {
  AccesReserveError,
  AuthService,
  type ResultatConnexion,
} from '../../../core/auth/auth.service';
import { ConnexionPage, masquerEmail } from './connexion.page';

describe('ConnexionPage', () => {
  let fixture: ComponentFixture<ConnexionPage>;
  let page: HTMLElement;
  let auth: { connecter: ReturnType<typeof vi.fn>; validerSecondFacteur: ReturnType<typeof vi.fn> };
  let navigation: ReturnType<typeof vi.spyOn>;

  async function creer(query: Record<string, string> = {}): Promise<void> {
    auth = { connecter: vi.fn(), validerSecondFacteur: vi.fn() };
    TestBed.configureTestingModule({
      imports: [ConnexionPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(query) } },
        },
      ],
    });
    navigation = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(ConnexionPage);
    page = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const champ = (id: string) => page.querySelector<HTMLInputElement>(`#${id}`)!;
  const bouton = () => page.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const saisir = async (id: string, valeur: string) => {
    champ(id).value = valeur;
    champ(id).dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const remplir = async () => {
    await saisir('email', ' Admin@Lightway.cm ');
    await saisir('mot-de-passe', 'motdepasse');
  };
  const soumettre = async () => {
    bouton().click();
    await fixture.whenStable();
  };

  it('désactive le bouton tant que le formulaire est incomplet', async () => {
    await creer();
    expect(bouton().disabled).toBe(true);
    await saisir('email', 'pas-un-email');
    expect(page.querySelector('#email-erreur')).not.toBeNull();
    expect(champ('email').getAttribute('aria-invalid')).toBe('true');
    await remplir();
    expect(bouton().disabled).toBe(false);
  });

  it('affiche ou masque le mot de passe', async () => {
    await creer();
    const bascule = page.querySelector<HTMLButtonElement>('[aria-pressed]')!;
    expect(champ('mot-de-passe').type).toBe('password');
    bascule.click();
    await fixture.whenStable();
    expect(champ('mot-de-passe').type).toBe('text');
    expect(bascule.getAttribute('aria-pressed')).toBe('true');
  });

  it('passe à l’étape du code puis ouvre l’administration', async () => {
    await creer({ retour: '/admin/alertes' });
    auth.connecter.mockReturnValue(of<ResultatConnexion>('second-facteur'));
    await remplir();
    await soumettre();

    expect(auth.connecter).toHaveBeenCalledWith('admin@lightway.cm', 'motdepasse');
    expect(page.querySelector('h1')?.textContent).toContain('Vérification en deux étapes');
    expect(page.textContent).toContain('ad•••@lightway.cm');

    auth.validerSecondFacteur.mockReturnValue(of<ResultatConnexion>('connecte'));
    await saisir('code', '123456');
    await soumettre();
    expect(auth.validerSecondFacteur).toHaveBeenCalledWith('admin@lightway.cm', '123456');
    expect(navigation).toHaveBeenCalledWith('/admin/alertes');
  });

  it('ignore une destination de retour externe', async () => {
    await creer({ retour: 'https://exemple.cm' });
    auth.connecter.mockReturnValue(of<ResultatConnexion>('connecte'));
    await remplir();
    await soumettre();
    expect(navigation).toHaveBeenCalledWith('/admin');
  });

  it('montre l’indicateur de chargement dans le bouton', async () => {
    await creer();
    const reponse = new Subject<ResultatConnexion>();
    auth.connecter.mockReturnValue(reponse);
    await remplir();
    await soumettre();
    expect(bouton().disabled).toBe(true);
    expect(bouton().getAttribute('aria-busy')).toBe('true');
    expect(bouton().textContent).toContain('Connexion…');
    reponse.complete();
    await fixture.whenStable();
    expect(bouton().disabled).toBe(false);
  });

  it('annonce les erreurs avec un message lisible', async () => {
    await creer();
    auth.connecter.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 401, error: { code: 'IDENTIFIANTS_INCORRECTS' } }),
      ),
    );
    await remplir();
    await soumettre();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'Adresse e-mail ou mot de passe incorrect.',
    );

    auth.connecter.mockReturnValue(throwError(() => new AccesReserveError()));
    await soumettre();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'réservé aux administrateurs',
    );
  });

  it('signale une session expirée', async () => {
    await creer({ session: 'expiree' });
    expect(page.querySelector('[role="status"]')?.textContent).toContain('Votre session a expiré');
  });

  it('revient aux identifiants avec « Changer de compte »', async () => {
    await creer();
    auth.connecter.mockReturnValue(of<ResultatConnexion>('second-facteur'));
    await remplir();
    await soumettre();
    const changer = [...page.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Changer de compte'),
    )!;
    changer.click();
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toContain('Connexion');
    expect(champ('mot-de-passe').value).toBe('');
  });
});

describe('masquerEmail', () => {
  it('garde le début et le domaine', () => {
    expect(masquerEmail('admin@lightway.cm')).toBe('ad•••@lightway.cm');
    expect(masquerEmail('sans-arobase')).toBe('sans-arobase');
  });
});
