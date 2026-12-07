import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ListeChoix, type OptionChoix } from './liste-choix';

const OPTIONS: OptionChoix<string | undefined>[] = [
  { valeur: undefined, libelle: 'Tous', icone: 'utilisateurs', separateur: true },
  { valeur: 'a', libelle: 'Alpha', icone: 'volant' },
  { valeur: 'b', libelle: 'Bêta', icone: 'bouclier' },
];

@Component({
  imports: [ListeChoix],
  template: `<lw-liste-choix
    etiquette="Filtrer"
    [options]="options"
    [valeur]="valeur()"
    (choix)="valeur.set($event)"
  />`,
})
class Hote {
  readonly options = OPTIONS;
  readonly valeur = signal<string | undefined>(undefined);
}

describe('ListeChoix', () => {
  let fixture: ComponentFixture<Hote>;
  let ecran: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Hote);
    ecran = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  const declencheur = () => ecran.querySelector<HTMLButtonElement>('button')!;
  const liste = () => ecran.querySelector<HTMLElement>('[role="listbox"]');
  const touche = async (cible: HTMLElement, key: string) => {
    cible.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    await fixture.whenStable();
  };

  it('affiche le choix courant et ouvre un menu ARIA listbox', async () => {
    expect(declencheur().textContent).toContain('Tous');
    expect(declencheur().getAttribute('aria-expanded')).toBe('false');
    declencheur().click();
    await fixture.whenStable();
    expect(declencheur().getAttribute('aria-expanded')).toBe('true');
    const options = [...ecran.querySelectorAll('[role="option"]')];
    expect(options.map((o) => o.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(ecran.querySelectorAll('.separateur')).toHaveLength(1);
  });

  it('se pilote au clavier : flèches, Entrée et Échap', async () => {
    await touche(declencheur(), 'ArrowDown');
    expect(liste()).not.toBeNull();
    await touche(liste()!, 'ArrowDown');
    await touche(liste()!, 'ArrowDown');
    expect(liste()!.getAttribute('aria-activedescendant')).toMatch(/-2$/);
    await touche(liste()!, 'Enter');
    expect(fixture.componentInstance.valeur()).toBe('b');
    expect(liste()).toBeNull();
    expect(declencheur().textContent).toContain('Bêta');

    await touche(declencheur(), 'ArrowDown');
    await touche(liste()!, 'Escape');
    expect(liste()).toBeNull();
    expect(fixture.componentInstance.valeur()).toBe('b');
  });

  it('se ferme sans choisir quand le focus quitte le composant', async () => {
    declencheur().click();
    await fixture.whenStable();
    liste()!.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    await fixture.whenStable();
    expect(liste()).toBeNull();
  });
});
