// « Chimère & Coulée » : les textes et les réglages des deux familles de typos, tirés de typos.json.
// Généré : ne pas retoucher à la main. Polices dans /fonts/chimere-coulee/, SVG dans /img/p/chimere-coulee/.
export const TYPOS = {
 "chapeau": "Deux familles de typos maison, utilisées dans toute la série. Chimère : une gothique éclatée en huit styles, tirés des mots d’une référence. Coulée : un moteur d’encre qui fait couler le même squelette de sept façons.",
 "bref": [
  "8 styles, net et brut, 3 liés",
  "7 écritures",
  ".otf, composés dans Photoshop"
 ],
 "reference": "La référence : une phrase où chaque mot change de gothique (« i dropped the remote in my glass of water… »). Chaque style de Chimère est la règle tirée d’un mot, appliquée à tout l’alphabet.",
 "styles": [
  {
   "s": "Onciale",
   "f": "Chimere-Onciale",
   "src": "dropped",
   "ex": "dropped",
   "r": "Une plume large tenue à 30°, des formes rondes et larges. Le d en ∂, le r à drapeau, des hampes à crochet."
  },
  {
   "s": "Marche",
   "f": "Chimere-Marche",
   "src": "of, can’t",
   "ex": "can’t",
   "r": "Traits droits à 0, 45 et 90°, coins chanfreinés. Puis la tranche du milieu de chaque lettre glisse vers la gauche."
  },
  {
   "s": "Racine",
   "f": "Chimere-Racine",
   "src": "remote",
   "ex": "remote",
   "r": "Fûts carrés à boule en tête, bras qui cassent à 45°, racines qui plongent sous la ligne, o plein."
  },
  {
   "s": "Textura",
   "f": "Chimere-Textura",
   "src": "now",
   "ex": "now",
   "r": "La gothique de forme : plume plate à 40°, têtes et pieds en losange, ronds brisés en hexagones."
  },
  {
   "s": "Bloc",
   "f": "Chimere-Bloc",
   "src": "my, water, in",
   "ex": "water",
   "r": "Des blocs noirs. On ne dessine plus le trait mais le blanc : chaque contreforme devient une fente."
  },
  {
   "s": "Anneau",
   "f": "Chimere-Anneau",
   "src": "watch",
   "ex": "watch",
   "r": "Des lettres taillées dans deux anneaux épais, pieds coupés à plat, un cran carré où l’anneau rencontre un fût."
  },
  {
   "s": "Italique",
   "f": "Chimere-Italique",
   "src": "the",
   "ex": "the",
   "r": "Les tracés de Marche, plus gras, coins ronds, penchés de 12°. Pas de glissement."
  },
  {
   "s": "Épine",
   "f": "Chimere-Epine",
   "src": null,
   "ex": "ash",
   "r": "Arches et fûts épais, toutes les terminaisons taillées d’un coup de lame à 45°."
  }
 ],
 "tirages": "Chaque style existe net et brut ; trois ont aussi une version liée. Brut : le bord est recalculé, comme une encre passée à la photocopie, et deux lettres voisines ne sont jamais pareilles. Liée : toutes les liaisons passent par le même point au bord de la lettre, donc n’importe quelle lettre s’accroche à la suivante.",
 "tech": "brut : champ de distance de la lettre + bruit lisse à deux échelles → nouveau bord, revectorisé · tirages en rotation (calt)",
 "tex": "ash on my sleeve",
 "tp": [
  "Chimere-Onciale",
  "Chimere-OncialeBrut",
  "Chimere-OncialeLiee"
 ],
 "construction": "Le dessin part d’un axe : le chemin de la plume. Chaque style l’habille avec sa règle. En rouge, la construction ; en noir, la lettre telle qu’elle sort du fichier .otf.",
 "unites": "unités de la fonte · ligne de base 0 · x 500 · ascendante 750 · descendante −250 (y vers le bas dans les SVG)",
 "lettres": [
  {
   "id": "onciale-a",
   "t": "Onciale a",
   "d": "axe + plume 178, tenue à 30°"
  },
  {
   "id": "textura-n",
   "t": "Textura n",
   "d": "plume plate 172, à 40°"
  },
  {
   "id": "marche-e",
   "t": "Marche e",
   "d": "trait 140 · la tranche 178–328 glisse de -46"
  },
  {
   "id": "bloc-a",
   "t": "Bloc a",
   "d": "on dessine le blanc : fentes de 48, coins de 165"
  }
 ],
 "moteur": "Coulée ne dessine pas de contours : elle encre. Le squelette de Chimère est échantillonné, il tremble et respire, puis il est encré cercle après cercle. On fait fondre l’encre, puis on la vectorise.",
 "mlettre": "h, en Coulée Ondule",
 "metapes": [
  {
   "g": "squelette",
   "t": "squelette",
   "d": "le tracé commun à chimère"
  },
  {
   "g": "tremble",
   "t": "tremblé",
   "d": "bruit le long du trait, houle lente"
  },
  {
   "g": "cercles",
   "t": "encré",
   "d": "un cercle par point · trait 118, ×0,55 à ×1,6"
  },
  {
   "g": "fondu",
   "t": "fondu",
   "d": "flou 14 · seuil 0.5"
  },
  {
   "g": "lettre",
   "t": "vectorisé",
   "d": "potrace, puis le fichier .otf"
  }
 ],
 "ecritures": "Même moteur, sept réglages : l’épaisseur, le tremblement, la pente, la façon dont le trait finit. Dans les affiches, près d’une lettre sur deux vient d’ici.",
 "ecr": [
  {
   "n": "Tag",
   "f": "Coulee-Tag",
   "t": "Marqueur rond, lettres étroites, longues barres, gouttes au bout des descendantes. Chaque tirage bouge un peu.",
   "ex": "cigarette"
  },
  {
   "n": "Brodée",
   "f": "Coulee-Brodee",
   "t": "Plume pointue : plein dans les descentes, délié dans les montées, pente 32°, fil au point bourdon.",
   "ex": "cigarette"
  },
  {
   "n": "Brodée lisse",
   "f": "Coulee-BrodeeLisse",
   "t": "La même écriture, sans le fil : les mots s’écrivent d’un seul trait.",
   "ex": "cigarette"
  },
  {
   "n": "Flaque",
   "f": "Coulee-Flaque",
   "t": "Lettres basses et étirées, ronds deux à trois fois plus larges que hauts, déliés très fins.",
   "ex": "cigarette"
  },
  {
   "n": "Ondule",
   "f": "Coulee-Ondule",
   "t": "Un trait qui respire (×0,6 à ×1,45), pris dans une houle lente.",
   "ex": "cigarette"
  },
  {
   "n": "Rongée",
   "f": "Coulee-Rongee",
   "t": "L’alphabet d’une affiche, décalqué lettre par lettre puis remis au propre.",
   "ex": "cigarette"
  },
  {
   "n": "Bavure",
   "f": "Coulee-Bavure",
   "t": "Très gras, contreformes petites, bords qui bavent, jonctions qui fondent.",
   "ex": "cigarette"
  }
 ],
 "xh": {
  "Chimere-Onciale": 0.496,
  "Chimere-Marche": 0.514,
  "Chimere-Textura": 0.562,
  "Chimere-Bloc": 0.5,
  "Chimere-Anneau": 0.5,
  "Chimere-Racine": 0.546,
  "Chimere-Italique": 0.514,
  "Chimere-ItaliqueBrut": 0.516,
  "Chimere-Epine": 0.455,
  "Chimere-OncialeBrut": 0.507,
  "Chimere-TexturaBrut": 0.565,
  "Chimere-MarcheBrut": 0.515,
  "Chimere-BlocBrut": 0.517,
  "Chimere-AnneauBrut": 0.509,
  "Chimere-RacineBrut": 0.554,
  "Chimere-EpineBrut": 0.453,
  "Chimere-OncialeLiee": 0.51,
  "Chimere-TexturaLiee": 0.561,
  "Chimere-ItaliqueLiee": 0.522,
  "Coulee-Tag": 0.481,
  "Coulee-Brodee": 0.287,
  "Coulee-BrodeeLisse": 0.291,
  "Coulee-Flaque": 0.343,
  "Coulee-Ondule": 0.487,
  "Coulee-Rongee": 0.7,
  "Coulee-Bavure": 0.539
 },
 "polices": [
  "Chimere-Anneau",
  "Chimere-AnneauBrut",
  "Chimere-Bloc",
  "Chimere-BlocBrut",
  "Chimere-Epine",
  "Chimere-EpineBrut",
  "Chimere-Italique",
  "Chimere-ItaliqueBrut",
  "Chimere-ItaliqueLiee",
  "Chimere-Marche",
  "Chimere-MarcheBrut",
  "Chimere-Onciale",
  "Chimere-OncialeBrut",
  "Chimere-OncialeLiee",
  "Chimere-Racine",
  "Chimere-RacineBrut",
  "Chimere-Textura",
  "Chimere-TexturaBrut",
  "Chimere-TexturaLiee",
  "Coulee-Bavure",
  "Coulee-Brodee",
  "Coulee-BrodeeLisse",
  "Coulee-Flaque",
  "Coulee-Ondule",
  "Coulee-Rongee",
  "Coulee-Tag"
 ],
 "pre": [
  "Chimere-Onciale",
  "Chimere-Marche",
  "Chimere-Racine",
  "Chimere-Textura",
  "Chimere-Bloc",
  "Chimere-Anneau",
  "Chimere-Italique",
  "Chimere-Epine",
  "Coulee-Ondule",
  "Coulee-Tag",
  "Coulee-Flaque",
  "Coulee-Rongee",
  "Coulee-Bavure"
 ]
};
