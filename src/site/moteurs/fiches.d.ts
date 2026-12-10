// Les champs des fiches que les routes lisent (tête de page, plan du site).
export type Fiche = {
  slug: string;
  /** Numéro, « 01 ». */
  n: string;
  /** Titre. */
  t: string;
  /** Domaine, année, cadre. */
  k: string;
  y: string;
  c: string;
  /** La phrase validée. */
  d: string;
  tint: [string, string];
};
export declare const FICHES: Fiche[];
