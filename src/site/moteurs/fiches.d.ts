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
  /** Une page sous une autre (Chimère & Coulée, sous la série) : hors de l'index et du compte. */
  sous?: string;
  /** Les polices à précharger (noms des fichiers de /fonts/chimere-coulee/). */
  pre?: string[];
};
export declare const FICHES: Fiche[];
