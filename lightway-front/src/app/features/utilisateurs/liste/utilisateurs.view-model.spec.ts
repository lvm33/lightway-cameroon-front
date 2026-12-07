import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import type { Role, UtilisateurResume } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { compte, page } from '../../../../testing/comptes.fixtures';
import { ComptesService } from '../model/comptes.service';
import { UtilisateursViewModel } from './utilisateurs.view-model';

/** Tests du ViewModel seul : aucune vue, aucun DOM. */
describe('UtilisateursViewModel', () => {
  let vm: UtilisateursViewModel;
  let lister: ReturnType<typeof vi.fn>;
  let toasts: { afficher: ReturnType<typeof vi.fn> };

  function creer(role: Role, resultat = page([compte()])): void {
    // La page renvoyée suit la page demandée, comme le serveur.
    lister = vi.fn((f: { page: number }) => of({ ...resultat, page: f.page }));
    toasts = { afficher: vi.fn() };
    const utilisateur = signal<UtilisateurResume>({
      id: 'moi',
      nom: 'Ngono',
      prenom: 'Awa',
      role,
      emailVerifie: true,
    });
    TestBed.configureTestingModule({
      providers: [
        UtilisateursViewModel,
        { provide: ComptesService, useValue: { lister } },
        { provide: AuthService, useValue: { utilisateur } },
        { provide: ToastService, useValue: toasts },
      ],
    });
    vm = TestBed.inject(UtilisateursViewModel);
    TestBed.tick();
  }

  it('charge la première page et résume les résultats', () => {
    creer('ADMINISTRATEUR');
    expect(lister).toHaveBeenCalledWith({ page: 1, taille: 20, recherche: '' });
    expect(vm.etat().type).toBe('pret');
    expect(vm.resume()).toBe('1–1 sur 1');
    expect(vm.total()).toBe(1);
  });

  it('revient à la première page quand un filtre change', () => {
    creer('ADMINISTRATEUR', page([compte()], 45));
    vm.changerPage(1);
    TestBed.tick();
    expect(vm.page()).toBe(2);
    vm.filtrerStatut('SUSPENDU');
    TestBed.tick();
    expect(vm.page()).toBe(1);
    expect(lister).toHaveBeenLastCalledWith({
      page: 1,
      taille: 20,
      recherche: '',
      statut: 'SUSPENDU',
      role: undefined,
    });
    expect(vm.filtresActifs()).toBe(true);
    vm.effacerFiltres();
    expect(vm.filtresActifs()).toBe(false);
  });

  it('numérote les lignes sur deux chiffres, d’une page à l’autre', () => {
    creer('ADMINISTRATEUR', page([compte()], 45));
    expect(vm.numero(4)).toBe('05');
    vm.changerPage(1);
    TestBed.tick();
    expect(vm.numero(0)).toBe('21');
  });

  it('cache le filtre Super-administrateur aux administrateurs', () => {
    creer('ADMINISTRATEUR');
    expect(vm.superAdministrateur()).toBe(false);
    expect(vm.filtresRole().map((f) => f.valeur)).not.toContain('SUPER_ADMINISTRATEUR');
  });

  it('montre tous les filtres de rôle au super-administrateur', () => {
    creer('SUPER_ADMINISTRATEUR');
    expect(vm.superAdministrateur()).toBe(true);
    expect(vm.filtresRole().map((f) => f.valeur)).toContain('SUPER_ADMINISTRATEUR');
  });

  it('remplace la ligne d’un compte mis à jour sans recharger', () => {
    creer('ADMINISTRATEUR');
    vm.apresMiseAJour(compte({ prenom: 'Paul' }));
    expect(vm.elements()?.[0].prenom).toBe('Paul');
    expect(lister).toHaveBeenCalledTimes(1);
  });

  it('ouvre et ferme la fiche et la création', () => {
    creer('SUPER_ADMINISTRATEUR');
    vm.ouvrir(compte());
    expect(vm.selection()?.id).toBe('c1');
    vm.fermerFiche();
    expect(vm.selection()).toBeNull();
    vm.ouvrirCreation();
    expect(vm.creationOuverte()).toBe(true);
    vm.fermerCreation();
    expect(vm.creationOuverte()).toBe(false);
  });

  it('prévient quand l’e-mail d’invitation n’est pas parti, puis recharge', () => {
    creer('SUPER_ADMINISTRATEUR');
    vm.apresCreation({ utilisateur: compte(), invitationEnvoyee: false });
    TestBed.tick();
    expect(toasts.afficher).toHaveBeenCalledWith(expect.stringContaining('pas parti'), 'erreur');
    expect(lister).toHaveBeenCalledTimes(2);
  });
});
