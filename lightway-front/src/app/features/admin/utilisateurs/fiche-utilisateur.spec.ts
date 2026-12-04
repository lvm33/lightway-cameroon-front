import { HttpErrorResponse } from '@angular/common/http';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import type { Acteur, UtilisateurAdmin } from '../../../core/comptes/comptes.models';
import { ComptesService } from '../../../core/comptes/comptes.service';
import { ToastService } from '../../../shared/toast/toast.service';
import { compte } from '../../../../testing/comptes.fixtures';
import { FicheUtilisateur } from './fiche-utilisateur';

describe('FicheUtilisateur', () => {
  let fixture: ComponentFixture<FicheUtilisateur>;
  let ecran: HTMLElement;
  let comptes: Record<string, ReturnType<typeof vi.fn>>;
  let toasts: { afficher: ReturnType<typeof vi.fn> };

  async function creer(cible: UtilisateurAdmin, acteur: Acteur): Promise<void> {
    comptes = {
      suspendre: vi.fn(() => of({ ...cible, statut: 'SUSPENDU' })),
      supprimer: vi.fn(() => of(null)),
      modifier: vi.fn(),
      reactiver: vi.fn(),
      renvoyerInvitation: vi.fn(() => of(true)),
    };
    toasts = { afficher: vi.fn() };
    TestBed.configureTestingModule({
      imports: [FicheUtilisateur],
      providers: [
        { provide: ComptesService, useValue: comptes },
        { provide: ToastService, useValue: toasts },
      ],
    });
    fixture = TestBed.createComponent(FicheUtilisateur);
    fixture.componentRef.setInput('utilisateur', cible);
    fixture.componentRef.setInput('acteur', acteur);
    ecran = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const bouton = (texte: string) =>
    [...ecran.querySelectorAll('button')].find((b) => b.textContent?.includes(texte));
  const cliquer = async (texte: string) => {
    bouton(texte)!.click();
    await fixture.whenStable();
  };

  it('explique pourquoi un administrateur ne gère pas un autre administrateur', async () => {
    await creer(compte({ id: 'a2', role: 'ADMINISTRATEUR' }), { id: 'a1', role: 'ADMINISTRATEUR' });
    expect(bouton('Suspendre')).toBeUndefined();
    expect(bouton('Supprimer')).toBeUndefined();
    expect(ecran.textContent).toContain('Seul un super-administrateur');
  });

  it('suspend après saisie d’un motif', async () => {
    await creer(compte(), { id: 'a1', role: 'ADMINISTRATEUR' });
    await cliquer('Suspendre');
    const confirmer = bouton('Suspendre le compte')!;
    expect(confirmer.disabled).toBe(true);
    const motif = ecran.querySelector<HTMLTextAreaElement>('#fiche-motif')!;
    motif.value = 'Signalements abusifs';
    motif.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(confirmer.disabled).toBe(false);
    await cliquer('Suspendre le compte');
    expect(comptes['suspendre']).toHaveBeenCalledWith('c1', 'Signalements abusifs');
    expect(toasts.afficher).toHaveBeenCalledWith('Compte de Jean Mballa suspendu.');
    expect(ecran.textContent).toContain('Suspendu');
    expect(bouton('Réactiver le compte')).toBeDefined();
  });

  it('demande une confirmation explicite avant de supprimer', async () => {
    await creer(compte(), { id: 'a1', role: 'ADMINISTRATEUR' });
    const supprime = vi.fn();
    fixture.componentInstance.supprime.subscribe(supprime);
    await cliquer('Supprimer');
    expect(comptes['supprimer']).not.toHaveBeenCalled();
    expect(ecran.textContent).toContain('Cette action est définitive');
    await cliquer('Supprimer définitivement');
    expect(comptes['supprimer']).toHaveBeenCalledWith('c1');
    expect(supprime).toHaveBeenCalled();
  });

  it('affiche l’erreur du serveur', async () => {
    await creer(compte({ id: 's2', role: 'SUPER_ADMINISTRATEUR' }), {
      id: 's1',
      role: 'SUPER_ADMINISTRATEUR',
    });
    comptes['supprimer'].mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { code: 'DERNIER_SUPER_ADMINISTRATEUR' },
          }),
      ),
    );
    await cliquer('Supprimer');
    await cliquer('Supprimer définitivement');
    expect(ecran.querySelector('[role="alert"]')?.textContent).toContain(
      'dernier super-administrateur',
    );
  });

  it('renvoie le lien d’un administrateur en attente', async () => {
    await creer(compte({ id: 'a2', role: 'ADMINISTRATEUR', statut: 'EN_ATTENTE' }), {
      id: 's1',
      role: 'SUPER_ADMINISTRATEUR',
    });
    await cliquer('Renvoyer le lien');
    expect(comptes['renvoyerInvitation']).toHaveBeenCalledWith('a2');
    expect(toasts.afficher).toHaveBeenCalledWith(
      'Lien d’activation renvoyé à jean.mballa@exemple.cm.',
    );
  });
});
