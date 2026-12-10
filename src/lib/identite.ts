/**
 * Identite de MIRE : Remi Marty, graphiste a Bordeaux, qui signe MIRE
 * (MI-RE, c'est RE-MI a l'envers). Source unique : les routes la lisent
 * par site.ts (titres, descriptions, mentions legales, donnees structurees).
 */

export type Hebergeur = { nom: string; adresse: string; telephone: string };

export type Studio = {
  name: string;
  /** Nom de l'entrepreneur, editeur du site et directeur de la publication. */
  legalName: string;
  /** Ce que fait MIRE, dit simplement : titres et descriptions. */
  role: string;
  /** Domaines reellement pratiques, et eux seuls. */
  domaines: readonly string[];
  email: string;
  /** Format international, groupe par deux : il sert a l'affichage et au lien d'appel. */
  phone: string;
  street: string;
  /** Facultatif : absent, l'adresse s'ecrit sans lui. */
  postalCode?: string;
  city: string;
  country: string;
  /** Annee de debut de l'activite. */
  founded: string;
  /** Facultatif : absent, la ligne SIRET disparait des mentions. */
  siret?: string;
  /** Facultatif : absent, la ligne hebergeur manque aux mentions legales. */
  hebergeur?: Hebergeur;
};

export const STUDIO: Studio = {
  name: "MIRE",
  legalName: "Rémi Marty",
  role: "Graphiste",
  domaines: ["Identité visuelle", "Édition", "Image animée", "Sérigraphie"],
  email: "contact@mirestudio.fr",
  phone: "+33 7 49 82 95 94",
  street: "27 rue des Bouviers",
  postalCode: "33800",
  city: "Bordeaux",
  country: "FR",
  founded: "2023",
  // le site est servi par Cloudflare Workers (cible du build), sous le domaine de MIRE
  hebergeur: {
    nom: "Cloudflare, Inc.",
    adresse: "101 Townsend St, San Francisco, CA 94107, États-Unis",
    telephone: "+1 650 319 8930",
  },
};

const minuscule = (s: string) => s.charAt(0).toLocaleLowerCase("fr") + s.slice(1);

/** Le role en milieu de phrase : « graphiste indépendant ». */
export const metier = minuscule(STUDIO.role);

/** Ligne d'identite : « MIRE — Graphiste ». */
export const signature = `${STUDIO.name} — ${STUDIO.role}`;

/** Titre de l'accueil : « MIRE — Rémi Marty, graphiste à Bordeaux ». */
export const titreAccueil = `${STUDIO.name} — ${STUDIO.legalName}, ${minuscule(STUDIO.role)} à ${STUDIO.city}`;

/** Debut des descriptions : « Rémi Marty, graphiste à Bordeaux ». */
export const presentation = `${STUDIO.legalName}, ${metier} à ${STUDIO.city}`;

/** Les domaines en une phrase : « Identité visuelle, édition, image animée et sérigraphie ». */
export const domainesPhrase = (() => {
  const d = STUDIO.domaines.map((x, i) => (i ? minuscule(x) : x));
  return d.length < 2 ? d.join("") : `${d.slice(0, -1).join(", ")} et ${d[d.length - 1]}`;
})();

/** Adresse postale sur une ligne ; le code postal n'y entre que s'il est connu. */
export const adresse = `${STUDIO.street}, ${[STUDIO.postalCode, STUDIO.city].filter(Boolean).join(" ")}`;

/** Lien d'ecriture vers MIRE. */
export const mailtoHref = `mailto:${STUDIO.email}`;

/** Lien d'appel : le numero sans espaces ni ponctuation, indicatif conserve. */
export const telHref = `tel:${STUDIO.phone.replace(/[^\d+]/g, "")}`;

/** Le bloc « À propos » de l'accueil, entre l'index et la signature.
    Seulement des faits donnés par Rémi. Un champ vide ne s'affiche pas ;
    sans phrase, le bloc entier reste caché. */
export const PROPOS = {
  /** Une phrase, 15 mots au plus. */
  phrase: "Curieux de tout, du papier à\u00a0la\u00a03D. J’ai lancé ma propre marque, Moiré.",
  formation: "DNMADE graphisme, 2ᵉ\u00a0année",
  cherche: "Un stage, du 12 avril au 11 juin 2027",
  /** Un saut de ligne (\n) passe à la ligne dans le bloc. */
  outils:
    "InDesign, Illustrator, Photoshop, Claude.\nEn apprentissage\u00a0: After\u00a0Effects, TouchDesigner.",
  /** Chemin du PDF dans public/, par exemple "/remi-marty-cv.pdf". */
  cv: "",
};
