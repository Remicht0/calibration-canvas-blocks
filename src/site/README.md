# src/site — le labo, en ligne

Le site est le labo de la refonte (une maquette statique en HTML, CSS et
JavaScript, validée écran par écran en décembre 2026), branché dans
TanStack Start. Le principe : **le balisage est rendu par React, les
animations sont faites par les moteurs du labo**, qui tournent une fois la
page hydratée.

## Ce qu'il y a ici

| Chemin                              | Rôle                                                                                       |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| `chrome.tsx`                        | la barre du haut, le pied de page, la barre d'essai (cachée) : le balisage du labo, en JSX |
| `accueil.js`, `fiche.js`, `pied.js` | les points d'entrée : ils importent les moteurs dans l'ordre du labo                       |
| `moteurs/`                          | le code du labo (un fichier par moteur, voir plus bas)                                     |
| `css/`                              | les styles du labo (`esq2`, `ld`, `rv`, `projet`) et `site.css`, ce que le site ajoute     |
| `fonts/`                            | Geist et Geist Mono (SIL Open Font License 1.1), hachées par Vite                          |

Les routes (`src/routes`) rendent le balisage et lancent les moteurs :

- `/` (`index.tsx`) : `NavAccueil`, le héros, le sol, l'index, la signature,
  le pied ; puis `import("@/site/accueil.js")`.
- `/projet/$slug` : `<main id="pj">` vide, que `moteurs/projet.js` remplit
  d'après l'adresse ; la tête de page (titre, description, carte de partage)
  vient de `moteurs/fiches.js`.
- `/mentions-legales`, la page introuvable et la page d'erreur : des pages
  simples (`css/site.css`).
- `/atelier`, `/a-propos`, `/contact` : les adresses du premier site,
  redirigées (301) vers l'accueil.

## Les moteurs

| Fichier                                         | Ce qu'il anime                                                                                             |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `images.js`                                     | la liste des 110 vignettes (`public/img/s`) : sol, barre, pile                                             |
| `hd.js`                                         | la barre du haut (cascade en crans, logo bloc / ligne, menu du téléphone)                                  |
| `ld.js`                                         | le chargement en pile et l'arrivée du titre                                                                |
| `mur.js` + `tag.js`                             | le sol de feuilles en 3D (three.js), l'étiquette au survol                                                 |
| `liste.js` + `liste-fx.js`                      | l'index des projets, le texte imprimé en pavés, le son                                                     |
| `rv.js`                                         | la signature MIRE → RÉMI                                                                                   |
| `hdp.js`                                        | les travaux qui s'impriment sous la souris, dans le vide du héros                                          |
| `ft.js`                                         | l'heure de Bordeaux et les liens du pied                                                                   |
| `projet.js` + `fiches.js`                       | les fiches et leurs données                                                                                |
| `cigarette.js` + `cigarette-data.js`            | « just one / a cigarette » : les quatre affiches, une affiche calque par calque, les dégradés, les lettres |
| `typos.js` + `typos-data.js` + `typos-titre.js` | « Chimère & Coulée » : le titre, les styles net et brut, la plume, le moteur, les écritures                |
| `gsap.js`                                       | GSAP et SplitText depuis npm (le labo les chargeait en scripts)                                            |
| `labo.js`                                       | `LABO = false` : coupe ce qui ne servait qu'aux essais                                                     |

### Ce qui a changé au passage du labo au site

- Les fichiers sont servis depuis la racine : `/img/…`, `/vid/…` (dans
  `public/`). Seuls les fichiers que le site affiche y sont : 302, aucun
  écarté (voir `tests/pages.test.mjs`).
- GSAP, SplitText et three.js viennent de npm (mêmes versions que le labo).
- `LABO = false` : la barre d'essai reste dans la page mais cachée (les
  moteurs y accrochent leurs réglages), les réglages ne s'écrivent plus dans
  l'adresse, et l'entrée ne se rejoue plus à chaque redimensionnement.
- Arriver sur une ancre (`/#ls` depuis « ← Index », `/#rv` depuis
  l'ancienne page Contact) saute l'entrée et va droit à la section.
- Avant la première peinture, un fond uni couvre l'accueil (`html.ld-pre`,
  posé par le script du `<head>`) : on ne voit jamais le titre avant la pile.
- Une fiche se lit dans l'adresse (`/projet/<slug>`, plus `#p=<slug>`).
  D'une fiche à l'autre, le routeur change l'adresse et le titre, puis
  `projet.js` (`window.PJ.go()`) fait monter la teinte suivante, sans
  rechargement. Le retour arrière suit le même chemin.
- « Moiré » (barre, menu du téléphone, pied) mène à la boutique,
  moire.supply, dans un nouvel onglet. `hd.js` garde l'`aria-label` posé
  sur le lien au lieu de le remplacer par son texte.
- Ajout : le bloc « À propos » (`#ap`), entre l'index et la signature.
  Son texte vient de `PROPOS` (`src/lib/identite.ts`) ; sans phrase, il
  ne s'affiche pas. Ses styles sont dans `css/site.css`.

### Fluidité (décembre 2026)

Mesurée avec un processeur ralenti quatre fois ; le rendu n'a pas changé.

- `hdp.js` : la réserve du titre n'est remesurée que si le titre bouge
  (son entrée, une police qui arrive), et seuls les pavés qui touchent
  une lettre sont découpés.
- `liste.js` : une vidéo qui passe n'est redessinée qu'à chaque nouvelle
  image de la vidéo (`requestVideoFrameCallback`, sinon à chaque tour,
  comme avant), directement dans la toile visible. Les pavés du tirage
  ne se calculent que pendant un tirage.
- `mur.js` : les images du sol sont décodées à part puis envoyées à la
  carte graphique avant la chute, et sa boucle passe en tête du tour
  de gsap, avant que les styles ne soient réécrits.
- `hd.js` : la hauteur de la page n'est plus relue à chaque défilement.

### Le passage de la vue agrandie à la fiche (décembre 2026)

« Voir la fiche », dans la vue agrandie d'un projet (`liste.js`), ne coupe plus :
la vue part, puis la fiche reprend là où elle s'est arrêtée. Entre les deux
pages, un vrai chargement ; `moteurs/passage.js` laisse dans `sessionStorage`
la teinte du projet et la place de chaque lettre du titre, et le script du
`<head>` de la fiche (`PJ_PRE`, `__root.tsx`) peint la teinte, et le titre, dès
la première image. `projet.js` les retire en posant la vraie fiche.

La feuille de la vue agrandie monte et couvre l'image ; seul le titre reste.
Sur la fiche, chaque lettre part de cette place et rejoint le grand titre
; la barre, le repère, les infos et la couverture arrivent après. Écartées :
la teinte qui monte (comme d'une fiche à l'autre) et l'image qui se défait en
pavés.

Le vol (`departs`, `projet.js`) : les lettres d'une même ligne partent
ensemble. Avec une courbe aussi raide (`expo.inOut`), un décalage d'une lettre
à l'autre les étirait en escalier sur un long titre (« just one / a
cigarette »). Chaque ligne part un rien après celle du dessus, ici et plus
encore dans la vue agrandie : une lettre qui change de ligne (le « a » sur un
grand écran) a fini de glisser quand la ligne d'en dessous arrive. Chaque
lettre monte un instant avant de glisser, et ne passe pas sur ses voisines.
Les intitulés des infos attendent que le titre soit passé devant eux ; les
quatre affiches de la série attendent qu'il soit posé pour s'imprimer.

Chimère & Coulée (`volTypos`) : la vue agrandie l'écrit en Geist, la fiche le
dessine, une typo par lettre. Le titre vole en Geist, en mot, jusqu'à la place
du titre dessiné (sa hauteur d'x, ses lignes de base). Puis le geste de « une
lettre, une typo » (la série, `cigarette.js`), de gauche à droite : la ligne
fait d'abord la place de la lettre qui change (elle pousse les suivantes), la
lettre Geist sort par le haut de sa ligne, la lettre dessinée monte du bas en
se redressant (14°), avec les temps de la série (sortie .5 s, montée .95 s).
L'esperluette reste en Geist : elle glisse à sa place et prend sa taille. Les
changements de typo au hasard (`typos.js`) attendent la fin du geste. Dans
l'index, sa teinte est celle de sa fiche (claire) : plus de passage du noir au
clair.

Dès que la vue agrandie s'ouvre, `prefetch` (`passage.js`) prend d'avance la
page de la fiche (règles de spéculation, Chrome et Edge) et, partout, les trois
fichiers qu'elle chargerait ensuite l'un après l'autre : `projet.css`, le
composant de la route et `fiche.js`. On les suit depuis le module de la route,
que l'accueil précharge déjà ; noms hachés, gardés un an, la fiche les trouve
dans le cache. Mesuré avec 60 ms de latence : la fiche se pose à ~100 ms au
lieu de ~225 ms. Rien n'est pris en mode « économie de données ».

### Le retour à l'index (décembre 2026)

« ← Index », sur une fiche, ramène à la liste sur ce projet, pas en haut. La
fiche note le projet qu'elle montre (`shown`, `passage.js`) ; en arrivant sur
`/#ls`, la liste s'y pose dès sa construction (`lastShown`, `liste.js`), puis
`ld.js` lui rend la main une fois les polices chargées (`LS.land`). « Voir la
fiche » met aussi l'adresse de l'accueil sur `#ls` : un retour arrière qui
recharge la page revient de même sur le projet.

Ce qui faisait arriver sur « La langue des oiseaux » : la section, vide puis
construite d'un coup, poussait le navigateur au bout de la liste (il garde à
l'écran ce qui suit). `#ls:empty` a désormais sa hauteur dans `ld.css`. Et
l'arrivée dans la section se calait sur le premier ou le dernier projet : elle
laisse maintenant en place une page déjà posée sur un projet.

Mouvement réduit demandé, ou lien ouvert dans un nouvel onglet : le lien
ordinaire, sans passage.

### La liste tient dans l'écran (décembre 2026)

Sur un écran bas (1200 × 657), les douze noms débordaient de leur colonne : la
légende sous la liste (« Série d'affiches, 2026 ») était écrasée à 0 px. La
taille des noms (`--nf`, `ld.css`) suit maintenant la hauteur de l'écran et le
nombre de projets (`--n`, posé par `liste.js`) ; la légende ne rétrécit plus
(`flex: none`, hauteur en `em`). Sous 640 px de haut, la phrase du projet
s'efface. Vérifié de 375 × 667 à 2560 × 1440, téléphone couché compris.

### Le tampon de Moiré (décembre 2026)

La feuille interactive de la fiche Moiré rejoue les neuf vrais tirages d'essai
(le scan de `Branding/moire-tampon-impression-image-(2).jpg`), dans l'ordre :
un bleu, un noir, l'encre qui pâlit d'un coup à l'autre. `tirages.webp` garde
l'encre seule, en gris (3 × 3 cases de 408 × 344, ~240 Ko, chargée à
l'approche de la feuille) ; `projet.js` en fait de l'encre sans papier (bleu
Moiré sur les tirages pairs, noir sur les autres, la part d'encre en opacité :
sur la feuille, le mélange encre-papier du scan) et pose chaque coup en
« produit », avec un léger biais de la main. L'ancien emblème redessiné en
pavés pleins (`embleme.js`) est retiré. Au premier passage, l'ordre est celui
de la planche ; « Réencrer » en tire un autre au hasard : bleu et noir se
mêlent autrement, mais chaque encre pâlit toujours d'un coup à l'autre. Les
encoches « Encre » montrent la couleur des tirages à venir.

### Deux rendus de DNMADE 1 (décembre 2026)

Tirés des dossiers « DN1 » et « 2026 Rendu DN1 » du Drive, sous-dossiers de
Rémi seulement. Retenus :

- `court-metrage` (10) : l'affiche animée d'un festival du court métrage,
  huit affiches (l'affiche 1 dépasse les 10 Mo du connecteur et manque),
  la grille de l'affiche animée retracée point par point (`grille.svg`, tracé
  refait d'après l'image, dit dans la légende), l'animation jouée au défilement
  (`scrub.mp4`, toutes images clés) et deux storyboards ; la couverture est la
  planche des huit affiches. En fin de fiche, sept planches de présentation
  (`planche-1…7-*.webp`, bloc `travel`, qui défile comme un film) : « appuyer sur lecture », le bouton
  lecture et un timecode en repère, chaque planche dans la couleur de sa piste,
  fonds blancs pour les pages claires.
- `amosia` (11) : la refonte du logo d'une marque qui existe (exercice
  d'école, sans commande). Le fil : l'analyse du logo d'origine (l'œil flou,
  qui n'est pas de Rémi), les planches thématique, tendances et concurrence
  (bloc `travel`, qui prend maintenant `unit`, `vh` et le format des images),
  la simplification, les trois pistes au crayon, les trois logos vectorisés
  avec leurs planches, le croquis du A puis son fichier (volet `ba`), la
  construction du A tirée de son fichier .ai (`a.svg` : 614 points d'ancrage ;
  `a-zoom.webp`, le gros plan avec les poignées, dessiné d'après les mêmes
  courbes), l'animation en blanc sur noir (`scrub.mp4`, toutes images clés, et
  `boucle.mp4` pour la couverture et l'index), les mock-ups, puis
  l'échauffement sur quatre marques (l'analyse, puis la version redessinée).
  Les quatre planches d'analyse sont remises au propre d'après ses notes
  (logos redessinés en aplat, cinq notes numérotées reliées au logo, Inter et
  Geist Mono, fond blanc ; la date du paquet Tropicana corrigée en 2009), et le crayon des
  essais est foncé (courbe sur la luminance, feutres gardés). Les marques des
  planches sont citées dans les crédits. Les trois planches des logos
  (dark fantasy, Y2K, punk) sont refaites chacune dans l'esthétique de sa
  piste, toutes sur fond blanc et sans police manuscrite : un grimoire (A
  blanc net dans une ogive noire, Cormorant, cachet de cire rendu en relief :
  bourrelet, A en relief, reflets), un bureau Aqua de
  l'an 2000 (A en chrome liquide rendu par gonflement du tracé, même rayon de
  tube partout, fenêtres, icônes), un fanzine photocopié (titre en Anton
  tranché en deux, notes tapées en Courier, cercles au feutre rouge).
  Chacune garde quatre notes tirées des siennes et ses épreuves (négatif,
  réduit, logo d'origine et ce que la piste en garde) ; sur la fiche, elles
  passent en bloc `stack` pour être lisibles.

Écartés : le bus explosif (retiré à la demande de Rémi), le concert (photo et logos de tiers, fautes), l'étude de cas
Vitra (le travail d'une autre designer), le portrait (le visage d'un
camarade) et la Champithèque (déjà en ligne). Une partie des fichiers
d'Amosia vient d'un autre compte de Rémi : reprise à sa demande. Les vignettes des projets 10 et 11
sont ajoutées à la main à `images.js` (560 px, webp q80).

### just one / a cigarette et Chimère & Coulée (décembre 2026, refaites)

D'après les fichiers de Rémi (images, calques, JSON, polices, SVG). La
première version (atelier façon Photoshop, RAW au clic, 26 polices) a été
refusée : trop longue, des clics, des lettres qui arrivaient en retard. Les
deux pages reprennent le vocabulaire des autres fiches (étapes, section
collante, ligne rouge qui balaie, impression en pavés) et rien ne se clique.

- `just-one-a-cigarette` (12) : les quatre affiches une seule fois, le fil
  rouge, puis trois chapitres. « Une affiche, calque par calque » : une
  section collante en six temps (sélection qui se dessine, ligne rouge qui
  passe la photo au dégradé, phrase tapée, lettres qui quittent la phrase
  pour leur place, texture en mode Écran, affiche finale). « Quatre photos,
  quatre dégradés » : quand une photo est bien à l'écran, une ligne aux
  couleurs de son dégradé la balaie en 2,6 s (un voile de ses couleurs
  derrière elle), et la barre dessous se remplit avec elle ; les photos
  partent l'une après l'autre. Plus lié au défilement : il finissait avant
  qu'on ait vu la photo.
  « Une lettre, une typo » : les 51 signes, en Geist (le RAW) puis chacun
  dans sa police, un par un ; Chimère en encre, Coulée en rouge. Sur grand
  écran chaque phrase tient sur une ligne (`--u` réglé par `fit`).
- `chimere-coulee` : le projet 13 de l'index (il était rattaché à la
  série par `sous`, donc invisible depuis l'accueil). La série y mène par
  son projet suivant, qui reprend le libellé du `lien` (« Projet suivant ·
  Les typos de la série », ancre `#typos`) : le bandeau `lien` ne s'affiche
  que s'il mène ailleurs que le projet suivant, sinon le même lien était
  deux fois en bas. La page ne ramène pas à la série. Ses quatre images d'index (`img/p/chimere-coulee/index/`,
  miniatures `img/s/chimere-coulee-*.webp`) sont composées avec les mots
  de ses polices. Le mécanisme `sous` reste dans `projet.js`, inutilisé. Le titre est dessiné : une police par lettre, et l'une
  ou l'autre change de police toutes les 1,3 s. Puis les huit styles
  (net, puis brut sous la ligne rouge au défilement), la construction
  d'une lettre de chacun des huit styles de Chimère et de chacune des sept
  écritures de Coulée, et les sept écritures qui s'écrivent en entrant à
  l'écran. Les versions liées ne sont plus montrées.
- Constructions : `moteurs/construire.js` (la scène : un curseur qui trace
  vraiment, outils, cotes, guides), `moteurs/geste.js` (le geste : vitesse
  selon la courbure, trajets à profil minimum-jerk, léger dépassement) et
  `moteurs/recettes.js` (l'ordre des étapes de chaque lettre). Le trait est
  recalculé à chaque image jusqu'au curseur : il ne le devance jamais.
  La grille (les lignes de la fonte et leurs noms) est posée d'emblée :
  la main ne la trace plus, elle ne trace que la lettre.
  Les lettres (contour net, brut, squelette, points) sont dans
  `img/p/chimere-coulee/cons/*.json`.
- Aucune police à charger : `glyphes.py` (hors dépôt) tire les lettres des
  polices en vectoriel, hauteur d'x = 100 : `typos-titre.js` (le titre),
  `img/p/chimere-coulee/titre.json` (chaque lettre du titre dans les 13
  polices), `mots/*.svg` (les mots des styles et des écritures),
  `img/p/just-one-a-cigarette/lettres.json` (les 51 signes).
- Les données (`cigarette-data.js`, `typos-data.js`) sont tirées des JSON
  de Rémi ; les SVG de construction gardent leurs `id` en `data-g`.
- Vignettes du projet 12 : les quatre affiches (`img/s/cigarette-*.webp`).

### Favicon

Le logo replié en carré, comme au défilement : M I au-dessus de R E, lettres
de 5 × 5 pixels sur une grille de 16 (marge 2, écart 2), papier #f2f2f0 sur
encre #121212. Dessiné au pixel pour rester net à 16 px : `favicon.svg`
(`crispEdges`), `favicon.ico` (16, 32, 48) et les PNG de `public/icons`.

### Règles

- Les moteurs ne savent pas se démonter : on quitte une page par un vrai
  chargement (des `<a>` ordinaires), jamais par le routeur, sauf d'une
  fiche à l'autre.
- Le balisage de `chrome.tsx` et des routes est celui du labo : les moteurs
  le cherchent par ses classes et ses id. Changer une classe, c'est changer
  le moteur qui la lit.
- Pas de texte collé à une expression dans le JSX animé
  (`à {ville}` donne deux nœuds de texte que SplitText découpe mal) :
  une seule chaîne, ``{`à ${ville}`}``.
- `package.json` déclare `src/site/**/*.js` avec effets de bord : sans ça,
  le build retire les imports des points d'entrée.
- `src/site/moteurs` est hors ESLint et Prettier : c'est le code du labo,
  dans son écriture.
