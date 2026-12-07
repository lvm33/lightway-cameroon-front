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

  it('ne propose le filtre « Super-administrateur » qu’au super-administrateur', async () => {
    await creer('ADMINISTRATEUR');
    expect(bouton('Super-administrateur')).toBeUndefined();
    TestBed.resetTestingModule();
    await creer('SUPER_ADMINISTRATEUR');
    expect(bouton('Super-administrateur')).toBeDefined();
  });

  it('filtre par rôle et revient à la première page', async () => {
    await creer('ADMINISTRATEUR');
    const puce = bouton('Administrateurs')!;
    puce.click();
    await fixture.whenStable();
    expect(puce.getAttribute('aria-pressed')).toBe('true');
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
