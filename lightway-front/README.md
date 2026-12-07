# Lightway Cameroon — administration web

Application Angular 22 de l'espace d'administration Lightway Cameroon : connexion des
administrateurs, gestion des comptes, et à terme carte, signalements, points routiers, zones
dangereuses, statistiques et journal.

## Architecture

Deux règles structurent le code :

1. **Feature driven** : le code est rangé par fonctionnalité métier, pas par type technique.
2. **MVVM** (Model – View – ViewModel) : dans chaque fonctionnalité, l'écran (View) ne contient
   aucune logique ; il affiche l'état d'un ViewModel et lui transmet les gestes de l'utilisateur.

### Arborescence

```
src/app/
├── app.routes.ts            Composition des fonctionnalités (seul endroit qui les assemble)
├── core/                    Transverse, sans écran, une seule instance
│   ├── auth/                Session, garde, intercepteur, rôles
│   └── erreurs/             Messages des erreurs de l'API
├── shared/                  Réutilisable par toutes les fonctionnalités, sans métier
│   ├── ui/                  Composants d'interface : icône, logo, liste de choix, toasts, modale
│   └── format/              Pipes de mise en forme
└── features/                Une fonctionnalité = un dossier autonome
    ├── authentification/    Connexion, activation du compte
    ├── administration/      Cadre de l'administration (barre latérale, en-tête), sections à venir
    └── utilisateurs/        Gestion des comptes
        ├── utilisateurs.routes.ts
        ├── model/           Modèle : types, règles métier, accès à l'API
        ├── liste/           Écran de la liste        → page + ViewModel
        ├── fiche/           Fiche d'un compte         → composant + ViewModel
        ├── creation/        Création d'un administrateur → dialogue + ViewModel
        └── ui/              Composants de présentation propres à la fonctionnalité
```

### Règles d'une fonctionnalité

- Elle n'importe que `core/`, `shared/` et ses propres fichiers, **jamais une autre
  fonctionnalité**. Ce qui sert à plusieurs fonctionnalités monte dans `core/` (métier
  transverse) ou `shared/` (interface).
- Elle déclare ses routes dans `<fonctionnalité>.routes.ts`. `app.routes.ts` les assemble et
  les charge paresseusement.
- `core/` et `shared/` n'importent jamais une fonctionnalité.

### MVVM

| Couche        | Fichier                    | Rôle                                                                                          |
| ------------- | -------------------------- | --------------------------------------------------------------------------------------------- |
| **Model**     | `model/*.models.ts`        | Types du contrat d'API et règles métier pures (droits, libellés, calculs).                    |
|               | `model/*.service.ts`       | Accès à l'API (HTTP), sans état d'écran.                                                      |
| **ViewModel** | `*.view-model.ts`          | État de l'écran (signaux), formulaires, commandes. Appelle le Model, ne touche jamais au DOM. |
| **View**      | `*.page.ts`, `*.html/.css` | Gabarit et styles. Lit `vm.*` et appelle ses commandes. Seule à manipuler le DOM.             |

Conventions :

- Le ViewModel est un `@Injectable()` **fourni par sa vue** (`providers: [XViewModel]`) : il
  naît et meurt avec elle.
- La vue l'injecte sous le nom `vm` (`protected readonly vm = inject(XViewModel)`) et le
  gabarit n'utilise que `vm.*`. La vue ne garde que ce qui touche au DOM : ouvrir ou fermer
  une boîte de dialogue native, focus.
- Le ViewModel expose son état **en lecture seule** (`signal` privé `#x`, `x = #x.asReadonly()`)
  et des **commandes** nommées (`filtrerRole()`, `ouvrirCreation()`…). La vue n'écrit jamais un
  signal elle-même.
- Entrées de la vue (`input()`) : passées au ViewModel en signaux par `vm.lier({...})`.
  Sorties : le ViewModel expose des `Subject` (`misAJour$`), branchés sur la vue par
  `outputFromObservable`.
- Un composant de pure présentation sans état (ex. `ui/statut-compte.ts`) n'a pas de
  ViewModel : il affiche ses entrées.

### Tests

- `*.view-model.spec.ts` : le ViewModel seul, sans DOM (`TestBed.inject`), pour la logique.
- `*.page.spec.ts` et composants : la vue branchée sur son ViewModel, pour le rendu et les gestes.
- `model/*.spec.ts` : règles métier et appels HTTP.

## Commandes

```bash
npm start                      # ng serve, http://localhost:4200 (relais /api vers la passerelle :3000)
npx ng test --watch=false      # tests unitaires (Vitest)
npx ng build                   # construction de production dans dist/
```
