import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import { LaboAccueil, NavAccueil, Pied } from "@/site/chrome";
import { FICHES } from "@/site/moteurs/fiches.js";
import { mailtoHref, PROPOS, siteOrigin, STUDIO, titreAccueil } from "@/lib/site";

// l'index : les projets, sans les pages qui leur sont rattachees
const PROJETS = FICHES.filter((f) => !f.sous);
// le compte des projets, écrit en toutes lettres dans la phrase du sol
const EN_LETTRES: Record<number, string> = {
  10: "Dix",
  11: "Onze",
  12: "Douze",
  13: "Treize",
  14: "Quatorze",
  15: "Quinze",
  16: "Seize",
};

export const Route = createFileRoute("/")({
  // origine absolue : la liste des projets en donnees structurees l'exige
  loader: () => ({ origin: siteOrigin() }),
  head: ({ loaderData }) => ({
    meta: [
      { title: titreAccueil },
      ...(loaderData
        ? [
            {
              "script:ld+json": {
                "@context": "https://schema.org",
                "@type": "ItemList",
                name: "Travaux choisis",
                numberOfItems: PROJETS.length,
                itemListElement: PROJETS.map((f, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  item: {
                    "@type": "CreativeWork",
                    name: f.t,
                    url: `${loaderData.origin}/projet/${f.slug}`,
                  },
                })),
              },
            },
          ]
        : []),
    ],
  }),
  component: Accueil,
});

/* L'accueil du labo : le balisage reste statique, les moteurs (src/site/moteurs)
   l'animent une fois la page hydratee. Ils ne se demontent pas : on quitte la page
   par un vrai chargement (liens <a>), jamais par le routeur. */
function Accueil() {
  useEffect(() => {
    // les moteurs ne tournent que dans le navigateur : le rendu serveur ne les embarque pas
    if (!import.meta.env.SSR) void import("@/site/accueil.js");
  }, []);

  const phrase = `${EN_LETTRES[PROJETS.length] ?? PROJETS.length} projets en identité, édition, typographie, image animée, sérigraphie et appli.`;
  return (
    <>
      <NavAccueil />
      <div className="stage-hero">
        <div className="hero">
          <h1 className="h-left">
            Rémi
            <br />
            Marty
          </h1>
          <p className="h-right">
            Graphiste
            <br />
            {`à ${STUDIO.city}`}
          </p>
          <div className="h-foot">
            <p className="h-p0 mono fade" aria-hidden="true" />
            <p className="h-p1 fade">Identité, édition, image animée, sérigraphie.</p>
            <p className="h-p2 fade">Je cherche un stage dans une marque indépendante.</p>
            <p className="h-p3 mono fade">Défiler ↓</p>
          </div>
        </div>
      </div>
      <section className="mur" id="murA" aria-label="Travaux">
        <div className="mur-stage">
          <div className="mur-txt">
            <h2 className="mur-h">
              Travaux
              <br />
              choisis
            </h2>
            <p className="mur-p">{phrase}</p>
            <p className="mur-k mono">Survole une image</p>
          </div>
        </div>
      </section>
      <section className="murb" id="murB" aria-label="Travaux" hidden>
        <div className="murb-head">
          <h2 className="mur-h">
            Travaux
            <br />
            choisis
          </h2>
          <p className="mur-p">{phrase}</p>
        </div>
        <div className="murb-grid" id="murbGrid" />
      </section>
      <section className="ls" id="ls" aria-label="Index des projets" />
      <Propos />
      <section className="rv" id="rv" aria-labelledby="rvT">
        <div className="rv-pin">
          <p className="rv-top mono">
            <span>Signature</span>
            <span className="rv-st" aria-hidden="true">
              MI·RE
            </span>
          </p>
          <h2 className="rv-logo" id="rvT">
            <span className="sr">MIRE, c’est RÉMI à l’envers</span>
          </h2>
          <div className="rv-foot">
            <p className="rv-p">Je signe MIRE : MI-RÉ, c’est RÉ-MI à l’envers.</p>
            <p className="rv-cta">
              <span className="rv-q">Un stage, un projet ?</span>
              <a className="rv-mail" href={mailtoHref}>
                {`${STUDIO.email} `}
                <span aria-hidden="true">→</span>
              </a>
            </p>
          </div>
        </div>
      </section>
      <Pied accueil />
      <div className="ld" id="ld" aria-hidden="true" />
      <LaboAccueil />
    </>
  );
}

/** Qui est derrière les travaux : une phrase, trois repères, le CV. */
function Propos() {
  if (!PROPOS.phrase) return null;
  const reperes = [
    ["Formation", PROPOS.formation],
    ["Cherche", PROPOS.cherche],
    ["Outils", PROPOS.outils],
  ].filter(([, v]) => v);
  return (
    <section className="ap" id="ap" aria-labelledby="apT">
      <h2 className="ap-k mono" id="apT">
        À propos
      </h2>
      <p className="ap-p">{PROPOS.phrase}</p>
      <dl className="ap-dl">
        {reperes.map(([k, v]) => (
          <div key={k}>
            <dt className="mono">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
        {PROPOS.cv && (
          <div>
            <dt className="mono">CV</dt>
            <dd>
              <a href={PROPOS.cv} download>
                {"Télécharger le PDF\u00a0↓"}
              </a>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
