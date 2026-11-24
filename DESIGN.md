# MIRE — Système de design & protocole de production

Document de référence du site MIRE. Toute contribution (humaine ou IA) doit
s'y conformer. En cas de doute : **le site ne décore pas, il calibre.**

---

## 1. Principe directeur

Le site entier est une **mire de calibration** : une image de test.
Noir pur, blanc pur, une grille de blocs grossiers, **une seule ligne rouge**.
La force vient du contraste et du vide, jamais de l'accumulation.

### Sobriété (règle de la refonte)

Le site dit le moins possible, et le dit lisiblement.

- **Un texte par chose.** Une information n'apparaît qu'une fois sur une
  page : jamais de bandeau, de slogan ou d'étiquette qui répète ce que la
  page dit déjà. Aucun texte ne décrit le fonctionnement du site là où un
  bouton suffit (`NET`, `PLEIN`).
- **Rien ne passe derrière un texte.** Pas d'image en fond d'une liste, pas
  de `mix-blend-mode` sur un texte : une ligne se lit blanc sur noir ou noir
  sur blanc, sans rien dessous.
- **Un cartouche sobre sous chaque planche de projet** : son étiquette, `NET`
  et `PLEIN`. Les réglages (seuil, paliers, BIN / GRIS / BRUT, encrage,
  format) vivent au clavier, dans le plein cadre et dans l'atelier.
- **Le chrome ne nomme pas ce qu'on voit.** La réglette et la console
  donnent la position, pas le nom de la section. La barre haute ne porte que
  la navigation.
- **Aucun bandeau défilant.** Le `Ticker` n'est plus monté nulle part.
- **Le pied de page tient sur une ligne** : `MIRE — 2026`, le courriel,
  `MENTIONS LEGALES`.

---

## 2. Design system

### Couleurs (aucune autre n'est autorisée)

| Rôle                       | Valeur    |
| -------------------------- | --------- |
| Encre                      | `#000000` |
| Papier                     | `#FFFFFF` |
| Repère de lecture (unique) | `#FF0000` |

- Aucun gris CSS, aucun dégradé, aucune ombre, aucune opacité décorative.
- Les seuls "gris" tolérés sont **quantifiés en paliers dans le canvas**
  (mode `gris` du noyau bitmap), jamais en CSS.
- Le rouge n'apparaît qu'une fois à l'écran : la `ScanLine`.
- Exception voulue par Rémi : sur une planche de projet, le visiteur peut
  choisir la lecture **NET**, l'image d'origine nette et dans ses couleurs.
  Ces couleurs sont celles de l'œuvre, jamais celles du site : elles restent
  dans le canvas de la planche, et une planche ne s'ouvre jamais en NET.

### Grille

- Pas de grille : `--cell` = **16 px** (mobile) / **20 px** (≥ 768 px).
- Utilitaires d'espacement dérivés : `cell`, `cell2`, `cell3`, `cell4`,
  `cell6`, `cell8` (`px-cell`, `py-cell4`, `gap-cell`…).
- Tout s'aligne sur ce pas : marges, interlignage mono, blocs canvas, filets.
- Filets de séparation : `border-[10px]` (macro) ou `border-[3px]` (cadres).
- `--radius-*` = `0px` partout. Aucun coin arrondi, jamais.

### Typographie

- **Display** : `Anton` (`.u-display`), capitales, tracking `-0.02em`,
  line-height ≤ 0.95. Tailles en `vw`, elles peuvent sortir du cadre.
- **Mono** : `JetBrains Mono` (`.u-mono`), 12 px (12,5 px >= 768 px),
  capitales, tracking `0.045em`, line-height 1.45. Reserve aux **etiquettes**
  (en-tetes, chiffres, navigation).
- **Copie** : `.u-copy`, 14 px (15 px >= 768 px), line-height 1.7,
  tracking `0.02em`, mesure <= 46 caracteres. Reserve aux **paragraphes** :
  un texte courant ne doit jamais rester en `.u-mono`.
- **Fonte bitmap 3x5** (`src/lib/glyphs.ts`) : la seule table de glyphes du
  site (chiffres, capitales, ponctuation), dessinee bloc par bloc par
  `drawText`. Deux corps seulement : **etiquette**, `bitUnit(cell)` =
  `round(cell / 5)` (4 px bureau, 3 px mobile : un glyphe = une cellule de
  haut), et **display**, un bloc = une cellule. `BitReadout` prend l'etiquette
  par defaut et la suit au redimensionnement ; `BitmapClock` expose
  `size="etiquette" | "display"` et un `timeZone` facultatif (voir Chrome
  commun, horloges). Aucun autre corps, aucune table dupliquee.
- Deux fontes maximum, une seule graisse par fonte. Texte en **français, en
  capitales, sans accents** dans l'interface (contrainte de mire).
- Les deux fontes sont **auto-hébergées** (`src/assets/fonts/*.woff2`,
  sous-ensemble latin, SIL OFL, licences dans `public/fonts/LICENCES.txt`,
  servi en `/fonts/LICENCES.txt`) et préchargées : aucune requête vers un
  tiers, aucun transfert d'adresse IP (RGPD), aucun saut de mise en page. Elles
  passent par le hachage de Vite (`/assets/anton-latin-HASH.woff2`) : cache
  long, et le preload (`__root.tsx`, import `?url`) vise la même URL que le
  `@font-face`.

### Accents et diacritiques (décision)

Anton et JetBrains Mono possèdent les capitales accentuées : le choix est donc
délibéré, pas une limite technique.

- **Dans la mire (tout ce qui est rendu à l'écran)** : capitales **sans
  accents**, sans cédille, sans ligature (`OEUVRE`, `CA`, `A PARTIR`). Un
  accent sur une capitale est un trait de 1 à 2 px à 12 px de corps : plus fin
  que le bloc, il n'a pas sa place sur une mire. En display, il dépasserait la
  hauteur de capitale sur laquelle l'interligne (0,82) est calé. Les
  apostrophes et les tirets restent (`D'ANTENNE`, `2022 — 2024`).
- **Hors mire (ce qui n'est jamais rendu dans la grille)** : français
  courant, **accentué, en bas de casse** : `<title>`, `meta description`,
  `og:*`, textes alternatifs (`alt`, `aria-label`), contenus `sr-only`. Les
  lecteurs d'écran prononcent correctement un mot accentué et risquent
  d'épeler un mot en capitales ; les moteurs de recherche et les cartes de
  partage sont lus hors calibration.
- **Dans les données** (`src/lib/projects.ts`) : les champs visibles (`title`,
  `nature`, `client`, `lines`) suivent la règle de la mire ; les champs hors
  mire (`resume`, `alt`) sont écrits en français accentué.
- **Dans la fonte bitmap 3x5** (`glyphs.ts`) : aucun glyphe accentué, par
  construction. L'export `og:image` en hérite.
- `<html lang="fr">` reste : la langue du site est le français, même sans
  accents.

### Mouvement

Un seul mouvement : la **chute de blocs** (`fallOrder` + `progress`).
Densité décroissante vers le bas, bruit par colonne, cellules isolées qui
tiennent plus longtemps. Sert au chargement, au scroll, au survol, aux
transitions. Aucune exception : le bandeau défilant (`Ticker`) n'est plus
monté (voir Sobriété).

Deux pilotages pour une planche (`HybridMedia`, prop `drive`) :
`time` (défaut) compose la planche en une seconde à son entrée en écran ;
`scroll` lie `progress` au défilement — 0 quand le haut de la planche entre
par le bas, 1 quand il atteint 45 % de la hauteur d'écran, et à rebours en
remontant. Le banc d'essai et les planches de série (02, 03…) des pages projet
sont pilotés au scroll ; la planche 01 et la vidéo (SIGNAL) se composent dans
le temps.

Les titres en blocs (`BlockType`) ont deux pilotages de plus :

- `drive="scan"` : **la ligne rouge lit le titre**. Les rangées que la
  ScanLine a dépassées de plus de 6 cellules tombent ; celles encore sous la
  ligne tiennent ; dans la bande de 6 cellules, `fallOrder` décide bloc par
  bloc, colonne par colonne — jamais un front rectiligne. En remontant, la
  ligne relit et le titre se recompose. Le seul élément coloré du site est
  ainsi une vraie tête de lecture : ce qu'elle a lu disparaît. `drawBits`
  accepte pour cela un `progress` par rangée ; `scanLineTop()` (`mire.ts`) est
  la position de la ligne, partagée avec `ScanLine`. Titres des pages projet,
  atelier, à propos, contact et index (après sa séquence d'entrée).

Composition d'un titre en blocs (`titleLines`, `mire.ts`) : pleine largeur sur
une ligne tant que chaque caractère garde au moins 4 colonnes
(`TITLE_EASY_COLS`, espaces comptés). En dessous, s'il tient sur deux lignes à
4 colonnes par caractère sans couper un mot, il y passe (LA POESIE / DES
FORMES en 1440 px, plutôt qu'une ligne illisible à 3,2 colonnes). Sinon, une
ligne tant qu'il garde 3 colonnes (`TITLE_MIN_COLS`), puis des lignes d'au
plus `floor(cols / 3)` caractères, coupées entre les mots ; un mot plus long
que la ligne se coupe en morceaux égaux, sans tiret (CHAMPI / THEQUE) :
entier, il passerait sous 3 colonnes par lettre. Les lignes sont équilibrées
(autant que le remplissage glouton en demande, la plus longue la plus courte
possible) : toutes ont le même corps, celui qui fait tenir la plus large ;
chaque ligne occupe un nombre entier de rangées, avec une rangée vide
d'interligne. Calées à gauche dans la
page, centrées dans la transition. Exemples : CARTE POSTALE ONIRIQUE donne
CARTE / POSTALE / ONIR / IQUE en 393 px, CARTE / POSTALE / ONIRIQUE en 820 px ;
CHAMPITHEQUE donne CHAMPI / THEQUE en 393 et 820 px, une ligne en 1440 px. Sur
une page projet, le titre ne dépasse pas 40 % de l'écran (`maxHeight`) : au-delà
il se compose sur moins de colonnes, sans jamais ajouter de ligne.

- `erodible` (défaut) : **le curseur use les blocs**. Sur un pointeur fin, les
  cellules d'un carré de 5 x 5 autour du curseur tombent une à une (usure par
  temps de présence, les plus basses d'abord) ; quand il quitte le titre, les
  blocs manquants se recomposent par ordre de chute en 700 ms. Voisinage
  carré (Tchebychev), jamais un disque. Désactivé sous `pointer: coarse` et
  `prefers-reduced-motion`. Un seul `requestAnimationFrame` par titre porte
  la séquence, la lecture et l'usure ; il s'arrête quand l'onglet est caché.

Les **bandes de calibration** (`CalibrationBand`) respirent seules — hauteur de
colonne quantifiée, seuil dur — et **encaissent le pointeur** : là où il passe,
un voisinage CARRÉ de 3 colonnes de part et d'autre (jamais un disque, jamais
une rampe — même règle que l'usure d'un titre) va chercher la rangée sous le
pointeur. Les 7 colonnes visent **la même rangée** : un plateau franc, aucune
diagonale, aucune marche intermédiaire. Une bosse quand le pointeur longe le
haut, un creux quand il longe le bas. L'emprise monte en 150 ms tant que le
pointeur est là, retombe en 620 ms dès qu'il part, et la bande reprend sa
respiration ; chaque colonne garde en mémoire la rangée vers laquelle elle a
été poussée, si bien qu'une colonne que le pointeur vient de quitter relâche
depuis là au lieu de sauter d'un coup vers la nouvelle rangée visée. Un
redimensionnement ne remet pas l'emprise à plat : les colonnes communes
gardent leur enfoncement. Les hauteurs restent des
nombres entiers de cellules : la bande se déforme, elle ne se fond pas — aucune
couleur, aucun fondu, aucun flou. Rien de tout cela sur une bande `still`, sous
`prefers-reduced-motion` ou sur `pointer: coarse` : aucun écouteur n'y est même
posé, le comportement est identique à celui d'avant. Le pointeur ne fait que
déplacer la cellule visée ; **il ne planifie aucune image** — tout est calculé
et peint dans le `requestAnimationFrame` de la respiration, qui reste seul et
s'arrête toujours hors écran, sous `mire:modal` et en onglet caché.

### Chrome commun

- `TopBar` (`chrome.tsx`) sur chaque page : `MIRE` puis `INDEX / ATELIER /
A PROPOS / CONTACT` à partir de 768 px, page courante marquée d'un bloc `■`,
  et un emplacement à droite, laissé vide (sobriété : la barre ne porte que
  la navigation). Les liens sont espacés d'une cellule sous 1024 px, de deux
  au-delà, et l'emplacement de droite de deux : la barre tient sur une rangée
  dès 768 px, horloge de l'atelier comprise. Sous 768 px, la console en bas
  d'écran porte la navigation : six onglets (`INDEX`, `ATELIER`, `A PROPOS`,
  `CONTACT`, `NEGATIF`, `FIGER`), chacun de la largeur de son libellé, le
  reste de la ligne partagé à parts égales (`flex flex-wrap` + `grow`) ; les
  filets de 3 px sont le fond noir visible entre eux (`gap-[3px]`). Tout
  tient sur une ligne jusqu'à 320 px, avec au moins 2 px d'air de chaque côté
  d'un libellé (sans le tracking de `.u-mono` sous 360 px). Texte agrandi :
  les onglets passent sur une rangée de plus au lieu de sortir de l'écran, et
  la page réserve sous elle la hauteur réelle de la console (`--console-h`,
  écrite par la console, plancher `cell x 4`). La console tient en deux
  rangs : la jauge, puis les onglets (plus de ligne d'état).
- INDEX (barre haute, console, lien « N PROJETS » de l'entrée) mène à la section INDEX de l'accueil (`/#index`, `VERS_INDEX`
  dans `chrome.tsx`) d'un saut sec (`hashScrollIntoView` instant) ; depuis
  une autre page, RouteWipe joue puis la section arrive en haut de l'écran ;
  déjà sur `/#index`, le clic refait le saut lui-même. La section prend le
  focus à l'arrivée (`lib/arrivee-index.ts`), focalisable le temps de
  l'arrivée seulement. `aria-current` reste sur tout l'accueil ; MIRE ramène
  à `/`.
- Colophon (`index.tsx`, exporté et repris par chaque page) : une ligne,
  `MIRE — 2026`, le courriel (lien `mailto:`) et `MENTIONS LEGALES`
  (`/contact#mentions`). La navigation n'y est pas répétée.
- Horloge : il n'en reste qu'une, l'instrument 03 de l'atelier
  (`HEURE ATELIER`, l'heure du visiteur).
- Relevés (fiche de contact, mentions légales, page À propos ; composant
  `Releve`, `releve.tsx`) : deux
  colonnes à partir de 768 px ; un nombre impair de lignes étend la dernière
  sur toute la largeur au lieu de laisser un trou. Une ligne facultative
  (SIRET, hébergeur) n'apparaît que renseignée : jamais de valeur inventée.
- Gouttières bureau : la réglette occupe la marge gauche (2 cellules),
  l'inverseur `NEGATIF [N]` et, en bas, le bouton `AIDE [?]` la marge droite
  (3 cellules), tous deux écrits à la verticale. Aucun contenu ne passe sous
  l'un ou l'autre.
- Curseur bloc : une cellule blanche en différence ; sur un lien elle se
  creuse en cadre. Jamais de rouge sur le curseur (le repère est unique, et
  un rouge en différence sur fond blanc donnerait du cyan).
- Page projet, de haut en bas : titre en blocs ; une ligne `NATURE — ANNEE`
  avec le bloc `TOUT EN NET` à droite ; PLANCHE 01 (au premier écran, lue
  avec `lecture` ; défaut gris, gamma 0,78, cadre 0,56) ; bande de
  calibration ; un bloc noir NOTES (le texte du projet, puis en mono le
  client et les crédits) ; VIDEO si `video` ; PLANCHES 02 — NN (la série
  dans l'ordre, chacune avec sa lecture ; défaut BIN 0,42, cadre 1,05 ; une
  colonne sous lg, des paires à partir de lg ; une planche seule finale en
  pleine largeur si elle est en paysage, sinon à la largeur d'une colonne,
  au milieu) ; puis SUITE. Chaque planche porte le cartouche sobre
  (`sobre` sur `HybridMedia`) : son étiquette sans le titre du projet
  (`PLANCHE 01`, `VOLETS 01-02`), `NET` (bascule : relâché, la planche
  retrouve sa dernière lecture en blocs), `PLEIN`, et `PAUSE` sur une vidéo.
- `TOUT EN NET` (choix de Rémi) : un bloc à bascule (`aria-pressed`) qui
  passe toutes les planches du projet en NET (planche 01, série, vidéo) par
  la prop `force` de `HybridMedia`, sans annonce par planche (la page annonce
  le bouton). Une planche reste réglable à la main ensuite ; relâché, chaque
  planche retrouve sa lecture d'origine. Le choix tient la session
  (`sessionStorage`, `lib/tout-net.ts`) : d'un projet à l'autre et au
  rechargement, jamais d'une visite à l'autre ; le rendu serveur est en
  blocs.
- SUITE : deux lignes seulement, `PRECEDENT` et `SUIVANT` (les autres
  projets sont dans l'index), blanc sur noir, sans image de fond. Les
  flèches du clavier feuillettent toujours.
- Vignettes de l'index (choix de Rémi) : chaque ligne porte l'image de son
  projet en blocs (`BlockVignette`), encre blanche sur noir, avec la lecture
  réglée de sa planche de tête (`teteOf`). À partir de 1280 px : 12 x 8
  cellules à droite, calées en haut ; en dessous : une bande de toute la
  largeur, 6 rangées, sous le titre (à côté, elle écraserait le titre). Composée une fois par chute de blocs à son entrée, puis immobile.
- Ligne active de l'index : un bloc `■` devant le numéro, au survol, au
  focus, au clavier (tête de lecture HAUT / BAS) et, en tactile, sur la
  ligne que croise la ligne rouge (`useTeteTactile`, `lib/tete.ts`). Aucune
  image ne se compose derrière la liste : la vignette de la ligne suffit
  (le fond en négatif, `BlockBackdrop`, n'est plus monté).
- Un Bloc dont le libellé peut passer à la ligne grandit d'une cellule par
  ligne : jamais de texte hors du cadre.
- Réglette et console : blocs pleins sur le pas `u = bitUnit(cell)` (rang
  vide u x u, posé 3u x u, repère de piste 4u x u, tête 5u x 2u ; cran de
  jauge vide = socle plein de u px). Le compteur de la réglette empile ses
  glyphes, un par rang. Plus aucun contour translucide nulle part. Un seul
  des deux instruments est monté à la fois (`useIsMobile`, 768 px).

### Blocs et etats d'interaction (1 bit)

- Tokens `--ink` / `--paper` (encre, papier). La classe `.on-black`, posee sur
  tout conteneur a fond noir, les inverse : un composant ne connait jamais sa
  couleur, il lit le token.
- `.u-bloc` (composant `Bloc`, `bloc.tsx`) : tout bouton ou lien cadre. Cadre
  3 px encre, hauteur 2 cellules, padding 1 cellule, mono. Survol
  (`hover: hover`), `aria-pressed="true"`, `aria-current="page"` et focus =
  inversion seche encre / papier. Aucune transition. Ne s'applique pas aux
  lignes de l'INDEX ni de la SUITE (mix-blend-mode difference), ni aux onglets
  de la console (grille pleine largeur, inversion par etat en place).
- Focus visible : contour 3 px encre a 3 px du bord, sur tout element
  focalisable. Jamais de rouge : le repere est unique, et un rouge sous
  `invert(1)` donnerait du cyan.
- Marqueur de page courante (TopBar, index) : un bloc de 10 px, jamais un
  glyphe.
- Fiche de commande ouverte : `#contenu`, la console et l'inverseur sont
  `inert`, le focus est captif sur FERMER, la classe `mire-modal` sur `html`
  suspend les raccourcis des autres composants (N, fleches, reglages).
  Fermeture : ESC, `?`, changement de route. Le verrou est `lockPage` /
  `unlockPage` (`modal.ts`), partage avec le plein cadre et imbricable.
- Plein cadre (`plein.tsx`, `PleinCadre`) : le bloc `PLEIN [F]` du cartouche
  (ou la touche `F` sur la planche survolee / focalisee) ouvre un masque noir
  plein ecran ou la meme source est re-echantillonnee a la taille de l'ecran :
  la cellule reste 16 / 20 px, l'image gagne des colonnes, pas des pixels
  (`HybridMedia fit="viewport"`). Elle se compose par chute en une seconde ;
  BIN / GRIS / BRUT, la loupe et les reglages restent actifs, et NET quand
  la planche le propose : l'image entiere a la taille de l'ecran, marges a
  l'encre du masque. En-tete
  `MIRE / PLEIN CADRE`, bloc `FERMER [ESC]`. Fermeture par ESC, FERMER, le
  geste retour (entree d'historique propre, retiree a la fermeture) ou un
  changement de route : les blocs tombent (`phase="out"`, progress 1 -> 0 en
  600 ms, meme ordre) puis le masque disparait. Plein ecran systeme quand
  l'API existe (jamais sur iOS : le masque fixe est le rendu). L'evenement
  `mire:modal` arrete les planches de la page sous le masque. Le focus
  revient au bloc PLEIN a la fermeture.
- Tete de lecture clavier sur l'index : `HAUT` / `BAS` (et `HOME` / `END`)
  deplacent un curseur sur les projets. La ligne prend le bloc plein (le
  marqueur de 10 px), son image se compose en negatif dans le fond
  (`BlockBackdrop`), le lien est focalise et amene au centre de l'ecran d'un
  saut sec (`scrollIntoView` `instant`, jamais `smooth`). `ENTREE` ouvre
  (lien natif), `ESC` relache. Les fleches ne sont prises que si la section
  INDEX est a l'ecran ou porte le focus ; ailleurs la page defile
  normalement. Un chiffre `1` a `N` saute directement au projet N, depuis
  l'index comme depuis une page projet. Tous ces raccourcis sont suspendus
  sous `mire-modal`.
- Inversion du signal (`N`) : le filtre `invert(1)` porte sur `main` et sur
  le chrome fixe (`.mire-chrome` : inverseur, console, bouton AIDE, lien
  d'evitement), jamais sur `body` — un filtre sur `body` en ferait le bloc
  conteneur des elements fixes, qui defileraient avec la page. Le repere
  rouge, le curseur et la reglette (en difference) et les masques noirs ne
  sont pas filtres. Le repere est en z 130, au-dessus de la reglette ; le
  curseur s'efface quand sa cellule croise la ligne rouge (un blanc en
  difference sur du rouge donnerait du cyan).
- **L'inversion est memorisee** (`localStorage`, cle `mire-negative`) : qui lit
  en negatif retrouve le negatif au rechargement et a la visite suivante, sans
  eclat blanc au passage. Un script d'amorce de deux lignes, pose dans le
  `<head>` du document (`NEGATIVE_BOOT_SCRIPT`, `boot.tsx`), applique la classe
  `mire-negative` sur `<html>` avant la premiere peinture. Le rendu serveur
  ignore le stockage : le bouton part au positif et rejoint la classe en couche
  de mise en page, donc avant peinture et sans ecart d'hydratation. La classe
  sur la racine est la source unique — `aria-pressed`, le libelle de
  l'inverseur, le bouton de la console (qui la lit en `MutationObserver`) et le
  drapeau ecrit bougent ensemble, y compris au retour arriere et a la
  restauration bfcache (`pageshow` les remet d'accord). Le stockage peut lever
  (navigation privee, donnees de site bloquees) : lecture et ecriture sont sous
  `try/catch`, une valeur inconnue vaut positif, et faute de stockage
  l'inversion reste parfaitement valable pour la visite en cours.
- `CalibrationBand` : `negative` (fond noir, colonnes blanches) pour un
  conteneur noir ; `still` (une rangee de blocs, aucune animation) pour une
  ligne sans signal. `BlockType` accepte `negative`. Une bande qui respire
  **encaisse le pointeur** (voir Mouvement).
- 404 et erreur sont des mires : TopBar, titre en blocs (`PAS DE SIGNAL` en
  boucle : le signal qui ne tient pas ; `SIGNAL CORROMPU` une fois), bande
  `still`, copie, actions en `Bloc`. La page d'erreur est en `.on-black`.

### Transition de page (`RouteWipe`)

**Une seule chute, d'un bout a l'autre.** Au clic, ce sont les blocs de la page
sortante qui tombent, et cette chute devient le masque : ce que je regardais
s'effondre, l'effondrement remplit l'ecran, la page suivante se leve de la meme
matiere. 1500 ms, trois temps, jamais de fondu :

| Temps        | Part        | Duree         | Rendu                                                                                                                                                                                                                             |
| ------------ | ----------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Effondrement | 0 → 0,42    | 0 → 630 ms    | le masque **reproduit la page sortante** (papier compris) ; ses cellules d'encre lachent de bas en haut selon `fallOrder` (graine 61) et s'empilent au bas de leur colonne ; une crue acheve de remplir l'ecran. `easeInOutCubic` |
| Palier       | 0,42 → 0,58 | 630 → 870 ms  | ecran noir plein, un seul repere rouge balaye la surface                                                                                                                                                                          |
| Levee        | 0,58 → 1    | 870 → 1500 ms | les blocs se vident du bas vers le haut, `easeInOutCubic`, 6 % de cellules resistent — et le titre d'arrivee resiste le plus longtemps                                                                                            |

**La carte d'encre** (`lib/ink.ts`, `captureInk`) est relevee sur l'evenement
`onBeforeNavigate` du routeur — donc avant que React ne compose la page
d'arrivee, quand le DOM est encore celui que le visiteur regarde. Elle donne
une valeur par cellule de grille, au pas `cellSizeFor`, sur les memes cellules
que le reste du site. Deux sources, dans l'ordre du document : les **canvas
deja presents** (planches, titres en blocs, bandes de calibration), redessines
a l'echelle de la grille, et les **surfaces du DOM** dont le fond ou le filet
resolus sont sombres — sections `.on-black`, filets de separation, blocs en
etat inverse. Un filet franc plus fin qu'une cellule se cale sur la grille
plutot que de disparaitre au seuil : les deux filets du site y passent,
`border-[10px]` en macro comme `border-[3px]` en cadre (section 1). Sous
`mire-negative`, la carte est inversee : l'ecran montre le negatif de ce que
les styles declarent, sauf une planche en NET, relevee telle qu'elle
s'affiche (elle est inversee une seconde fois). Ce qui est plus fin que la cellule — le mono des
etiquettes, le texte courant — n'entre pas dans la carte : la silhouette est
faite de blocs, comme le reste du site.

**Repli obligatoire.** Si la capture echoue ou ne trouve aucune encre (page
sans surface lisible, tampon illisible, arrivee sans page precedente), le
premier temps redevient un recouvrement du haut vers le bas en `easeOutCubic`
avec bruit par colonne, sans silhouette : le comportement d'avant. Les deux
autres temps sont identiques dans les deux cas. Sous
`prefers-reduced-motion`, aucun masque n'est monte et la navigation reste
instantanee.

Tout est dessine dans le canvas du masque, jamais en HTML : le compteur
`000 → 100` (fonte 3x5, un bloc = une cellule, en bas a droite) et la mention
`MIRE / RECALIBRAGE` (une cellule de haut, en haut a gauche) sont peints en
XOR par cellule — blanc sur une cellule noire, noir sur une cellule vide, rien
sur la rangee rouge — et restent lisibles pendant les trois temps. **Le titre
de la page de destination traverse la transition** (MIRE, ATELIER, A PROPOS,
CONTACT ou le titre du projet, lu sur le chemin vise par `titleFor`, et
recopie dans `data-titre` du masque pour les tests) : compose en blocs Anton pleine
largeur, centre, sur plusieurs lignes selon la meme regle que les titres de
page, avec son propre `fallOrder` (graine 13), il se compose avec
l'effondrement, tient au palier, puis resiste a la levee (`+0,30` sur l'ordre
de chute de ses cellules) avant de tomber a son tour — le temps que le vrai
titre de la page se compose dessous. En blanc uniquement sur les cellules
noires. S'il depasse `rows - 6`, il est compose sur moins de colonnes plutot
que coupe. Aucun `mix-blend-mode` ni opacite sur ce calque. Plan z : curseur
250 > fiche de commande 240 > boot 200 > masque de transition 195 > bouton
AIDE 180 > inverseur 160 > ScanLine 50.

Le repere rouge n'apparait que pendant le palier, quand le masque couvre tout :
jamais deux lignes rouges a l'ecran.

---

## 3. Architecture technique

Stack : **TanStack Start (React 19) + Vite + Tailwind v4**. Tout le rendu
d'image est fait **en canvas 2D avec un vrai algorithme** — jamais de filtre
CSS ni de filtre SVG.

```
src/
  lib/
    mire.ts            noyau 1-bit : blockifyImage, blockifyText, titleLines,
                       textBlockHeight, fallOrder, drawBits, cellSizeFor
    tete.ts            useTeteTactile : la ligne rouge choisit la ligne de
                       liste en tactile (index, SUITE)
    arrivee-index.ts   focus de la section INDEX a l'arrivee par /#index
    tout-net.ts        TOUT EN NET : le choix du visiteur, tenu la session
    bitmap.ts          noyau hybride : sample(), paintBlocks(), paintNet(),
                       BitMode / ReadMode, quantification en paliers, loupe,
                       support vidéo
    reduction.ts       pyramide de reduction d'une photo du visiteur, partagee
                       par le worker du miroir et son repli sur le fil principal
    projects.ts        source de vérité des projets (slug, num, titre,
                       année, nature, client, image, alt, lecture, lignes,
                       resume, serie, video, carte, credits), fondOf et
                       planches du banc d'essai
    glyphs.ts          fonte bitmap 3x5 (capitales, chiffres, ponctuation),
                       mireText() : capitales sans accents
    ink.ts             captureInk() : carte d'encre de l'ecran, une valeur par
                       cellule, relevee sur les canvas et les surfaces du DOM
    propos.ts          texte de la page A propos (mots de Remi developpes,
                       hors mire ; le nom vient de identite.ts par {NOM})
    identite.ts        identite de MIRE (STUDIO) : Remi Marty, graphiste
                       independant ; seule source des coordonnees, du role,
                       des domaines, du delai de reponse et des mentions.
                       Sans framework : lue par site.ts et par scripts/og.ts
    site.ts            origine absolue du site (og:image, canonical, sitemap),
                       chemin des cartes ; re-exporte l'identite
    modal.ts           lockPage / unlockPage : verrou de page partage par les
                       masques (inert, mire-modal, overflow), imbricable
  components/
    mire.tsx           BlockImage, BlockType, BlockBackdrop, ScanLine
    media.tsx          HybridMedia — photo/vidéo échantillonnée dans la grille,
                       ou nette (NET) sur une planche de projet
    plein.tsx          PleinCadre — une planche a la taille de l'ecran (portail)
    instruments.tsx    Histogramme (20 tranches x 8 rangs, plein / cadre),
                       InstrumentSeuil (planche BIN pilotee par l'histogramme)
    miroir.tsx         Miroir — la camera ou une image du visiteur, en local
    miroir-reduction.worker.ts
                       reduction d'une photo deposee, hors fil principal
                       (importe en `?worker&inline` : aucun telechargement)
    bloc.tsx           Bloc — bouton / lien cadre 1 bit (.u-bloc)
    releve.tsx         Releve — lignes etiquette / valeur (contact, A propos)
    chrome.tsx         TopBar — barre haute commune
    help.tsx           KeyHelp — fiche de commande (raccourcis)
    bars.tsx           CalibrationBand, Ticker
    boot.tsx           BootSequence, GridCursor, NegativeSwitch, RouteWipe
    bitmap-extras.tsx  BitmapClock (fuseau facultatif), BitmapBoard
                       (automate 23/3), NoiseField
  hooks/
    use-mobile.tsx     useIsMobile() — reste du gabarit, mais `__root.tsx`
                       s'en sert pour choisir la reglette (bureau) ou la
                       console (mobile) : ne pas le retirer sans le remplacer
  routes/
    __root.tsx         chrome global : ScanLine, GridCursor, NegativeSwitch,
                       BootSequence, RouteWipe, fontes, métadonnées de base
    index.tsx          entrée (tout le premier écran : MIRE en pleine
                       largeur, une ligne de copie dessous, le lien
                       « N PROJETS » en bas ; choix de Remi) + index
                       + bande + manifeste (la phrase, CONTACT et ATELIER)
                       + Colophon (exporté et réutilisé)
    projet.$slug.tsx   page projet
    atelier.tsx        instruments manipulables
    a-propos.tsx       qui signe MIRE : intro, releve, accroche et
                       signature ; JSON-LD ProfilePage
    contact.tsx        coordonnees (courriel, telephone, adresse, horaires),
                       mentions legales (#mentions)
    sitemap[.]xml.tsx  route serveur : plan du site en URL absolues
    robots[.]txt.tsx   route serveur : robots.txt qui declare le sitemap
scripts/
  og.ts                export 1-bit : cartes de partage, icones, favicon ;
                       nom et description du manifeste, depuis l'identite
public/og/             cartes generees (mire.png + une par slug), versionnees
public/icons/          icones PWA / iOS generees (M en 5 x 5 blocs, 1 bit)
public/fonts/          LICENCES.txt (SIL OFL) des deux fontes
src/assets/fonts/      Anton et JetBrains Mono auto-hebergees (woff2, hachees)
```

### Visibilite (SEO, partage, installation)

- `<link rel="canonical">` et `og:url` sur chaque page, en URL absolue.
- `og:site_name`, `og:locale`, `theme-color`, `manifest.webmanifest`
  (installation sur ecran d'accueil : tuile noire, M blanc en blocs ; nom et
  description reecrits par `bun run og` depuis l'identite).
- Donnees structurees JSON-LD : `Organization` (racine, depuis `STUDIO` :
  `legalName`, `founder` = `Person` avec son `jobTitle`, `knowsAbout` = les
  domaines, adresse postale) et
  `CreativeWork` par projet (titre, annee, nature, client, carte 1 bit,
  `isPartOf` = le site, et `video` = VideoObject seulement si le projet a une
  video) ; sur l'accueil, un `ItemList` des projets dans l'ordre de l'index ;
  sur `/a-propos`, un `ProfilePage` dont l'entité est la `Person` (nom légal,
  `alternateName` MIRE, métier, ville).
- `/sitemap.xml` et `/robots.txt` sont des routes serveur : l'origine vient de
  la requete (ou de `VITE_SITE_URL`), rien n'est code en dur. Le sitemap porte
  aussi les images de chaque projet (`image:image`, `imagesOf`) : Google Images
  ne voit pas ce qui est dessine en canvas.
- Titres hors mire : l'accueil se nomme « MIRE — Graphiste indépendant à
  Bordeaux » (`titreAccueil`), le contact « Contact — MIRE, graphiste
  indépendant à Bordeaux », la page de Rémi « À propos — MIRE, graphiste
  indépendant à Bordeaux ». Un projet porte un `nom` avec ses accents
  (« Champithèque », « La poésie des formes »), memes mots que son titre en
  capitales (`mireText(nom) === title`) : onglet, JSON-LD, ItemList et `h1`
  lu (prop `label` de `BlockType`) ; le titre dessine reste en capitales.
- Favicon : `favicon.svg` (rectangles pleins, `crispEdges`) et `favicon.ico`
  de secours (PNG 1 bit dans un conteneur ICO). Tout est produit par
  `bun run og`.

### Cartes de partage (`og:image`)

`bun run og` genere `public/og/<slug>.png` pour chaque projet et
`public/og/mire.png` pour MIRE (le nom en blocs sous une bande de calibration,
le M en 5 x 5 comme les icones — en 3 x 5 il se lit H —, le role en fonte 3x5
dessous) : des **PNG a 1 bit par pixel**, 1200 x 630,
moins de 1 Ko chacun. Aucun navigateur : le JPEG est decode en pur JS, reduit
par moyenne de bloc avec le meme recadrage `cover` que le site (`coverCrop`)
— sur `carte` si le projet en declare une, sinon sur l'image principale —,
seuille par `bitsFromRGBA` avec un seuil d'Otsu borne a 0,30–0,60
(`otsuThreshold`, pour qu'une photo sombre ne devienne pas un aplat), puis
ecrit bloc par bloc. Composition : planche 34 x 42 cellules de 15 px a gauche
(la densite du site en bureau), fiche a droite en fonte 3x5 (`MIRE`, numero,
annee, titre, puis le client une cellule sous le titre, nature en pied). Pas de rouge : un PNG 1 bit n'a que deux valeurs, et la
carte s'affiche a cote d'autres interfaces.

Les routes declarent `og:image`, `og:image:width/height/type/alt` et
`twitter:image` avec une URL absolue : `VITE_SITE_URL` si elle est definie,
sinon l'origine de la requete (`siteOrigin`, `src/lib/site.ts`). Relancer
`bun run og` a chaque ajout ou changement d'image de projet ou d'identite, et commiter les
PNG : ils sont servis tels quels depuis `public/`.

### Modes de lecture d'un média (`ReadMode` = `BitMode` + `net`)

`BitMode` : les trois lectures en blocs, les seules qu'une planche peut avoir
par défaut. `net` s'y ajoute à la demande du visiteur.

| Mode   | Rendu                              | Usage                                                 |
| ------ | ---------------------------------- | ----------------------------------------------------- |
| `bin`  | seuil dur 1-bit                    | identité du site, planches de détail                  |
| `gris` | N paliers quantifiés (défaut 5)    | **photos perso** : contraste doux, intégration propre |
| `brut` | mosaïque couleur, 1 bloc = 1 pixel | matière assumée, vidéo                                |
| `net`  | l'image d'origine, nette, entière  | planches de projet, au choix du visiteur (voir §4)    |

Loupe : au survol (souris, stylet) ou a l'appui long (tactile : 220 ms sans
bouger de plus de 6 px, puis le carre suit le doigt et se pose au-dessus de
lui, la page ne defile plus tant qu'il est tenu), un **carre** de cellules
(distance de Tchebychev, jamais un disque : aucune courbe) passe en `brut`,
avec un anneau d'une cellule en `gris`. En blocs, c'est le seul moyen de voir
la matiere reelle de pres ; l'oeuvre entiere et nette, c'est la lecture NET.
La loupe est dessinee des que `progress > 0`, en un seul rendu par image.
NET n'a pas de loupe : la souris n'y change rien et l'appui long y laisse
defiler la page.

---

## 4. Ajouter du contenu

### Un projet

1. Poser l'image dans `src/assets/` (JPG, ≥ 1600 px de large, contraste franc),
   puis lancer `bun run petit` : sa petite version (640 px de côté long,
   `src/assets/petit/`, même nom) sert aux lectures en blocs. Si l'original
   est plus grand, en poser une version de 2 600 à 3 200 px dans
   `src/assets/net/` (même nom) : NET la prend sur grand écran. Le nom du
   fichier relie les trois tailles (`src/lib/sources.ts`).
2. Ajouter l'entrée dans `src/lib/projects.ts` (`num` incrémenté, `slug` en
   kebab-case, textes en capitales sans accents pour les métadonnées).
   Deux champs **hors mire** sont obligatoires, en français accentué :
   `resume` (description de la page et des cartes de partage) et `alt`
   (une phrase qui décrit réellement l'image, jamais le titre du projet).
   Aucune coordonnée ni le nom légal dans ces textes : ils vivent dans
   `identite.ts` (le test `identite` le vérifie).
3. Facultatifs, chacun avec son `alt` :
   - `lecture` : réglage de la planche 01 (`mode`, `threshold`, `gamma`,
     `ratio`). Régler la lecture sur le rendu réel : un logotype rouge et son
     ombre noire font un aplat en BIN, des pictogrammes fins sur fond crème
     disparaissent au seuil 0,50 (le seuil est borné à 0,20–0,70).
   - `serie` : les planches 02, 03… dans l'ordre, chacune avec `label`
     (capitales sans accents) et sa lecture ; absente, la page relit l'image
     principale en seuil et en mosaïque.
   - `video` : même forme, mp4 ou webm muet, lu dans la mire (section SIGNAL).
   - `credits` : lignes visibles (sources, cadre, projet de groupe), capitales
     sans accents. Un projet de groupe ne montre que la part de Rémi.
   - `carte` : une image qui tient un cadrage serre, quand l'image principale
     est trop large (un logotype en bandeau ne laisse qu'une lettre au
     recadrage portrait). Elle sert la carte de partage, son `og:image:alt`
     et le banc d'essai.
4. Rien d'autre : l'index (avec le nombre de planches), le survol en
   négatif, la page projet, le bloc « SUITE », les données structurées et le
   banc d'essai se génèrent depuis ce fichier. Le banc lit trois planches de
   projets différents quand il y en a assez (la tête de chaque projet
   d'abord), en BIN, GRIS et BRUT, chacune étiquetée `LECTURE <MODE> —
<TITRE>` et suivie de `VOIR <TITRE>`. Puis `bun run og`.
5. N'écrire que des faits prouvés par les fichiers de Rémi (titre de ses
   planches, compte rendu, métadonnées) ; jamais une image générée par IA,
   une référence trouvée ou le travail d'un camarade présenté comme le sien.
6. Les photos de test (`tests/photos/`) ne sont pas des projets : elles
   restent hors de `src/assets/` et ne partent pas dans le build.

### L'identité (coordonnées, rôle, domaines, mentions)

1. Modifier `src/lib/identite.ts`, et lui seul : aucune coordonnée n'est écrite
   ailleurs. Titres d'onglet, descriptions, fiche de contact, mentions
   légales, colophon, bandeau, données structurées et horloge en découlent.
2. `bun run og` : refait la carte de partage `mire.png` et le manifeste.
3. `bun run test` (ou `MIRE_SUITES=identite bun run test`) : la suite
   `identite` relit la source et vérifie que tout le site dit la même chose ;
   elle échoue si une coordonnée est recopiée en dur hors de la source.

`postalCode`, `siret` et `hebergeur` sont facultatifs : absents, leur ligne
disparaît. Ne jamais remplir une valeur qu'on n'a pas.

### Le texte À propos

1. Modifier `src/lib/propos.ts`, et lui seul : `intro`, `paragraphes`,
   `releve`, `accroche` (2 ou 3 lignes de 12 caractères au plus : elles
   tiennent en display à 360 px), `description` (155 caractères au plus).
   Français accentué, hors mire : la page le passe par `mireText()`.
2. Uniquement les mots de Rémi, développés (son origine, son bac, sa
   formation, sa passion, le bitmap, la signature MIRE et son anecdote :
   MI-RÉ, c'est RÉ-MI à l'envers), et des faits du site vérifiables dans le
   code : la mire de calibration (noir pur, blanc pur, une seule ligne rouge,
   §1), la lecture en blocs et le bouton NET (§2). Aucun établissement,
   aucune année d'études, aucun logiciel, aucun client, aucune ambition
   absente de son texte. Sobriété : l'intro tient en deux phrases, le
   parcours (origine, bac, formation) est dit une seule fois, dans le
   relevé, et la signature tient en un paragraphe. Les sigles et noms
   composés (`DN MADE`, `TARN-ET-GARONNE`) ne se coupent pas en fin de ligne.
3. Le nom légal s'écrit `{NOM}` : il vient de `identite.ts`. Aucun accord ne
   se rapporte à Rémi (son texte disait « née », « étudiant », « déplacé ») :
   « originaire de », « en études », « j'ai quitté » plutôt que « né »,
   « étudiant », « je suis parti ». La suite `propos` le vérifie.

### Une photo ou une vidéo personnelle

- **Toujours** via `<HybridMedia />`. Jamais de `<img>` ni de `<video>` brut.
- Lecture NET (`net` sur `HybridMedia`, demande de Rémi : « en pixel on ne
  comprend pas trop ») : un bouton `NET` apres BIN / GRIS / BRUT, sur les
  planches de projet seulement (planche 01, serie, video, banc d'essai), et
  dans leur plein cadre ; jamais sur les instruments de l'atelier ni sur les
  vignettes de l'index. `paintNet` (`bitmap.ts`) dessine la source elle-meme
  dans le canvas, a la resolution de l'ecran (jusqu'a 3x, contre 2x pour les
  blocs : sinon un telephone l'agrandirait), entiere (contenue et centree :
  rien de l'oeuvre n'est coupe ; marges transparentes, qui prennent le papier
  de la section, le noir du masque en plein cadre ou le papier inverse sous
  le negatif), et la pose cellule par cellule dans l'ordre de chute : la
  dissolution reste le seul mouvement. En NET, le pincement agrandit l'image
  (`touch-action: manipulation`) ; en blocs, `pan-y` garde l'appui long a la
  loupe. Sous 640 px, dans la page, le reglage (SEUIL / PALIERS) passe sous
  les modes : il disparait en BRUT et en NET sans deplacer un bouton, et le
  doigt qui vient de toucher NET ne tombe jamais sur PLEIN (le cartouche du
  plein cadre, cale en bas, garde l'ordre d'origine). `draw()` dessine a la
  resolution du bitmap fixee par `build()`, et une planche se refait quand la
  resolution change a taille egale (fenetre glissee vers un autre ecran,
  `matchMedia` sur `resolution`) : l'image ne se decale jamais. Ni seuil ni paliers (les raccourcis
  `-` `+` `A` n'y font rien), `ENCRE` mesure la matiere comme en BRUT. Une
  planche ne s'ouvre jamais en NET : `Lecture.mode` est un `BitMode` (les
  trois lectures en blocs), seul le visiteur passe en NET, et le choix n'est
  pas retenu. Version plus grande : une image de `src/assets/net/` du meme
  nom que la source de la planche (`netOf`, `projects.ts` ; de 1 800 a
  3 200 px, tirees des originaux de Remi, meme cadrage) n'est chargee qu'au
  passage en NET, et seulement si l'ecran agrandirait la source de la page
  (bureau 2x, plein cadre) ; elle est decodee a la taille dessinee
  (`createImageBitmap` avec `resizeWidth`), jamais en entier. Un telephone
  garde la source de la page. Sous le negatif, la planche NET est inversee une seconde fois
  (`styles.css`) : ses couleurs restent les siennes ; a l'impression, aucune
  inversion. Test : suite `net`.
- `alt` décrit l'image pour les lecteurs d'écran (français accentué) ;
  `label` est l'étiquette visible sous la planche (capitales sans accents).
  Ne jamais mettre l'un à la place de l'autre.
- Sous chaque planche, `ENCRE nn%` est mesuré sur la trame réelle
  (`inkRatio`, `bitmap.ts`) dans le mode courant : part des cellules encrées
  en BIN, noirceur moyenne des paliers en GRIS, de la matière en BRUT. C'est
  une mesure, pas une décoration : elle change avec le mode et avec la vidéo.
- Chaque planche se regle sous son cartouche : `SEUIL` (mode BIN, crans de
  0,05 entre 0,20 et 0,70, `AUTO` = seuil d'Otsu borne) ou `PALIERS` (mode
  GRIS, entiers de 2 a 8) avec `-` / `+`. Les raccourcis `-`, `+` (ou `=`) et
  `A` agissent sur la planche survolee ou focalisee. Un reglage redessine la
  trame en place : les blocs poses ne retombent jamais, `ENCRE` est remesure.
  Le seuil et les paliers vivent dans un ref lu par `draw()`, hors des
  dependances de l'effet.
- `onSample` recoit la trame echantillonnee (`Sampled`) a chaque composition
  et, pour une video, au plus toutes les 600 ms ; `histogram()` (`bitmap.ts`)
  en tire 20 tranches de luminance normalisees pour un instrument externe.
- Le format de la planche en cellules (`70 X 37`) est affiche apres `ENCRE`,
  en fonte bitmap : c'est une mesure, elle change avec la largeur disponible
  et en plein cadre. Un changement de mode redessine la trame en place, comme
  un reglage : les blocs poses ne retombent jamais.
- Une source **vivante** passe par la prop `stream` (un `MediaStream`) au lieu
  de `src` : `HybridMedia` pose `srcObject`, attend `loadedmetadata` et
  echantillonne chaque image. Il ne possede jamais le flux : il ne coupe aucune
  piste, c'est l'appelant qui ouvre et qui ferme. Le cartouche lit `DIRECT`, et
  `FIGER` / `REPRENDRE` remplace `PAUSE` / `LECTURE`. Sous
  `prefers-reduced-motion`, la planche se fige des la premiere trame obtenue.
- Le seuil peut etre pilote de l'exterieur : la prop `threshold` est
  resynchronisee dans le ref de reglage a chaque changement. L'instrument 04
  de l'atelier (`InstrumentSeuil`) relie ainsi une planche en BIN
  (`controls={false}`, `onSample`) a un histogramme de luminance en 20
  colonnes x 8 rangs de blocs : les colonnes a gauche de la coupure sont
  pleines (encre), celles a droite sont des cadres vides (papier) — la
  coupure se lit par plein / cadre, jamais par un repere colore. Elle se
  deplace au clic ou au glisser, aux fleches quand l'histogramme est focalise
  (`role="slider"`, `aria-valuetext` avec seuil et encrage), avec `-` / `+`,
  ou par AUTO (seuil d'Otsu borne ; l'etiquette lit OTSU tant que la valeur
  n'est pas reprise a la main).
- Photo douce / portrait / paysage → `mode="gris"`, `gamma` 0.7–0.85.
- Image très graphique → `mode="bin"`, `threshold` 0.40–0.48.
- Vidéo `.mp4` / `.webm` → détection automatique, lecture en boucle muette
  dans la grille ; préférer `mode="gris"` ou `brut`.
- Régler `ratio` sur un multiple du pas de grille visuel, pas au pixel près.

---

## 5. À NE PAS FAIRE

- Aucun grain, texture, bruit décoratif, artefact de scan, effet grunge.
- Aucun dégradé, aucune ombre, aucun flou, aucun `border-radius`.
- Aucune deuxième couleur, aucune seconde ligne rouge à l'écran.
- Aucun dithering fin en points : **du bloc**, toujours.
- Aucune diagonale, aucune courbe, aucun anti-aliasing sur les formes.
- Aucun filtre CSS/SVG pour simuler le 1-bit (le canvas fait le travail).
- Aucune transition `fade` / `ease` décorative : la dissolution ou rien.
- Aucun composant shadcn stylé "produit SaaS" (cartes molles, badges, tabs).
- Pas de `<img>` brute pour un média de projet.
- Pas de couleur en dur hors du canvas : passer par les tokens.

---

## 6. Responsive

- Pas de grille : 16 px < 768 px, 20 px au-dela. Les blocs restent gros : on ne
  reduit jamais la cellule pour faire tenir plus de contenu, on reduit le
  nombre de colonnes.
- Tout canvas se dimensionne en `floor(largeurDisponible / cell)` colonnes, en
  retirant les bordures (`- 6` pour un cadre `border-[3px]`). Jamais de
  `scrollWidth` superieur a `innerWidth` : verifie en 393 / 820 / 1440 px.
- Lignes mixtes (texte + widget) : `grid-cols-[minmax(0,1fr)_auto]` en mobile,
  `flex` a partir de `sm:`, `min-w-0` sur les conteneurs de texte,
  `shrink-0` sur les blocs de taille fixe.
- Index des projets : annee et nature sont empilees sous le titre en mobile,
  la vignette en bande dessous ;
  a partir de `md:`, grille `[4ch titre 6ch 22ch]`, titre 5,5vw ; a partir de
  `lg:`, colonne `NN PLANCHES` en plus (planche 01 + serie + video).
- `GridCursor` et `cursor: none` sont desactives sur `pointer: coarse`.
- `HybridMedia` : barre de controle repliable, boutons alignes a droite en
  pleine largeur sous 640 px.

## 7. Etat d'avancement

Fait :

- [x] Noyau 1-bit (`mire.ts`) : seuillage, chute de blocs, texte en blocs.
- [x] Noyau hybride (`bitmap.ts`) : modes BIN / GRIS / BRUT, loupe, video.
- [x] Lecture NET sur les planches de projet (choix de Remi) : l'image
      d'origine nette et en couleurs, a la demande, plein cadre compris ;
      bloc TOUT EN NET pour tout le projet d'un geste.
- [x] Chrome global : boot, curseur bloc, inversion `N`, ligne rouge.
- [x] Accueil : entree, index, manifeste, colophon (refonte sobre : le banc
      d'essai, le procede et le bandeau sont retires).
- [x] Refonte sobre (voir §1, Sobriété) : cartouche sobre sous les planches
      de projet, SUITE reduite a PRECEDENT / SUIVANT, colophon sur une ligne,
      plus de fond en negatif derriere les listes, plus de bandeau, textes
      des pages ramenes a l'essentiel, copie a 14 / 15 px.
- [x] Pages projet avec planches hybrides et bloc « SUITE ».
- [x] `/atelier` : automate 23/3, planche de bruit, horloge en blocs,
      histogramme et seuil (instrument 04), miroir (instrument 05).
- [x] `/contact` : fiche de calibration + `head()` dedie.
- [x] `/a-propos` : le texte de Remi (origine, bac STD2A, DN MADe a
      Bordeaux, l'image et le bitmap), releve, parcours, accroche ; dans la
      barre haute, la console (six onglets), le colophon et le plan du site ;
      suite de tests `propos`.
- [x] Identite reelle : Remi Marty, graphiste independant a Bordeaux, qui
      signe MIRE. Source unique `identite.ts` ; coordonnees, role, domaines
      (identite visuelle, edition), delai de reponse et mentions en
      decoulent ; carte de partage et manifeste regeneres ; suite de tests
      `identite`.
- [x] Mentions legales sur `/contact#mentions`, liees depuis le colophon :
      editeur, adresse, contact, directeur de la publication.
- [x] 404 et page d'erreur redessinees en mire (aucun style shadcn residuel).
- [x] Passe responsive 393 / 820 / 1440 px, aucun debordement horizontal.
- [x] Transition de page en trois temps (`RouteWipe`, 1500 ms, masque plein
      ecran, desactivee sous `prefers-reduced-motion`).
- [x] Feuille `@media print` : noir seul, aplats compris
      (`print-color-adjust: exact`) ; le negatif est une lecture d'ecran, la
      feuille sort en positif ; repere rouge, chrome, curseur bloc et masques
      plein ecran sont `mire-noprint`. Canvas ramenes a la page. Sur
      `beforeprint`, planches (`HybridMedia`) et titres en blocs
      (`BlockType`) se posent entiers d'un seul dessin ; sur `afterprint`,
      chacun retrouve son pilotage.
- [x] Focus visible : contour encre 3 px (jamais rouge), blocs `.u-bloc`
      inverses au survol / presse / courant / focus, tokens `--ink` /
      `--paper` + `.on-black`.
- [x] `prefers-reduced-motion` : la sequence de boot est sautee (comme la
      transition de page et le ticker).
- [x] Instruments de defilement redessines : reglette bureau (compteur
      bitmap, reperes de piste, tete de lecture) et console mobile (piste
      courante, compteur bitmap, jauge a 20 crans dont 1 sur 5 pleine hauteur).
      Les pistes sont declarees par `data-mire="NOM"` sur chaque `<section>`.
- [x] Echelle typographique revue pour la lisibilite (`.u-mono` / `.u-copy`).
- [x] Budget performance : `HybridMedia` met son canvas et sa video en pause
      des que la planche sort du viewport, et reprend a l'entree.
- [x] Accents : capitales sans accents dans la mire, francais accentue hors
      mire (metadonnees, `alt`, `sr-only`). Decision documentee en §2.
      Les paragraphes courants passent tous en `.u-copy`.
- [x] Accessibilite : `alt` reel sur chaque planche (champ `alt` du projet,
      distinct de l'etiquette visible), lien d'evitement « ALLER AU CONTENU »
      vers le titre de la page (`#titre`, prop `ancre` de `BlockType`), et
      apres un changement de page (pas un retour d'historique, pas une
      ancre) le focus va a ce titre, que le lecteur d'ecran lit ; une adresse
      sans page s'intitule « Page introuvable — MIRE » ; le bloc AUTO se
      nomme « Auto : seuil automatique (Otsu) » (le libelle visible dans le
      nom, WCAG 2.5.3) ; a 320 px, rien ne deborde (bandes en
      `contain: inline-size`),
      un `h1` et des `h2` par page, `aria-pressed` / `aria-current` sur les
      commandes, bouton lecture / pause sur les videos, bandeau lu une seule
      fois. `prefers-reduced-motion` couvre desormais aussi les planches,
      les bandes de calibration et le fond de l'index (pose immediate).
      Reglages du visiteur (`lib/reglages.ts`, memorises comme le
      negatif, poses avant la premiere peinture) : FIGER (gouttiere droite
      au-dessus d'AIDE, onglet de la console) arrete le bandeau, les bandes
      et les videos, et vaut « reduire les animations » pour tout le site
      (WCAG 2.2.2) ; RACCOURCIS, dans la fiche AIDE, coupe les touches a un
      caractere (N, chiffres, - + A F, ?) — fleches, Echap et Tab restent, et
      le bouton NEGATIF de la console marche toujours (WCAG 2.1.4).
- [x] `og:image` par projet : PNG 1 bit genere depuis la planche par
      `bun run og` (`scripts/og.ts`), fonte 3x5 etendue aux capitales,
      metadonnees `og:image` / `twitter:image` en URL absolue.
- [x] Fontes auto-hebergees et prechargees (plus aucune requete Google Fonts).
- [x] Visibilite : canonical, `og:url`, JSON-LD, manifest, icones et favicon
      1 bit generes, `sitemap.xml` et `robots.txt` en routes serveur.
- [x] Chrome commun (`TopBar`), gouttiere droite pour l'inverseur, curseur
      sans rouge ; page projet : SUITE en negatif au survol, PRECEDENT /
      SUIVANT, fleches du clavier.
- [x] Planches : taux d'encrage mesure (`ENCRE nn%`) et chute liee au
      defilement (`drive="scroll"`) sur le banc d'essai et les planches 02.
- [x] Fiche de commande (`help.tsx`, `KeyHelp`) : masque noir plein liste des
      raccourcis (N, ?, fleches, tab, loupe), ouverture par `?` ou par le
      bouton `AIDE [?]` en bas a droite (bureau), fermeture par `ESC`.
      Captive : `inert` sur la page, focus piege sur FERMER, `mire-modal`.
- [x] 404 et erreur en mires (`still`, `negative`, titre en blocs).
- [x] Titres en blocs : la ligne rouge lit les titres (`drive="scan"`), le
      curseur use les blocs (`erodible`), un seul rAF par titre.
- [x] Planches : seuil / paliers reglables sous chaque cartouche (- + AUTO,
      raccourcis - + A), loupe carree, loupe a l'appui long sur tactile, prop
      `onSample` et `histogram()`.
- [x] Compteurs bitmap : une fonte, deux corps, plus aucun gris (reglette et
      jauge en blocs pleins) ; compteur et titre de destination dessines dans
      le canvas de la transition (XOR par cellule).
- [x] Plein cadre (`PLEIN [F]`, `plein.tsx`), verrou de page partage
      (`modal.ts`), format de la planche en cellules dans le cartouche.
- [x] Tete de lecture clavier sur l'index (HAUT / BAS, HOME / END, ESC) et
      saut par chiffre 1 - N.
- [x] Instrument 05 — MIROIR : camera ou image locale du visiteur, en direct
      dans la grille, tout en local, avec enregistrement de la trame en PNG.
      Relu par quatre relecteurs adversariaux (vie privee, regles, code,
      accessibilite) ; 23 constats corriges, 85 tests de navigateur.
- [x] Reduction d'une photo deposee hors fil principal (worker +
      `OffscreenCanvas`, repli synchrone la ou ils manquent) : sur 48 Mpx, le
      plus long blocage tombe de ~200 ms a ~30 ms, pour une trame 1-bit
      identique au pixel.
- [x] Negatif : filtre sur `main` et le chrome fixe, plus sur `body` (les
      elements fixes defilaient avec la page) ; repere au-dessus de la
      reglette ; curseur efface sur la ligne rouge.
- [x] Revue adversariale (26 constats confirmes, corriges) : curseur
      redessine au defilement et masque pendant le balayage rouge de la
      transition ; horloge a deux corps seulement ; boot qui dessine ses
      blocs ; index sans piege de fleches ; verrou de page complet ; page
      de secours serveur en mire ; boucles rAF a l'ecran seulement (bandes,
      bruit, titres) ; canvas de travail partage pour l'echantillonnage ;
      region aria-live ecrite par le visiteur seulement ; figure nommee ;
      CSS sans le kit shadcn ni tw-animate-css (78 Ko -> 20 Ko) ;
      react-query retire.
- [x] Kit shadcn du gabarit supprime du depot : `src/components/ui/`
      (46 fichiers, 145 Ko de source), `src/lib/utils.ts` (`cn()`, devenu
      orphelin) et `components.json` retires, avec les 42 dependances qui
      n'existaient que pour lui (26 `@radix-ui/*`, `lucide-react`, `recharts`,
      `react-hook-form`, `zod`, `date-fns`, `cmdk`, `vaul`, `sonner`, `clsx`,
      `tailwind-merge`, etc.) : 50 dependances d'execution, il en reste 8. Le
      garde-fou `@source not "../src/components/ui"` de `styles.css` est tombe
      avec le dossier. JS client inchange a l'octet pres (419 153 o) : le kit
      n'etait deja plus compile. Lint a zero erreur et zero avertissement.
- [x] Jetons shadcn retires de `styles.css` avec le kit : les 33 mappages
      `--color-*` du `@theme inline`, les 32 valeurs `oklch` de `:root`, le
      bloc `.dark` entier et la variante `dark` sur mesure. Aucun `dark:` ni
      aucune de ces classes (`bg-card`, `text-muted-foreground`, `bg-chart-1`,
      `bg-sidebar`...) n'existait dans le site : le navigateur recevait 64
      valeurs `oklch` mortes, dont des teintes hors palette (`--chart-*`
      orange et jaune, `--sidebar-*` bleutes, `--destructive` rouge-orange)
      contraires a la section 2. Seule regle qui s'en servait : le
      `* { border-color }` de base, repointe sur `var(--ink)`. CSS client
      20 564 o -> 18 148 o ; rendu inchange (bordures, rayons et contours
      identiques sur 390 elements, 7 pages x 393/1440 px).
- [x] Negatif memorise : cle `mire-negative` en `localStorage`, posee par un
      script d'amorce dans le `<head>` avant la premiere peinture ; classe de
      racine, `aria-pressed`, libelle et drapeau toujours d'accord, y compris
      au retour arriere et au bfcache ; stockage indisponible tolere.
- [x] Bandes de calibration reactives au pointeur : voisinage carre de
      3 colonnes qui va chercher la rangee visee en plateau franc (aucune
      rampe), rangee memorisee par colonne, retour au repos en 620 ms,
      emprise conservee au redimensionnement, aucune image de rendu ajoutee ;
      inerte en `still`, sous `prefers-reduced-motion` et sur
      `pointer: coarse`.

### Le miroir (instrument 05)

Le site cesse de calibrer des images de demonstration : il calibre le visiteur.
Sa camera, ou une image qu'il depose, choisit ou colle, est echantillonnee en
direct dans la grille, avec le meme noyau que toute autre planche — les trois
lectures, le seuil et Otsu, la loupe, l'encrage, le plein cadre. Il peut
enregistrer la trame obtenue en PNG.

Regles propres a cet instrument, non negociables :

- **Rien ne sort de l'appareil.** Aucune requete, aucun stockage (ni
  `localStorage`, ni `sessionStorage`, ni `IndexedDB`), aucune copie qui
  survive a la fermeture. Le worker qui reduit une photo deposee n'echappe pas
  a la regle : il est cree pour une image, vide ses canvas, ferme la source et
  est supprime des qu'elle est reduite. Il voyage **dans** le lot de
  l'instrument (`?worker&inline`, URL de blob), jamais en fichier separe : un
  chunk telecharge au premier depot ferait figurer dans le journal du serveur
  l'heure exacte a laquelle un visiteur pose une photo. Poser une image ne
  declenche aucune requete reseau, pas meme vers ce site. La phrase ecrite au
  visiteur est un engagement :
  « RIEN N'EST ENVOYE. LA MIRE EST CALCULEE DANS VOTRE NAVIGATEUR, LA SOURCE NE
  QUITTE JAMAIS VOTRE APPAREIL. »
- **Aucun chemin ne laisse la camera allumee.** Les pistes sont arretees au
  demontage, au changement de route, quand la section sort de l'ecran, quand
  l'onglet est cache, sur `pagehide`, au retour de `bfcache`, a FERMER, au
  remplacement de source — et meme quand la demande d'acces est encore en vol :
  une autorisation qui arrive apres la sortie est coupee a l'arrivee. L'etat
  affiche correspond toujours a l'etat reel du flux.
- **Aucun etat affiche ne survit a ce qu'il decrit.** Les memes sorties
  perimaient la lecture d'un fichier en cours sans toucher a l'interface :
  « LECTURE DU FICHIER » restait ecrit sur une lecture que plus personne ne
  menait. Une lecture perimee rend maintenant la planche au repos, sauf quand un
  second depot a deja pris la main.
- **Aucun message brut du navigateur.** Un refus, une camera absente, occupee ou
  perdue s'ecrivent dans l'alphabet de la mire (`SIGNAL REFUSE`, `AUCUNE
CAMERA`, `CAMERA OCCUPEE`, `SIGNAL PERDU`), et le depot d'image reste
  toujours propose.
- **Le creux reserve la place exacte** de la planche a venir, cartouche compris :
  ouvrir ou fermer une source ne fait jamais sauter la page.
- **Le clavier ne perd jamais le fil** : aucune commande ne disparait sous le
  focus, il est explicitement rendu a la commande equivalente a chaque
  changement d'etat.
- Sur pointeur grossier, aucun geste impossible n'est propose (ni glisser-deposer
  ni raccourci) ; `CAMERA SUIVANTE` n'apparait que s'il y a vraiment plusieurs
  capteurs.

### Budget de rendu (regle)

- Aucune boucle `requestAnimationFrame` ne tourne hors ecran, sous un masque
  (`mire:modal`) ou dans un onglet cache : `IntersectionObserver` +
  `visibilitychange`, comme `HybridMedia`, `CalibrationBand`, `BlockType`.
- Ce qui ne change qu'avec le defilement se redessine au defilement
  (`NoiseField`, `drive="scroll"`), jamais a chaque image.
- Trois tailles par image (`sources.ts`) : la petite (640 px) pour les blocs
  — planches, vignettes, fonds —, la source de page (1 600 px) pour NET quand
  l'ecran la demande, la version `net/` (jusqu'a 3 200 px) au-dela de 1 680
  px dessines. Une page projet ne telecharge plus que des petites versions
  a l'arrivee.
- Images de projet : `chargerImage` (`bitmap.ts`) telecharge chaque fichier
  une fois (blob partage entre planche, vignette, fond, banc d'essai) et rend a
  chaque appelant son `ImageBitmap`, decode hors du fil principal, libere au
  demontage. Ordre (`enFile`) : les planches du premier ecran d'abord, les
  autres partent ensemble des qu'elles sont arrivees (ou apres 4 s) — toutes
  se chargent, l'impression et TOUT EN NET les veulent toutes. La planche 01
  d'une page projet est demandee des l'evaluation du JS (`__root.tsx`), avant
  l'hydratation.
- Aucun saut de mise en page a l'arrivee : le format d'une planche est pose
  en `aspect-ratio` des le rendu serveur, la hauteur d'une bande de
  calibration aussi, et le titre MIRE de l'accueil reserve sa forme
  (`reserve` de `BlockType`).
- Un canvas de travail hors DOM est reutilise (`sample()`, `captureInk()`),
  jamais alloue par image ; un masque invisible libere son bitmap (`RouteWipe`).
- Aucun traitement d'une source apportee par le visiteur ne tient le fil
  principal plus d'une image. La reduction d'une photo deposee dans le miroir
  part dans un worker avec `OffscreenCanvas`
  (`miroir-reduction.worker.ts`, importe en `?worker&inline` — voir la regle de
  vie privee) : la photo y est **transferee**, pas copiee, et le worker est cree
  pour elle puis supprime avec elle — jamais au chargement du module (le rendu
  serveur n'a pas de `Worker`), jamais garde entre deux images. Sur une photo de
  48 Mpx, le plus long blocage du fil principal passe de ~200 ms a ~30 ms, pour
  un rendu 1-bit identique au pixel.
- Un navigateur sans `Worker` ou sans `OffscreenCanvas` garde le chemin
  synchrone : le repli est plus lent, il n'est jamais absent. Les deux chemins
  appellent la **meme** fonction (`src/lib/reduction.ts`) : la trame 1-bit ne
  peut pas dependre de celui qu'on a pris. Deux copies du meme algorithme
  seraient une regle a tenir a la main, donc une regle perdue.
- **Le clic ne paie pas la transition.** Tout ce que le clic prepare — la carte
  d'encre de la page sortante (une valeur par cellule, 72 x 45 en 1440 px,
  25 x 54 en 393 px, une seule lecture de pixels), les ordres de chute, le
  titre d'arrivee compose en blocs et l'allocation du masque — est publie en
  User Timing sous un seul nom :
  `performance.getEntriesByName("mire:transition")`. La mesure couvre la
  preparation entiere, pas la seule carte d'encre : sur trente navigations
  enchainees (index, atelier, contact, projet), 3 a 8 ms en 1440 x 900 et
  2 a 6 ms en 393 x 852, la premiere navigation d'une session etant toujours
  la plus chere — la composition du titre y paie ses metriques de fonte, et un
  seul releve a touche 17 ms. Au-dela d'une image (16 ms), c'est un defaut :
  l'a-coup se verrait au clic, exactement la ou il se voit le plus.
- Une reaction au pointeur ne planifie jamais d'image a elle seule : l'ecouteur
  se contente de noter la cellule visee, la boucle deja en cours s'en sert a
  l'image suivante (`CalibrationBand`, `BlockType`). La ou il n'y a pas de
  boucle — bande `still`, mouvement reduit, `pointer: coarse` — aucun ecouteur
  n'est pose.

Reste a faire :

- [x] Projets de demonstration remplaces par les vrais : MOIRE (identite de
      la marque de vetements) et CARTE POSTALE (edition, DNMADE 2). Les
      anciennes photos servent encore de mire aux tests (`tests/photos/`).
- [x] Projets complets : MOIRE (8 planches), CARTE POSTALE ONIRIQUE (titre,
      sujet et conclusion repris des planches de Remi, credit archives Sud
      Ouest), CHAMPITHEQUE (livret en 7 volets) et GNAF (projet de groupe :
      seuls le logo et les recherches de lettrage, la part de Remi).
- [x] Visibilite des projets : MIRE garde tout le premier ecran (choix de
      Remi), la ligne « N PROJETS » y mene a l'index, INDEX vers `/#index`,
      titres plus presents, nombre de planches, banc d'essai nomme, page
      projet avec planche 01 au premier ecran et serie de planches, titres en
      blocs sur plusieurs lignes, tete de lecture tactile, impression.
- [x] Videos des animations (choix de Remi) : DALTON (generique, 2026),
      MICROUNIVERS 3D (2025) et LA POESIE DES FORMES (cinq boucles, 2025)
      sont publies, compresses en H.264 720p / 1080 carre, sans son (le site
      les lit muets). Une image fixe tiree de chaque video sert de planche 01,
      de vignette et de carte. Pictogramme n'a pas ete retenu ; Time To Travel
      n'est pas publie (illustrations communes de la classe).
- [ ] Credits nominatifs des co-auteurs de GNAF, avec leur accord.
- [x] Hebergeur dans les mentions legales : Cloudflare, Inc.
      (`STUDIO.hebergeur`), le site etant servi par Cloudflare Workers sous
      le domaine de MIRE. Marche a suivre : README, « Mise en ligne ».
- [x] Nom de domaine : `mirestudio.fr` (registrar OVHcloud, DNS chez
      Cloudflare), rattache au Worker comme domaine personnalise ;
      `VITE_SITE_URL=https://mirestudio.fr` dans les variables de build.
- [ ] SIRET des l'immatriculation (`STUDIO.siret`).
- [x] Badge « Edit with Lovable » : il n'est ni dans le code ni dans le build ;
      seul l'hebergement Lovable l'ajoute, sur `*.lovable.app`. Le site public
      est servi par Cloudflare, sans badge : on ne publie pas depuis Lovable.
- [ ] Video reelle sur au moins une page projet, testee en `gris` et `brut`.

## 8. Contrôles avant livraison

1. Une seule ligne rouge visible à l'écran, alignée sur le pas de grille.
2. Zoom 400 % : aucun bloc coupé, aucun demi-pixel.
3. Mobile 393 px : les blocs restent gros, la grille ne devient jamais fine.
4. Touche `N` (négatif) : tout s'inverse, le repère rouge reste rouge ; après
   rechargement le négatif est toujours là, sans éclat blanc, et le bouton
   affiche `POSITIF [N]`.
5. Console vide, build sans erreur, aucun `border-radius` dans le rendu.
6. 393 / 820 / 1440 px : `document.documentElement.scrollWidth === innerWidth`.

### La campagne

```
bun run test
```

Une seule commande, depuis un clone propre : elle fabrique les pieces lourdes
(bobine `y4m` de la camera factice, photo de 48 Mpx), construit la sortie
serveur, la sert, joue les suites de `tests/` dans un Chromium pilote, puis
arrete tout — meme en cas d'echec. Elle sort en 0 ou en 1.

Les suites couvrent la checklist ci-dessus sur 3 largeurs et 6 routes, puis
l'instrument 05 : cycle de vie de la camera, vie privee, clavier et focus,
creux et cartouche, etiquette, photo demesuree, non-regressions du reste du
site ; l'identite : source unique, fiche, mentions, colophon, donnees
structurees, heure de la ville ; et la page A propos : nom lu a la source,
aucun accord genre, chemins d'acces, titre de la transition, console a six
onglets de 320 a 767 px et en texte agrandi, barre haute sur une rangee de
768 a 1022 px.

Avec `run` : `bun test` appellerait le coureur de bun, qui ne monte ni les
pieces ni le serveur. Elle demande Node 22 ou plus a cote de bun, le lanceur
s'appuyant sur `node --test`. Le port est verifie libre avant le demarrage, et
un serveur qui tombe en cours de route coupe la campagne au lieu de la laisser
jouer contre un port muet.

Quatre variables d'environnement, toutes facultatives :

| variable        | defaut                      | effet                                      |
| --------------- | --------------------------- | ------------------------------------------ |
| `MIRE_PORT`     | `4288`                      | port du serveur monte pour la campagne     |
| `MIRE_BASE`     | —                           | joue contre un serveur deja debout         |
| `MIRE_SUITES`   | toutes                      | liste de suites, separees par des virgules |
| `MIRE_CHROMIUM` | `/opt/pw-browsers/chromium` | chemin du navigateur pilote                |

Les pieces fabriquees (`tests/.fixtures/`) et les captures d'ecran laissees
derriere (`tests/.captures/`) ne sont pas versionnees.
