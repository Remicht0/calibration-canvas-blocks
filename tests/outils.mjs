/**
 * Outillage commun des suites : ou se trouve le site, ou se trouve le
 * navigateur, et le petit journal d'assertions qui remplace un cadre de test.
 *
 * On reste sur `node:test` + `node:assert` : chaque fichier de suite est un
 * scenario long, sequentiel, qui pilote un navigateur — un cadre plus riche
 * n'apporterait ici qu'une dependance de plus.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const RACINE = fileURLToPath(new URL("..", import.meta.url));
/** Compteurs et pieces laisses par les suites. */
export const ATELIER = path.join(RACINE, "tests", ".fixtures");
/** Captures d'ecran laissees derriere pour inspection. */
export const CAPTURES = path.join(RACINE, "tests", ".captures");

export const PORT = Number(process.env["MIRE_PORT"] ?? 4288);
export const BASE = process.env["MIRE_BASE"] ?? `http://127.0.0.1:${PORT}`;
export const CHROMIUM = process.env["MIRE_CHROMIUM"] ?? "/opt/pw-browsers/chromium";

/** Les fiches reelles, lues dans la source : les suites n'ecrivent aucun nom de projet en dur. */
const SOURCE = fs.readFileSync(path.join(RACINE, "src", "site", "moteurs", "fiches.js"), "utf8");
export const SLUGS = [...SOURCE.matchAll(/slug: '([^']+)'/g)].map((m) => m[1]);
/** Les pages a part, ouvertes depuis un projet (« sous ») : hors de l'index et du compteur. */
export const SOUS = [...SOURCE.matchAll(/slug: '([^']+)', sous: '/g)].map((m) => m[1]);
/** Pour chacune, le projet qui l'ouvre. */
export const PARENT = Object.fromEntries(
  [...SOURCE.matchAll(/slug: '([^']+)', sous: '([^']+)'/g)].map((m) => [m[1], m[2]]),
);
/** Les liens d'une fiche vers une autre (« lien: { href: '/projet/…' } ») : [de, vers]. */
export const LIENS = (() => {
  const out = [];
  let de = null;
  for (const m of SOURCE.matchAll(/slug: '([^']+)'|lien: \{ href: '\/projet\/([^']+)'/g)) {
    if (m[1]) de = m[1];
    else out.push([de, m[2]]);
  }
  return out;
})();
/** Les projets de l'index. */
export const PROJETS = SLUGS.filter((s) => !SOUS.includes(s));

export const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

export function capture(nom) {
  fs.mkdirSync(CAPTURES, { recursive: true });
  return path.join(CAPTURES, nom);
}

/* ------------------------------------------------------------------ */
/* Journal d'assertions                                               */
/* ------------------------------------------------------------------ */

let total = 0;
let echecs = [];

/**
 * Note une verification sans interrompre le scenario : un echec en milieu de
 * parcours ne doit pas priver du reste des constats. `conclure()` tranche.
 */
export function verifie(nom, condition, info = "") {
  total += 1;
  const ligne = `${condition ? "OK   " : "ECHEC"} ${nom}${info ? " — " + info : ""}`;
  console.log("    " + ligne);
  if (!condition) echecs.push(ligne);
}

/** Fait echouer le test en cours si des verifications ont echoue depuis la derniere fois. */
export function conclure() {
  const pile = echecs;
  echecs = [];
  assert.equal(pile.length, 0, "\n" + pile.join("\n"));
}

const compteur = path.join(ATELIER, "compteurs");
process.on("exit", () => {
  if (total === 0) return;
  try {
    fs.mkdirSync(compteur, { recursive: true });
    const nom = path.basename(process.argv[1] ?? "suite").replace(/\.test\.mjs$/, "");
    fs.writeFileSync(path.join(compteur, nom + ".json"), JSON.stringify({ nom, total }));
  } catch {
    /* le compte est un agrement, jamais une raison d'echouer */
  }
});

/* ------------------------------------------------------------------ */
/* Aides de page                                                      */
/* ------------------------------------------------------------------ */

/** Ouvre une page en gardant trace des erreurs de script et des fichiers manquants. */
export async function nouvellePage(ctx) {
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const erreurs = [];
  const manquants = [];
  page.on("pageerror", (e) => erreurs.push("pageerror: " + e.message));
  page.on("console", (m) => {
    // un fichier manquant est compte a part, avec son adresse
    if (m.type() === "error" && !/Failed to load resource/.test(m.text())) erreurs.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() === 404 && r.request().resourceType() !== "document")
      manquants.push(new URL(r.url()).pathname);
  });
  page.erreurs = erreurs;
  page.manquants = manquants;
  return page;
}

/** Defile toute la page par pas, comme une personne : les moteurs suivent le defilement. */
export async function defiler(page, pas = 0.8) {
  const h = await page.evaluate(() => innerHeight);
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < total + h; y += Math.round(h * pas)) {
    await page.evaluate((v) => scrollTo(0, v), y);
    await page.waitForTimeout(45);
  }
  await page.waitForTimeout(500);
}

/** Ce qui depasse de la largeur de l'ecran (hors elements fixes ou rognes par un parent). */
export const debordements = (page) =>
  page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const out = [];
    const rogne = (el) => {
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const o = getComputedStyle(a);
        if (/(hidden|clip|auto|scroll)/.test(o.overflowX + o.overflow)) return true;
      }
      return false;
    };
    for (const el of document.querySelectorAll("body *")) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.position === "fixed") continue;
      if (el.closest('[aria-hidden="true"], .lab, .mm')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if ((r.right > vw + 1 || r.left < -1) && !rogne(el))
        out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]}`);
    }
    return {
      page: document.documentElement.scrollWidth - vw,
      elements: [...new Set(out)].slice(0, 8),
    };
  });
