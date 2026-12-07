import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ConnexionViewModel } from './connexion.view-model';

/** Tests du ViewModel seul : aucune vue, aucun DOM. */
describe('ConnexionViewModel', () => {
  let vm: ConnexionViewModel;
  let auth: { connecter: ReturnType<typeof vi.fn>; validerSecondFacteur: ReturnType<typeof vi.fn> };
  let navigation: ReturnType<typeof vi.spyOn>;

  function creer(query: Record<string, string> = {}): void {
    auth = { connecter: vi.fn(), validerSecondFacteur: vi.fn(() => of(undefined)) };
    TestBed.configureTestingModule({
      providers: [
        ConnexionViewModel,
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(query) } },
        },
      ],
    });
    navigation = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    vm = TestBed.inject(ConnexionViewModel);
  }

  function saisirIdentifiants(): void {
    vm.identifiants.setValue({ email: 'Admin@Lightway.cm', motDePasse: 'MotDePasse123' });
  }

  it('ne soumet pas un formulaire incomplet', () => {
    creer();
    vm.soumettreIdentifiants();
    expect(auth.connecter).not.toHaveBeenCalled();
    expect(vm.champInvalide('email')).toBe(true);
  });

  it('passe à l’étape du code et masque l’adresse', () => {
    creer();
    auth.connecter.mockReturnValue(of('second-facteur'));
    saisirIdentifiants();
    vm.soumettreIdentifiants();
    expect(auth.connecter).toHaveBeenCalledWith('admin@lightway.cm', 'MotDePasse123');
    expect(vm.etape()).toBe('code');
    expect(vm.emailMasque()).toBe('ad•••@lightway.cm');
  });

  it('valide le code puis rejoint la page demandée si elle est interne', () => {
    creer({ retour: '/admin/utilisateurs' });
    auth.connecter.mockReturnValue(of('second-facteur'));
    saisirIdentifiants();
    vm.soumettreIdentifiants();
    vm.verification.setValue({ code: '123456' });
    vm.soumettreCode();
    expect(auth.validerSecondFacteur).toHaveBeenCalledWith('admin@lightway.cm', '123456');
    expect(navigation).toHaveBeenCalledWith('/admin/utilisateurs');
  });

  it('ignore une page de retour externe', () => {
    creer({ retour: 'https://exemple.com' });
    auth.connecter.mockReturnValue(of('connecte'));
    saisirIdentifiants();
    vm.soumettreIdentifiants();
    expect(navigation).toHaveBeenCalledWith('/admin');
  });

  it('revient aux identifiants quand on change de compte', () => {
    creer({ session: 'expiree' });
    expect(vm.information()).toContain('session a expiré');
    auth.connecter.mockReturnValue(of('second-facteur'));
    saisirIdentifiants();
    vm.soumettreIdentifiants();
    vm.changerDeCompte();
    expect(vm.etape()).toBe('identifiants');
    expect(vm.information()).toBeNull();
    expect(vm.identifiants.controls.motDePasse.value).toBe('');
  });
});
