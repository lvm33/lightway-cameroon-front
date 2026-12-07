import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import type { Role, UtilisateurResume } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { ComptesService } from '../../../core/comptes/comptes.service';
import { compte, page } from '../../../../testing/comptes.fixtures';
import { UtilisateursPage } from './utilisateurs.page';

describe('UtilisateursPage', () => {
  let fixture: ComponentFixture<UtilisateursPage>;
  let ecran: HTMLElement;
  let comptes: { lister: ReturnType<typeof vi.fn> };

  async function creer(role: Role, lister = vi.fn(() => of(page([compte()])))): Promise<void> {
    comptes = { lister };
    const utilisateur = signal<UtilisateurResume>({
      id: 'moi',
      nom: 'Ngono',
      prenom: 'Awa',
      role,
      emailVerifie: true,
    });
    TestBed.configureTestingModule({
      imports: [UtilisateursPage],
      providers: [
        { provide: ComptesService, useValue: comptes },
        { provide: AuthService, useValue: { utilisateur } },
      ],
    });
    fixture = TestBed.createComponent(UtilisateursPage);
    ecran = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const boutons = () => [...ecran.querySelectorAll('button')];
  const bouton = (texte: string) => boutons().find((b) => b.textContent?.includes(texte));

  it('affiche les comptes et charge la première page', async () => {
    await creer('ADMINISTRATEUR');
    expect(comptes.lister).toHaveBeenCalledWith({ page: 1, taille: 20, recherche: '' });
    expect(ecran.querySelector('tbody')?.textContent).toContain('Jean Mballa');
    expect(ecran.textContent).toContain('1–1 sur 1');
  });

  it('réserve « Nouvel administrateur » au super-administrateur', async () => {
    await creer('ADMINISTRATEUR');
    expect(bouton('Nouvel administrateur')).toBeUndefined();
    TestBed.resetTestingModule();
    await creer('SUPER_ADMINISTRATEUR');
    expect(bouton('Nouvel administrateur')).toBeDefined();
  });

  const ouvrirRoles = async () => {
    ecran.querySelector<HTMLButtonElement>('lw-liste-choix button')!.click();
    await fixture.whenStable();
    return [...ecran.querySelectorAll<HTMLElement>('[role="option"]')];
  };
  const libelles = (options: HTMLElement[]) => options.map((o) => o.textContent?.trim());

  it('ne propose le filtre « Super-administrateur » qu’au super-administrateur', async () => {
    await creer('ADMINISTRATEUR');
    expect(libelles(await ouvrirRoles())).not.toContain('Super-administrateur');
    TestBed.resetTestingModule();
    await creer('SUPER_ADMINISTRATEUR');
    expect(libelles(await ouvrirRoles())).toContain('Super-administrateur');
  });

  it('filtre par rôle, revient à la première page et numérote les lignes', async () => {
    await creer('ADMINISTRATEUR');
    expect(ecran.querySelector('tbody td.numero')?.textContent?.trim()).toBe('01');
    const options = await ouvrirRoles();
    options.find((o) => o.textContent?.includes('Administrateurs'))!.click();
    await fixture.whenStable();
    const declencheur = ecran.querySelector('lw-liste-choix button')!;
    expect(declencheur.textContent).toContain('Administrateurs');
    expect(declencheur.classList).toContain('declencheur--actif');
    expect(ecran.querySelector('[role="listbox"]')).toBeNull();
    expect(comptes.lister).toHaveBeenLastCalledWith({
      page: 1,
      taille: 20,
      recherche: '',
      role: 'ADMINISTRATEUR',
      statut: undefined,
    });
  });

  it('propose de réessayer après une erreur', async () => {
    const lister = vi
      .fn()
      .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 0 })))
      .mockReturnValue(of(page([])));
    await creer('ADMINISTRATEUR', lister);
    expect(ecran.querySelector('[role="alert"]')?.textContent).toContain('Connexion au serveur');
    bouton('Réessayer')!.click();
    await fixture.whenStable();
    expect(lister).toHaveBeenCalledTimes(2);
    expect(ecran.textContent).toContain('Aucun compte pour le moment.');
  });

  it('ouvre la fiche d’un compte', async () => {
    await creer('ADMINISTRATEUR');
    ecran
      .querySelector<HTMLButtonElement>('[aria-label="Ouvrir la fiche de Jean Mballa"]')!
      .click();
    await fixture.whenStable();
    expect(ecran.querySelector('lw-fiche-utilisateur')).not.toBeNull();
  });
});
