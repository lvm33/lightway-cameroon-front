import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { compte } from '../../../../testing/comptes.fixtures';
import type { Acteur, UtilisateurAdmin } from '../model/comptes.models';
import { ComptesService } from '../model/comptes.service';
import { FicheUtilisateurViewModel } from './fiche-utilisateur.view-model';

/** Tests du ViewModel seul : aucune vue, aucun DOM. */
describe('FicheUtilisateurViewModel', () => {
  let vm: FicheUtilisateurViewModel;
  let comptes: Record<string, ReturnType<typeof vi.fn>>;

  function creer(cible: UtilisateurAdmin, acteur: Acteur): void {
    comptes = {
      suspendre: vi.fn(() => of({ ...cible, statut: 'SUSPENDU' })),
      supprimer: vi.fn(() => of(null)),
      modifier: vi.fn((_id: string, changements: object) => of({ ...cible, ...changements })),
    };
    TestBed.configureTestingModule({
      providers: [
        FicheUtilisateurViewModel,
        { provide: ComptesService, useValue: comptes },
        { provide: ToastService, useValue: { afficher: vi.fn() } },
      ],
    });
    vm = TestBed.inject(FicheUtilisateurViewModel);
    vm.lier({ utilisateur: signal(cible), acteur: signal(acteur) });
  }

  it('refuse d’être lu avant d’être relié à la vue', () => {
    TestBed.configureTestingModule({
      providers: [
        FicheUtilisateurViewModel,
        { provide: ComptesService, useValue: {} },
        { provide: ToastService, useValue: {} },
      ],
    });
    expect(() => TestBed.inject(FicheUtilisateurViewModel).nom()).toThrow('lier()');
  });

  it('explique qu’un administrateur ne gère pas un autre administrateur', () => {
    creer(compte({ id: 'a2', role: 'ADMINISTRATEUR' }), { id: 'a1', role: 'ADMINISTRATEUR' });
    expect(vm.aucuneAction()).toBe(true);
    expect(vm.raisonLectureSeule()).toContain('Seul le super-administrateur');
  });

  it('n’envoie que les champs modifiés, puis revient à la consultation', () => {
    const misAJour = vi.fn();
    creer(compte(), { id: 'a1', role: 'ADMINISTRATEUR' });
    vm.misAJour$.subscribe(misAJour);
    vm.afficher('modification');
    vm.modification.controls.prenom.setValue(' Paul ');
    vm.modification.markAsDirty();
    vm.enregistrer();
    expect(comptes['modifier']).toHaveBeenCalledWith('c1', { prenom: 'Paul' });
    expect(vm.vue()).toBe('consultation');
    expect(vm.compte().prenom).toBe('Paul');
    expect(misAJour).toHaveBeenCalled();
  });

  it('exige un motif avant de suspendre', () => {
    creer(compte(), { id: 'a1', role: 'ADMINISTRATEUR' });
    vm.afficher('suspension');
    vm.suspendre();
    expect(comptes['suspendre']).not.toHaveBeenCalled();
    expect(vm.motifInvalide()).toBe(true);
    vm.suspension.controls.motif.setValue('Signalements abusifs');
    vm.suspendre();
    expect(comptes['suspendre']).toHaveBeenCalledWith('c1', 'Signalements abusifs');
    expect(vm.compte().statut).toBe('SUSPENDU');
  });

  it('annonce la suppression puis demande la fermeture', () => {
    const supprime = vi.fn();
    const fermeture = vi.fn();
    creer(compte(), { id: 'a1', role: 'ADMINISTRATEUR' });
    vm.supprime$.subscribe(supprime);
    vm.fermeture$.subscribe(fermeture);
    vm.supprimer();
    expect(supprime).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }));
    expect(fermeture).toHaveBeenCalled();
  });
});
