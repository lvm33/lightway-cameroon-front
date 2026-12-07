import { HttpErrorResponse } from '@angular/common/http';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ActivationPage, lireJeton } from './activation.page';

const JETON = 'A'.repeat(43);

describe('lireJeton', () => {
  it('lit un jeton bien formé dans le fragment', () => {
    expect(lireJeton(`jeton=${JETON}`)).toBe(JETON);
    expect(lireJeton('jeton=court')).toBeNull();
    expect(lireJeton(null)).toBeNull();
  });
});

describe('ActivationPage', () => {
  let fixture: ComponentFixture<ActivationPage>;
  let ecran: HTMLElement;
  let auth: { activerCompte: ReturnType<typeof vi.fn> };
  let navigation: ReturnType<typeof vi.spyOn>;

  async function creer(fragment: string | null): Promise<void> {
    auth = { activerCompte: vi.fn(() => of(undefined)) };
    TestBed.configureTestingModule({
      imports: [ActivationPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: ActivatedRoute, useValue: { snapshot: { fragment } } },
      ],
    });
    navigation = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(ActivationPage);
    ecran = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const saisir = async (id: string, valeur: string) => {
    const champ = ecran.querySelector<HTMLInputElement>(`#${id}`)!;
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
    champ.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  };
  const bouton = () => ecran.querySelector<HTMLButtonElement>('button[type="submit"]')!;

  it('signale un lien incomplet', async () => {
    await creer(null);
    expect(ecran.querySelector('h1')?.textContent).toContain('Lien invalide');
  });

  it('exige un mot de passe robuste et confirmé', async () => {
    await creer(`jeton=${JETON}`);
    expect(bouton().disabled).toBe(true);
    await saisir('nouveau-mot-de-passe', 'faible');
    expect(ecran.querySelectorAll('.critere--ok')).toHaveLength(1);
    await saisir('nouveau-mot-de-passe', 'Lightway2026');
    expect(ecran.querySelectorAll('.critere--ok')).toHaveLength(4);
    await saisir('confirmation', 'Lightway2025');
    expect(ecran.querySelector('#confirmation-erreur')).not.toBeNull();
    expect(bouton().disabled).toBe(true);
    await saisir('confirmation', 'Lightway2026');
    expect(bouton().disabled).toBe(false);
  });

  it('active le compte puis renvoie vers la connexion', async () => {
    await creer(`jeton=${JETON}`);
    await saisir('nouveau-mot-de-passe', 'Lightway2026');
    await saisir('confirmation', 'Lightway2026');
    bouton().click();
    await fixture.whenStable();
    expect(auth.activerCompte).toHaveBeenCalledWith(JETON, 'Lightway2026');
    expect(navigation).toHaveBeenCalledWith(['/connexion'], {
      queryParams: { compte: 'active' },
    });
  });

  it('bascule sur « lien invalide » quand le serveur refuse le jeton', async () => {
    await creer(`jeton=${JETON}`);
    auth.activerCompte.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 410, error: { code: 'INVITATION_INVALIDE' } }),
      ),
    );
    await saisir('nouveau-mot-de-passe', 'Lightway2026');
    await saisir('confirmation', 'Lightway2026');
    bouton().click();
    await fixture.whenStable();
    expect(ecran.querySelector('h1')?.textContent).toContain('Lien invalide');
  });
});
