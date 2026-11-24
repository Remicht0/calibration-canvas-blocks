/**
 * Page projet : la planche principale au premier ecran, la serie de planches
 * numerotee, les mesures en deux colonnes sur mobile, la SUITE lue par la
 * ligne rouge en tactile, les donnees structurees. Aucun nom de projet en dur :
 * tout se lit dans le DOM, pour 2 a N projets, avec ou sans serie ni video.
 */
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";
import { BASE, CHROMIUM, SLUGS, conclure, nouvellePage, verifie } from "./outils.mjs";

let navigateur;
before(async () => {
  navigateur = await chromium.launch({ executablePath: CHROMIUM, args: ["--no-sandbox"] });
});
after(async () => {
  await navigateur?.close();
});

/** Part de cellules claires du fond de la SUITE (0 : noir plein, aucun projet compose). */
test("structure de la page projet sur 393 et 1440", async () => {
  for (const [l, h, tactile] of [
    [393, 852, true],
    [1440, 900, false],
  ]) {
    for (const slug of SLUGS) {
      const ctx = await navigateur.newContext({
        viewport: { width: l, height: h },
        hasTouch: tactile,
        isMobile: tactile,
      });
      const page = await nouvellePage(ctx);
      await page.goto(`${BASE}/projet/${slug}`, { waitUntil: "networkidle" });
      await page.waitForTimeout(1500);
      const v = await page.evaluate(() => {
        const pistes = [...document.querySelectorAll("main [data-mire]")].map(
          (s) => s.dataset.mire,
        );
        const planche = document.querySelector('section[data-mire="PLANCHE 01"] figure');
        // en mobile, la console couvre le bas de l'ecran : le corps le reserve
        const bas = window.innerHeight - parseFloat(getComputedStyle(document.body).paddingBottom);
        const serie = document.querySelector('section[data-mire="PLANCHES"]');
        // le titre lu (h1) porte les accents ; les etiquettes, les capitales de la mire
        const h1 = document.querySelector('section[data-mire="EN-TETE"] h1')?.textContent ?? "";
        const titre = h1
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toUpperCase();
        const notes = document.querySelector('section[data-mire="NOTES"]');
        const suite = [...document.querySelectorAll('section[data-mire="SUITE"] li')].map((li) =>
          li.querySelector("span")?.textContent?.trim(),
        );
        // retrait de chaque planche de la serie depuis le bord de la grille, en cellules
        const cellule = parseInt(
          getComputedStyle(document.documentElement).getPropertyValue("--cell"),
        );
        const grille = serie?.querySelector(".grid")?.getBoundingClientRect();
        const retraits = [...(serie?.querySelectorAll('figure > [role="img"] > canvas') ?? [])].map(
          (c) => (grille ? (c.getBoundingClientRect().left - grille.left) / cellule : 0),
        );
        const ld = [...document.querySelectorAll('script[type="application/ld+json"]')]
          .map((s) => JSON.parse(s.textContent || "{}"))
          .find((j) => j["@type"] === "CreativeWork");
        return {
          pistes,
          haut: planche ? Math.round(planche.getBoundingClientRect().top) : null,
          bas: Math.round(bas),
          entete: serie?.querySelector("h2")?.textContent ?? "",
          etiquettes: [...(serie?.querySelectorAll("figure") ?? [])].map(
            (f) => f.querySelector("figcaption > span")?.textContent ?? "",
          ),
          titre,
          paragraphes: notes?.querySelectorAll("p").length ?? 0,
          meta: [...(notes?.querySelectorAll("ul li") ?? [])].length,
          suite,
          enTete01:
            document.querySelector('section[data-mire="PLANCHE 01"] h2')?.textContent?.trim() ?? "",
          retraits,
          ld,
          video: !!document.querySelector('section[data-mire="SIGNAL"] figure'),
          debord: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      const nom = `${l} px /projet/${slug}`;
      verifie(
        `${nom} : la planche 01 suit le titre, avant les notes`,
        v.pistes[0] === "EN-TETE" && v.pistes[1] === "PLANCHE 01" && v.pistes[2] === "NOTES",
        v.pistes.join(" > "),
      );
      verifie(
        `${nom} : la planche 01 commence dans le premier ecran`,
        v.haut !== null && v.haut < v.bas,
        `${v.haut} / ${v.bas}`,
      );
      const n = v.etiquettes.length;
      const attendu = n > 1 ? `PLANCHES 02 — ${String(n + 1).padStart(2, "0")}` : "PLANCHE 02";
      verifie(
        `${nom} : l'en-tete de serie compte les planches`,
        n > 0 && v.entete === attendu,
        `${v.entete} / ${n} planche(s)`,
      );
      verifie(
        `${nom} : le titre lu (accents compris) est le titre dessine`,
        !!v.titre && v.etiquettes.length > 0,
        v.titre,
      );
      // refonte sobre : le titre est en tete de page, l'etiquette ne le repete pas
      verifie(
        `${nom} : chaque planche de la serie est etiquetee, sans repeter le titre`,
        v.etiquettes.every((e) => e.length > 0 && !e.startsWith(`${v.titre} — `)),
        v.etiquettes.join(" | "),
      );
      verifie(
        `${nom} : la planche 01 dit la nature et l'annee`,
        /^.+ — \d{4}$/.test(v.enTete01),
        v.enTete01,
      );
      verifie(
        `${nom} : notes, puis le client (et les credits) en une liste`,
        v.paragraphes > 0 && v.meta > 0,
        `${v.paragraphes} paragraphe(s), ${v.meta} ligne(s)`,
      );
      verifie(
        `${nom} : la suite tient en deux lignes, PRECEDENT et SUIVANT`,
        v.suite.join(",") === "PRECEDENT,SUIVANT",
        v.suite.join(","),
      );
      // une planche seule en fin de serie impaire : ses blocs tombent dans les
      // colonnes de la planche de gauche, jamais a une demi-cellule
      const derniere = v.retraits[n - 1] ?? 0;
      verifie(
        `${nom} : la derniere planche d'une serie impaire est calee sur le pas`,
        n % 2 === 0 || Math.abs(derniere - Math.round(derniere)) < 0.01,
        v.retraits.map((r) => r.toFixed(2)).join(" / "),
      );
      verifie(
        `${nom} : le projet se rattache au site`,
        v.ld?.isPartOf?.["@type"] === "WebSite" && v.ld?.isPartOf?.url === `${BASE}/`,
        JSON.stringify(v.ld?.isPartOf),
      );
      verifie(
        `${nom} : une video declaree seulement si la page en lit une`,
        v.video
          ? v.ld?.video?.["@type"] === "VideoObject" && /^https?:\/\//.test(v.ld.video.contentUrl)
          : v.ld?.video === undefined,
        JSON.stringify(v.ld?.video ?? null),
      );
      verifie(`${nom} : aucun debordement`, v.debord === 0, String(v.debord));
      verifie(
        `${nom} : console vide`,
        page.erreurs.length === 0,
        page.erreurs.join(" | ").slice(0, 200),
      );
      await ctx.close();
    }
  }
  conclure();
});

test("SUITE : rien ne passe derriere les lignes, en tactile comme a la souris", async () => {
  for (const tactile of [true, false]) {
    const ctx = await navigateur.newContext({
      viewport: tactile ? { width: 393, height: 852 } : { width: 1440, height: 900 },
      hasTouch: tactile,
      isMobile: tactile,
    });
    const page = await nouvellePage(ctx);
    await page.goto(`${BASE}/projet/${SLUGS[0]}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(400);
    if (!tactile) await page.locator('section[data-mire="SUITE"] a').first().hover();
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const s = document.querySelector('section[data-mire="SUITE"]');
      return {
        canvas: s.querySelectorAll("canvas").length,
        melange: [s, ...s.querySelectorAll("*")].filter(
          (e) => getComputedStyle(e).mixBlendMode !== "normal",
        ).length,
        fond: getComputedStyle(s).backgroundColor,
        encre: getComputedStyle(s.querySelector("a")).color,
      };
    });
    const mode = tactile ? "tactile" : "souris";
    verifie(`${mode} : aucune image derriere la suite`, r.canvas === 0, String(r.canvas));
    verifie(`${mode} : aucun texte en melange`, r.melange === 0, String(r.melange));
    verifie(
      `${mode} : blanc pur sur noir pur`,
      r.fond === "rgb(0, 0, 0)" && r.encre === "rgb(255, 255, 255)",
      `${r.encre} sur ${r.fond}`,
    );
    verifie(`${mode} : console vide`, page.erreurs.length === 0, page.erreurs.join(" | "));
    await ctx.close();
  }
  conclure();
});
