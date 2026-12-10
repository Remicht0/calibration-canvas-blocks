/* La barre du haut, le pied de page et la barre d'essai du labo, en JSX.
   Le balisage est celui du labo, au caractère près : les moteurs (src/site/moteurs)
   le cherchent par ses classes et ses id. Les liens entre pages sont des <a>
   ordinaires : chaque page recharge ses moteurs, qui ne savent pas se démonter. */
import { STUDIO, mailtoHref } from "@/lib/site";

const LOGO_D =
  "M403 3L3 3L3 497L97 497L97 89L203 89L203 497L297 497L297 89L403 89L403 497L497 497L497 3L403 3ZM897 3L1097 3L1097 89L897 89L897 411L1097 411L1097 497L603 497L603 411L803 411L803 89L603 89L603 3L897 3ZM1697 3L1203 3L1203 497L1297 497L1297 293L1503 293L1503 497L1697 497L1697 411L1597 411L1597 293L1697 293L1697 3ZM1603 207L1297 207L1297 89L1603 89L1603 207ZM2297 3L1803 3L1803 497L2297 497L2297 411L1897 411L1897 293L2297 293L2297 207L1897 207L1897 89L2297 89L2297 3Z";

/** « Moiré » dans la barre et le pied : la boutique, dans un nouvel onglet.
    La fiche du projet reste dans l'index. */
export const MOIRE_HREF = "https://moire.supply";

/* Un seul nœud texte (« Moiré ↗ », espace insécable) : hd.js et ft.js
   découpent le texte du lien lettre par lettre. hd.js garde l'aria-label. */
function LienMoire() {
  return (
    <a
      href={MOIRE_HREF}
      target="_blank"
      rel="noopener"
      aria-label="Moiré, la boutique (nouvel onglet)"
    >
      {"Moiré\u00a0↗"}
    </a>
  );
}

function Logo() {
  return (
    <svg className="logo-ligne" viewBox="3 3 2294 494" role="img" aria-label="MIRE">
      <path fill="currentColor" d={LOGO_D} />
    </svg>
  );
}

/** Accueil : la barre complète (menu, son) et le menu plein écran du téléphone. */
export function NavAccueil() {
  return (
    <>
      <header className="nav">
        <a className="brand" href="/" id="brand">
          <Logo />
        </a>
        <nav className="nav-links">
          <a href="#murA">Travaux</a>
          <LienMoire />
          <a href={mailtoHref}>Contact</a>
        </nav>
        <button
          className="nav-menu"
          id="menuBtn"
          type="button"
          aria-expanded="false"
          aria-controls="mm"
        >
          Menu
        </button>
        <button
          className="snd"
          id="snd"
          type="button"
          aria-pressed="false"
          aria-label="Activer le son"
        >
          <svg viewBox="0 0 7 6" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="0" y="0" width="1" height="6" />
            <rect x="2" y="0" width="1" height="6" />
            <rect x="4" y="0" width="1" height="6" />
            <rect x="6" y="0" width="1" height="6" />
          </svg>
        </button>
        <a className="pill" href={mailtoHref}>
          Écrire <span>→</span>
        </a>
      </header>
      <div className="mm" id="mm" aria-hidden="true">
        <nav className="mm-links">
          <a href="#murA">Travaux</a>
          <LienMoire />
          <a href={mailtoHref}>Contact</a>
        </nav>
        <div className="mm-foot mono">
          <a href={mailtoHref}>{STUDIO.email}</a>
          <span>{STUDIO.city}</span>
        </div>
      </div>
    </>
  );
}

/** Fiches et pages simples : le logo ramène à l'accueil. */
export function NavPage() {
  return (
    <header className="nav">
      <a className="brand" href="/" aria-label="MIRE, retour à l’accueil">
        <Logo />
      </a>
      <nav className="nav-links">
        <a href="/#murA">Travaux</a>
        <LienMoire />
        <a href={mailtoHref}>Contact</a>
      </nav>
      <a className="pill" href={mailtoHref}>
        Écrire <span>→</span>
      </a>
    </header>
  );
}

/** Le pied de page ; sur l'accueil, ses ancres restent dans la page. */
export function Pied({ accueil = false }: { accueil?: boolean }) {
  const p = accueil ? "" : "/";
  return (
    <footer className="ft" id="ft">
      <p className="ft-c">
        {`© 2026 ${STUDIO.legalName} · `}
        <a href="/mentions-legales">Mentions légales</a>
      </p>
      <p className="ft-w">
        <span className="ft-k mono">{STUDIO.city}</span>{" "}
        <span className="ft-t mono" id="ftT">
          --:--
        </span>
      </p>
      <nav className="ft-n" aria-label="Pied de page">
        <a href={`${p}#murA`}>Travaux</a>
        <a href={`${p}#ls`}>Index</a>
        <LienMoire />
        <a href={mailtoHref}>Contact</a>
      </nav>
      <a className="ft-up mono" href="#top">
        Haut <span aria-hidden="true">↑</span>
      </a>
    </footer>
  );
}

/* La barre d'essai du labo : cachée en ligne (LABO = false), mais présente,
   parce que les moteurs y accrochent leurs réglages. */
export function LaboAccueil() {
  return (
    <div className="lab mono hide" id="lab" hidden aria-hidden="true">
      <p className="lab-cap">
        <span id="capM" />
        <br />
        <span id="capL" />
        <br />
        <span id="capR" />
        <br />
        <span id="cap" />
      </p>
      <div className="lab-rows">
        <div className="lab-g">
          <button id="replay" type="button">
            ↻ Rejouer l’entrée
          </button>
          <button id="fold" type="button">
            – Réduire
          </button>
        </div>
      </div>
    </div>
  );
}

export function LaboFiche() {
  return (
    <div className="lab mono" id="lab" hidden aria-hidden="true">
      <p className="lab-cap">
        <span id="capF" />
      </p>
      <div className="lab-rows">
        <div className="lab-g" id="labP">
          <span className="lab-k">Fiche</span>
        </div>
        <div className="lab-g">
          <button id="fold" type="button">
            – Réduire
          </button>
        </div>
      </div>
    </div>
  );
}
