// « Chimère & Coulée » : la recette de chaque lettre, pour construire.js. Une recette dit ce que fait la main,
// étape après étape, avec la règle du style (typos.json de Rémi) et les mesures du fichier .otf (unités de la fonte,
// base 0, y vers le bas). st : les étapes affichées à côté (titre, une phrase) ; src : d'où vient la construction.
// Les lettres de Rémi (Onciale a, Textura n, Marche e, Bloc a, Ondule h) suivent ses fichiers de construction ;
// les autres sont retracées d'après la règle et vérifiées au pixel près contre la lettre du fichier.
import { cumul, sur, debut, txt } from './geste.js';

const LETTRE = ['La lettre', 'Le contour du fichier .otf se pose sur l’encre, point par point. Un clic : la lettre est pleine.'];
const BRUT = ['Le brut', 'Une ligne passe : derrière elle, le bord est recalculé, comme une encre passée à la photocopie.'];
const VECTO = ['La lettre', 'Le contour est vectorisé, point par point. Un clic : la lettre est pleine, c’est le fichier .otf.'];
const SRC = {
  remi: 'Construction de Rémi, d’après ses fichiers',
  regle: 'Construction retracée d’après la règle du style et le fichier .otf',
  axe: 'Construction retracée à l’envers, d’après le fichier .otf : l’axe de la lettre et son épaisseur',
};

// le chemin du milieu, entre deux bords
const milieu = (E1, E2, n = 40) => {
  const S1 = cumul(E1), S2 = cumul(E2), L1 = S1[S1.length - 1], L2 = S2[S2.length - 1], out = [];
  for (let i = 0; i < n; i++) { const f = i / (n - 1), a = sur(E1, S1, f * L1), b = sur(E2, S2, f * L2); out.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
  return out;
};
const dirOf = (A, B) => (Math.atan2(A[1] - B[1], B[0] - A[0]) * 180) / Math.PI;

// ——— CHIMÈRE : huit styles, une lettre chacun ———
const plumee = (id, nom, w, t, a, st) => ({
  id, nom, fam: 'chimere', src: 'remi', st: [...st, LETTRE, BRUT],
  run(C) {
    C.etape(0);
    C.squelette(C.D.skel);
    C.etape(1);
    C.plumeOutil(w, t, a, `plume ${w} × ${t}`);
    C.plume(C.D.skel, { w, t, a });
    C.etape(2); C.vectorise();
    C.etape(3); C.brut();
  },
});

// Marche : le squelette exact (le fichier l'échantillonne en arrondissant les angles)
const MARCHE = [[440, -70], [160, -70], [0, -250], [160, -430], [440, -430], [440, -250], [60, -250]];
// Italique : le même dessin, plus gras (160) : son axe se décale un peu
const ITAL = [[505, -80], [225, -80], [65, -250], [225, -420], [505, -420], [505, -250], [140, -250]];

export const CHIMERE = [
  plumee('onciale-a', 'Onciale', 178, 60, 30, [
    ['Le squelette', 'Le chemin de la main : une ligne, sans épaisseur.'],
    ['La plume', 'Large de 178, tenue à 30°. Elle repasse le squelette : les pleins et les déliés viennent seuls.'],
  ]),
  plumee('textura-n', 'Textura', 172, 17, 40, [
    ['Le squelette', 'Deux fûts et leurs crochets.'],
    ['La plume plate', 'Large de 172, tenue à 40° : les têtes et les pieds sortent en losange.'],
  ]),
  {
    id: 'marche-e', nom: 'Marche', fam: 'chimere', src: 'remi',
    st: [
      ['Le squelette', 'Des traits droits, des angles vifs.'],
      ['Le trait carré', 'Un trait de 140, aux bouts carrés. Dans chaque angle, l’outil s’arrête et pivote.'],
      ['Le glissement', 'La tranche du milieu glisse de 46 vers la gauche.'],
      LETTRE, BRUT,
    ],
    run(C) {
      const { T, el, D } = C;
      C.etape(0);
      C.squelette([MARCHE]);
      C.etape(1);
      // le trait se dessine d'un seul tenant (whole) ; pour le glissement, il passe en deux (la tranche, et le reste)
      const whole = C.groupe(), split = C.groupe({ opacity: 0 });
      const inG = el('g', { 'clip-path': C.decoupe(el('rect', { x: -3000, y: -328, width: 6000, height: 150 })) }, split);
      const bm = el('g', {}, inG);
      const outG = el('g', { 'clip-path': C.decoupe(el('path', { d: 'M-3000 -3000H3000V-328H-3000ZM-3000 -178H3000V3000H-3000Z' })) }, split);
      C.outil('carre', 140);
      C.note([440, -70], 'trait 140', { dx: 50, dy: 4 });
      C.trait(MARCHE, { w: 140, into: [whole, outG, bm] });
      C.etape(2);
      const band = el('rect', { class: 'cs-band', x: -3000, y: -328, width: 6000, height: 150, opacity: 0 });
      C.W.insertBefore(band, C.W.firstChild);
      C.outil('pointe');
      T.to(band, { opacity: 1, duration: 0.3 }, C.maintenant());
      T.set(whole, { opacity: 0 }, C.maintenant());
      T.set(split, { opacity: 1 }, C.maintenant());
      C.va([560, -253]); C.pose(0.08);
      C.trace([[560, -253], [514, -253]], (d) => bm.setAttribute('transform', `translate(${(-d).toFixed(2)} 0)`), { V: 130, depart: 18, arrivee: 22, souffle: 0 });
      C.leve();
      C.cote([510, -328], [464, -328], '−46', { off: 16 });
      const fin = el('path', { d: D.d, opacity: 0 }, C.INK);
      T.set(split, { opacity: 0 }, C.maintenant());
      T.set(fin, { opacity: 1 }, C.maintenant());
      T.to(band, { opacity: 0, duration: 0.4 }, C.maintenant() + 0.2);
      C.attends(0.5);
      C.etape(3); C.vectorise();
      C.etape(4); C.brut();
    },
  },
  {
    id: 'italique-e', nom: 'Italique', fam: 'chimere', src: 'regle',
    st: [
      ['Le squelette', 'Les tracés de Marche. Ici, pas de glissement.'],
      ['Le trait', 'Plus gras : 160. Dans les angles, l’outil tourne sans s’arrêter : les coins sont ronds.'],
      ['La pente', 'La main attrape le haut de la lettre et la penche de 12°. La ligne de base ne bouge pas.'],
      LETTRE, BRUT,
    ],
    run(C) {
      C.etape(0);
      const [sk] = C.squelette([ITAL]);
      C.etape(1);
      const G = C.groupe();
      C.outil('carre', 160);
      C.note([505, -80], 'trait 160', { dx: 54, dy: 4 });
      C.trait(ITAL, { w: 160, join: 'round', pivot: false, into: [G], V: 820 });
      C.note([65, -250], 'coins ronds', { dx: -60, dy: -4, anchor: 'end' });
      C.etape(2);
      C.penche(12, [505, -420], [G, sk]);
      C.attends(0.3);
      C.etape(3); C.vectorise();
      C.etape(4); C.brut();
    },
  },
  {
    id: 'epine-h', nom: 'Épine', fam: 'chimere', src: 'regle',
    st: [
      ['Le squelette', 'Un fût, une arche, une jambe.'],
      ['Les fûts', 'Un trait de 150, coupé à plat.'],
      ['L’arche', 'Un pinceau plat suit les deux bords de l’arche, du fût jusqu’à la jambe.'],
      ['Les coups de lame', 'Chaque bout est taillé d’un coup de lame : il finit en pointe.'],
      LETTRE, BRUT,
    ],
    run(C) {
      const { D } = C, A = D.parts.arche, INT = A.int, EXT = A.ext.slice().reverse();
      const mid = milieu(INT, EXT);
      C.etape(0);
      C.squelette([[[144, -705], [144, -45]], [[144, -372], ...mid, [614, -45]]]);
      C.etape(1);
      const cut = C.groupeCoupe();
      C.outil('plat', 150);
      C.note([144, -705], 'trait 150', { dx: 60, dy: 4 });
      C.trait([[144, -705], [144, -45]], { w: 150, cap: 'butt', into: [cut.g] });
      C.trait([[614, -239], [614, -45]], { w: 150, cap: 'butt', into: [cut.g] });
      C.etape(2);
      C.bande(INT, EXT);
      C.etape(3);
      C.outil('lame');
      D.parts.lames.forEach(({ coin, bord }) => {
        const tip = (p) => Math.abs(p[0] - 144) < 2 || Math.abs(p[0] - 614) < 2;
        C.lame(coin, tip(bord[0]) ? bord.slice().reverse() : bord, cut.m);
      });
      C.attends(0.5);
      C.etape(4); C.vectorise();
      C.etape(5); C.brut();
    },
  },
  {
    id: 'racine-r', nom: 'Racine', fam: 'chimere', src: 'regle',
    st: [
      ['Le squelette', 'Un fût, un bras, une racine.'],
      ['Le fût et sa boule', 'Un trait de 150, coupé à plat. Sur sa tête, un rond de 86 de rayon.'],
      ['Le bras', 'Le même trait part à droite, casse à 45°, puis descend.'],
      ['La racine', 'Le pied plonge sous la ligne de base, en biais.'],
      LETTRE, BRUT,
    ],
    run(C) {
      const ARM = [[202, -425], [417, -425], [527, -315], [527, -250]];
      const R1 = [[126, -40], [-25, 187], [55, 240]], R2 = [[258, 10], [105, 240]];
      C.etape(0);
      C.squelette([[[202, -447], [202, -20]], ARM, [[202, -20], ...milieu(R1, R2, 20)]]);
      C.etape(1);
      C.outil('plat', 150);
      C.note([202, -447], 'trait 150', { dx: 100, dy: 40 });
      C.trait([[202, -447], [202, 10]], { w: 150, cap: 'butt' });
      C.compas([175, -447], 86, { a0: 150 });
      C.etape(2);
      C.outil('plat', 150);
      C.trait(ARM, { w: 150, cap: 'butt' });
      const rp = C.rapporteur([417, -425], 80, 0, -45, (v) => `${Math.round(v)}°`, { dx: 4 });
      C.T.to(rp.st, { u: 1, duration: 0.5, ease: 'power2.out', onUpdate: rp.upd }, C.maintenant());
      C.attends(0.6);
      C.etape(3);
      C.bande(R1, R2);
      C.attends(0.2);
      C.etape(4); C.vectorise();
      C.etape(5); C.brut();
    },
  },
  {
    id: 'anneau-a', nom: 'Anneau', fam: 'chimere', src: 'regle',
    st: [
      ['Les deux anneaux', 'Deux anneaux sur le même centre, de 250 et 216 de rayon, avec le même trou de 90.'],
      ['La taille', 'On garde la moitié gauche du grand, la moitié droite du petit. Là où ils se rencontrent : un cran carré.'],
      ['Le fût', 'Un trait de 160, le pied coupé à plat sur la ligne de base.'],
      LETTRE, BRUT,
    ],
    run(C) {
      const { T, el } = C, c = [282, -250];
      C.etape(0);
      const gA = C.compas(c, 250, { trou: 90, into: C.GH, a0: 90 });
      const gB = C.compas(c, 216, { trou: 90, into: C.GH, a0: 90, label: 'r 216' });
      C.etape(1);
      const cut = el('polyline', { class: 'cs-cut', points: '' }, C.W);
      const P = [[282, -548], [282, 48]];
      C.outil('lame');
      C.va(P[0]); C.tourne(dirOf(P[0], P[1]), 360, 0.2); C.pose(0.03);
      C.trace(P, (d, S) => cut.setAttribute('points', txt(debut(P, S, d))), { V: 950, orient: true, lisse: 10, depart: 40, arrivee: 50 });
      C.leve();
      const now = C.maintenant();
      const sec = (r, a0, da) => {
        const p = (rr, a) => [c[0] + rr * Math.cos((a * Math.PI) / 180), c[1] - rr * Math.sin((a * Math.PI) / 180)].map((v) => v.toFixed(1)).join(' ');
        return `M${p(r, a0)}A${r} ${r} 0 0 ${da > 0 ? 0 : 1} ${p(r, a0 + da)}L${p(90, a0 + da)}A90 90 0 0 ${da > 0 ? 1 : 0} ${p(90, a0)}Z`;
      };
      const left = el('path', { d: sec(250, 90, 180), opacity: 0 }, C.INK), right = el('path', { d: sec(216, 90, -180), opacity: 0 }, C.INK);
      T.to([left, right], { opacity: 1, duration: 0.3, ease: 'steps(3)' }, now);
      T.to([gA, gB], { opacity: 0, duration: 0.5 }, now + 0.2);
      T.to(cut, { opacity: 0, duration: 0.4 }, now + 0.4);
      C.note([282, -483], 'cran carré', { dx: 26, dy: -26, at: now + 0.35 });
      C.attends(0.9);
      C.etape(2);
      C.outil('plat', 160);
      C.trait([[532, -500], [532, 0]], { w: 160, cap: 'butt' });
      C.note([532, 0], 'pied coupé à plat', { dx: 0, dy: 26, anchor: 'middle' });
      C.attends(0.5);
      C.etape(3); C.vectorise();
      C.etape(4); C.brut();
    },
  },
  {
    id: 'bloc-a', nom: 'Bloc', fam: 'chimere', src: 'remi',
    st: [
      ['Le bloc', 'Un bloc noir, plein. Ici, pas de trait : on dessine le blanc.'],
      ['Les fentes', 'Deux fentes de 48 : l’une coupée à plat, l’autre au bout rond.'],
      ['Les coins', 'Deux coins arrondis, de 165 de rayon.'],
      LETTRE, BRUT,
    ],
    run(C) {
      const { el } = C, bx = 0, by = -500, bw = 470, bh = 500, SW = 48, R = 165;
      const mk = C.masque(), g = C.groupe({ mask: mk.url });
      C.etape(0);
      C.cadre(bx, by, bw, bh, g);
      C.etape(1);
      [[345, -540, 345, -300, 'butt'], [205, -350, 205, -150, 'round']].forEach(([x1, y1, x2, y2, capx], k) => {
        const ln = el('line', { x1, y1, x2: x1, y2: y1, stroke: '#000', 'stroke-width': SW, 'stroke-linecap': capx }, mk.m);
        C.outil(capx === 'butt' ? 'plat' : 'rond', SW);
        C.va([x1, y1]); C.tourne(dirOf([x1, y1], [x2, y2]), 180, 0.2); C.pose(0.04);
        C.trace([[x1, y1], [x2, y2]], (d, S, L) => { ln.setAttribute('x2', (x1 + ((x2 - x1) * d) / L).toFixed(1)); ln.setAttribute('y2', (y1 + ((y2 - y1) * d) / L).toFixed(1)); }, { V: 700, depart: 50, arrivee: 70 });
        C.leve();
        if (!k) C.note([x2, y2], 'fente 48', { dx: 40, dy: 4 });
      });
      C.etape(2);
      C.outil('pointe');
      const k = Math.SQRT2 - 1;
      [[bx, by, 1], [bx, by + bh, -1]].forEach(([x, y, sy], i) => {
        const pth = el('path', { d: '', fill: '#000' }, mk.m);
        const end = [x + R * (1 - Math.SQRT1_2), y + sy * R * (1 - Math.SQRT1_2)];
        C.va([x, y]); C.pose(0.06);
        C.trace([[x, y], end], (d) => {
          const r = d / k;
          pth.setAttribute('d', sy > 0 ? `M${x} ${y}L${x + r} ${y}A${r} ${r} 0 0 0 ${x} ${y + r}Z` : `M${x} ${y}L${x} ${y - r}A${r} ${r} 0 0 0 ${x + r} ${y}Z`);
        }, { V: 260, depart: 30, arrivee: 40 });
        C.leve();
        if (!i) C.note(end, `r ${R}`, { dx: 16, dy: 14 });
      });
      C.attends(0.3);
      C.etape(3); C.vectorise();
      C.etape(4); C.brut();
    },
  },
];

// ——— COULÉE : un même moteur, sept réglages ———
const coulee = (id, nom, xh, src, st, opts = {}) => ({
  id, nom, fam: 'coulee', xh, src, st,
  run(C) {
    const { D } = C;
    C.etape(0);
    const sk = C.squelette(D.skel, { V: opts.V || 1050 });
    if (opts.note0) C.note(opts.note0[0], opts.note0[1], opts.note0[2] || {});
    C.etape(1);
    C.tremble(sk, D.trem);
    C.etape(2);
    C.encre(D.trem, D.circ, { V: opts.Vencre });
    if (opts.note2) C.note(opts.note2[0], opts.note2[1], opts.note2[2] || {});
    C.skFade(0);
    C.etape(3);
    C.fondu(D.flou);
    let k = 4;
    if (opts.fil) { C.etape(k++); C.fil(D.trem, D.circ); }
    C.etape(k); C.vectorise();
  },
});
const SQ = ['Le squelette', 'Le chemin de la main : une ligne, sans épaisseur.'];
const TR = ['Le tremblé', 'La main passe : derrière elle, la ligne tremble un peu, comme une vraie main.'];

export const COULEE = [
  coulee('ondule-h', 'Ondule', 487, 'remi', [
    ['Le squelette', 'Le même chemin que pour Chimère : une ligne, sans épaisseur.'],
    ['Le tremblé', 'Un bruit le long du trait, une houle lente : le squelette tremble, comme une main.'],
    ['L’encre', 'Une goutte par point. Le trait respire : chaque goutte va de ×0,55 à ×1,6.'],
    ['Le fondu', 'Un flou de 14, puis un seuil à mi-hauteur : les gouttes se fondent en un seul trait.'],
    VECTO,
  ], { note2: [[340, -620], 'de ×0,55 à ×1,6', { dx: 40 }] }),
  coulee('tag-g', 'Tag', 481, 'axe', [
    ['Le squelette', 'Le chemin du marqueur : une lettre étroite, une longue descendante.'],
    TR,
    ['L’encre', 'Un marqueur rond : le trait garde sa largeur. Au bout de la descendante, une goutte.'],
    ['Le fondu', 'Un flou de 5, puis le seuil : les gouttes se fondent.'],
    VECTO,
  ]),
  coulee('lisse-h', 'Brodée lisse', 291, 'axe', [
    ['Le squelette', 'Une écriture penchée, d’un seul trait.'],
    TR,
    ['L’encre', 'Une plume pointue : plein dans les descentes, délié dans les montées.'],
    ['Le fondu', 'Un flou de 3, juste assez pour lisser le bord.'],
    VECTO,
  ]),
  coulee('brodee-h', 'Brodée', 287, 'axe', [
    ['Le squelette', 'Le chemin de la Brodée lisse.'],
    TR,
    ['L’encre', 'Plein dans les descentes, délié dans les montées.'],
    ['Le fondu', 'Un flou de 3 : le trait est lisse.'],
    ['Le fil', 'L’aiguille va et vient de part et d’autre du trait : le fil, au point bourdon.'],
    VECTO,
  ], { fil: true }),
  coulee('flaque-o', 'Flaque', 343, 'axe', [
    ['Le squelette', 'Un rond bas et étiré, trois fois plus large que haut.'],
    TR,
    ['L’encre', 'Des pleins sur les côtés, des déliés très fins.'],
    ['Le fondu', 'Un flou de 5, puis le seuil.'],
    VECTO,
  ], { V: 1250 }),
  {
    id: 'rongee-h', nom: 'Rongée', fam: 'coulee', xh: 700, src: 'axe',
    st: [
      ['L’affiche', 'Une lettre de l’alphabet d’une affiche, sous un calque. (Ici, l’affiche est imitée.)'],
      ['Le décalque', 'Point par point, à l’outil plume : chaque clic pose un point, la ligne suit la main.'],
      ['Au propre', 'Le tracé se referme. Un clic : la lettre est pleine, remise au propre.'],
    ],
    run(C) {
      const { D } = C;
      C.etape(0);
      C.calque();
      C.note([D.bbox[0], D.bbox[1]], 'l’affiche (imitée)', { dx: 0, dy: -18 });
      C.attends(0.6);
      C.etape(1);
      C.decalque({ ecart: 80 });
      C.etape(2);
      C.vectorise({ deja: true });
    },
  },
  coulee('bavure-e', 'Bavure', 539, 'axe', [
    SQ,
    TR,
    ['L’encre', 'Très gras : les gouttes se chevauchent, la contreforme se resserre.'],
    ['Le fondu', 'Un flou de 20 : les bords bavent, les jonctions fondent.'],
    VECTO,
  ]),
];
export const SOURCES = SRC;
