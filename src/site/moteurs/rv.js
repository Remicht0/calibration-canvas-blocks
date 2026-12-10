// Porté du labo de la refonte (décembre 2026) : voir src/site/README.md.
import { gsap, SplitText } from './gsap.js';
import { LABO } from './labo.js';
// Étape 5 — MIRE devient RÉMI.
// « Je signe MIRE : MI-RÉ, c'est RÉ-MI à l'envers. » En bas de page, la signature se retourne
// et laisse voir qui signe.
// Le défilement ne pilote pas l'animation : il la déclenche. Arrivé à la section, la signature se retourne
// d'un seul geste, à son rythme ; en remontant, elle redevient MIRE et rejouera.
// Règle de « Salut » : le grand bouge de façon fluide, le petit bouge en bitmap (ici, l'accent).
// Huit versions, à comparer dans le labo (ligne « Signature »), et le mélange :
// 1 · Cascade : chaque lettre part à son tour et gagne sa place en arc.
// 2 · Dépli : le geste du logo du header, en grand : plié en bloc, déplié de l'autre côté.
// 3 · Compteur : chaque lettre tourne comme les chiffres du compteur de l'entrée.
// 4 · Volets : le mot pivote en volets ; au revers, RÉMI.
// 5 · Migration : le mot se défait en pavés qui gagnent leur nouvelle place.
// 6 · Réimpression : le mot se réimprime en pavés, comme une image de la liste.
// 7 · Barres : l'étiquette « Mire » en grand.
// 8 · Boucle : MIRE écrit en boucle ; la bande glisse d'une syllabe et on lit RÉMI.
// ★ Mélange : une version au hasard à chaque passage.
// Avec « réduire les animations », RÉMI est posé d'emblée.
import { words, printText, clamp, DPR, mk } from './liste-fx.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = '#f2f2f0';
const rnd = (a, b) => a + Math.random() * (b - a);
const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };

// ——— les lettres : les mêmes que le logo du header (chaque lettre fait 494 × 494) ———
const { GL } = window.HD;
const VB = [0, -260, 2294, 760]; // la place de l'accent au-dessus, et rien de plus
const X0 = { M: 0, I: 600, R: 1200, E: 1800 }; // MIRE
const X1 = { M: 1200, I: 1800, R: 0, E: 600 }; // RÉMI
// l'accent : deux pavés de la graisse des lettres, en escalier, faits de huit petits pavés (coordonnées dans le E)
const ACC = [];
[[206, -140], [300, -234]].forEach(([x, y]) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) ACC.push([x + i * 47, y + j * 47]); });
const glyph = (ch, x, y = 0) => `<path d="${GL[ch].d}" transform="translate(${x - GL[ch].cx} ${y - 3})" fill-rule="evenodd"/>`;
const accent = (x, y = 0, cls = '') => ACC.map(([ax, ay]) => `<rect class="${cls}" x="${x + ax}" y="${y + ay}" width="47.6" height="47.6"/>`).join('');
const wordSvg = (remi) => [...'MIRE'].map((ch) => glyph(ch, (remi ? X1 : X0)[ch])).join('') + (remi ? accent(X1.E) : '');
const P2 = Object.fromEntries([...'MIRE'].map((ch) => [ch, new Path2D(GL[ch].d)]));
// le mot dessiné sur une toile : k px par unité ; (ox, oy) = où tombe l'origine de la boîte
const paintWord = (g, remi, k, ox = 0, oy = 0) => {
  for (const ch of 'MIRE') {
    const x = (remi ? X1 : X0)[ch];
    g.setTransform(k, 0, 0, k, ox + (x - GL[ch].cx - VB[0]) * k, oy + (-3 - VB[1]) * k);
    g.fill(P2[ch], 'evenodd');
  }
  if (remi) {
    g.setTransform(k, 0, 0, k, ox + (X1.E - VB[0]) * k, oy - VB[1] * k);
    // posé (pas en train de s'imprimer) : deux pavés pleins, sans jour entre les petits
    [[206, -140], [300, -234]].forEach(([ax, ay]) => g.fillRect(ax, ay, 94, 94));
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
};
const wordCanvas = (remi, w, h) => {
  const c = mk(Math.round(w * DPR), Math.round(h * DPR)), g = c.getContext('2d');
  g.fillStyle = INK;
  paintWord(g, remi, c.width / VB[2]);
  return c;
};
const svgEl = (vb = VB, cls = '') => {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', vb.join(' '));
  s.setAttribute('aria-hidden', 'true');
  if (cls) s.setAttribute('class', cls);
  return s;
};

// ——— la section ———
const root = $('#rv');
const stage = $('.rv-logo', root);
// le svg de base ne se voit pas : il donne sa place au logo ; chaque version dessine dans un calque posé dessus
const base = svgEl(VB, 'rv-svg');
base.innerHTML = wordSvg(false);
stage.appendChild(base);
const layer = document.createElement('div');
layer.className = 'rv-layer';
layer.setAttribute('aria-hidden', 'true');
stage.appendChild(layer);
// les repères de coupe, aux quatre coins du mot, comme sur une épreuve
const marks = document.createElement('div');
marks.className = 'rv-marks';
marks.innerHTML = '<i></i><i></i><i></i><i></i>';
stage.appendChild(marks);
let BOX = { x: 0, y: 0, w: 1, h: 1, k: 1 };
const fit = () => {
  const sr = stage.getBoundingClientRect(), r = base.getBoundingClientRect();
  const k = Math.min(r.width / VB[2], r.height / VB[3]), w = VB[2] * k, h = VB[3] * k;
  BOX = { x: r.left - sr.left + (r.width - w) / 2, y: r.top - sr.top + (r.height - h) / 2, w, h, k };
  for (const el of [layer, marks]) Object.assign(el.style, { left: `${BOX.x}px`, top: `${BOX.y}px`, width: `${w}px`, height: `${h}px` });
  // les repères serrent le mot (sans la place de l'accent)
  marks.style.setProperty('--t', `${(-VB[1] - 40) * k}px`);
};

// ——————————————————————————————————————————————————————————————
// LES VERSIONS — chacune : mount() pose MIRE, play(tl) remplit une timeline GSAP, end() pose RÉMI, kill() nettoie.
// Règle de « Salut » : le grand bouge de façon fluide, le petit bouge en bitmap (ici, l'accent).
// ——————————————————————————————————————————————————————————————
const V = {};
// des lettres posées une à une, dans un svg qui déborde du mot
const letterSvg = () => {
  const s = svgEl(VB, 'rv-full');
  s.innerHTML = [...'MIRE'].map((ch) => `<g class="L" data-c="${ch}">${glyph(ch, 0)}</g>`).join('') + `<g class="acc">${accent(0, 0, 'a')}</g>`;
  layer.appendChild(s);
  const G = Object.fromEntries($$('.L', s).map((g) => [g.dataset.c, g]));
  const acc = $$('.acc rect', s);
  const put = (ch, x, y) => G[ch].setAttribute('transform', `translate(${x} ${y})`);
  const accAt = (x, y) => $('.acc', s).setAttribute('transform', `translate(${x} ${y})`);
  return { s, G, acc, put, accAt };
};
const hideAcc = (acc) => acc.forEach((a) => { a.style.visibility = 'hidden'; });
const showAcc = (acc) => acc.forEach((a) => { a.style.visibility = 'visible'; });
// l'accent s'imprime : ses huit pavés tombent sur la page dans le désordre, très vite
const printAcc = (tl, rects, at) => {
  [...rects].sort(() => Math.random() - 0.5).forEach((r, i) => tl.set(r, { visibility: 'visible' }, at + i * 0.03));
};

// 1 · Cascade — chaque lettre part à son tour et gagne sa place en arc : MI par-dessus, RE par-dessous
V[1] = {
  name: 'Cascade',
  desc: 'chaque lettre part à son tour, le I et le R en tête, le M et le É derrière ; elles gagnent leur place en arc, MI par-dessus, RE par-dessous. L’accent s’imprime en dernier.',
  mount() {
    this.o = letterSvg();
    for (const ch of 'MIRE') this.o.put(ch, X0[ch], 0);
    this.o.accAt(X0.E, 0);
    hideAcc(this.o.acc);
  },
  play(tl) {
    const { put, accAt, acc } = this.o;
    hideAcc(acc);
    // celle qui part devant est celle qui s'éloigne de sa voisine : les lettres ne se chevauchent jamais
    ['I', 'R', 'M', 'E'].forEach((ch, i) => {
      const S = { x: X0[ch], a: 0 }, peak = ch === 'M' || ch === 'I' ? -330 : 330;
      const up = () => { const y = peak * Math.sin(Math.PI * S.a); put(ch, S.x, y); if (ch === 'E') accAt(S.x, y); };
      tl.to(S, { x: X1[ch], duration: 1.02, ease: 'expo.inOut', onUpdate: up }, i * 0.075)
        .to(S, { a: 1, duration: 1.02, ease: 'power2.inOut', onUpdate: up }, i * 0.075);
    });
    printAcc(tl, acc, 1.2);
  },
  end() { for (const ch of 'MIRE') this.o.put(ch, X1[ch], 0); this.o.accAt(X1.E, 0); showAcc(this.o.acc); },
  kill() { this.o.s.remove(); },
};

// 2 · Dépli — le geste du logo du header : MIRE se plie en bloc (MI sur RE), puis se déplie de l'autre côté
V[2] = {
  name: 'Dépli',
  desc: 'le geste du logo du header, en grand : MIRE se plie en bloc, MI sur RE, puis le bloc se déplie de l’autre côté ; MI tourne vers la droite, RE vers la gauche, et on lit RÉMI.',
  mount() {
    this.o = letterSvg();
    this.S = { f: 0, u: 0 };
    hideAcc(this.o.acc);
    this.draw();
  },
  draw() {
    const { f, u } = this.S, { put, accAt } = this.o, lerp = (a, b, t) => a + (b - a) * t;
    // le pli : vers le bloc centré (MI en haut, RE en bas)
    const mi = { x: lerp(0, 600, f), y: lerp(0, -300, f) }, re = { x: lerp(1200, 600, f), y: lerp(0, 300, f) };
    // le dépli : chaque rangée tourne d'un quart de tour autour du centre du bloc
    const p = (u * Math.PI) / 2;
    mi.x += 600 * Math.sin(p); mi.y = mi.y * Math.cos(p);
    re.x -= 600 * Math.sin(p); re.y = re.y * Math.cos(p);
    put('M', mi.x, mi.y); put('I', mi.x + 600, mi.y);
    put('R', re.x, re.y); put('E', re.x + 600, re.y); accAt(re.x + 600, re.y);
  },
  play(tl) {
    hideAcc(this.o.acc);
    const up = () => this.draw();
    tl.to(this.S, { f: 1, duration: 0.6, ease: 'expo.inOut', onUpdate: up }, 0)
      .to(this.S, { u: 1, duration: 0.8, ease: 'expo.inOut', onUpdate: up }, 0.5);
    printAcc(tl, this.o.acc, 1.12);
  },
  end() { this.S.f = 1; this.S.u = 1; this.draw(); showAcc(this.o.acc); },
  kill() { this.o.s.remove(); },
};

// 3 · Compteur — chaque lettre est une case qui tourne, comme les chiffres du compteur de l'entrée
const ROLL = { 0: 'MEIR', 1: 'IRME', 2: 'RIEM', 3: 'EMRI' }; // de la lettre de MIRE à celle de RÉMI
V[3] = {
  name: 'Compteur',
  desc: 'chaque lettre est une case qui tourne, comme les chiffres du compteur de l’entrée : les cases passent par d’autres lettres et s’arrêtent l’une après l’autre sur RÉMI ; une sur deux tourne dans l’autre sens.',
  mount() {
    const s = svgEl(VB, 'rv-full');
    let h = '<defs>';
    for (let i = 0; i < 4; i++) h += `<clipPath id="rvk${i}"><rect x="${i * 600}" y="0" width="494" height="494"/></clipPath>`;
    h += '</defs>';
    for (let i = 0; i < 4; i++) {
      const seq = ROLL[i], dir = i % 2 ? 1 : -1;
      h += `<g clip-path="url(#rvk${i})"><g class="col" data-dir="${dir}">${[...seq].map((ch, k) => glyph(ch, i * 600, -dir * k * 600)).join('')}</g></g>`;
    }
    h += `<g class="acc">${accent(X1.E, 0, 'a')}</g>`;
    s.innerHTML = h;
    layer.appendChild(s);
    this.s = s;
    this.cols = $$('.col', s);
    this.acc = $$('.acc rect', s);
    hideAcc(this.acc);
  },
  play(tl) {
    hideAcc(this.acc);
    this.cols.forEach((c, i) => tl.fromTo(c, { y: 0 }, { y: +c.dataset.dir * 1800, duration: 1.15, ease: 'expo.inOut' }, i * 0.08));
    printAcc(tl, this.acc, 1.3);
  },
  end() { this.cols.forEach((c) => gsap.set(c, { y: +c.dataset.dir * 1800 })); showAcc(this.acc); },
  kill() { this.s.remove(); },
};

// 4 · Volets — le mot découpé en volets de la largeur d'un trait ; chaque volet pivote, RÉMI est au revers
V[4] = {
  name: 'Volets',
  desc: 'le mot est découpé en volets de la largeur d’un trait, qui pivotent l’un après l’autre de gauche à droite ; au revers de chaque volet, un morceau de RÉMI.',
  mount() {
    const defs = svgEl([0, 0, 1, 1], 'rv-defs');
    defs.innerHTML = `<defs><g id="rvW0">${wordSvg(false)}</g><g id="rvW1">${wordSvg(true)}</g></defs>`;
    const wrap = document.createElement('div');
    wrap.className = 'rv-vol';
    const SW = 94, n = Math.ceil(VB[2] / SW);
    let h = '';
    for (let i = 0; i < n; i++) {
      const x = i * SW, w = Math.min(SW, VB[2] - x), vb = `${x} ${VB[1]} ${w} ${VB[3]}`;
      h += `<div class="v" style="left:${(100 * x) / VB[2]}%;width:${(100 * w) / VB[2]}%"><div class="vi">`
        + `<svg class="f" viewBox="${vb}" preserveAspectRatio="none"><use href="#rvW0"/></svg>`
        + `<svg class="b" viewBox="${vb}" preserveAspectRatio="none"><use href="#rvW1"/></svg></div></div>`;
    }
    wrap.innerHTML = h;
    layer.append(defs, wrap);
    this.els = [defs, wrap];
    this.vs = $$('.vi', wrap);
  },
  // l'ombre : un volet de profil s'assombrit, comme une feuille qui tourne sous la lampe (posée sur les faces,
  // pas sur le volet : un filtre sur le volet aplatirait la 3D)
  shade(v) {
    const a = gsap.getProperty(v, 'rotationY'), b = `brightness(${(0.4 + 0.6 * Math.abs(Math.cos((a * Math.PI) / 180))).toFixed(3)})`;
    for (const f of v.children) f.style.filter = b;
  },
  play(tl) {
    this.vs.forEach((v, i) => {
      gsap.set(v, { rotationY: 0 });
      tl.to(v, { rotationY: 180, duration: 0.95, ease: 'power3.inOut', onUpdate: () => this.shade(v) }, i * 0.026);
    });
  },
  end() { gsap.set(this.vs, { rotationY: 180 }); this.vs.forEach((v) => { for (const f of v.children) f.style.filter = ''; }); },
  kill() { this.els.forEach((e) => e.remove()); },
};

// 5 · Migration — le mot se défait en pavés d'un trait ; chacun gagne sa nouvelle place en arc
const TILE = 94, PADV = 520;
const TILES = (() => {
  const c = mk(494, 494), g = c.getContext('2d', { willReadFrequently: true }), out = {};
  for (const ch of 'MIRE') {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 494, 494);
    g.setTransform(1, 0, 0, 1, -GL[ch].cx, -3);
    g.fill(P2[ch], 'evenodd');
    const d = g.getImageData(0, 0, 494, 494).data, list = [];
    for (let j = 0; j * TILE < 494; j++) for (let i = 0; i * TILE < 494; i++) {
      let ink = false;
      for (let y = j * TILE; y < Math.min(494, (j + 1) * TILE) && !ink; y += 3) for (let x = i * TILE; x < Math.min(494, (i + 1) * TILE); x += 3) if (d[(y * 494 + x) * 4 + 3] > 20) { ink = true; break; }
      if (ink) list.push([i * TILE, j * TILE]);
    }
    out[ch] = list;
  }
  return out;
})();
V[5] = {
  name: 'Migration',
  desc: 'le mot se défait en pavés de la largeur d’un trait ; chaque pavé gagne sa nouvelle place en arc, MI par-dessus, RE par-dessous, le bord d’attaque en premier. Les deux pavés de l’accent se posent en dernier.',
  mount() {
    this.cv = document.createElement('canvas');
    this.cv.className = 'rv-cv';
    layer.appendChild(this.cv);
    this.T = { t: 0 };
    this.pcs = [];
    for (const ch of 'MIRE') {
      const top = ch === 'M' || ch === 'I', dx = X1[ch] - X0[ch];
      for (const [tx, ty] of TILES[ch]) {
        const lead = dx > 0 ? tx / 494 : 1 - tx / 494; // le bord d'attaque part en premier
        this.pcs.push({ ch, tx, ty, x0: X0[ch] + tx, x1: X1[ch] + tx, y: ty, arc: (top ? -1 : 1) * (290 + (ty - 247) * 0.12), d: (1 - lead) * 0.34 + rnd(0, 0.035), rot: 0 }); // même arc pour toute la lettre : elle file en ruban de pavés // des pavés droits : le petit reste bitmap
      }
    }
    [[206, -140], [300, -234]].forEach(([ax, ay], i) => this.pcs.push({ ch: 'A', tx: ax, ty: ay, x0: X1.E + ax, x1: X1.E + ax, y: ay, y0: ay - 420, arc: 0, d: 0.78 + i * 0.07, rot: 0 }));
    this.size();
    this.draw();
  },
  size() {
    // la toile déborde du mot en haut et en bas : les arcs ne sont pas coupés
    const { w, h, k: kk } = BOX, pad = PADV * kk;
    this.cv.width = Math.round(w * DPR); this.cv.height = Math.round((h + 2 * pad) * DPR);
    Object.assign(this.cv.style, { width: `${w}px`, height: `${h + 2 * pad}px`, top: `${-pad}px` });
    const k = (w * DPR) / VB[2], S = Math.ceil(494 * k) + 2;
    this.k = k;
    this.L = Object.fromEntries([...'MIRE'].map((ch) => {
      const c = mk(S, S), g = c.getContext('2d');
      g.fillStyle = INK;
      g.setTransform(k, 0, 0, k, -GL[ch].cx * k, -3 * k);
      g.fill(P2[ch], 'evenodd');
      return [ch, c];
    }));
  },
  draw() {
    const g = this.cv.getContext('2d'), k = this.k, t = this.T.t, ox = -VB[0] * k, oy = (-VB[1] + PADV) * k;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.fillStyle = INK;
    const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2), o3 = (x) => 1 - (1 - x) ** 3;
    for (const p of this.pcs) {
      const raw = clamp((t - p.d) / (p.ch === 'A' ? 0.4 : 0.9));
      if (p.ch === 'A' && raw <= 0) continue;
      const e = p.ch === 'A' ? o3(raw) : io(raw), s = Math.sin(Math.PI * e);
      const x = p.x0 + (p.x1 - p.x0) * e, y = p.ch === 'A' ? p.y0 + (p.y - p.y0) * e : p.y + p.arc * s;
      const tw = TILE * k + 0.6;
      g.setTransform(1, 0, 0, 1, ox + (x + TILE / 2) * k, oy + (y + TILE / 2) * k);
      if (s > 0.001) g.rotate(p.rot * s);
      if (p.ch === 'A') { g.globalAlpha = raw; g.fillRect(-tw / 2, -tw / 2, tw, tw); g.globalAlpha = 1; } else g.drawImage(this.L[p.ch], p.tx * k, p.ty * k, tw, tw, -tw / 2, -tw / 2, tw, tw);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  },
  play(tl) {
    this.T.t = 0;
    tl.to(this.T, { t: 1.3, duration: 1.3, ease: 'none', onUpdate: () => this.draw() }, 0);
  },
  end() { this.T.t = 3; this.draw(); },
  kill() { this.cv.remove(); },
  resize() { this.size(); this.draw(); },
};

// 6 · Réimpression — la toile de la liste (window.LS.Frame) passe d'un mot à l'autre en pavés
V[6] = {
  name: 'Réimpression',
  desc: 'le mot se réimprime en pavés, de MIRE à RÉMI, comme une image de la liste.',
  mount() {
    this.cv = document.createElement('canvas');
    this.cv.className = 'rv-cv';
    layer.appendChild(this.cv);
    this.on = false;
    this.fr = new window.LS.Frame(this.cv, { fit: 'contain', dur: 1.1 });
    this.size();
  },
  size() {
    const { w, h } = BOX;
    this.fr.size(w, h);
    const m = (remi) => { const c = wordCanvas(remi, w, h); return { el: c, w: c.width, h: c.height, ready: true, cbs: [], vid: false }; };
    this.W = { mire: m(false), remi: m(true) };
    this.fr.put(this.on ? this.W.remi : this.W.mire);
  },
  play(tl) { tl.call(() => { this.on = true; this.fr.show(this.W.remi, 1.1, 'pav'); }, null, 0).to({}, { duration: 1.15 }, 0); },
  end() { this.on = true; this.fr.put(this.W.remi); },
  kill() { this.fr.destroy(); this.cv.remove(); },
  resize() { this.size(); },
};

// 7 · Barres — l'étiquette « Mire » en grand : les barres de réglage s'allument sur MIRE, puis s'éteignent une à une
const BARS = ['#e6e6e1', '#f0d800', '#00b2d6', '#00ad4e', '#d1008c', '#e0142b', '#1b31d2'];
V[7] = {
  name: 'Barres',
  desc: 'l’étiquette « Mire » en grand : les sept barres de réglage s’allument sur MIRE, puis s’éteignent une à une en se refermant sur leur milieu ; derrière, c’est RÉMI.',
  mount() {
    this.cv = document.createElement('canvas');
    this.cv.className = 'rv-cv';
    layer.appendChild(this.cv);
    this.T = { t: 0 };
    this.size();
    this.draw();
  },
  size() {
    const { w, h } = BOX;
    this.cv.width = Math.round(w * DPR); this.cv.height = Math.round(h * DPR);
    Object.assign(this.cv.style, { width: `${w}px`, height: `${h}px` });
    this.A = wordCanvas(false, w, h); this.B = wordCanvas(true, w, h);
  },
  draw() {
    const g = this.cv.getContext('2d'), W = this.cv.width, H = this.cv.height, t = this.T.t;
    const o5 = (x) => 1 - (1 - x) ** 5, o3 = (x) => 1 - (1 - x) ** 3, io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
    g.clearRect(0, 0, W, H);
    g.drawImage(t < 0.2 ? this.A : this.B, 0, 0);
    // la bande des barres couvre les lettres (pas la place de l'accent, qui apparaît avec RÉMI)
    const y0 = (-VB[1] - 30) * (H / VB[3]), y1 = (-VB[1] + 524) * (H / VB[3]), mid = (y0 + y1) / 2, full = y1 - y0;
    const on = o5(clamp(t / 0.2)), bw = W / BARS.length;
    BARS.forEach((col, b) => {
      const tb = 0.3 + b * 0.075, c = io(clamp((t - tb) / 0.42)), h = full * on * (1 - c);
      if (h < 0.5) return;
      g.fillStyle = col;
      g.fillRect(Math.floor(b * bw), mid - h / 2, Math.ceil(bw) + 1, h);
    });
  },
  play(tl) {
    this.T.t = 0;
    tl.to(this.T, { t: 1.25, duration: 1.25, ease: 'none', onUpdate: () => this.draw() }, 0);
  },
  end() { this.T.t = 2; this.draw(); },
  kill() { this.cv.remove(); },
  resize() { this.size(); this.draw(); },
};
// 8 · Boucle — MIRE écrit en boucle (MIREMI…) dans la fenêtre du mot : la bande glisse d'une syllabe, on lit RÉMI
V[8] = {
  name: 'Boucle',
  desc: 'MIRE est écrit en boucle, comme sur une bande ; la bande glisse d’une syllabe dans la fenêtre du mot, MI sort à gauche, revient à droite, et on lit RÉMI. Un seul geste.',
  mount() {
    const s = svgEl(VB, 'rv-full');
    s.innerHTML = `<defs><clipPath id="rvb"><rect x="0" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}"/></clipPath></defs>`
      + `<g clip-path="url(#rvb)"><g class="band">${[...'MIREMI'].map((ch, i) => glyph(ch, i * 600)).join('')}</g></g>`
      + `<g class="acc">${accent(X1.E, 0, 'a')}</g>`;
    layer.appendChild(s);
    this.s = s;
    this.band = $('.band', s);
    this.acc = $$('.acc rect', s);
    hideAcc(this.acc);
  },
  play(tl) {
    hideAcc(this.acc);
    tl.fromTo(this.band, { x: 0 }, { x: -1200, duration: 1.1, ease: 'expo.inOut' }, 0);
    printAcc(tl, this.acc, 1.0);
  },
  end() { gsap.set(this.band, { x: -1200 }); showAcc(this.acc); },
  kill() { this.s.remove(); },
};
// le mélange : une version tirée au sort à chaque passage, jamais deux fois la même de suite
const MIXV = ['1', '2', '3', '4', '5', '7', '8'];

// ——————————————————————————————————————————————————————————————
// LE DÉCLENCHEMENT — un geste suffit : arrivé à la section, la signature se retourne d'elle-même
// ——————————————————————————————————————————————————————————————
const H0 = new URLSearchParams(location.hash.slice(1));
let SG = V[H0.get('sg')] || H0.get('sg') === 'x' ? H0.get('sg') : 'x'; // retenu : le mélange, en écho au texte des pastilles
let CURK = null; // la version à l'écran (le mélange en tire une)
const prevHash = window.LS_HASH;
window.LS_HASH = () => (prevHash ? prevHash() : '') + `&sg=${SG}`;
const writeHash = () => {
  if (!LABO) return;
  const h = new URLSearchParams(location.hash.slice(1));
  h.set('sg', SG);
  history.replaceState(null, '', '#' + h.toString());
};

const tagEl = $('.rv-st', root), phr = $('.rv-p', root), cta = $('.rv-cta', root);
phr.innerHTML = `<span class="pr">${words(phr.textContent.trim())}</span>`;
let done = false;
const finish = (on) => {
  if (on === done) return;
  done = on;
  root.classList.toggle('done', on);
  tagEl.textContent = on ? 'RÉ·MI' : 'MI·RE';
  $('.pr', phr).classList.toggle('in', on);
  if (on && !REDUCED) {
    printText(tagEl, INK, 0.5);
    setTimeout(() => { if (done) printText($('.rv-q', cta), INK, 0.7); }, 420);
  }
};

let cur = null, tl = null, state = 'mire';
const mount = () => {
  if (cur) cur.kill();
  if (tl) tl.kill();
  tl = null;
  CURK = SG === 'x' ? (() => { const c = MIXV.filter((k) => k !== CURK); return c[Math.floor(Math.random() * c.length)]; })() : SG;
  cur = V[CURK];
  if (window.RV_CAP) window.RV_CAP();
  fit();
  cur.mount();
  state = 'mire';
  root.classList.remove('go');
  finish(false);
  if (REDUCED) { cur.end(); state = 'remi'; finish(true); }
};
const play = () => {
  if (state !== 'mire' || REDUCED) return;
  state = 'play';
  root.classList.add('go');
  tl = gsap.timeline({ onComplete: () => { state = 'remi'; } });
  cur.play(tl);
  // la phrase démarre avant la fin : c'est ce chevauchement qui rend l'enchaînement fluide
  tl.call(() => finish(true), null, Math.max(0.4, tl.duration() - 0.35));
};
// en remontant loin, la signature redevient MIRE (hors de la vue) : elle rejouera
const rearm = () => { if (state === 'mire') return; mount(); };
const check = () => {
  const r = root.getBoundingClientRect();
  if (r.top <= innerHeight * 0.16 && r.bottom > innerHeight * 0.5) play();
  else if (r.top > innerHeight * 0.8) rearm();
};
addEventListener('scroll', check, { passive: true });
addEventListener('resize', () => { fit(); if (cur && cur.resize) cur.resize(); });

// la barre du haut passe en clair au-dessus de la section sombre
const NAV = $('.nav');
addEventListener('scroll', () => {
  const r = root.getBoundingClientRect();
  if (r.top <= 34 && r.bottom > 34) NAV.classList.add('on-dark');
}, { passive: true });

// ——————————————————————————————————————————————————————————————
// LE LABO — la ligne « Signature », visible quand la section est à l'écran
// ——————————————————————————————————————————————————————————————
const LAB = $('#lab');
LAB.querySelector('.lab-rows').lastElementChild.insertAdjacentHTML('beforebegin',
  `<div class="lab-g lab-rv"><span class="lab-k">Signature</span><button data-sg="x" title="une version au hasard à chaque passage">★ Mélange</button>${Object.entries(V).map(([k, v]) => `<button data-sg="${k}">${k} · ${v.name}</button>`).join('')}<button data-rv-again>↻ Rejouer</button></div>`);
const capR = $('#capR');
const setCap = () => {
  $$('[data-sg]', LAB).forEach((b) => b.classList.toggle('on', b.dataset.sg === SG));
  capR.innerHTML = SG === 'x'
    ? `<b>Signature ★ Mélange</b> — une version au hasard à chaque passage ; ce coup-ci, <b>${CURK} · ${V[CURK].name}</b> : ${V[CURK].desc}`
    : `<b>Signature ${SG} · ${V[SG].name}</b> — ${V[SG].desc}`;
};
window.RV_CAP = () => { if (capR) setCap(); };
const replay = () => {
  mount();
  scrollTo({ top: root.getBoundingClientRect().top + scrollY, behavior: 'instant' });
  requestAnimationFrame(() => requestAnimationFrame(play));
};
LAB.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sg], [data-rv-again]');
  if (!b) return;
  if (b.dataset.sg) { SG = b.dataset.sg; writeHash(); setCap(); }
  replay();
});
let atRv = null;
const labCtx = () => {
  const r = root.getBoundingClientRect(), on = r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5;
  if (on !== atRv) { atRv = on; LAB.classList.toggle('at-rv', on); }
};
addEventListener('scroll', labCtx, { passive: true });

document.fonts.ready.then(() => { fit(); if (cur && cur.resize) cur.resize(); });
mount();
setCap();
labCtx();
check();
writeHash();
window.RV = { V, play, mount, get state() { return state; } };
