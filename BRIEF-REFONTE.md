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

Les barres d'outils sous les images, la console mobile, NÉGATIF / FIGER / AIDE, la loupe, les sections BANC D'ESSAI, PROCÉDÉ et MANIFESTE de l'accueil, les horloges et le bandeau défilant. L'atelier sort de la navigation (à garder en page cachée ou à supprimer : à décider).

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

## Tes références de juillet (retrouvées)

armory.in, dragonfly.xyz, sondaven.com, aikawakenichi.com, bymonolog.com, podium.global, nirnor.jp, digital-culture.valmax.dev.
Retenu à l'époque : la matière de fond vivante et une seule couleur forte (Armory, Dragonfly), le reveal d'image en volets (Son Daven). Rejeté : le grand serif éditorial (Kenichi Aikawa).
