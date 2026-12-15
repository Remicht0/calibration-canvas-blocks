/**
 * Cartes de partage (aperçu d'un lien) : public/og/mire.jpg pour l'accueil,
 * public/og/<slug>.jpg pour chaque fiche, en 1200 × 630.
 * Dessinées en HTML (Geist, les teintes des fiches), photographiées par Chromium.
 *
 *   bun run og            après un changement de fiche (titre, teinte, image)
 *   MIRE_CHROMIUM=/chemin bun run og
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { FICHES } from "../src/site/moteurs/fiches.js";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const SORTIE = path.join(RACINE, "public", "og");
const CHROMIUM = process.env["MIRE_CHROMIUM"] ?? "/opt/pw-browsers/chromium";

/** L'image de chaque carte : une planche de la fiche, déjà publiée. */
const IMAGE = {
  moire: "moire/epreuve.webp",
  "carte-postale": "carte-postale/scan-final.webp",
  champitheque: "champitheque/tour-plein.webp",
  gnaf: "gnaf/lettrage.webp",
  dalton: "dalton/titre.webp",
  "microunivers-3d": "microunivers-3d/lieu-ruine.webp",
  "poesie-des-formes": "poesie-des-formes/chrono.webp",
  "bordeaux-detours": "bordeaux-detours/logo.webp",
  "langue-des-oiseaux": "langue-des-oiseaux/plumes.webp",
  "court-metrage": "court-metrage/affiche-7.webp",
  amosia: "amosia/a.webp",
  "just-one-a-cigarette": "just-one-a-cigarette/01-ash-on-my-sleeve/finale.webp",
  "chimere-coulee": "chimere-coulee/04-fondu.png",
};
/** Le compteur ne compte que les projets de l'index : une page rattachée (sous) garde le numéro de son projet. */
const NB = FICHES.filter((f) => !f.sous).length;

const data = (f, type) => `data:${type};base64,${fs.readFileSync(f).toString("base64")}`;
const FONTES = path.join(RACINE, "src", "site", "fonts");
const css = `
@font-face { font-family: Geist; src: url(${data(path.join(FONTES, "geist.woff2"), "font/woff2")}); font-weight: 100 900; }
@font-face { font-family: GeistMono; src: url(${data(path.join(FONTES, "geist-mono.woff2"), "font/woff2")}); font-weight: 100 900; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 1200px; height: 630px; overflow: hidden; }
body { font-family: Geist, sans-serif; background: var(--bg); color: var(--fg); position: relative; -webkit-font-smoothing: antialiased; }
.m { position: absolute; top: 40px; left: 48px; right: 48px; display: flex; justify-content: space-between; font-family: GeistMono, monospace; font-size: 17px; letter-spacing: .02em; text-transform: uppercase; }
.t { position: absolute; left: 44px; bottom: 40px; font-weight: 500; font-size: 104px; line-height: .86; letter-spacing: -.05em; max-width: 620px; }
.i { position: absolute; right: 48px; top: 100px; bottom: 40px; width: 470px; display: flex; align-items: flex-end; justify-content: flex-end; }
.i img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
.h { position: absolute; left: 44px; right: 48px; top: 96px; display: flex; justify-content: space-between; font-weight: 500; font-size: 128px; line-height: .92; letter-spacing: -.045em; }
.h p:last-child { text-align: right; }
.f { position: absolute; left: 48px; right: 48px; bottom: 40px; display: flex; justify-content: space-between; font-size: 22px; }
`;
const page = (vars, body) =>
  `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${css} :root { ${vars} }</style></head><body>${body}</body></html>`;

const cartes = [
  {
    nom: "mire",
    html: page(
      "--bg: #f2f2f0; --fg: #121212;",
      `<div class="h"><p>Rémi<br>Marty</p><p>Graphiste<br>à Bordeaux</p></div>
       <div class="f"><span>Identité, édition, image animée, sérigraphie.</span><span>MIRE</span></div>`,
    ),
  },
  ...FICHES.map((f) => ({
    nom: f.slug,
    html: page(
      `--bg: ${f.tint[0]}; --fg: ${f.tint[1]};`,
      `<div class="m"><span>(${f.n}) / ${String(NB).padStart(2, "0")} · ${f.k}, ${f.y}</span><span>MIRE · Rémi Marty</span></div>
       <div class="i"><img src="${data(path.join(RACINE, "public", "img", "p", IMAGE[f.slug]), IMAGE[f.slug].endsWith(".png") ? "image/png" : "image/webp")}" alt=""></div>
       <h1 class="t">${f.tl}</h1>`,
    ),
  })),
];

fs.mkdirSync(SORTIE, { recursive: true });
const navigateur = await chromium.launch({ executablePath: CHROMIUM });
const p = await navigateur.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of cartes) {
  await p.setContent(c.html, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  const f = path.join(SORTIE, `${c.nom}.jpg`);
  await p.screenshot({ path: f, type: "jpeg", quality: 86 });
  console.log(`${c.nom}.jpg — ${(fs.statSync(f).size / 1024).toFixed(0)} Ko`);
}
await navigateur.close();
