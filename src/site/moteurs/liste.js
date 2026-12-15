// Porté du labo de la refonte (décembre 2026) : voir src/site/README.md.
import { gsap, SplitText } from './gsap.js';
import { LABO } from './labo.js';
// Étape 4 — la liste des projets. Validée : l'index qui défile.
// Un geste = un projet : la section reste à l'écran ; une flèche en pixels passe d'un projet au suivant,
// et à droite ses images s'impriment en pavés puis défilent seules (pause au survol, segments pour choisir).
// Retenu : passage en pavés, texte imprimé, teinte pleine du projet, son coupé par défaut.
// Écartés, gardés dans le code et joignables par l'adresse : 2 · la liste au survol (#l=2), 3 · le rail (#l=3),
// la chute et la photocopie (#pas=3, #pas=4), le papier du rail (#pa=1/2).
// Le son (coupé par défaut) et la vibration au doigt sont dans liste-fx.js.
import { cursor } from './tag.js';
import { lastShown, leave, measureTitle, prefetch } from './passage.js';
import { clamp, DPR, mk, ease, sound, sfx, haptic, printText, words, Paper } from './liste-fx.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const rnd = (a, b) => a + Math.random() * (b - a);
const HOVER = matchMedia('(hover: hover) and (pointer: fine)').matches;

// ——— les projets (mêmes données que le site, src/lib/projects.ts) ; « v: » = une vidéo ———
// r : le format de la première image (hauteur / largeur), connu avant son chargement
const P = [
  { n: '01', t: 'Moiré', d: 'Ma marque de vêtements : un emblème en pixels pensé pour le tampon, tiré en bleu, et un dragon en points.', k: 'Identité visuelle', y: '2026', c: 'Marque personnelle', r: 1, m: ['moire-tampon', 'moire-embleme-grille', 'moire-dragon-points', 'moire-affiche-artefacts'] },
  { n: '02', t: 'Carte postale onirique', d: 'Un voyage immobile dans Bordeaux, à partir de photos d’archives scannées, tramées, seuillées ou déchirées.', k: 'Recherche graphique', y: '2026', c: 'DNMADE 2', r: 1.186, m: ['carte-postale-tram', 'carte-postale-collage-bandes', 'carte-postale-fragments', 'carte-postale-scan'] },
  { n: '03', t: 'Champithèque', d: 'Un livret en sept volets : le mode d’emploi d’une tour à pleurotes, pour faire pousser le vivant en ville.', k: 'Édition', y: '2026', c: 'Projet d’école', r: 1.242, m: ['champitheque-tour', 'champitheque-volets-01-02', 'champitheque-volets-03-04', 'champitheque-volets-05-07', 'champitheque-depliant'] },
  { n: '04', t: 'GNAF', d: 'Une marque de vêtements imaginée en groupe : le logotype « gnaf. » et dix recherches de lettrage.', k: 'Logotype', y: '2026', c: 'Projet de groupe', r: 1.333, m: ['gnaf-lettrage', 'gnaf-logo'] },
  { n: '05', t: 'Dalton', d: 'Un générique animé pour les Dalton : aplats noir, rouge et jaune, lettres taillées, fuite dans le désert.', k: 'Générique animé', y: '2026', c: 'DNMADE 1, en groupe', r: 0.5625, m: ['v:dalton-generique', 'dalton-titre', 'dalton-silhouette', 'dalton-chaines', 'dalton-course'] },
  { n: '06', t: 'Microunivers 3D', d: 'Un micro-univers en 3D : une ruine sur un rocher, puis une galerie aux murs de brique couverts d’affiches.', k: 'Motion design 3D', y: '2025', c: 'DNMADE 1', r: 0.5625, m: ['v:microunivers-3d', 'microunivers-ruine', 'microunivers-couloir', 'microunivers-colonne', 'microunivers-galerie'] },
  { n: '07', t: 'La poésie des formes', d: 'Des boucles animées en formes simples : des gélules qui tournent, une étoile, des triangles qui s’aplatissent, des courbes.', k: 'Motion design', y: '2025', c: 'DNMADE 1', r: 1, m: ['v:poesie-yeux', 'v:poesie-etoiles', 'v:poesie-triangles', 'v:poesie-courbes'] },
  // étape 7 : deux projets de plus (leurs images viennent des fiches : « p: » = img/p/…)
  { n: '08', t: 'Bordeaux Détours', d: 'L’identité de visites de Bordeaux à vélo : une ligne qui part, fait une boucle et finit en flèche.', k: 'Identité visuelle', y: '2026', c: 'Charrette DNMADE 2', r: 0.3531, m: ['p:bordeaux-detours/logo.webp', 'p:bordeaux-detours/construction.webp', 'p:bordeaux-detours/pistes.webp', 'p:bordeaux-detours/usages.webp'] },
  { n: '09', t: 'La langue des oiseaux', d: 'Le chant des oiseaux écrit en plumes, en lettres et en pas, puis deux applis : Augure, retenue, et Ramage.', k: 'Appli et recherche typographique', y: '2026', c: 'DNMADE 2', r: 0.5625, m: ['p:langue-des-oiseaux/plumes.webp', 'p:langue-des-oiseaux/lettres-marchees.webp', 'p:langue-des-oiseaux/figures-de-sable.webp', 'p:langue-des-oiseaux/ramage.webp'] },
  // décembre 2026 : deux rendus de DNMADE 1 (« v: » = une boucle de vid/, son affiche dans img/t)
  { n: '10', t: 'Festival du court métrage', d: 'Des affiches pour un festival de court métrage à Bordeaux, en trois pistes, puis l’une d’elles mise en mouvement.', k: 'Affiche animée', y: '2026', c: 'DNMADE 1', r: 1.4133, m: ['v:court-metrage', 'p:court-metrage/affiche-7.webp', 'p:court-metrage/affiche-2.webp', 'p:court-metrage/affiche-3.webp', 'p:court-metrage/affiche-5.webp'] },
  { n: '11', t: 'Amosia', d: 'Refaire le logo d’Amosia, une marque de vêtements qui existe : de l’œil d’origine à un A hérissé d’épines, dessiné, vectorisé, animé, porté.', k: 'Refonte de logo', y: '2025', c: 'DNMADE 1', r: 1, m: ['v:amosia', 'p:amosia/a-crayon.webp', 'p:amosia/mockup-tee.webp', 'p:amosia/analyse-dark-fantasy.webp', 'p:amosia/mockup-jean.webp'] },
  { n: '12', t: 'just one / a cigarette', d: 'Quatre phrases de fumeur, une image chacune, et des lettres qui ne tiennent pas en place : chaque lettre est composée dans une typo différente.', k: 'Série d’affiches', y: '2026', c: 'A4 · Photoshop', r: 1.4141, m: ['p:just-one-a-cigarette/01-ash-on-my-sleeve/finale-s.webp', 'p:just-one-a-cigarette/02-got-a-light/finale-s.webp', 'p:just-one-a-cigarette/03-just-one-i-swear/finale-s.webp', 'p:just-one-a-cigarette/04-just-a-cigarette/finale-s.webp'] },
  // décembre 2026 : les typos de la série, à part dans l'index (images composées avec les mots de ses polices)
  { n: '13', t: 'Chimère & Coulée', d: 'Deux familles de typos dessinées pour la série : huit gothiques tirées d’une phrase, et sept écritures qui coulent à l’encre.', k: 'Création typographique', y: '2026', c: '15 polices', r: 1.25, m: ['p:chimere-coulee/index/titre.webp', 'p:chimere-coulee/index/chimere.webp', 'p:chimere-coulee/index/brut.webp', 'p:chimere-coulee/index/coulee.webp'] },
];
const thumb = (id) => (id.startsWith('p:') ? `/img/p/${id.slice(2)}` : `/img/t/${id.startsWith('v:') ? id.slice(2) + '-poster' : id}.jpg`);

// ——— les réglages : ceux du labo, lus et gardés dans l'adresse ———
const H0 = new URLSearchParams(location.hash.slice(1));
const O = { pas: '1', tx: '2', te: '2', pa: '2', vi: '1' };
const OK = { pas: /^[134]$/, tx: /^[12]$/, te: /^[012]$/, pa: /^[12]$/, vi: /^[01]$/ };
for (const k in O) if (OK[k].test(H0.get(k) || '')) O[k] = H0.get(k);
haptic.on = O.vi === '1';
// le passage d'un projet au suivant, et sa durée
const MODE = { 1: 'pav', 3: 'chute', 4: 'copie' }; // (le 2, la sérigraphie, a été écarté)
const DUR = { pav: 0.9, chute: 1.6, copie: 1.9 };
const pmode = () => MODE[O.pas];

// ——— la teinte de chaque projet : [fond, encre, fond sombre ?] ———
const TINT = {
  1: [['#e4e6fb', '#121212'], ['#e5e4e0', '#121212'], ['#ebe9dc', '#121212'], ['#f8f8f6', '#121212'], ['#f2e9d0', '#121212'], ['#ece3da', '#121212'], ['#e1e8f6', '#121212'], ['#e3ebe6', '#121212'], ['#eef2d2', '#121212'], ['#ffffff', '#2b2d8f'], ['#ededed', '#121212'], ['#dedede', '#121212'], ['#f2f2f0', '#121212']],
  2: [['#0011ff', '#ffffff', 1], ['#1b1b1a', '#efeee9', 1], ['#ece3cd', '#1f4a2b'], ['#ffffff', '#121212'], ['#000000', '#f0c419', 1], ['#2b221d', '#eadccb', 1], ['#0060e8', '#ffffff', 1], ['#0d4d3c', '#ede6d6', 1], ['#d4ed01', '#111111'], ['#ffffff', '#2b2d8f'], ['#000000', '#f2f2f0', 1], ['#dedede', '#121212'], ['#121212', '#f2f2f0', 1]],
};
const BASE = ['#f2f2f0', '#121212', 0];
const pad2l = (n) => String(n).padStart(2, '0');
const tintOf = (i) => (O.te === '0' || i < 0 ? BASE : TINT[O.te][i]);
const NAV = $('.nav');
let ROOT = null;
// la barre du haut passe en clair quand elle survole une teinte sombre
const navTint = () => {
  if (!ROOT) return;
  const r = ROOT.getBoundingClientRect(), d = r.top <= 34 && r.bottom > 34 && ROOT.classList.contains('dk');
  if (d !== NAV.classList.contains('on-dark')) NAV.classList.toggle('on-dark', d);
};
addEventListener('scroll', navTint, { passive: true });
const tint = (root, i) => {
  const [bg, fg, dk] = tintOf(i);
  root.style.setProperty('--lbg', bg);
  root.style.setProperty('--lfg', fg);
  root.classList.toggle('dk', !!dk);
  navTint();
};
const inkOf = (i) => tintOf(i)[1];

// ——— les images et les vidéos, chargées à la demande ———
const MED = new Map();
const image = (src, o) => {
  const im = new Image();
  im.decoding = 'async';
  im.onload = () => { o.w = im.naturalWidth; o.h = im.naturalHeight; o.ready = true; o.cbs.splice(0).forEach((f) => f()); };
  im.src = src;
  o.el = im;
  return o;
};
const media = (id) => {
  if (MED.has(id)) return MED.get(id);
  const vid = id.startsWith('v:'), name = vid ? id.slice(2) : id;
  const o = { id, vid, ready: false, w: 1, h: 1, el: null, cbs: [] };
  if (vid) {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.innerHTML = `<source src="/vid/${name}.webm" type="video/webm"><source src="/vid/${name}.mp4" type="video/mp4">`;
    v.addEventListener('loadeddata', () => { o.w = v.videoWidth; o.h = v.videoHeight; o.ready = true; o.cbs.splice(0).forEach((f) => f()); }, { once: true });
    // chaque nouvelle image de la vidéo est comptée : la toile ne se redessine qu'à ce moment-là (24 ou 30 fois par seconde, pas 60)
    if (v.requestVideoFrameCallback) { const nf = () => { o.nf = (o.nf || 0) + 1; o.nt = performance.now(); v.requestVideoFrameCallback(nf); }; v.requestVideoFrameCallback(nf); }
    o.el = v;
    // en attendant la vidéo, son image d'affiche
    o.poster = image(`/img/t/${name}-poster.jpg`, { ready: false, w: 1, h: 1, el: null, cbs: [] });
    v.load();
  } else if (id.startsWith('p:')) {
    image(`/img/p/${id.slice(2)}`, o);
  } else {
    image(`/img/m/${name}.jpg`, o);
    o.el.onerror = () => { o.el.onerror = null; o.el.src = `/img/t/${name}.jpg`; };
  }
  MED.set(id, o);
  return o;
};

// ——————————————————————————————————————————————————————————————
// LE TIRAGE — une toile qui passe d'une image à la suivante.
// Pavés : chaque pavé de 24 px apparaît d'une seule couleur, puis se divise (12, 6, 3 px) jusqu'à l'image nette.
// Chute : les pavés de l'image d'avant tombent en tournant ; la suivante s'imprime dessous.
// Photocopie : une barre de lumière passe ; derrière elle, une copie noir et blanc tramée ;
//   puis la couleur revient, point par point.
// Interrompu, le tirage repart de ce qui est à l'écran.
// ——————————————————————————————————————————————————————————————
const LV = [24, 12, 6, 3];
const FR = new Set();
let raf = 0;
const loop = (now) => {
  raf = 0;
  let busy = false;
  for (const f of FR) if (f.vis && f.draw(now)) busy = true;
  if (busy) raf = requestAnimationFrame(loop);
};
const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
// la trame ordonnée (Bayer 4 × 4) de la photocopie
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

class Frame {
  constructor(cv, { fit = 'contain', dur = 0.9, ax = 0.5, ay = 0.5 } = {}) {
    Object.assign(this, { cv, g: cv.getContext('2d'), fit, dur, ax, ay, w: 0, h: 0, want: null, cur: null, tr: null, vis: true, box: null, px: null });
    this.tgt = mk(); this.tg = this.tgt.getContext('2d');
    this.snap = mk(); this.sg = this.snap.getContext('2d');
    this.lv = LV.map(() => mk());
    this.lg = this.lv.map((c) => c.getContext('2d'));
    FR.add(this);
    this.io = new IntersectionObserver(([e]) => { this.vis = e.isIntersecting; this.play(); if (this.vis) wake(); });
    this.io.observe(cv);
  }
  destroy() {
    FR.delete(this);
    this.io.disconnect();
    if (this.cur && this.cur.vid) this.cur.el.pause();
  }
  play() {
    const m = this.cur;
    if (!m || !m.vid) return;
    if (this.vis) m.el.play().catch(() => {}); else m.el.pause();
  }
  size(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    const W = Math.round(w * DPR), H = Math.round(h * DPR);
    for (const c of [this.cv, this.tgt, this.snap]) { c.width = W; c.height = H; }
    this.cv.style.width = w + 'px';
    this.cv.style.height = h + 'px';
    LV.forEach((c, i) => { this.lv[i].width = Math.ceil(w / c) + 1; this.lv[i].height = Math.ceil(h / c) + 1; });
    this.tr = null;
    this.tmp = null;
    this.px = null;
    this.compose();
    this.flat();
  }
  rect() { return this.cv.getBoundingClientRect(); }
  // ce qu'on peut dessiner : la vidéo, ou son affiche en attendant
  src() {
    const m = this.cur;
    if (!m) return null;
    if (m.ready) return m;
    if (m.poster && m.poster.ready) return m.poster;
    return null;
  }
  // la place qu'occupera une image, avant même de la dessiner
  boxFor(s) {
    if (!s || !s.w || !this.w) return null;
    const r = this.fit === 'cover' ? Math.max(this.w / s.w, this.h / s.h) : Math.min(this.w / s.w, this.h / s.h);
    const dw = s.w * r, dh = s.h * r;
    return [(this.w - dw) * this.ax, (this.h - dh) * this.ay, dw, dh];
  }
  // into : une autre toile de même taille (la toile visible, pour une vidéo qui passe : une copie de moins)
  compose(into) {
    const tg = into || this.tg, W = this.tgt.width, H = this.tgt.height;
    tg.setTransform(1, 0, 0, 1, 0, 0);
    tg.clearRect(0, 0, W, H);
    const s = this.src();
    this.box = null;
    if (s) {
      const r = this.fit === 'cover' ? Math.max(W / s.w, H / s.h) : Math.min(W / s.w, H / s.h);
      const dw = s.w * r, dh = s.h * r, x = (W - dw) * this.ax, y = (H - dh) * this.ay;
      tg.imageSmoothingEnabled = true;
      tg.imageSmoothingQuality = 'high';
      tg.drawImage(s.el, x, y, dw, dh);
      this.box = [x / DPR, y / DPR, dw / DPR, dh / DPR];
    }
    if (!into) this.lvOk = false;
  }
  // les pavés, du plus fin au plus gros : chaque taille se calcule à partir de la précédente (moyenne propre).
  // Seulement quand un tirage en a besoin : une vidéo qui passe sans tirage n'en a pas l'usage.
  levels() {
    if (this.lvOk) return;
    this.lvOk = true;
    const { w, h } = this, W = this.tgt.width, H = this.tgt.height;
    for (let i = LV.length - 1; i >= 0; i--) {
      const g = this.lg[i], c = this.lv[i];
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      if (i === LV.length - 1) g.drawImage(this.tgt, 0, 0, W, H, 0, 0, w / LV[i], h / LV[i]);
      else g.drawImage(this.lv[i + 1], 0, 0, w / LV[i + 1], h / LV[i + 1], 0, 0, w / LV[i], h / LV[i]);
    }
  }
  flat() {
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.drawImage(this.tgt, 0, 0);
  }
  // pose une image d'un coup, sans tirage (la feuille qui tombe vient de la déposer)
  put(m) {
    this.want = m;
    if (this.cur && this.cur.vid && this.cur !== m) this.cur.el.pause();
    this.cur = m;
    this.tr = null;
    if (m && m.vid) { this.play(); if (!m.ready) m.cbs.push(() => { if (this.cur === m) wake(); }); }
    this.compose();
    if (this.onBox) this.onBox(this.box);
    this.flat();
    wake();
  }
  // montre un média (ou rien : la toile se vide en pavés), avec un passage au choix
  show(m, dur, mode = 'pav') {
    if (m === this.want) return;
    this.want = m;
    const go = () => {
      if (this.want !== m) return;
      // ce qui est à l'écran devient le fond, même au milieu d'un tirage : on enchaîne sans saut
      this.sg.setTransform(1, 0, 0, 1, 0, 0);
      this.sg.clearRect(0, 0, this.snap.width, this.snap.height);
      this.sg.drawImage(this.cv, 0, 0);
      const ob = this.box;
      if (this.cur && this.cur.vid && this.cur !== m) this.cur.el.pause();
      this.cur = m;
      if (m && m.vid) { try { m.el.currentTime = 0; } catch (e) { /* pas encore prête */ } this.play(); }
      this.compose();
      if (this.onBox) this.onBox(this.box);
      const md = this.box ? mode : 'pav';
      this.tr = { t0: performance.now(), dur: dur || (md === 'pav' ? this.dur : DUR[md]), a: Math.random() * Math.PI * 2, s: Math.random() * 100, mode: md, ob: ob || this.box };
      this.order();
      if (md === 'chute') this.prepChute();
      else if (md === 'copie') this.prepCopie();
      wake();
    };
    if (!m || m.ready || (m.poster && m.poster.ready)) go();
    else { m.cbs.push(go); if (m.poster) m.poster.cbs.push(go); }
  }
  order() {
    const { w, h } = this, B = LV[0], nx = Math.ceil(w / B), ny = Math.ceil(h / B), { a, s } = this.tr;
    const dx = Math.cos(a), dy = Math.sin(a), nrm = Math.abs(dx) * w + Math.abs(dy) * h || 1;
    const d = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const rr = (((i + 0.5) * B - w / 2) * dx + ((j + 0.5) * B - h / 2) * dy) / nrm + 0.5;
      d[j * nx + i] = (rr * 0.62 + hash(i, j, s) * 0.38) * 0.58;
    }
    this.bl = { nx, ny, d };
  }
  // une toile de travail, de la taille de l'écran de la toile
  work() {
    if (!this.tmp || this.tmp.width !== this.cv.width || this.tmp.height !== this.cv.height) { this.tmp = mk(this.cv.width, this.cv.height); this.tmpg = this.tmp.getContext('2d'); }
    return this.tmpg;
  }
  // — la chute : les pavés de l'image d'avant qui portaient quelque chose —
  prepChute() {
    const { nx, ny, d } = this.bl, B = LV[0], t = mk(nx, ny), tg = t.getContext('2d', { willReadFrequently: true });
    tg.imageSmoothingEnabled = true;
    tg.drawImage(this.snap, 0, 0, this.snap.width, this.snap.height, 0, 0, this.w / B, this.h / B);
    const a = tg.getImageData(0, 0, nx, ny).data;
    this.tr.fall = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (a[(j * nx + i) * 4 + 3] < 6) continue;
      this.tr.fall.push({ i, j, r: d[j * nx + i] * 0.9, vx: rnd(-70, 70) + (i / nx - 0.5) * 160, vy: -rnd(30, 240), vr: rnd(-7, 7) });
    }
    if (this.tr.fall.length) sfx.fall(0.05, 0.55);
  }
  dChute(p) {
    const g = this.g, T = this.tr, tt = p * T.dur, B = LV[0];
    // la nouvelle image, en pavés, à mesure que les anciens partent
    this.pav((tt - 0.12) * 0.84, 0.756, true);
    // les anciens pavés : en place, puis ils tombent en tournant
    g.imageSmoothingEnabled = true;
    const s = B * DPR;
    for (const b of T.fall) {
      const x0 = b.i * B, y0 = b.j * B, dt = tt - b.r;
      if (dt <= 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.snap, x0 * DPR, y0 * DPR, s, s, x0 * DPR, y0 * DPR, s, s); continue; }
      const x = x0 + B / 2 + b.vx * dt, y = y0 + B / 2 + b.vy * dt + 1500 * dt * dt;
      if (y - B > this.h) continue;
      g.setTransform(DPR, 0, 0, DPR, x * DPR, y * DPR);
      g.rotate(b.vr * dt);
      g.drawImage(this.snap, x0 * DPR, y0 * DPR, s, s, -B / 2, -B / 2, B, B);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  // — la photocopie : la copie en noir et blanc, tramée, avec deux traînées du tambour —
  prepCopie() {
    const cs = 2, w = Math.ceil(this.w / cs), h = Math.ceil(this.h / cs), c = mk(w, h), cg = c.getContext('2d', { willReadFrequently: true });
    cg.drawImage(this.tgt, 0, 0, this.tgt.width, this.tgt.height, 0, 0, this.w / cs, this.h / cs);
    const id = cg.getImageData(0, 0, w, h), d = id.data;
    const st = [rnd(0.1, 0.9), rnd(0.1, 0.9)].map((x) => Math.round(x * w));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (d[o + 3] < 110) { d[o + 3] = 0; continue; }
      let l = (0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2]) / 255;
      l = clamp((l - 0.5) * 1.55 + 0.56);
      if (st.some((sx) => Math.abs(x - sx) < 1)) l *= 0.72;
      const ink = l < (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      d[o] = ink ? 24 : 246; d[o + 1] = ink ? 24 : 245; d[o + 2] = ink ? 22 : 240; d[o + 3] = 255;
    }
    cg.putImageData(id, 0, 0);
    this.copy = c;
    sfx.scan(0, 0.5 * this.tr.dur);
  }
  // la couleur qui revient, case par case de la trame : k cases sur 16
  pat(k) {
    if (!this.pats) this.pats = [];
    if (!this.pats[k]) {
      const c = Math.max(1, Math.round(2 * DPR)), t = mk(4 * c, 4 * c), tg = t.getContext('2d');
      tg.fillStyle = '#000';
      BAYER.forEach((v, q) => { if (v < k) tg.fillRect((q % 4) * c, ((q / 4) | 0) * c, c, c); });
      this.pats[k] = this.g.createPattern(t, 'repeat');
    }
    return this.pats[k];
  }
  dCopie(p) {
    const g = this.g, T = this.tr, b = this.box, ob = T.ob || b, W = this.cv.width, H = this.cv.height;
    const top = Math.min(b[1], ob[1]), bot = Math.max(b[1] + b[3], ob[1] + ob[3]), lf = Math.min(b[0], ob[0]), rg = Math.max(b[0] + b[2], ob[0] + ob[2]);
    const s = ease.io3(clamp(p / 0.5)), Y = top - 10 + (bot - top + 20) * s, YD = clamp(Math.round(Y * DPR), 0, H);
    // devant la lumière, l'ancienne image ; derrière, la copie
    if (YD < H) g.drawImage(this.snap, 0, YD, W, H - YD, 0, YD, W, H - YD);
    if (YD > 0) {
      g.save();
      g.beginPath();
      g.rect(0, 0, W, YD);
      g.clip();
      g.imageSmoothingEnabled = false;
      g.drawImage(this.copy, 0, 0, this.copy.width * 2 * DPR, this.copy.height * 2 * DPR);
      g.imageSmoothingEnabled = true;
      const k = Math.floor(clamp((p - 0.58) / 0.34) * 16);
      if (k >= 16) g.drawImage(this.tgt, 0, 0);
      else if (k > 0) {
        const t = this.work();
        t.globalCompositeOperation = 'source-over';
        t.clearRect(0, 0, W, H);
        t.drawImage(this.tgt, 0, 0);
        t.globalCompositeOperation = 'destination-in';
        t.fillStyle = this.pat(k);
        t.fillRect(0, 0, W, H);
        t.globalCompositeOperation = 'source-over';
        g.drawImage(this.tmp, 0, 0);
      }
      g.restore();
    }
    // la barre de lumière verte de la machine
    if (p < 0.52) {
      g.setTransform(DPR, 0, 0, DPR, 0, 0);
      g.globalCompositeOperation = 'screen';
      const gr = g.createLinearGradient(0, Y - 46, 0, Y + 26);
      gr.addColorStop(0, 'rgba(150,255,200,0)');
      gr.addColorStop(0.64, 'rgba(190,255,220,.75)');
      gr.addColorStop(0.7, 'rgba(250,255,252,1)');
      gr.addColorStop(1, 'rgba(150,255,200,0)');
      g.fillStyle = gr;
      g.fillRect(lf - 6, Y - 46, rg - lf + 12, 72);
      g.globalCompositeOperation = 'source-over';
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
  }
  // les pavés de la nouvelle image, chacun à son étape. q : l'avancée ; k : l'étirement des départs
  pav(q, k = 1, base) {
    this.levels();
    const g = this.g, B = LV[0], { nx, ny, d } = this.bl;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!base) g.drawImage(this.snap, 0, 0);
    g.imageSmoothingEnabled = false;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const lp = (q - d[j * nx + i] * k) / 0.42;
      if (lp <= 0) continue;
      const x0 = i * B, y0 = j * B, x1 = Math.min(this.w, x0 + B), y1 = Math.min(this.h, y0 + B);
      const X0 = Math.round(x0 * DPR), Y0 = Math.round(y0 * DPR), X1 = Math.round(x1 * DPR), Y1 = Math.round(y1 * DPR);
      if (!base) g.clearRect(X0, Y0, X1 - X0, Y1 - Y0);
      const st = Math.floor(lp * 5);
      if (st >= LV.length) g.drawImage(this.tgt, X0, Y0, X1 - X0, Y1 - Y0, X0, Y0, X1 - X0, Y1 - Y0);
      else { const c = LV[st]; g.drawImage(this.lv[st], x0 / c, y0 / c, (x1 - x0) / c, (y1 - y0) / c, X0, Y0, X1 - X0, Y1 - Y0); }
    }
    g.imageSmoothingEnabled = true;
  }
  draw(now) {
    const m = this.cur, live = !!(m && m.vid && m.ready);
    if (live && !this.tr) {
      // une vidéo, sans tirage : redessinée à chaque nouvelle image. Si le navigateur ne les compte pas
      // (ou a cessé de les compter depuis un moment), on redessine à chaque tour, comme avant.
      const counted = m.nt !== undefined && now - m.nt < 120;
      // (la toile de travail n'est pas tenue à jour ici : tout tirage commence par la refaire)
      if (!counted || m.nf !== this.vf || m !== this.vm) { this.vm = m; this.vf = m.nf; this.compose(this.g); }
      return true;
    }
    this.vm = null;
    if (live) this.compose();
    if (!this.tr) return false;
    const T = this.tr, p = (now - T.t0) / 1000 / T.dur;
    if (p >= 1) { this.tr = null; this.flat(); return live; }
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    if (T.mode === 'chute') this.dChute(p);
    else if (T.mode === 'copie') this.dCopie(p);
    else this.pav(p);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return true;
  }
  // le point (en px de la page) tombe-t-il sur l'image ?
  hit(x, y) {
    if (!this.box) return false;
    const r = this.rect(), [bx, by, bw, bh] = this.box;
    return x >= r.left + bx && x <= r.left + bx + bw && y >= r.top + by && y <= r.top + by + bh;
  }
}

// les images d'un projet défilent toutes seules, plus longtemps sur une vidéo.
// Une barre en segments montre où on en est ; elle se remplit par petits crans, comme des pixels.
// Survoler l'image met en pause ; cliquer un segment va à cette image. Dans un projet, les images passent en pavés.
let FI = null; // la fiche ouverte
class Cycle {
  constructor(frame, bar) {
    Object.assign(this, { frame, bar, p: -1, k: 0, el: 0, run: false, paused: false, lt: 0, raf: 0 });
    this.tick = this.tick.bind(this);
    if (bar) bar.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      haptic.tap();
      sfx.tick();
      this.go(+b.dataset.k);
    });
  }
  dwell() { return P[this.p].m[this.k].startsWith('v:') ? 7.5 : 3.6; }
  // affiche un projet (k : l'image de départ), sans forcément lancer le défilement
  set(p, k = 0, mode = 'pav') {
    this.p = p;
    this.k = k;
    this.el = mode === 'pav' ? 0 : -(DUR[mode] - 0.9); // un passage plus long laisse l'image autant à l'écran
    this.frame.show(media(P[p].m[k]), undefined, mode);
    media(P[p].m[(k + 1) % P[p].m.length]); // la suivante se charge pendant ce temps
    this.segs(true);
  }
  start(p, k, mode) {
    if (p !== this.p || k !== undefined) this.set(p, k ?? 0, mode);
    this.run = true;
    this.lt = 0;
    if (!this.raf) this.raf = requestAnimationFrame(this.tick);
  }
  stop() { this.run = false; cancelAnimationFrame(this.raf); this.raf = 0; }
  go(k, auto) {
    const l = P[this.p].m;
    this.k = (k + l.length) % l.length;
    this.el = 0;
    this.frame.show(media(l[this.k]), 0.75);
    media(l[(this.k + 1) % l.length]);
    this.segs();
    if (auto) sfx.tick(0.55);
  }
  segs(rebuild) {
    const b = this.bar;
    if (!b) return;
    const n = P[this.p].m.length;
    if (rebuild || b.childElementCount !== n) b.innerHTML = Array.from({ length: n }, (_, i) => `<button type="button" data-k="${i}" aria-label="Image ${i + 1} sur ${n}"><i></i></button>`).join('');
    [...b.children].forEach((s, i) => {
      s.classList.toggle('on', i === this.k);
      s.firstChild.style.transform = `scaleX(${i < this.k ? 1 : 0})`;
    });
  }
  tick(now) {
    this.raf = 0;
    if (!this.run) return;
    const dt = this.lt ? Math.min(0.1, (now - this.lt) / 1000) : 0;
    this.lt = now;
    if (!this.paused && !FI && this.frame.vis && !document.hidden) this.el += dt;
    const d = this.dwell();
    const q = Math.floor(clamp(this.el / d) * 24);
    if (this.bar && this.bar.children[this.k] && (q !== this.bq || this.k !== this.bk)) { this.bq = q; this.bk = this.k; this.bar.children[this.k].firstChild.style.transform = `scaleX(${q / 24})`; }
    if (this.el >= d) this.go(this.k + 1, true);
    this.raf = requestAnimationFrame(this.tick);
  }
}

// ——— la pastille noire au-dessus d'une image ———
let tagOn = false;
const tagAt = (txt, x, y) => {
  if (txt) { tagOn = true; cursor.set(txt, x, y); } else if (tagOn) { tagOn = false; cursor.set('', x, y); }
};
let toastEl = null, toastT = 0;
const toast = (i) => {
  if (!toastEl) { toastEl = document.createElement('p'); toastEl.className = 'ls-toast'; document.body.appendChild(toastEl); }
  toastEl.textContent = `${P[i].t} : la fiche projet arrive à l’étape 7`;
  toastEl.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
};
// étape 7 : chaque projet a sa fiche (projet.html#p=…)
const SLUG = ['moire', 'carte-postale', 'champitheque', 'gnaf', 'dalton', 'microunivers-3d', 'poesie-des-formes', 'bordeaux-detours', 'langue-des-oiseaux', 'court-metrage', 'amosia', 'just-one-a-cigarette', 'chimere-coulee'];
const FICHE = (i) => `/projet/${SLUG[i]}`;
const ARROW = '<svg viewBox="0 0 5 5" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 0h1v1H2zM3 1h1v1H3zM0 2h5v1H0zM3 3h1v1H3zM2 4h1v1H2z"/></svg>';
const small = () => matchMedia('(max-width: 820px), (max-aspect-ratio: 9/10)').matches;
const segBar = (cls = '') => `<div class="ls-seg ${cls}" role="group" aria-label="Images du projet"></div>`;

// ——— au survol d'une image : la main, et la pastille « Voir le projet » ———
const hover = (el, fr, e, on) => {
  el.style.cursor = on ? 'pointer' : '';
  tagAt(on ? 'Voir le projet' : '', e.clientX, e.clientY);
};
const unhover = (el, e) => { el.style.cursor = ''; tagAt('', e.clientX, e.clientY); };

// ——————————————————————————————————————————————————————————————
// L'OUVERTURE — cliquer une image l'agrandit à tout l'écran : elle grossit en pixels, se réimprime nette,
// puis la fiche monte par-dessous, comme une feuille. (La vraie fiche projet arrive à l'étape 7.)
// ——————————————————————————————————————————————————————————————
const openFiche = (i, fr) => {
  if (FI || !fr.box) return;
  tagAt('', 0, 0);
  const m = fr.cur, b = fr.box, r0 = fr.rect(), A = [r0.left + b[0], r0.top + b[1], b[2], b[3]];
  const S = mk(Math.max(1, Math.round(b[2] * DPR)), Math.max(1, Math.round(b[3] * DPR)));
  S.getContext('2d').drawImage(fr.tgt, b[0] * DPR, b[1] * DPR, b[2] * DPR, b[3] * DPR, 0, 0, S.width, S.height);
  const [bg, fg] = O.te === '0' ? BASE : TINT[2][i], p = P[i];
  const el = document.createElement('div');
  el.className = 'ls-open';
  el.style.setProperty('--fbg', bg);
  el.style.setProperty('--ffg', fg);
  el.innerHTML = `<div class="lo-bg"></div><canvas></canvas>
    <button class="lo-x" type="button">Fermer</button>
    <div class="lo-sheet" role="dialog" aria-modal="true" aria-label="${p.t}">
      <h3 class="lo-t"><span>${p.t}</span></h3>
      <p class="lo-d">${p.d}</p>
      <p class="lo-m">${p.k}, ${p.y} · ${p.c}</p>
      <a class="lo-n lo-go" href="${FICHE(i)}">Voir la fiche <span aria-hidden="true">→</span></a>
    </div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('ls-lock');
  const back = document.activeElement;
  const cv = $('canvas', el), g = cv.getContext('2d'), W = innerWidth, Hh = innerHeight;
  const big = new Frame(cv, { fit: 'cover' });
  big.size(W, Hh);
  const sc = Math.max(W / b[2], Hh / b[3]), B = [(W - b[2] * sc) / 2, (Hh - b[3] * sc) / 2, b[2] * sc, b[3] * sc];
  const tiny = mk(), tg = tiny.getContext('2d');
  const st = { raf: 0, tm: 0, done: false };
  FI = st;
  sfx.open();
  const t0 = performance.now(), D1 = 0.68;
  // elle grandit, en pixels de plus en plus gros
  const grow = (now) => {
    if (FI !== st) return;
    const t = clamp((now - t0) / 1000 / D1), e = ease.io3(t), px = 2 + 22 * ease.io3(clamp(t * 1.25));
    const R = A.map((v, k) => v + (B[k] - v) * e);
    $('.lo-bg', el).style.opacity = e;
    tiny.width = Math.max(1, Math.round(R[2] / px));
    tiny.height = Math.max(1, Math.round(R[3] / px));
    tg.imageSmoothingEnabled = true;
    tg.imageSmoothingQuality = 'high';
    tg.drawImage(S, 0, 0, tiny.width, tiny.height);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(tiny, R[0] * DPR, R[1] * DPR, R[2] * DPR, R[3] * DPR);
    g.imageSmoothingEnabled = true;
    if (t < 1) { st.raf = requestAnimationFrame(grow); return; }
    // puis elle se réimprime nette, et la fiche arrive
    big.show(m, 1.05);
    st.tm = setTimeout(() => {
      el.classList.add('lo-in');
      if (O.tx === '2') setTimeout(() => FI === st && printText($('.lo-t span', el), fg, 0.8), 380);
    }, 700);
  };
  st.raf = requestAnimationFrame(grow);
  const close = () => {
    if (st.done) return;
    st.done = true;
    cancelAnimationFrame(st.raf);
    clearTimeout(st.tm);
    el.classList.remove('lo-in');
    el.classList.add('out');
    removeEventListener('keydown', key);
    setTimeout(() => {
      big.destroy();
      el.remove();
      document.documentElement.classList.remove('ls-lock');
      FI = null;
      fr.play();
      if (back && back.focus) back.focus({ preventScroll: true });
    }, 420);
  };
  const key = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', key);
  $('.lo-x', el).addEventListener('click', close);
  cv.addEventListener('click', close);
  $('.lo-x', el).focus({ preventScroll: true });
  // « Voir la fiche » : la vue agrandie part, la fiche la reprend (passage.js)
  prefetch(FICHE(i));
  $('.lo-go', el).addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    // le retour arrière ramène à la liste, et si la page se recharge, sur ce projet (comme « ← Index »)
    if (!LABO && location.hash !== '#ls') history.replaceState(history.state, '', '#ls');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    if (st.done) return;
    st.done = true;
    clearTimeout(st.tm);
    removeEventListener('keydown', key);
    depart(i, el, cv, big, bg, fg, fr);
  });
};

// ——————————————————————————————————————————————————————————————
// LE DÉPART vers la fiche : la feuille monte et couvre l'image, le titre reste à sa place ;
// la fiche le reprend là (passage.js) et en recompose le grand titre, lettre à lettre
// ——————————————————————————————————————————————————————————————
const EZ = 'cubic-bezier(.7,0,.2,1)';
const depart = (i, el, cv, big, bg, fg, fr) => {
  const href = FICHE(i), sheet = $('.lo-sheet', el), t = $('.lo-t', el);
  const out = (n) => n && n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' });
  // sous la feuille, de sa couleur : elle semble grandir vers le haut
  const cover = document.createElement('div');
  cover.className = 'lo-cover';
  el.insertBefore(cover, sheet);
  const top = sheet.getBoundingClientRect().top;
  cover.animate([{ clipPath: `inset(${top}px 0 0 0)` }, { clipPath: 'inset(0 0 0 0)' }], { duration: 680, easing: EZ, fill: 'forwards' });
  cv.animate([{ transform: 'none' }, { transform: 'translateY(-9%)' }], { duration: 680, easing: EZ, fill: 'forwards' });
  ['.lo-d', '.lo-m', '.lo-go', '.lo-x'].forEach((q) => out($(q, el)));
  setTimeout(() => {
    leave({ s: SLUG[i], bg, fg, g: measureTitle(t) });
    // au retour arrière (page gardée en mémoire), on retrouve l'index, la vue fermée
    addEventListener('pageshow', (e) => {
      if (!e.persisted) return;
      big.destroy();
      el.remove();
      document.documentElement.classList.remove('ls-lock');
      FI = null;
      fr.play();
    }, { once: true });
    location.href = href;
  }, 700);
};

// ——————————————————————————————————————————————————————————————
// UN GESTE = UN PROJET
// Quand la section occupe l'écran, un coup de molette, de trackpad, de doigt ou de flèche du clavier
// passe au projet suivant et s'y pose, quelle que soit sa force. L'élan qui suit est ignoré.
// Au premier et au dernier projet, le geste vers l'extérieur rend la main à la page.
// En arrivant dans la section, on se pose sur le premier (ou le dernier) projet.
// Au doigt, chaque projet donne une petite vibration.
// ——————————————————————————————————————————————————————————————
function stepper(root, sig, anchors) {
  let tw = null, last = 0, used = false, acc = 0, peak = 0, prev = 0, stepAt = 0, wasIn = false;
  let touching = false, ty = 0, tIn = false, tDec = 0, tK = -1;
  const engaged = () => { const r = root.getBoundingClientRect(); return r.top <= 2 && r.bottom >= innerHeight - 2; };
  // le projet visé dans un sens : le suivant si on est posé, sinon le prochain dans ce sens
  const target = (dir) => {
    const a = anchors(), y = scrollY;
    let k = 0;
    a.forEach((v, i) => { if (Math.abs(v - y) < Math.abs(a[k] - y)) k = i; });
    if (Math.abs(a[k] - y) <= 6) return k + dir;
    if (dir > 0) return a.findIndex((v) => v > y + 6);
    for (let i = a.length - 1; i >= 0; i--) if (a[i] < y - 6) return i;
    return -1;
  };
  const inRange = (k) => k >= 0 && k < anchors().length;
  const go = (k) => {
    const y = anchors()[k];
    if (tw) tw.kill();
    const o = { y: scrollY };
    stepAt = performance.now();
    tw = gsap.to(o, { y, duration: 0.85, ease: 'power3.inOut', onUpdate: () => scrollTo({ top: o.y, behavior: 'instant' }), onComplete: () => { tw = null; } });
  };
  addEventListener('wheel', (e) => {
    if (FI || e.ctrlKey || (!tw && !engaged())) return;
    const now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1), ad = Math.abs(d);
    if (!d) return;
    if (now - last > 180) { used = false; acc = 0; peak = 0; }
    // un nouveau coup pendant l'élan du précédent (l'élan, lui, ne fait que décroître)
    else if (used && !tw && now - stepAt > 650 && (ad > prev * 1.6 + 4 || (ad > peak * 0.6 && ad > 20))) { used = false; acc = 0; peak = 0; }
    last = now; prev = ad; peak = Math.max(peak, ad);
    if (used) { e.preventDefault(); return; }
    if (Math.sign(d) !== Math.sign(acc)) acc = 0;
    acc += d;
    const k = target(Math.sign(d));
    if (!inRange(k)) { if (tw) e.preventDefault(); return; }
    e.preventDefault();
    if (Math.abs(acc) >= 18) { used = true; go(k); }
  }, { passive: false, signal: sig });
  addEventListener('keydown', (e) => {
    if (FI || !engaged() || (e.target.closest && e.target.closest('input, textarea, select'))) return;
    const dn = ['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey);
    const up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey);
    if (!dn && !up) return;
    const k = target(dn ? 1 : -1);
    if (!inRange(k)) return;
    e.preventDefault();
    go(k);
  }, { signal: sig });
  // au doigt : le glissé ne fait pas défiler la page, il passe au projet voisin en relâchant
  addEventListener('touchstart', (e) => { touching = true; ty = e.touches[0].clientY; tIn = engaged(); tDec = 0; tK = -1; }, { passive: true, signal: sig });
  addEventListener('touchmove', (e) => {
    if (FI || tDec === -1) return;
    if (!engaged() && !tw) return;
    const dy = ty - e.touches[0].clientY;
    if (!tDec) {
      if (!tIn) {
        // le doigt vient d'entrer dans la section : on s'arrête sur le projet du bord
        const a = anchors();
        tK = scrollY - a[0] < a[a.length - 1] - scrollY ? 0 : a.length - 1;
        tDec = 1;
      } else {
        if (Math.abs(dy) < 6) { e.preventDefault(); return; }
        tK = target(Math.sign(dy));
        tDec = inRange(tK) ? 1 : -1;
      }
    }
    if (tDec === 1 && e.cancelable) e.preventDefault();
  }, { passive: false, signal: sig });
  addEventListener('touchend', (e) => {
    touching = false;
    const dy = ty - e.changedTouches[0].clientY;
    // la vibration part ici, pendant le geste : c'est la seule façon pour l'iPhone
    if (tDec === 1 && inRange(tK) && (!tIn || Math.abs(dy) > 30)) { go(tK); haptic.tap(); }
    tDec = 0;
  }, { passive: true, signal: sig });
  addEventListener('scroll', () => {
    const inn = engaged();
    if (inn && !wasIn && !tw && !touching) {
      const a = anchors(), y = scrollY, k = y - a[0] < a[a.length - 1] - y ? 0 : a.length - 1;
      // déjà posé sur un projet (« ← Index » depuis sa fiche, retour arrière) : on y reste
      if (!a.some((v) => Math.abs(v - y) <= 4)) { used = true; last = performance.now(); go(k); }
    }
    wasIn = inn;
  }, { passive: true, signal: sig });
  return { go, kill: () => tw && tw.kill() };
}

// ——————————————————————————————————————————————————————————————
// 1 · L'INDEX QUI DÉFILE
// ——————————————————————————————————————————————————————————————
function build1(root, sig, keep) {
  root.className = 'ls ls1';
  root.innerHTML = `<div class="ls-pin">
    <div class="ls-l">
      <p class="ls-lede" aria-live="polite"></p>
      <ol class="ls-names">${P.map((p, i) => `<li data-i="${i}"><button type="button"><span class="ls-t">${p.t}</span></button></li>`).join('')}<span class="ls-ar">${ARROW}</span></ol>
      <p class="ls-meta"></p>
    </div>
    <div class="ls-fig"><div class="ls-cv"><canvas></canvas>${segBar()}</div></div>
  </div>`;
  // le nombre de projets règle la taille des noms (ld.css) : la liste tient toujours dans l'écran
  root.style.setProperty('--n', P.length);
  const per = () => (small() ? 55 : 60);
  const setH = () => { root.style.height = `calc(100vh + ${(P.length - 1) * per()}vh)`; };
  setH();
  const fig = $('.ls-fig', root), cvw = $('.ls-cv', root), bar = $('.ls-seg', root);
  const names = $$('.ls-names li', root), ar = $('.ls-ar', root), meta = $('.ls-meta', root), lede = $('.ls-lede', root);
  const fr = new Frame($('canvas', fig), { fit: 'contain' });
  keep.push(() => fr.destroy());
  // la barre suit l'image : même largeur, juste en dessous
  fr.onBox = (b) => {
    if (!b) return;
    bar.style.transform = `translate(${b[0]}px, ${b[1] + b[3] + 12}px)`;
    bar.style.width = `${b[2]}px`;
  };
  const cyc = new Cycle(fr, bar);
  keep.push(() => cyc.stop());
  const fit = () => { const r = cvw.getBoundingClientRect(); fr.size(r.width, r.height - 30); fr.onBox(fr.box); };
  const top0 = () => root.getBoundingClientRect().top + scrollY;
  const anchors = () => { const t = top0(), s = root.offsetHeight - innerHeight; return P.map((_, i) => t + (i / (P.length - 1)) * s); };
  stepper(root, sig, anchors);
  let act = -1, started = false;
  // une ligne remplace l'autre : l'ancienne monte et sort, la nouvelle arrive par dessous
  // (texte imprimé : la phrase arrive mot à mot, chaque mot sous un pavé d'encre)
  const swap = (box, txt, pr) => {
    const s = document.createElement('span');
    if (pr) { s.className = 'pr'; s.innerHTML = words(txt); } else s.textContent = txt;
    $$(':scope > span', box).forEach((o) => { o.classList.remove('in'); o.classList.add('out'); setTimeout(() => o.remove(), 700); });
    box.appendChild(s);
    requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('in')));
  };
  const printName = (i) => { if (O.tx === '2') printText($('.ls-t', names[i]), inkOf(i)); };
  const moveAr = () => {
    if (act < 0) return;
    const li = names[act];
    ar.style.transform = `translateY(${li.offsetTop + li.offsetHeight / 2}px) translateY(-50%)`;
  };
  const setAct = (i) => {
    if (i === act) return;
    const first = act < 0;
    act = i;
    names.forEach((li, j) => li.classList.toggle('on', j === i));
    moveAr();
    tint(root, i);
    swap(meta, `${P[i].k}, ${P[i].y}`);
    swap(lede, P[i].d, O.tx === '2');
    if (!first) { printName(i); sfx.step(); }
    if (started) cyc.start(i, 0, pmode());
    media(P[Math.min(P.length - 1, i + 1)].m[0]);
  };
  // l'arrivée : la première image s'imprime
  const arrive = () => {
    started = true;
    const i = Math.max(0, act);
    printName(i);
    cyc.start(i, 0, pmode());
  };
  const onScroll = () => {
    const r = root.getBoundingClientRect(), q = clamp(-r.top / Math.max(1, r.height - innerHeight));
    if (!started && r.top < innerHeight * 0.55) arrive();
    setAct(Math.round(q * (P.length - 1)));
  };
  let sr = 0;
  addEventListener('scroll', () => { if (!sr) sr = requestAnimationFrame(() => { sr = 0; onScroll(); }); }, { passive: true, signal: sig });
  addEventListener('resize', () => { setH(); fit(); moveAr(); onScroll(); }, { signal: sig });
  // cliquer un nom y va ; recliquer le projet affiché l'ouvre
  names.forEach((li, i) => li.firstChild.addEventListener('click', () => {
    if (i === act) return openFiche(i, fr);
    gsap.to({ y: scrollY }, { y: anchors()[i], duration: 0.9, ease: 'power3.inOut', onUpdate() { scrollTo({ top: this.targets()[0].y, behavior: 'instant' }); } });
  }, { signal: sig }));
  fig.addEventListener('click', (e) => { if (fr.hit(e.clientX, e.clientY)) openFiche(act, fr); }, { signal: sig });
  fig.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const on = fr.hit(e.clientX, e.clientY) && !FI;
    cyc.paused = on;
    bar.classList.toggle('paused', on);
    hover(fig, fr, e, on);
  }, { signal: sig });
  fig.addEventListener('pointerleave', (e) => { cyc.paused = false; bar.classList.remove('paused'); unhover(fig, e); }, { signal: sig });
  document.fonts.ready.then(() => { fit(); moveAr(); onScroll(); });
  fit();
  media(P[0].m[0]);
  // l'arrivée sur #ls (« ← Index » depuis une fiche) : on se pose tout de suite sur le projet qu'on vient
  // de voir (sinon le premier), avant que la liste ne s'affiche sur un autre
  const at = !LABO && location.hash === '#ls' ? Math.max(0, SLUG.indexOf(lastShown())) : -1;
  if (at >= 0) scrollTo({ top: anchors()[at], behavior: 'instant' });
  setAct(Math.max(0, at));
  onScroll();
  return {
    // ld.js nous rend la main une fois la page posée (polices chargées) : on se recale sur ce projet,
    // et la liste relit sa position (rien ne garantit qu'un événement « scroll » suive)
    land() {
      scrollTo({ top: anchors()[Math.max(0, at)], behavior: 'instant' });
      onScroll();
      return true;
    },
    // le labo montre tout de suite le réglage choisi
    demo(k) {
      const i = Math.max(0, act);
      if (k === 'pas' && started) { fr.want = null; cyc.start(i, 0, pmode()); }
      if (k === 'tx') { swap(lede, P[i].d, O.tx === '2'); printName(i); }
      if (k === 'te') tint(root, i);
    },
  };
}

// ——————————————————————————————————————————————————————————————
// 2 · LA LISTE AU SURVOL
// ——————————————————————————————————————————————————————————————
function build2(root, sig, keep) {
  root.className = 'ls ls2' + (HOVER ? '' : ' touch');
  root.style.height = '';
  root.innerHTML = `<div class="ls-head"><h2 class="ls-h">Index</h2><p class="mono">${pad2l(P.length)} projets · 2025 — 2026</p></div>
    <ol class="ls-rows">${P.map((p, i) => `<li class="ls-row" data-i="${i}" style="--d:${i * 70}ms"><button type="button">
      <span class="ls-n mono">${p.n}</span><span class="ls-t"><span>${p.t}</span></span><span class="ls-k">${p.k}</span><span class="ls-y mono">${p.y}</span>
      ${HOVER ? '' : `<img class="ls-th" src="${thumb(p.m[0])}" alt="" loading="lazy">`}</button></li>`).join('')}</ol>
    <canvas class="ls-float" aria-hidden="true"></canvas>`;
  const rows = $$('.ls-row', root), list = $('.ls-rows', root), cv = $('.ls-float', root);
  const io = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.3 });
  rows.forEach((r) => io.observe(r));
  keep.push(() => io.disconnect());
  rows.forEach((r, i) => r.firstElementChild.addEventListener('click', () => { location.href = FICHE(i); }, { signal: sig }));
  if (!HOVER) return;
  const fr = new Frame(cv, { fit: 'contain', dur: 0.7 });
  keep.push(() => fr.destroy());
  const cyc = new Cycle(fr);
  keep.push(() => cyc.stop());
  const fit = () => { const w = clamp(innerWidth * 0.24, 220, 400); fr.size(w, w * 1.22); };
  fit();
  addEventListener('resize', fit, { signal: sig });
  let cur = -1, px = -999, py = -999, x = innerWidth / 2, y = innerHeight / 2, rot = 0, lt = 0, fl = 0, inside = false;
  const follow = (now) => {
    fl = 0;
    const dt = Math.min(0.05, lt ? (now - lt) / 1000 : 0.016);
    lt = now;
    const k = 1 - Math.exp(-dt * 9), ox = x;
    x += (px - x) * k;
    y += (py - y) * k;
    rot += (clamp((x - ox) * 0.35, -9, 9) - rot) * (1 - Math.exp(-dt * 7));
    cv.style.transform = `translate3d(${x - fr.w / 2}px, ${y - fr.h / 2}px, 0) rotate(${rot}deg)`;
    if (Math.abs(px - x) + Math.abs(py - y) + Math.abs(rot) > 0.15) fl = requestAnimationFrame(follow); else lt = 0;
  };
  const kick = () => { if (!fl) fl = requestAnimationFrame(follow); };
  const setRow = (i) => {
    if (i === cur) return;
    cur = i;
    rows.forEach((r, j) => r.classList.toggle('on', j === i));
    root.classList.toggle('hov', i >= 0);
    if (i >= 0) cyc.start(i); else { cyc.stop(); fr.show(null, 0.6); }
  };
  const at = (cx, cy) => {
    const el = document.elementFromPoint(cx, cy), r = el && el.closest('.ls-row');
    return r && root.contains(r) ? +r.dataset.i : -1;
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (!inside) { x = e.clientX; y = e.clientY; }
    px = e.clientX; py = e.clientY;
    const i = at(px, py);
    inside = i >= 0;
    setRow(i);
    tagAt(i >= 0 ? 'Voir le projet' : '', px, py);
    kick();
  }, { passive: true, signal: sig });
  addEventListener('scroll', () => {
    if (px < 0) return;
    const i = at(px, py);
    setRow(i);
    tagAt(i >= 0 ? 'Voir le projet' : '', px, py);
  }, { passive: true, signal: sig });
  document.documentElement.addEventListener('mouseleave', () => { setRow(-1); tagAt('', px, py); }, { signal: sig });
  keep.push(() => { cancelAnimationFrame(fl); tagAt('', px, py); });
}

// ——————————————————————————————————————————————————————————————
// 3 · LE RAIL
// ——————————————————————————————————————————————————————————————
function build3(root, sig, keep) {
  const paper = O.pa === '2';
  root.className = `ls ls3${paper ? ' pa2' : ''}`;
  root.innerHTML = `<div class="ls-pin">
    <div class="ls-rail">
      ${P.map((p, i) => `<figure class="ls-card" data-i="${i}"><div class="ls-im"><canvas></canvas></div>${segBar()}
        <figcaption><b>${p.t}</b><span>${p.k}, ${p.y}</span></figcaption></figure>`).join('')}
    </div>
  </div>`;
  const rail = $('.ls-rail', root), cards = $$('.ls-card', root), ims = cards.map((c) => $('.ls-im', c));
  const frs = cards.map((c) => new Frame($('canvas', c), { fit: 'contain', dur: 0.95 }));
  keep.push(() => frs.forEach((f) => f.destroy()));
  const cycs = frs.map((f, i) => new Cycle(f, $('.ls-seg', cards[i])));
  keep.push(() => cycs.forEach((c) => c.stop()));
  // en papier : chaque image est une feuille, avec sa marge
  const papers = paper ? frs.map((f, i) => new Paper(f.cv, ims[i])) : null;
  keep.push(() => papers && papers.forEach((p) => p.kill()));
  const shown = new Set();
  let span = 0, cen = [];
  const fit = () => {
    const ch = small() ? innerHeight * 0.46 : Math.min(innerHeight * 0.58, innerWidth * 0.42);
    const pm = paper ? Math.round(clamp(Math.min(innerWidth, innerHeight) * 0.024, 8, 22)) : 0;
    const ws = cards.map((c, i) => Math.min(innerWidth * (small() ? 0.8 : 0.6), (ch - 2 * pm) / P[i].r + 2 * pm));
    root.style.setProperty('--pm', pm + 'px');
    cards.forEach((c, i) => {
      c.style.width = ws[i] + 'px';
      frs[i].size(ws[i] - 2 * pm, ch - 2 * pm);
      if (papers) papers[i].size(ws[i], ch, pm);
    });
    // le premier et le dernier projet peuvent se poser au milieu de l'écran
    rail.style.paddingLeft = `${(innerWidth - ws[0]) / 2}px`;
    rail.style.paddingRight = `${(innerWidth - ws[ws.length - 1]) / 2}px`;
    cen = cards.map((c, i) => c.offsetLeft + ws[i] / 2 - innerWidth / 2);
    span = Math.max(0, rail.scrollWidth - innerWidth);
    root.style.height = `${innerHeight + span}px`;
  };
  const top0 = () => root.getBoundingClientRect().top + scrollY;
  const anchors = () => { const t = top0(); return cen.map((c) => t + clamp(c, 0, span)); };
  stepper(root, sig, anchors);
  let x = 0, tx = 0, sk = 0, lt = 0, fl = 0, cur = -1;
  const printCap = (i) => { if (O.tx === '2') printText($('b', cards[i]), inkOf(i)); };
  // le projet posé au milieu fait défiler ses images ; les autres restent sur la leur
  const setCur = (i) => {
    if (i === cur) return;
    const first = cur < 0;
    if (cur >= 0) { cycs[cur].stop(); cards[cur].classList.remove('on'); }
    cur = i;
    cards[i].classList.add('on');
    tint(root, i);
    if (!first) { printCap(i); sfx.step(); }
    if (shown.has(i)) cycs[i].start(i);
  };
  const tick = (now) => {
    fl = 0;
    const dt = Math.min(0.05, lt ? (now - lt) / 1000 : 0.016);
    lt = now;
    const ox = x;
    x += (tx - x) * (1 - Math.exp(-dt * 10));
    if (papers) {
      // le papier ondule avec la vitesse du rail (plus de penché)
      const v = clamp((x - ox) / dt / 2600, -1, 1);
      if (Math.abs(v) > 0.02) cards.forEach((c, i) => { const r = c.getBoundingClientRect(); if (r.right > -100 && r.left < innerWidth + 100) papers[i].push(v); });
    } else {
      sk += (clamp((x - ox) * 0.04, -4, 4) - sk) * (1 - Math.exp(-dt * 10));
      cards.forEach((c) => { c.style.transform = `skewX(${sk}deg)`; });
    }
    rail.style.transform = `translate3d(${-x}px, 0, 0)`;
    // une carte s'imprime en arrivant à l'écran
    const rr = root.getBoundingClientRect();
    if (rr.top < innerHeight * 0.8 && rr.bottom > 0) cards.forEach((c, i) => {
      if (shown.has(i)) return;
      const r = c.getBoundingClientRect();
      if (r.left < innerWidth * 0.95 && r.right > 0) {
        shown.add(i);
        if (i === cur) { printCap(i); cycs[i].start(i, 0, pmode()); } else cycs[i].set(i, 0, pmode());
      }
    });
    if (Math.abs(tx - x) + Math.abs(sk) > 0.05) fl = requestAnimationFrame(tick); else lt = 0;
  };
  const onScroll = () => {
    const r = root.getBoundingClientRect();
    tx = clamp(-r.top, 0, span);
    let k = 0;
    cen.forEach((c, i) => { if (Math.abs(clamp(c, 0, span) - tx) < Math.abs(clamp(cen[k], 0, span) - tx)) k = i; });
    setCur(k);
    if (!fl) fl = requestAnimationFrame(tick);
  };
  addEventListener('scroll', onScroll, { passive: true, signal: sig });
  addEventListener('resize', () => { fit(); onScroll(); }, { signal: sig });
  keep.push(() => cancelAnimationFrame(fl));
  cards.forEach((c, i) => {
    c.addEventListener('click', (e) => { if (!e.target.closest('.ls-seg') && i === cur) openFiche(i, frs[i]); else if (!e.target.closest('.ls-seg')) stepTo(i); }, { signal: sig });
    if (!HOVER) return;
    const im = ims[i];
    im.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const on = frs[i].hit(e.clientX, e.clientY) && !FI;
      cycs[i].paused = on;
      hover(im, frs[i], e, on);
    }, { signal: sig });
    im.addEventListener('pointerleave', (e) => { cycs[i].paused = false; unhover(im, e); }, { signal: sig });
  });
  // cliquer une carte de côté l'amène au milieu
  const stepTo = (i) => gsap.to({ y: scrollY }, { y: anchors()[i], duration: 0.9, ease: 'power3.inOut', onUpdate() { scrollTo({ top: this.targets()[0].y, behavior: 'instant' }); } });
  document.fonts.ready.then(() => { fit(); onScroll(); });
  fit();
  media(P[0].m[0]);
  onScroll();
  return {
    demo(k) {
      if (cur < 0) return;
      if (k === 'pas' && shown.has(cur)) { frs[cur].want = null; cycs[cur].start(cur, 0, pmode()); }
      if (k === 'tx') printCap(cur);
      if (k === 'te') tint(root, cur);
    },
  };
}

// ——————————————————————————————————————————————————————————————
// LE LABO — la ligne « Liste », puis les options. Elles n'apparaissent que quand la liste est à l'écran ;
// les réglages du mur se cachent alors (l'étiquette reste : elle sert aux deux).
// ——————————————————————————————————————————————————————————————
const SL = {
  1: { name: 'Index défilant', desc: 'un geste = un projet : la flèche en pixels passe au suivant, ses images s’impriment à droite et défilent seules ; survole l’image pour faire pause, clique un segment pour choisir, clique l’image pour l’ouvrir', b: build1 },
  2: { hide: true, name: 'Liste au survol', desc: 'une ligne par projet ; l’image suit la souris avec la pastille noire', b: build2 },
  3: { hide: true, name: 'Rail', desc: 'un geste = un projet : le rail glisse et pose le suivant au milieu ; ses images défilent seules, survole pour faire pause, clique l’image du milieu pour l’ouvrir', b: build3 },
};
const OPT = {
  pas: ['Passage', {
    1: ['Pavés', 'un projet arrive en pavés qui se divisent jusqu’à l’image nette (comme avant)'],
    3: ['Chute', 'les pavés de l’image d’avant tombent en tournant ; la suivante s’imprime dessous'],
    4: ['Photocopie', 'une barre de lumière passe : la copie sort en noir et blanc tramé, puis la couleur revient, case par case'],
  }],
  tx: ['Texte', {
    1: ['Sobre', 'les textes glissent, sans plus'],
    2: ['Imprimé', 'le nom du projet s’imprime en gros pixels qui s’affinent ; la phrase arrive mot à mot, chaque mot sous un pavé d’encre'],
  }],
  te: ['Teinte', {
    0: ['Sans', 'le fond reste gris clair'],
    1: ['Légère', 'le fond prend une nuance du projet'],
    2: ['Pleine', 'le fond prend la couleur du projet : bleu Moiré, noir Carte postale, crème et vert Champithèque, blanc GNAF, noir et jaune Dalton, brun Microunivers, bleu Poésie'],
  }],
  pa: ['Papier', {
    1: ['Plat', 'les images du rail glissent à plat'],
    2: ['Feuilles', 'chaque image est imprimée sur une feuille : elle ondule quand le rail bouge, puis se repose'],
  }],
};
let L = /^[123]$/.test(H0.get('l') || '') ? H0.get('l') : '1';
window.LS_L = L;
const root = $('#ls');
ROOT = root;
let ac = null, keep = [], API = null, LAST = 'pas';
const build = () => {
  if (ac) ac.abort();
  keep.splice(0).forEach((f) => f());
  ac = new AbortController();
  root.removeAttribute('style');
  API = SL[L].b(root, ac.signal, keep) || null;
  navTint();
};
// l'adresse garde tout ; le mur relit ces réglages quand il écrit la sienne
window.LS_HASH = () => '&' + new URLSearchParams({ l: L, ...O }).toString();
const writeHash = () => {
  if (!LABO) return;
  const h = new URLSearchParams(location.hash.slice(1));
  h.set('l', L);
  for (const k in O) h.set(k, O[k]);
  history.replaceState(null, '', '#' + h.toString());
};
const LAB = $('#lab');
const LAB_LS = false; // liste validée : ses réglages ne s'affichent plus dans la barre d'essai (l'adresse les lit encore)
// les réglages du mur
$$('.lab-g', LAB).forEach((g) => { if (g.querySelector('[data-m], [data-p], [data-s]')) g.classList.add('lab-mur'); });
if (LAB_LS) LAB.querySelector('.lab-rows').lastElementChild.insertAdjacentHTML('beforebegin',
  `<div class="lab-g lab-ls"><span class="lab-k">Liste</span>${Object.entries(SL).map(([k, v]) => (v.hide ? '' : `<button data-l="${k}">${k} · ${v.name}</button>`)).join('')}</div>`
  + Object.entries(OPT).map(([k, [name, v]]) => `<div class="lab-g lab-ls" data-g="${k}"><span class="lab-k">${name}</span>${Object.entries(v).map(([n, [t]]) => `<button data-o="${k}" data-v="${n}">${n} · ${t}</button>`).join('')}</div>`).join('')
  + '<div class="lab-g lab-ls"><span class="lab-k">Sens</span><button data-so title="coupé par défaut ; le bouton en haut à droite fait pareil">♪ Son</button><button data-vi title="au doigt, à chaque projet">≋ Vibration</button></div>');
const capL = $('#capL');
const setCap = () => {
  const [name, v] = OPT[LAST], [t, d] = v[O[LAST]];
  capL.innerHTML = LAB_LS ? `<b>Liste ${L} · ${SL[L].name}</b> — ${SL[L].desc}<br><b>${name} ${O[LAST]} · ${t}</b> — ${d}`
    : `<b>${L === '1' ? 'Liste validée' : 'Écartée, gardée pour mémoire'} · ${SL[L].name}</b> — ${SL[L].desc}<br>pavés · texte imprimé · teinte pleine · son coupé par défaut (le bouton en haut à droite l’allume)`;
  $$('[data-l]', LAB).forEach((b) => b.classList.toggle('on', b.dataset.l === L));
  $$('[data-o]', LAB).forEach((b) => b.classList.toggle('on', O[b.dataset.o] === b.dataset.v));
  $$('[data-so]', LAB).forEach((b) => b.classList.toggle('on', sound.on));
  $$('[data-vi]', LAB).forEach((b) => b.classList.toggle('on', O.vi === '1'));
  const pa = $('[data-g="pa"]', LAB);
  if (pa) pa.hidden = L !== '3';
};
// le bouton son, en haut à droite (ses barres en pixels bougent quand il est allumé)
const SND = $('#snd');
const setSnd = (v) => {
  const on = sound.set(v);
  if (SND) { SND.setAttribute('aria-pressed', String(on)); SND.setAttribute('aria-label', on ? 'Couper le son' : 'Activer le son'); }
  setCap();
  if (on) sfx.step();
};
if (SND) SND.addEventListener('click', () => setSnd(!sound.on));
LAB.addEventListener('click', (e) => {
  const b = e.target.closest('[data-l], [data-o], [data-so], [data-vi]');
  if (!b) return;
  if (b.dataset.l) {
    L = window.LS_L = b.dataset.l;
    writeHash();
    setCap();
    build();
    scrollTo({ top: root.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    return;
  }
  if (b.hasAttribute('data-so')) return setSnd(!sound.on);
  if (b.hasAttribute('data-vi')) {
    O.vi = O.vi === '1' ? '0' : '1';
    haptic.on = O.vi === '1';
    haptic.tap();
    writeHash();
    setCap();
    return;
  }
  const k = b.dataset.o;
  O[k] = b.dataset.v;
  LAST = k;
  writeHash();
  setCap();
  if (k === 'pa') { build(); scrollTo({ top: root.getBoundingClientRect().top + scrollY, behavior: 'instant' }); } else if (API) API.demo(k);
});
// le labo montre les réglages de ce qui est à l'écran
let atLs = null;
const labCtx = () => {
  const r = root.getBoundingClientRect(), on = r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5;
  if (on !== atLs) { atLs = on; LAB.classList.toggle('at-ls', on); }
};
addEventListener('scroll', labCtx, { passive: true });
setCap();
build();
labCtx();
writeHash();
window.LS = { P, O, media, Frame, rebuild: build, sound: setSnd, land: () => !!(API && API.land && API.land()) };
