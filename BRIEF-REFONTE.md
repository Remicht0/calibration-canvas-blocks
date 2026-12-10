# MIRE — Brief de refonte

Décembre 2026. Document de travail : il prépare les maquettes, il ne remplace pas encore `DESIGN.md`.

## L'idée en une phrase

**Le bitmap devient un passage, plus un filtre : tout arrive en blocs et finit net.**
Une mire sert à régler une image. Le site garde donc les blocs, l'invasion d'entrée et la ligne rouge, mais chaque animation se termine sur le travail, net et en couleur.

## Pourquoi on refait (mesuré sur le site actuel)

- **Aucune image nette sans cliquer.** Il faut un défilement et deux clics pour voir une vraie pièce.
- **4,8 s avant que l'accueil soit posé** (jusqu'à 7 s sur un téléphone lent), et il ne montre toujours aucun travail.
- **57 boutons de réglage sur la page Moiré.** Sur mobile, la barre d'outils est aussi haute que l'image.
- **Texte tout en capitales mono de 12 px**, sans accents, avec un vocabulaire de machine (PLANCHE, SIGNAL, NET).
- **Positionnement contradictoire** : « graphiste indépendant depuis 2023 » avec horaires de bureau d'un côté, « encore en études » de l'autre.
- Le travail est coloré et déjà tramé (Moiré, Champithèque, Dalton) : le rendu en blocs noir et blanc le détruit.

## Pour qui

Recruteurs et studios (stage, alternance), jurys d'école, premiers clients. D'après les guides 2026, le premier passage dure une à quatre minutes, souvent sur téléphone, et le premier reproche est toujours le même : une interface qui se met entre le visiteur et le travail.

## Ce qu'on garde (la signature)

1. **L'invasion de blocs à l'entrée**, avec le grand compteur.
2. **L'effondrement de l'encre** entre deux pages.
3. **L'image qui se compose bloc par bloc** jusqu'au net.
4. **La ligne rouge**, tête de lecture, seul accent du site.
5. **Les titres en blocs** que le curseur use, et l'index typographique.

## Ce qui change (règles communes à toutes les directions)

| Aujourd'hui | Demain |
|---|---|
| Images en blocs, net sur demande | Images nettes et en couleur ; les blocs servent à l'arrivée, au survol et aux transitions |
| Entrée de 1,7 s, non passable, suivie d'une boucle du titre | Entrée d'environ 1,2 s, passable d'un geste, une fois par session, qui se retire en révélant une pièce |
| Un seul mouvement, sec, à vitesse constante | Mouvement fluide : défilement avec inertie, accélérations et ralentis, enchaînements continus |
| Transition de page de 1,5 s | 0,6 à 0,9 s ; le titre atterrit à sa place dans la page suivante |
| Tout en capitales mono sans accents | Texte courant en bas de casse accentué, 16 px minimum ; le mono reste pour les étiquettes |
| Premier écran : le nom MIRE et une phrase sur le dispositif | Qui tu es, ce que tu fais, ce que tu cherches, et une pièce visible |
| 7 projets à plat | 3 ou 4 projets vedettes, les autres en second rang |
| 35 à 66 mots par projet | Une vraie fiche : résultat, point de départ, parti pris, fabrication, crédits |

## Ce qu'on retire

Les barres d'outils sous les images, la console mobile, NÉGATIF / FIGER / AIDE, la loupe, les sections BANC D'ESSAI, PROCÉDÉ et MANIFESTE de l'accueil, les horloges et le bandeau défilant. L'atelier est supprimé (décidé en décembre 2026).

## Le mouvement

- **Fluide veut dire continu, pas décoratif** : chaque mouvement part d'un élément et arrive sur un autre.
- Départ franc, arrivée amortie, aucun rebond élastique. Durées de 0,5 à 0,9 s, décalages de 40 à 60 ms entre éléments.
- Défilement lissé (Lenis) et animations orchestrées (GSAP), les deux bibliothèques que tu avais demandées en juillet. Elles sont gratuites et légères.
- Rien n'attend une animation pour être lisible. Tout se coupe avec le réglage « réduire les animations » du système.

## Structure

- **Accueil** : entrée, présentation en une phrase, projets vedettes, autres projets, à propos court, contact.
- **Projet** : image héros nette, fiche (cadre, année, rôle, outils, durée), texte court, images d'étapes légendées, projet suivant.
- **À propos** : parcours, compétences, outils, ce que tu cherches, CV en PDF, liens.
- **Contact** : un courriel visible partout, accessible en un geste.

Ordre conseillé des projets : Moiré, Champithèque, Dalton, Carte postale onirique en vedette ; La poésie des formes en tuiles animées ; GNAF et Microunivers 3D en second rang.

## Les trois directions à maquetter

Trois pistes nettement différentes, avec le même contenu, pour que tu compares la direction artistique et rien d'autre.

**A — Nette.** La mire d'aujourd'hui, réglée. Blanc pur, noir pur, ligne rouge, titres en blocs. Seuls changent les images (nettes), le texte (lisible) et le mouvement (fluide). La plus fidèle à ce que tu as construit.

**B — Épreuve.** Le registre de l'imprimé. Papier chaud, encre noire, grandes images, beaucoup d'air, une typographie contemporaine. Le bitmap se fait discret : il vit dans les petites étiquettes en pixels et dans les arrivées d'images. La plus sobre, la plus rassurante pour un recruteur.

**C — Signal.** La nuit. Fond presque noir, texte os, rouge vif, une trame de points vivante en fond, des images qui émergent de la trame. Elle reprend ce que tu avais retenu d'Armory, de Dragonfly et de Son Daven, et laisse entrer ton univers (dark fantasy, zine, glitch) à petite dose. La plus proche d'un site primé.

## Ce que tu dois fournir

**Trois décisions**
1. Ton statut réel : en formation seulement, ou activité déclarée ?
2. Ce que tu cherches dans les douze mois : stage (quand, combien de semaines), alternance, commandes ?
3. Les coordonnées à rendre publiques : ton adresse postale et ton mobile sont aujourd'hui dans les données du site.

**Pour la présentation** : année et établissement du DN MADe, 5 à 8 compétences, tes outils, un CV en PDF, tes liens, un portrait.

**Pour chaque projet** : le sujet de départ, le cadre (école, perso, groupe), ton rôle, la durée, les outils, des croquis ou étapes, des photos de l'objet réel s'il existe.

**Fichiers à corriger avant de les montrer en grand**
- Champithèque : coquilles dans les planches (volet 4 avec quatre fois « TASSEAUX », volet 7).
- Moiré : logotypes bleu lisse et rouge gonflé flous à 100 % ; artefact sur le visuel du tampon.
- Dalton : vidéo en 720p très compressée, à réexporter en 1080p.
- GNAF : deux essais identiques sur la planche (9 distincts pour dix annoncés).

Les textes des maquettes sont des brouillons tirés du site actuel ; les trous sont marqués « à compléter ».

## Technique et garde-fous

- Le moteur bitmap existant (`mire.ts`, `bitmap.ts`, `glyphs.ts`, `ink.ts`) se garde tel quel. Il sait déjà composer une image nette bloc par bloc.
- La refonte se fait sur une branche : chaque push sur `main` redéploie le site en ligne. Aucune réécriture d'historique (Lovable).
- Une partie des tests automatiques grave les règles actuelles (images jamais nettes, tout en capitales) : ils seront réécrits avec les nouvelles règles, pas contournés.
- Le référencement, l'accessibilité et le poids léger du site (environ 630 Ko) doivent survivre.

## Ce que font les portfolios primés en 2026

Onze portfolios primés sur Awwwards en 2026 (Portfolio Honors et Site of the Day), plus leurs études de cas sur Codrops.

**Composition**
- Deux couleurs, presque toujours un quasi-noir et un quasi-blanc (#0a0a0a / #fafafa, #191919 / #efedea, #1A1C1C / #F9F4EB). La couleur vient des projets, pas du site.
- Une seule famille de caractères grotesque, parfois avec un mono pour les étiquettes.
- Peu de projets sur l'accueil (5 à 9), chacun avec un nom et une phrase.
- Souvent deux vues des mêmes projets (grille et liste, spirale et liste).
- Taille du texte indexée sur la largeur de la fenêtre : tout le site s'échelonne d'un bloc.

**Mouvement**
- L'entrée joue une fois par session, avec un compteur, et mène directement au travail.
- La transition de page la plus primée : l'image cliquée devient elle-même la transition. Elle s'agrandit jusqu'à devenir le héros de la page suivante. Pas d'écran de chargement visible.
- Le contenu de la page d'arrivée démarre avant la fin de la transition. C'est ce chevauchement qui donne l'impression de fluidité.
- Le texte arrive lettre par lettre dans un ordre légèrement aléatoire, ou se décode depuis des caractères au hasard (scramble), au lieu d'un fondu.
- Défilement lissé (Lenis) piloté par la même horloge que les animations (GSAP).

**Chiffres relevés**
- Micro-interactions : 0,15 à 0,3 s.
- Révélations de texte : 0,9 s, décalage total de 0,2 s.
- Transitions de page : 0,6 à 1,3 s.
- Courbes : `cubic-bezier(.23, 1, .32, 1)` pour les petites transitions ; `cubic-bezier(.46, 0, .09, .99)` pour les grands mouvements.
- Volets de transition en 5 barres : 0,6 s, courbe `power3.inOut`.

**Ce que juge le jury**
- Design 40 %, ergonomie 30 %, créativité 20 %, contenu 10 %.
- Sur ces onze sites, l'ergonomie est presque toujours la note la plus basse, et les animations la meilleure sous-note du prix développeur. Un site fluide et lisible se démarque donc par l'ergonomie.

**Le bitmap chez les primés**
- Le pixel est employé comme vocabulaire, pas comme décor rétro : transition de chargement en grille de pixels, traînée de pixels au curseur prélevée dans les images, texte tapé au curseur bloc, décodage de caractères (Jonas Reymondin).
- Trame de Bayer calée sur l'écran et non sur l'image, « comme un artefact d'impression » (Goodgrowth).
- Contre-exemple utile, Podium (une de tes références) : leur transition à fond pixelisé a été abandonnée, jugée « trop lourde » parce qu'elle détournait l'attention des projets. Ils ont gardé le pixel pour les micro-interactions (texte, survols). Le bitmap doit servir le travail, jamais le recouvrir.

## Tes références, revues

- **Son Daven** : chargement avec pourcentage et matière de bruit en fond. Sa transition de page est construite en **colonnes et cellules** : un cousin direct de ta chute de blocs.
- **Armory** : compteur de chargement, matière de bruit en fond, héros en canvas, phrases découpées lettre par lettre (« Threat detected. Signature verified. »).
- **Dragonfly** : sections numérotées (01 About, 02 Writing), navigation en ASCII. Le site est devenu dragonfly.com.
- **Podium** : voir plus haut, retenue extrême, l'image porte la transition.

Lecture : tes références ont toutes le même squelette. Un compteur à l'entrée, une matière discrète en fond, du texte qui s'écrit, et des transitions faites de cellules ou portées par l'image. C'est exactement ce que ton moteur bitmap sait déjà faire.

## Technique d'animation retenue

- **GSAP** (version 3.15) : entièrement gratuit depuis avril 2025, plugins compris (SplitText, Flip, ScrollTrigger, CustomEase), usage commercial autorisé.
- **Lenis** (version 1.3, licence MIT) pour le défilement lissé, branché sur l'horloge de GSAP.
- Le moteur canvas existant garde les blocs (entrée, transitions, arrivée des images). Pas de WebGL au départ : le canvas 2D suffit et reste léger.
- **Point à vérifier** : la version du routeur installée (TanStack Router 1.170.18) a un bug connu sur les View Transitions (ticket #7906, correctif non publié). Les transitions de page se feront donc avec GSAP, sans dépendre de cette fonction.

## Tes références de juillet (retrouvées)

armory.in, dragonfly.xyz, sondaven.com, aikawakenichi.com, bymonolog.com, podium.global, nirnor.jp, digital-culture.valmax.dev.
Retenu à l'époque : la matière de fond vivante et une seule couleur forte (Armory, Dragonfly), le reveal d'image en volets (Son Daven). Rejeté : le grand serif éditorial (Kenichi Aikawa).

## Décisions du labo (décembre 2026)

Le labo (maquette statique) vit dans l'artefact « MIRE — étape 5 ». Validé, dans l'ordre de la page :

1. **Loader** : la pile, avec compteur.
2. **Header** : cascade en crans, liens en crans, bouton en pavés pleins, logo qui change de forme au survol.
3. **Images 3D : le sol** (retenu). Les feuilles tombent, se tordent en l'air et se posent au sol en colonnes décalées, puis s'impriment en pavés. Le mur d'affiches est écarté.
4. **Liste : l'index défilant**, le rail est écarté. Un geste = un projet, flèche en pixels, images qui s'impriment en pavés et défilent seules, pause au survol, clic sur un segment, teinte pleine du projet, texte imprimé, son coupé par défaut. L'index donne la deuxième vue des projets (le mur montre les images, l'index montre les noms), il fait tenir les sept projets dans un seul écran et il garde la phrase lisible à côté de l'image.
5. **MIRE → RÉMI** : en bas de page, la signature se retourne. Le défilement déclenche l'animation, il ne la pilote pas : un seul geste fluide d'environ 1,2 s, et seul l'accent s'imprime en pixels. **Retenu : le mélange**, une version au hasard à chaque passage (Cascade, Dépli, Compteur, Volets, Migration, Barres, Boucle ; la Réimpression reste joignable par `#sg=6`), en écho au texte des pastilles. Sous le mot : « Je signe MIRE : MI-RÉ, c'est RÉ-MI à l'envers. », puis « Un stage, un projet ? » (gardé) et l'adresse.

Header, à valider : le vide du milieu sert de page. Sous la souris, les travaux s'impriment en pavés (24, 12 puis 6 px) et se défont de même ; un trait = un projet, et le nom du projet s'affiche en bas à gauche. Sans souris (téléphone, ou souris immobile), un curseur fantôme trace lentement. Rien si l'option « réduire les animations » est activée.

Écarté (hors DA) : sérigraphie, loupe ou compte-fils, feuille qui tombe, rail.

**Règle Moiré** : le vrai logo est le tampon bleu #0011FF. Jamais « moiré » en typographie : les logotypes typographiques (bleu lisse, bleu tramé, rouge gonflé, tramé) ne représentent pas la marque. Ils sont retirés du loader.

Les phrases des projets (une par projet, champ `d` de `src/site/moteurs/fiches.js`) sont **validées** telles quelles.

**Fiches projets** (neuf) : faites dans le labo. Les chapitres sont **en alterné** : un sur deux en miroir, le titre passe à droite (retenu contre « décalé » et « escalier », c'est celui qui tient le mieux sur tablette). Vérifiées de 320 à 2560 px ; au-delà de 1920 px, le texte grandit avec la page.

**Footer** : fait, en miroir du header.

**Atelier** : abandonné. Pas de page expérimentale ; la route `/atelier` partira au portage. Le picto de bus ne va nulle part sur le site.

**Portage** : fait, sur la branche `claude/epic-clarke-b8ab0o` (rien sur `main`). Le site en ligne est le labo : mêmes moteurs, mêmes styles, mêmes images (seulement les 302 fichiers affichés). L'ancien site (composants, styles, médias, tests) est retiré. `/atelier`, `/a-propos` et `/contact` renvoient à l'accueil (`/contact` sur la signature et l'adresse). Ajouts : une page Mentions légales (lien dans le pied), les cartes de partage aux teintes des fiches, le favicon d'après le M du logo. Le fonctionnement est dans `src/site/README.md`.

Tranché : le lien « Moiré » de la barre et du pied mène à la boutique (moire.supply, nouvel onglet, flèche ↗) ; la fiche du projet reste dans l'index.

Tranché : pas de page À propos, mais un bloc sur l'accueil, entre l'index et la signature (une phrase, formation, ce que Rémi cherche, outils, CV). Il reste caché tant que ses infos ne sont pas remplies dans `PROPOS` (`src/lib/identite.ts`).

**Mise en ligne** : « go » donné le 10 décembre 2026, branche fusionnée dans `main`. Cloudflare (Workers Builds) avait perdu l'accès au dépôt depuis octobre : l'app GitHub « Cloudflare Workers and Pages » a été rouverte au dépôt, puis ce commit a relancé le build.
