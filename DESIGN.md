# MIRE — Système de design

Document de référence du site. Toute contribution (humaine ou IA) le suit.
Le pourquoi des choix est dans `BRIEF-REFONTE.md` ; le fonctionnement du code
dans `src/site/README.md`.

## 1. Principe

Un portfolio de graphiste qui montre le travail d'abord : fond clair, une
grande typo, les images des projets partout (la pile de l'entrée, la barre
qui les peint sous la souris, le sol de feuilles, l'index). Un seul effet
signature, décliné : **l'impression en pavés** (24, 12 puis 6 px), qui fait
apparaître images et textes comme une épreuve qui se tire.

## 2. Couleurs

| Variable | Valeur | Rôle |
|---|---|---|
| `--bg` | `#f2f2f0` | fond |
| `--ink` | `#121212` | texte, bouton « Écrire » |
| `--mute` | `#b9b9b5` | noms de l'index au repos |
| `--soft` | `#6f6f6b` | légendes, étiquettes |
| `--dark` | `#0f0f0f` | pied de page, signature |

Chaque projet a sa **teinte** `[fond, encre]` (dans `moteurs/fiches.js`,
champ `tint`) : elle remplit l'index quand le projet est actif, la tête de
sa fiche, le volet de passage d'une fiche à l'autre et sa carte de partage.
Moiré : le bleu du tampon, `#0011ff`.

## 3. Typographie

- **Geist** (500) pour tout le texte ; les grands titres en approche serrée
  (`-0.045em` à `-0.05em`), interlignage `.86` à `.92`.
- **Geist Mono** en capitales, 11 px, `+0.02em` : étiquettes, numéros, heure.
- Titre de fiche : `clamp(56px, 11vw, 200px)`, découpé lettre à lettre.

## 4. Grille et tailles d'écran

- Marge : `--pad`, `clamp(16px, 2.2vw, 32px)`. Pied et héros sur 4 colonnes,
  fiches sur 12.
- Paliers : ≤ 600 px téléphone · 601–820 · 601–1100 tablette · ≥ 1101 bureau ·
  ≥ 1921 px, le texte grandit avec la page (en `vw`).
- Vérifié de 320 à 2560 px : rien ne déborde, aucun texte sous 11 px.

## 5. Mouvement

- GSAP (+ SplitText) pour les entrées, three.js pour le sol.
- Courbe maison `--ease`, `cubic-bezier(.7, 0, .2, 1)` ; les crans
  (`steps(4)`) pour la barre du haut.
- « Réduire les animations » est respecté partout : le sol passe à plat,
  la signature s'affiche retournée, rien ne peint sous la souris.
- Le header imprime les travaux sous la souris **autour** du titre, jamais
  dessous : le papier reste en réserve sous les lettres (comme un écran de
  sérigraphie), avec un liseré de 6 px. La réserve suit les lettres, même
  pendant l'entrée : le titre reste noir sur clair quelle que soit l'image.
- Son coupé par défaut (le bouton en haut à droite l'allume) ; vibration
  au doigt sur l'index.

## 6. Les pages

1. **Accueil** : chargement en pile (une version courte si on revient le
   même jour) → héros « Rémi Marty / Graphiste à Bordeaux » → sol de
   feuilles en 3D → index défilant → « À propos » (sur le noir de la
   signature : une phrase, trois repères, le CV) → signature MIRE → RÉMI
   → pied. « Moiré » dans la barre ouvre la boutique (moire.supply).
2. **Fiche** (`/projet/<slug>`, neuf fiches) : tête en teinte pleine, le
   fil rouge en trois temps (le sujet, l'idée, la fabrication), puis les
   chapitres **en alterné** (un sur deux en miroir), puis le projet suivant.
3. **Mentions légales**, **page introuvable**, **erreur** : pages simples,
   grand titre en bas de l'écran.

## 7. Contenu : ce qu'on ne fait pas

- Jamais « moiré » en typographie : le logo de Moiré est le tampon bleu.
  Les logotypes typographiques n'apparaissent nulle part.
- Rien d'inventé : un tracé refait par nous le dit dans sa légende
  (« retracé d'après… »).
- Pas de nom d'enseignant dans les pages. Un camarade n'est nommé que dans
  les crédits d'un projet de groupe, et seulement si Rémi l'a donné.
- N'entrent dans `public/` que les fichiers affichés par le site ; les
  fichiers écartés (aperçus, essais non publiés, images à la source non
  confirmée) n'y entrent pas. `tests/pages.test.mjs` le vérifie.

## 8. Ajouter ou changer un projet

1. La fiche : `src/site/moteurs/fiches.js` (textes, teinte, chapitres) ;
   ses images dans `public/img/p/<slug>/`.
2. L'index : le tableau `P` et la liste `SLUG` de `moteurs/liste.js`.
3. Les vignettes du sol, de la barre et de la pile : `moteurs/images.js`
   et `public/img/s/`.
4. `bun run og` pour sa carte de partage, puis `bun run test`.

## 9. Avant de livrer

`bun run lint`, `npx tsc --noEmit`, `bun run test` (build, serveur, suites
Chromium : codes et redirections, fichiers écartés absents, chaque page au
téléphone et au bureau sans erreur ni débordement, navigation d'une fiche
à l'autre, arrivée sur l'index, menu, mouvement réduit).
