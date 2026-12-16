/**
 * La navigation : l'adresse reste propre, on passe d'une fiche a l'autre sans
 * recharger (le volet de teinte), le retour arriere suit, « ← Index » mene droit
 * a la liste, le menu du telephone s'ouvre, le mouvement reduit tient.
 */
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";
import {
  BASE,
  CHROMIUM,
  LIENS,
  PROJETS,
  SLUGS,
  conclure,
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

test("accueil : l'entree, puis une adresse sans reglages", async () => {
  const ctx = await navigateur.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await nouvellePage(ctx);
  await page.goto(BASE + "/");
  await page.waitForTimeout(5000);
  for (let i = 0; i < 28; i++) {
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(600);
  verifie("l'adresse reste « / »", new URL(page.url()).hash === "", page.url());
  verifie(
    "le cache est leve",
    !(await page.evaluate(() => document.documentElement.classList.contains("ld-pre"))),
  );
  verifie(
    "la page n'est plus verrouillee",
    !(await page.evaluate(() => document.body.classList.contains("locked"))),
  );
  verifie(
    "la barre d'essai est cachee",
    await page.evaluate(() => getComputedStyle(document.getElementById("lab")).display === "none"),
  );
  verifie("la liste est construite", (await page.locator("#ls li").count()) === PROJETS.length);
  verifie("aucune erreur", page.erreurs.length === 0, page.erreurs.join(" | "));
  await ctx.close();
  conclure();
});

test("d'une fiche a l'autre, sans rechargement ; le retour suit", async () => {
  const ctx = await navigateur.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await nouvellePage(ctx);
  await page.goto(`${BASE}/projet/${SLUGS[0]}`);
  await page.waitForTimeout(1500);
  await page.evaluate(() => (window.__meme = true));
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(600);
  await page.click("a.pj-next");
  await page.waitForTimeout(1800);
  const monte = await page.evaluate(() => document.getElementById("pj").dataset.slug);
  verifie("l'adresse change", page.url().endsWith(`/projet/${SLUGS[1]}`), page.url());
  verifie("la fiche suivante est montee", monte === SLUGS[1], monte);
  verifie("sans rechargement", await page.evaluate(() => window.__meme === true));
  verifie(
    "le titre suit",
    (await page.title()).startsWith((await page.textContent(".pj-t"))?.trim().slice(0, 4) ?? "?"),
    await page.title(),
  );
  verifie("en haut de la fiche", (await page.evaluate(() => scrollY)) === 0);
  await page.goBack();
  await page.waitForTimeout(1600);
  verifie(
    "retour : la fiche d'avant",
    (await page.evaluate(() => document.getElementById("pj").dataset.slug)) === SLUGS[0],
  );

  // « ← Index » : un vrai chargement, sans entree, droit a la liste
  await page.click(".pj-n a");
  await page.waitForTimeout(2500);
  const r = await page.evaluate(() => ({
    hash: location.hash,
    haut: Math.round(document.getElementById("ls").getBoundingClientRect().top),
    entree: document.getElementById("ld").innerHTML.length,
  }));
  verifie(
    "« ← Index » : la liste en haut de l'ecran",
    r.hash === "#ls" && Math.abs(r.haut) < 4 && r.entree === 0,
    JSON.stringify(r),
  );
  verifie("aucune erreur", page.erreurs.length === 0, page.erreurs.join(" | "));
  await ctx.close();
  conclure();
});

test("un lien de fiche a fiche : l'aller, aucun retour, la place dans l'index, les lettres", async () => {
  const ctx = await navigateur.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await nouvellePage(ctx);
  verifie("au moins un lien de fiche a fiche", LIENS.length >= 1, JSON.stringify(LIENS));
  for (const [parent, s] of LIENS) {
    verifie(
      `${parent} et ${s} : deux projets de l'index`,
      PROJETS.includes(parent) && PROJETS.includes(s),
    );
    // l'aller : le lien du projet vers la page a part (ancre #typos), sans rechargement
    await page.goto(`${BASE}/projet/${parent}`);
    await page.waitForTimeout(1200);
    verifie(
      `${parent} : son lien a l'ancre #typos`,
      (await page.$(`#pj #typos a[href='/projet/${s}'], #pj a#typos[href='/projet/${s}']`)) !==
        null,
    );
    // un seul lien vers la page en bas de fiche : le bandeau ou le projet suivant, jamais les deux
    const bas = await page.evaluate(
      (s) =>
        document.querySelectorAll(
          `#pj .pj-up a[href='/projet/${s}'], #pj a.pj-next[href='/projet/${s}']`,
        ).length,
      s,
    );
    verifie(`${parent} : un seul lien vers ${s} en bas`, bas === 1, String(bas));
    await page.evaluate(() => (window.__meme = true));
    await page.click(`#pj a[href="/projet/${s}"]`);
    await page.waitForTimeout(1800);
    verifie(
      `${parent} → ${s} : la page est montee`,
      (await page.evaluate(() => document.getElementById("pj").dataset.slug)) === s,
    );
    verifie(
      `${parent} → ${s} : sans rechargement`,
      await page.evaluate(() => window.__meme === true),
    );
    // un projet a part : la tete mene a l'index, et rien ne ramene a la serie
    const liens = await page.evaluate(
      (p) => ({
        index: !!document.querySelector('#pj .pj-n a[href="/#ls"]'),
        retour: [...document.querySelectorAll("#pj a[href]")]
          .filter((a) => !a.closest(".pj-next"))
          .some((a) => (a.getAttribute("href") ?? "").startsWith(`/projet/${p}`)),
      }),
      parent,
    );
    verifie(`${s} : « ← Index » en tete`, liens.index);
    // son numero dans l'index, comme tout projet
    const n = await page.evaluate(
      () => document.querySelector("#pj .pj-n span")?.textContent ?? "",
    );
    verifie(`${s} : son numero sur le compte de l'index`, n.endsWith(`/ ${PROJETS.length}`), n);
    verifie(`${s} : aucun retour vers ${parent}`, !liens.retour);
    await defiler(page);
    // plus aucune police maison a charger : le titre et les lettres sont en vectoriel
    const vect = await page.evaluate(() => {
      let faces = 0;
      document.fonts.forEach((f) => {
        if (/^"?(Chimere|Coulee)/.test(f.family)) faces++;
      });
      const titre = [...document.querySelectorAll("#pj .pj-t svg.tt path")].filter(
        (p) => (p.getAttribute("d") ?? "").length > 20,
      ).length;
      return { faces, titre };
    });
    verifie(`${s} : aucune police a charger`, vect.faces === 0, String(vect.faces));
    verifie(`${s} : le titre en vectoriel`, vect.titre >= 12, String(vect.titre));
    verifie(`${s} : aucune erreur`, page.erreurs.length === 0, page.erreurs.join(" | "));
  }
  await ctx.close();
  conclure();
});

test("telephone : le menu ; mouvement reduit : tout s'affiche", async () => {
  const tel = await navigateur.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await nouvellePage(tel);
  await page.goto(BASE + "/");
  await page.waitForTimeout(5500);
  await page.tap("#menuBtn");
  await page.waitForTimeout(900);
  verifie("le menu s'ouvre", (await page.getAttribute("#menuBtn", "aria-expanded")) === "true");
  verifie("aucune erreur au telephone", page.erreurs.length === 0, page.erreurs.join(" | "));
  await tel.close();

  const calme = await navigateur.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  for (const u of ["/", `/projet/${SLUGS[4]}`]) {
    const p = await nouvellePage(calme);
    await p.goto(BASE + u);
    await p.waitForTimeout(u === "/" ? 5000 : 1500);
    verifie(`mouvement reduit ${u} : aucune erreur`, p.erreurs.length === 0, p.erreurs.join(" | "));
    await p.close();
  }
  await calme.close();
  conclure();
});
