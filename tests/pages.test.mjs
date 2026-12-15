/**
 * Les pages : ce que sert le serveur (codes, tetes, plan du site, redirections),
 * puis chaque page dans un navigateur, au telephone et sur grand ecran :
 * aucune erreur de script, aucun fichier manquant, rien qui deborde.
 */
import { after, before, test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import {
  BASE,
  CHROMIUM,
  RACINE,
  PROJETS,
  SLUGS,
  SOUS,
  capture,
  conclure,
  debordements,
  defiler,
  nouvellePage,
  verifie,
} from "./outils.mjs";

let navigateur;
before(async () => {
  navigateur = await chromium.launch({ executablePath: CHROMIUM });
});
after(async () => {
  await navigateur?.close();
});

const lire = async (u, init) => {
  const r = await fetch(BASE + u, { redirect: "manual", ...init });
  return { r, texte: r.status === 200 ? await r.text() : "" };
};

test("le serveur : codes, tetes, plan du site", async () => {
  verifie("treize projets dans la source", PROJETS.length === 13, PROJETS.join(", "));
  verifie("aucune page hors de l'index", SOUS.length === 0, SOUS.join(", "));
  // l'index ouvre ses fiches par sa propre table (liste.js) : elle doit suivre les fiches, dans l'ordre
  const liste = fs.readFileSync(path.join(RACINE, "src", "site", "moteurs", "liste.js"), "utf8");
  const table = [
    ...(liste.match(/const SLUG = \[([^\]]+)\]/)?.[1] ?? "").matchAll(/'([^']+)'/g),
  ].map((m) => m[1]);
  verifie("l'index ouvre chaque fiche", table.join() === PROJETS.join(), table.join(", "));

  const { r: accueil, texte } = await lire("/");
  verifie("accueil 200", accueil.status === 200);
  verifie(
    "accueil : le titre",
    /<title>MIRE — Rémi Marty, graphiste à Bordeaux<\/title>/.test(texte),
  );
  verifie("accueil : le cache avant peinture", texte.includes("ld-pre"));
  verifie("accueil : la carte de partage", texte.includes("/og/mire.jpg"));
  verifie("accueil : aucun reste de l'ancien site", !/calibration|Anton|JetBrains/i.test(texte));

  for (const s of SLUGS) {
    const { r, texte: t } = await lire(`/projet/${s}`);
    verifie(`/projet/${s} 200`, r.status === 200);
    verifie(`/projet/${s} : sa carte de partage`, t.includes(`/og/${s}.jpg`));
    verifie(
      `/projet/${s} : la carte existe`,
      fs.existsSync(path.join(RACINE, "public", "og", `${s}.jpg`)),
    );
    verifie(`/projet/${s} : sa feuille de style`, /projet-[\w-]+\.css/.test(t));
  }

  verifie("fiche inconnue 404", (await lire("/projet/inconnue")).r.status === 404);
  verifie("adresse inconnue 404", (await lire("/nulle-part")).r.status === 404);
  verifie("mentions legales 200", (await lire("/mentions-legales")).r.status === 200);

  // les adresses du premier site renvoient a l'accueil, pour les liens deja partages
  for (const [u, vers] of [
    ["/atelier", "/"],
    ["/a-propos", "/"],
    ["/contact", "/#rv"],
  ]) {
    const { r } = await lire(u);
    const loc = r.headers.get("location") ?? "";
    verifie(
      `${u} → ${vers} (301)`,
      r.status === 301 && new URL(loc, BASE).href === new URL(vers, BASE).href,
      `${r.status} ${loc}`,
    );
  }

  const { texte: plan } = await lire("/sitemap.xml");
  const adresses = [...plan.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  verifie(
    "plan du site : accueil, fiches, mentions",
    adresses.length === SLUGS.length + 2,
    adresses.join(" "),
  );
  verifie("plan du site : plus d'atelier", !adresses.includes("/atelier"));
  verifie("robots.txt", /Sitemap: .*\/sitemap\.xml/.test((await lire("/robots.txt")).texte));
  conclure();
});

test("les fichiers publics : rien d'ecarte", () => {
  const tous = [];
  const marcher = (d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true }))
      f.isDirectory()
        ? marcher(path.join(d, f.name))
        : tous.push(path.relative(RACINE, path.join(d, f.name)));
  };
  marcher(path.join(RACINE, "public"));
  // ecartes a la demande de Remi : previsus, logotypes typographiques, photo d'oiseau trouvee,
  // planches et essais jamais publies, couverture et affiche de teaser a la source non confirmee
  const ECARTES =
    /aug-p1|previz|logotype|archive-piscine|essai-trame|plongeur-detoure|lapin|signature|bordeaux-detours\/(cover|teaser-poster)|fournisseur|corbeau|moodboard/i;
  const fautifs = tous.filter((f) => ECARTES.test(f));
  verifie("aucun fichier ecarte dans public/", fautifs.length === 0, fautifs.join(", "));
  conclure();
});

const LARGEURS = [
  { nom: "telephone", viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true },
  { nom: "bureau", viewport: { width: 1440, height: 900 } },
];

for (const L of LARGEURS) {
  test(`chaque page au ${L.nom} : sans erreur, sans manque, sans debordement`, async () => {
    const { nom, ...options } = L;
    const ctx = await navigateur.newContext(options);
    for (const u of ["/", ...SLUGS.map((s) => `/projet/${s}`), "/mentions-legales"]) {
      const page = await nouvellePage(ctx);
      await page.goto(BASE + u);
      await page.waitForTimeout(u === "/" ? 3500 : 1200);
      await defiler(page);
      const d = await debordements(page);
      verifie(
        `${nom} ${u} : aucune erreur`,
        page.erreurs.length === 0,
        page.erreurs.slice(0, 3).join(" | "),
      );
      verifie(
        `${nom} ${u} : aucun fichier manquant`,
        page.manquants.length === 0,
        [...new Set(page.manquants)].slice(0, 4).join(" "),
      );
      verifie(
        `${nom} ${u} : rien ne deborde`,
        d.page <= 0 && d.elements.length === 0,
        `${d.page} ${d.elements.join(" ")}`,
      );
      if (u === "/" || u === "/projet/moire")
        await page.screenshot({
          path: capture(`${nom}${u.replace(/\//g, "-") || "-accueil"}.png`),
        });
      await page.close();
    }
    await ctx.close();
    conclure();
  });
}
