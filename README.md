# MIRE

Portfolio de Rémi Marty, graphiste à Bordeaux, qui signe MIRE
(MI-RÉ, c'est RÉ-MI à l'envers).

En ligne : https://mirestudio.fr

Le site est la version en ligne du labo de la refonte (décembre 2026) :
une page d'accueil (le chargement en pile, la barre qui peint les travaux,
le sol de feuilles en 3D, l'index des projets, la signature qui se retourne)
et neuf fiches projets. Le pourquoi est dans `BRIEF-REFONTE.md`, les règles
de design dans `DESIGN.md`, le fonctionnement du code dans `src/site/README.md`.

## Travailler en local

Il faut [Bun](https://bun.sh) (ou Node.js 22 et npm).

```sh
bun install
bun run dev
```

| Commande | Ce qu'elle fait |
|---|---|
| `bun run dev` | le site en local, rechargé à chaque modification |
| `bun run build` | la version de production (`.output/`) |
| `bun run test` | construit, sert, puis joue les suites dans Chromium (`tests/`) |
| `bun run lint` | ESLint et Prettier (hors `src/site/moteurs`, le code du labo) |
| `bun run og` | refait les cartes de partage (`public/og/`) d'après les fiches |

## Mise en ligne (Cloudflare Workers)

Le build cible Cloudflare Workers par défaut (`bun run build` génère
`.output/` et `.wrangler/deploy/config.json`, qui pointe vers
`.output/server/wrangler.json`).

1. Créer un compte Cloudflare, puis **Workers & Pages → Créer → Importer un
   dépôt Git** et choisir ce dépôt, branche `main`.
2. Commande de build : `bun run build`. Commande de déploiement :
   `npx wrangler deploy`. Nom du Worker : `remicht0-calibration-canvas-blocks`
   (celui de la configuration générée).
3. Variable de build `VITE_SITE_URL` = `https://<le-domaine>` : les cartes de
   partage et les données structurées en tirent leurs URL absolues.
4. Ajouter le domaine au compte Cloudflare (registrar Cloudflare, ou serveurs
   DNS du registrar actuel pointés vers Cloudflare), puis dans le Worker :
   **Paramètres → Domaines et routes → Ajouter un domaine personnalisé**.

Chaque push sur `main` redéploie le site. L'hébergeur déclaré dans les
mentions légales vit dans `src/lib/identite.ts` (`STUDIO.hebergeur`).
