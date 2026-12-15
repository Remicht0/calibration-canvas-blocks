// Porté du labo de la refonte (décembre 2026) : voir src/site/README.md.
import { gsap, SplitText } from './gsap.js';
import { LABO } from './labo.js';
// Étape 3 — le mur de projets.
// Tes images tombent comme des feuilles de papier, se tordent en l'air, se posent, puis s'impriment en pavés.
// Retenu : 1 · le sol. (Le 2 reste joignable par #m=2.)
// 1 · Le sol : elles se posent au sol, en diagonale, en colonnes serrées et décalées.
// 2 · Le mur d'affiches : elles se collent à un mur, un peu de travers, comme de l'affichage sauvage.
// La 3D couvre toute la page : les feuilles arrivent d'en haut, par-dessus le titre, sans être coupées par une case.
// Sans 3D (vieil appareil, ou « réduire les animations ») : le mur bitmap, à plat.
import * as THREE from 'three';
import { cursor, VARS, MIX, openBoard } from './tag.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const T = (n) => `/img/s/${n}.webp`;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rnd = (a, b) => a + Math.random() * (b - a);
const sign = () => (Math.random() < 0.5 ? -1 : 1);
const pick = (l) => l[Math.floor(Math.random() * l.length)];

// ——— les images des treize projets (js/images.js), avec leur format réel (hauteur / largeur) ———
const IM = (window.MIRE_IMG || []).map(([id, , proj, r]) => [id, proj, r]);
// ce que la personne a vu au sol la dernière fois (sur son appareil seulement) : on le montre en dernier recours
const LAST = (() => { try { return new Set(JSON.parse(localStorage.getItem('mire-sol') || '[]')); } catch (e) { return new Set(); } })();
// un ordre neuf à chaque visite, où deux voisines ne viennent pas du même projet (même idée que la pile)
const interleave = () => {
  const by = {};
  IM.forEach((x) => (by[x[1]] = by[x[1]] || []).push(x));
  const lists = Object.values(by).map((l) => l.sort(() => Math.random() - 0.5)).sort(() => Math.random() - 0.5);
  const out = [];
  for (let r = 0; out.length < IM.length; r++) lists.forEach((l) => { if (l[r]) out.push(l[r]); });
  return out;
};

const S = { m: '1', s: '1', p: '1', e: 'x' };
const H = new URLSearchParams(location.hash.slice(1));
if (/^[12]$/.test(H.get('m') || '')) S.m = H.get('m');
if (/^[12]$/.test(H.get('s') || '')) S.s = H.get('s');
if (/^[12]$/.test(H.get('p') || '')) S.p = H.get('p');
if (H.get('e') === 'x' || (/^\d{1,2}$/.test(H.get('e') || '') && +H.get('e') < VARS.length)) S.e = H.get('e');
// la liste (étape 4) et la signature (étape 5) gardent leur réglage dans l'adresse
const LSK = ['l', 'pas', 'tx', 'te', 'pa', 'vi', 'sg'];
const keepL = () => {
  if (window.LS_HASH) return window.LS_HASH();
  const o = new URLSearchParams();
  LSK.forEach((k) => { if (H.get(k)) o.set(k, H.get(k)); });
  const s = o.toString();
  return s ? `&${s}` : '';
};
const hashNow = () => (FLAT && H.get('m') === '0' ? `#m=0&e=${S.e}` : `#m=${S.m}&p=${S.p}&s=${S.s}&e=${S.e}`) + keepL();
// sans WebGL 2, ou si la personne a demandé moins d'animations, on montre le mur bitmap à plat (#m=0 pour le voir)
const FLAT = H.get('m') === '0' || matchMedia('(prefers-reduced-motion: reduce)').matches || (() => {
  try { return !document.createElement('canvas').getContext('webgl2'); } catch (e) { return true; }
})();

// ——— l'étiquette qui suit la souris : la pastille noire, dessinée dans tag.js ———
cursor.variant(S.e);
const showTag = (txt, x, y) => cursor.set(txt, x, y);

const secA = $('#murA'), stage = $('.mur-stage', secA), txtEl = $('.mur-txt', secA);
const secB = $('#murB'), grid = $('#murbGrid');
// téléphone, et tablette en hauteur : le texte passe en bas (même règle que la feuille de style)
const MQ = matchMedia('(max-width: 820px), (max-aspect-ratio: 9/10)');

// ——————————————————————————————————————————————————————————————
// LA SCÈNE — une seule toile pour toute la page
// ——————————————————————————————————————————————————————————————
let renderer, cam, scene, shScene, GL;
const pickMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const UPW = new THREE.Vector3(0, 1, 0);
const qAxis = (x, y, z, a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, z), a);

// la feuille se plie dans le shader : une onde, un coin ou un bord replié, puis deux courbures
const VS = `
uniform float uKx, uKy, uPh, uFoldR;
uniform vec4 uFold, uWave;
varying vec2 vUv; varying vec3 vN;
vec3 rotA(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
void main() {
  vUv = uv;
  vec3 p = position, n = vec3(0.0, 0.0, 1.0);
  if (uWave.w > 1e-5) {
    float ph = dot(p.xy, uWave.xy) * uWave.z + uPh;
    p.z += uWave.w * sin(ph);
    vec2 g = uWave.xy * (uWave.z * uWave.w * cos(ph));
    n = normalize(vec3(-g, 1.0));
  }
  // le pli s'enroule sur un petit rayon au lieu de casser net : pas d'arête en escalier
  if (uFold.w > 1e-4) {
    float s = dot(p.xy, uFold.xy) - uFold.z;
    if (s > 0.0) {
      vec2 d = uFold.xy;
      vec3 ax = vec3(-d.y, d.x, 0.0);
      float r = uFoldR, phi = uFold.w, arc = r * phi;
      float th = min(s, arc) / r;
      vec3 q = vec3(p.xy - d * s + d * (r * sin(th)), p.z + r * (1.0 - cos(th)));
      q += vec3(d * cos(phi), sin(phi)) * max(0.0, s - arc);
      p = q;
      n = rotA(n, ax, -th);
    }
  }
  if (abs(uKx) > 1e-4) {
    float R = 1.0 / uKx, a = p.x * uKx, z = p.z;
    p.x = (R - z) * sin(a); p.z = R - (R - z) * cos(a);
    n = rotA(n, vec3(0.0, 1.0, 0.0), -a);
  }
  if (abs(uKy) > 1e-4) {
    float R = 1.0 / uKy, b = p.y * uKy, z = p.z;
    p.y = (R - z) * sin(b); p.z = R - (R - z) * cos(b);
    n = rotA(n, vec3(1.0, 0.0, 0.0), b);
  }
  vN = normalize(normalMatrix * n);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
// l'image s'imprime en pavés, dans un ordre tiré au hasard ; au survol, un accident d'impression passe
// 1 décalage (des rangées glissent) · 2 trame (l'image se réduit en gros pavés) · 3 encre · 4 réimpression · 5 repérage décalé
// 6 (par défaut) quelques pavés de l'impression s'effacent puis se réimpriment
const FS = `
uniform sampler2D uMap; uniform float uPrint, uSeed; uniform vec2 uGrid; uniform vec3 uPaper, uDir; uniform vec4 uGl;
varying vec2 vUv; varying vec3 vN;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 L = normalize(vec3(-0.35, 0.7, 0.62));
  vec3 n = normalize(gl_FrontFacing ? vN : -vN);
  float sh = 0.8 + 0.2 * max(dot(n, L), 0.0);
  vec3 col = uPaper;
  if (gl_FrontFacing) {
    vec2 uv = vUv;
    float ty = uGl.x, am = uGl.y, sd = uGl.z;
    vec2 G = vec2(uGl.w, max(3.0, floor(uGl.w * uGrid.y / uGrid.x + 0.5)));
    vec2 c = floor(uv * G);
    if (am > 0.0) {
      if (ty < 1.5) { if (hash(vec2(c.y, sd)) < am) uv.x = fract(uv.x + (floor(hash(vec2(c.y + 7.0, sd)) * 5.0) - 2.0) / G.x); }
      else if (ty < 2.5) uv = (c + 0.5) / G;
    }
    vec3 img = texture2D(uMap, uv).rgb;
    if (am > 0.0) {
      if (ty > 2.5 && ty < 3.5) { if (hash(c + sd) < am) img = vec3(0.07); }
      else if (ty > 3.5 && ty < 4.5) { if (hash(c + sd * 1.7) < am) img = uPaper; }
      else if (ty > 5.5) { if (hash(floor(vUv * uGrid) + sd) < am) img = uPaper; }
      else if (ty > 4.5) { vec3 o = texture2D(uMap, uv + vec2(1.0, -1.0) * am / G).rgb; img = mix(img, img * o, 0.9); }
    }
    // chaque pavé a son seuil : un balayage dans une direction tirée au hasard, mélangé à du hasard (uDir.z)
    vec2 pc = floor(vUv * uGrid);
    float rr = dot((pc + 0.5) / uGrid - 0.5, uDir.xy) / (abs(uDir.x) + abs(uDir.y)) + 0.5;
    float v = mix(rr, hash(pc + uSeed), uDir.z);
    col = v < uPrint * 1.001 ? img : uPaper;
  }
  gl_FragColor = vec4(col * sh, 1.0);
}`;

// l'ombre sous chaque feuille : un rectangle flou, plus large et plus pâle quand la feuille est loin de la surface
let shTex, shGeo;
const TEX = {};
// chaque image est envoyée à la carte graphique dès qu'elle arrive, quand la page n'a rien d'autre à faire :
// sinon l'envoi se fait au moment où la feuille apparaît, en pleine chute, et la chute accroche
const UP = [];
let upOn = false;
// (une page jamais tout à fait au repos, pendant l'entrée par exemple, en envoie quand même une à chaque fois)
const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 120 }) : (f) => setTimeout(() => { const t0 = performance.now(); f({ timeRemaining: () => 8 - (performance.now() - t0) }); }, 60);
const upload = (dl) => {
  let n = 0;
  while (UP.length && (n === 0 || dl.timeRemaining() > 4)) { const t = UP.shift(); if (renderer) renderer.initTexture(t); n++; }
  if (UP.length) idle(upload); else upOn = false;
};
const queue = (t) => { UP.push(t); if (!upOn) { upOn = true; idle(upload); } };
const tex = (name) => {
  if (!TEX[name]) {
    // l'image est décodée à part (sans bloquer la page), puis envoyée
    const t = TEX[name] = new THREE.TextureLoader().load(T(name), () => { const im = t.image; (im && im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => queue(t)); });
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 8;
  }
  return TEX[name];
};

// ——— les deux compositions ; chacune a ses réglages pour l'ordinateur (d) et pour le téléphone (m) ———
// O : centre de la surface · ext : taille de la zone à remplir · big : plus grand côté d'une feuille
// gap : écart entre deux feuilles d'une colonne · pitch : écart entre deux colonnes · tilt : feuilles de travers
// cam, look, fov : la caméra · dc, dl : son glissement pendant qu'on descend
const SURF = {
  1: {
    name: 'Le sol',
    q: (j) => qAxis(0, 1, 0, -0.52 + j).multiply(qAxis(1, 0, 0, -Math.PI / 2)),
    start: (e, A, N) => e.clone().add(new THREE.Vector3(rnd(-2.5, 3.5), rnd(5, 8.5), rnd(1, 3.5))),
    d: { O: [-2.4, 0, -1.2], ext: [19, 17], big: 1.5, size: [1, 1], gap: [0.05, 0.11], pitch: 0.09, stag: 0.9, tilt: 0.025,
      cam: [0.6, 8.6, 7.6], look: [0.5, 0, -0.1], fov: 30, near: 7.5, dc: [0.5, -0.6, -0.6], dl: [0.5, 0, -0.6] },
    m: { O: [0, 0, -1.2], ext: [13, 19], big: 1.25, size: [1, 1], gap: [0.05, 0.1], pitch: 0.08, stag: 0.8, tilt: 0.025,
      cam: [0.2, 11.5, 8.4], look: [0, 0, -0.3], fov: 34, near: 8.5, dc: [0, -0.5, -0.6], dl: [0, 0, -0.6] },
  },
  2: {
    name: 'Le mur d’affiches',
    q: (j) => qAxis(0, 1, 0, 0.5).multiply(qAxis(0, 0, 1, j)),
    start: (e, A, N) => e.clone().addScaledVector(N, rnd(1.5, 4)).addScaledVector(UPW, rnd(3, 6)).addScaledVector(A, rnd(-1, 2.5)),
    d: { O: [0, 0.2, 0], ext: [28, 12.5], big: 1.3, size: [0.82, 1.12], gap: [-0.06, 0.05], pitch: 0.02, stag: 1, tilt: 0.06,
      cam: [-3.6, 1.0, 14.5], look: [0.2, 0.1, -0.5], fov: 30, near: 7, dc: [1.0, 0, -0.5], dl: [1.0, 0, -0.5] },
    m: { O: [0, 0.6, 0], ext: [11, 15], big: 1.15, size: [0.85, 1.12], gap: [-0.05, 0.04], pitch: 0.02, stag: 0.9, tilt: 0.06,
      cam: [-0.9, 0.3, 11.2], look: [0.2, 0.9, 0], fov: 38, near: 7, dc: [0.4, 0.5, 0], dl: [0.4, 0.5, 0] },
  },
};
let L = null, SF = null, O = new THREE.Vector3(), AX = new THREE.Vector3(), UPV = new THREE.Vector3(), NV = new THREE.Vector3();
const layout = () => {
  SF = SURF[S.m];
  L = MQ.matches ? SF.m : SF.d;
  const q0 = SF.q(0);
  O.set(...L.O);
  AX.set(1, 0, 0).applyQuaternion(q0);
  UPV.set(0, 1, 0).applyQuaternion(q0);
  NV.set(0, 0, 1).applyQuaternion(q0);
};

// la caméra à un moment donné : D = avancée du glissement, top = où se trouve le cadre de la section dans l'écran
const lookV = new THREE.Vector3();
const setCam = (c, D, px, py, top) => {
  c.position.set(L.cam[0] + L.dc[0] * D + px * 0.35, L.cam[1] + L.dc[1] * D - py * 0.25, L.cam[2] + L.dc[2] * D);
  c.lookAt(lookV.set(L.look[0] + L.dl[0] * D, L.look[1] + L.dl[1] * D, L.look[2] + L.dl[2] * D));
  // le cadre suit la page : avant qu'il se colle en haut, la scène est décalée vers le bas, et rien n'est coupé.
  // Sur un écran moins large que 16/10 (tablette), on garde le bord gauche de la composition et on rogne côté texte.
  const fw = MQ.matches ? innerWidth : Math.max(innerWidth, innerHeight * 1.6);
  c.aspect = fw / innerHeight;
  c.setViewOffset(fw, innerHeight, 0, -top, innerWidth, innerHeight);
  c.updateMatrixWorld();
};
const secH = () => secA.offsetHeight;
const topAt = (P) => Math.max(0, innerHeight - P * secH());

// ——————————————————————————————————————————————————————————————
// LA COMPOSITION — des colonnes serrées, décalées en hauteur, qui évitent le texte
// ——————————————————————————————————————————————————————————————
const sheets = [];
const build = () => {
  if (FLAT) return;
  sheets.forEach((s) => { scene.remove(s.g); shScene.remove(s.sh); s.mesh.geometry.dispose(); s.pick.geometry.dispose(); s.mat.dispose(); s.sh.material.dispose(); });
  sheets.length = 0;
  hovered = null;
  layout();
  const W = innerWidth, Hh = innerHeight;
  cam.fov = L.fov;

  // 1 — on remplit une grande zone, colonne par colonne
  let pool = [], k = 0;
  const next = () => { if (k >= pool.length) pool = pool.concat(interleave()); return pool[k++]; };
  const slots = [], pitch = L.big + L.pitch, nc = Math.ceil(L.ext[0] / pitch);
  for (let c = 0; c < nc; c++) {
    const u0 = (c - (nc - 1) / 2) * pitch;
    let v = L.ext[1] / 2 + rnd(0, L.big * L.stag);
    while (v > -L.ext[1] / 2) {
      const im = next(), big = L.big * rnd(...L.size), ratio = im[2];
      const w = ratio > 1 ? big / ratio : big, h = ratio > 1 ? big : big * ratio;
      const u = u0 + rnd(-1, 1) * Math.max(0, (L.big - w) / 2);
      slots.push({ im, w, h, u, v: v - h / 2, j: rnd(-L.tilt, L.tilt) });
      v -= h + rnd(...L.gap);
    }
  }

  // 2 — on ne garde que les feuilles qu'on verra, et aucune ne touche le texte (avec une marge de sécurité)
  const sr = stage.getBoundingClientRect(), tr = txtEl.getBoundingClientRect();
  const zone = MQ.matches
    ? { x0: -1e9, y0: tr.top - sr.top - 34, x1: 1e9, y1: 1e9 }
    : { x0: tr.left - 44, y0: -1e9, x1: 1e9, y1: 1e9 };
  const tc = new THREE.PerspectiveCamera(L.fov, W / Hh, 0.1, 100), pv = new THREE.Vector3(), cr = new THREE.Vector3();
  const box = (sl) => {
    const b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      cr.copy(O).addScaledVector(AX, sl.u + (sx * sl.w) / 2).addScaledVector(UPV, sl.v + (sy * sl.h) / 2);
      pv.copy(cr).project(tc);
      const x = ((pv.x + 1) / 2) * W, y = ((1 - pv.y) / 2) * Hh;
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
    }
    return b;
  };
  const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const scr = { x0: 0, y0: 0, x1: W, y1: Hh };
  let kept = slots.map((sl) => ({ sl, seen: false, bad: false }));
  for (const D of [0.12, 0.5, 1]) {
    setCam(tc, D, 0, 0, 0);
    kept.forEach((o) => { const b = box(o.sl); if (hit(b, scr)) o.seen = true; if (hit(b, zone)) o.bad = true; });
  }
  kept = kept.filter((o) => o.seen && !o.bad).map((o) => o.sl).slice(0, 110);

  // 3 — on redistribue les images : chaque feuille a la sienne, jamais deux fois la même au sol.
  //     Pour chaque place : une image encore libre, de format proche (on élargit si besoin), pas du même projet
  //     qu'une voisine, et de préférence une qu'on n'a pas vue à la visite d'avant.
  const used = new Set(), near = 2.7 * L.big;
  kept.sort(() => Math.random() - 0.5).forEach((sl, i) => {
    const r0 = sl.im[2];
    const nb = kept.slice(0, i).filter((o) => Math.hypot(o.u - sl.u, o.v - sl.v) < near);
    let best = null;
    for (const tol of [0.11, 0.25, 0.45, 1e9]) {
      let bs = 1e9;
      IM.forEach((x) => {
        if (used.has(x[0]) || Math.abs(x[2] - r0) / r0 > tol) return;
        const sc = (nb.some((o) => o.im[1] === x[1]) ? 4 : 0) + (LAST.has(x[0]) ? 2 : 0) + Math.abs(x[2] - r0) / r0 + Math.random();
        if (sc < bs) { bs = sc; best = x; }
      });
      if (best) break;
    }
    if (!best) best = sl.im; // plus d'image libre (n'arrive pas : il y a plus d'images que de feuilles)
    // même plus grand côté qu'avant : la place change à peine
    const big = Math.max(sl.w, sl.h);
    sl.im = best;
    sl.w = best[2] > 1 ? big / best[2] : big;
    sl.h = best[2] > 1 ? big : big * best[2];
    used.add(best[0]);
  });
  try { localStorage.setItem('mire-sol', JSON.stringify([...used])); } catch (e) { /* navigation privée : on fait sans */ }

  // 4 — les feuilles
  kept.forEach((sl) => {
    const [name, proj, ratio] = sl.im;
    const g = Math.round(rnd(9, 15));
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex(name) }, uKx: { value: 0 }, uKy: { value: 0 }, uPh: { value: 0 },
        uFold: { value: new THREE.Vector4() }, uFoldR: { value: 0.06 }, uWave: { value: new THREE.Vector4() },
        uPrint: { value: 0 }, uSeed: { value: rnd(0, 100) }, uGrid: { value: new THREE.Vector2(g, Math.max(4, Math.round(g * ratio))) },
        uPaper: { value: new THREE.Color(0xf7f6f3) }, uDir: { value: new THREE.Vector3() }, uGl: { value: new THREE.Vector4(0, 0, 0, 12) },
      },
      vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sl.w, sl.h, 56, 56), mat);
    const gr = new THREE.Group();
    gr.add(mesh);
    gr.matrixWorldAutoUpdate = true;
    const sh = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: 0 }));
    scene.add(gr);
    shScene.add(sh);
    const q1 = SF.q(sl.j);
    const end = O.clone().addScaledVector(AX, sl.u).addScaledVector(UPV, sl.v).addScaledVector(NV, 0.012);
    // l'ordre d'arrivée est tiré au hasard : elles se posent et s'impriment un peu partout à la fois
    const d = rnd(0, 0.45);
    // la chute part d'au-dessus de l'écran au moment où elle commence, même quand la section n'est pas encore en place
    const start = SF.start(end, AX, NV);
    const Pl = F0 + 0.62 * d;
    setCam(tc, clamp((Pl - 0.3) / 0.7), 0, 0, topAt(Pl));
    for (let i = 0; i < 40; i++) { pv.copy(start).project(tc); if (pv.y > 1.3) break; start.y += 0.35; }
    // jamais collée à la caméra : on la recule dans son axe, elle entre au même endroit mais reste à taille de feuille
    const away = start.clone().sub(tc.position);
    if (away.length() < L.near) start.copy(tc.position).addScaledVector(away.normalize(), L.near);
    const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-Math.PI, Math.PI), rnd(-Math.PI, Math.PI), rnd(-Math.PI, Math.PI)));
    // la feuille se dessine dans sa tranche de profondeur ; pour viser, un simple rectangle suffit
    const pick = new THREE.Mesh(new THREE.PlaneGeometry(sl.w, sl.h), pickMat);
    pick.visible = false;
    gr.add(pick);
    mesh.onBeforeRender = () => GL.depthRange(so.dlo, so.dhi);
    const so = {
      g: gr, mesh, pick, sh, mat, dlo: 0, dhi: 1, w: sl.w, h: sl.h, j: sl.j, end, start, q0, q1, d, name, proj,
      K: rnd(0.55, 1.15) * sign(), K2: rnd(0.15, 0.45) * sign(), ph: rnd(0, Math.PI * 2),
      side: new THREE.Vector3(rnd(-1, 1), 0, rnd(-1, 1)).normalize(),
      printed: false, pr: { v: 0 }, pd: rnd(0.55, 0.85), pdl: rnd(0, 0.3), pa: rnd(0, Math.PI * 2),
      hv: { a: 0, kx: 0, ky: 0, fold: [0, 0, 0, 0], wave: [0, 0, 0, 0], ws: 0, tax: new THREE.Vector3(1, 0, 0), tang: 0, lift: 0 },
      gl: { type: 0, a: 0, s: 0, n: 12, k: 0, st: -1 },
    };
    sheets.push(so);
  });
  // les feuilles posées se superposent dans l'ordre où elles sont arrivées
  sheets.sort((a, b) => a.d - b.d).forEach((s, i) => { s.layer = i; });
  bump();
};

// ——————————————————————————————————————————————————————————————
// LE SURVOL — jamais deux fois le même : une déformation tirée au hasard, et un accident d'impression
// ——————————————————————————————————————————————————————————————
const DEF = ['courbe', 'courbe-h', 'coin', 'rabat', 'bascule', 'selle'];
const FOLDS = ['coin', 'rabat'];
const newHover = (s) => {
  const h = { kx: 0, ky: 0, fold: [0, 0, 0, 0], wave: [0, 0, 0, 0], ws: 0, tax: new THREE.Vector3(1, 0, 0), tang: 0 };
  const one = (k, f = 1) => {
    if (k === 'courbe') h.kx += rnd(0.3, 0.55) * f * (Math.random() < 0.7 ? 1 : -1);
    if (k === 'courbe-h') h.ky += rnd(0.3, 0.6) * f * (Math.random() < 0.7 ? 1 : -1);
    if (k === 'selle') { h.kx += rnd(0.25, 0.4) * f; h.ky -= rnd(0.25, 0.4) * f; }
    if (k === 'coin') {
      const dv = new THREE.Vector2(sign() * s.w, sign() * s.h).normalize();
      const reach = (Math.abs(dv.x) * s.w + Math.abs(dv.y) * s.h) / 2;
      h.fold = [dv.x, dv.y, reach - rnd(0.16, 0.28) * Math.min(s.w, s.h), rnd(1.8, 2.6)];
      h.fr = rnd(0.05, 0.08) * Math.min(s.w, s.h);
    }
    if (k === 'rabat') {
      const vert = Math.random() < 0.5, sg = sign(), ext = vert ? s.h : s.w;
      h.fold = [vert ? 0 : sg, vert ? sg : 0, ext / 2 - rnd(0.12, 0.22) * ext, rnd(0.6, 1.3)];
      h.fr = rnd(0.07, 0.11) * ext;
    }
    if (k === 'bascule') { const a = rnd(0, Math.PI * 2); h.tax.set(Math.cos(a), Math.sin(a), 0); h.tang = rnd(0.1, 0.2) * f; }
  };
  const k1 = pick(DEF);
  one(k1);
  // une fois sur trois, une deuxième déformation, plus légère
  if (Math.random() < 0.35) {
    const k2 = pick(DEF.filter((k) => k !== k1 && !(FOLDS.includes(k) && FOLDS.includes(k1))));
    one(k2, 0.55);
  }
  // assez de hauteur pour que rien ne passe à travers la surface
  const dip = (Math.max(0, -h.kx) * s.w * s.w) / 8 + (Math.max(0, -h.ky) * s.h * s.h) / 8 + (Math.sin(h.tang) * Math.max(s.w, s.h)) / 2 + h.wave[3];
  h.lift = 0.09 + dip;
  return h;
};
// survol 1 : quelques pavés de sa propre trame s'effacent, puis se réimpriment en deux ou trois à-coups
const reprint = (s) => {
  const g = s.gl;
  gsap.killTweensOf(g);
  g.type = 6; g.s = Math.random() * 97; g.a = rnd(0.08, 0.14);
  bump();
  gsap.to(g, { a: 0, duration: rnd(0.3, 0.45), delay: 0.06, ease: `steps(${Math.round(rnd(2, 4))})`, onUpdate: bump });
};
// survol 2 (l'ancien) : un accident d'impression, saccadé
const burst = (s, strong) => {
  const g = s.gl;
  gsap.killTweensOf(g);
  g.type = 1 + Math.floor(Math.random() * 5);
  g.n = g.type === 5 ? Math.round(rnd(20, 34)) : Math.round(rnd(9, 18));
  const steps = Math.round(rnd(4, 7)), peak = g.type === 3 ? rnd(0.18, 0.32) : rnd(0.35, 0.6);
  g.k = 0; g.st = -1;
  gsap.to(g, {
    k: 1, duration: rnd(0.28, 0.5) * (strong ? 1 : 0.7), ease: 'none',
    onUpdate: () => {
      const st = Math.min(steps - 1, Math.floor(g.k * steps));
      if (st === g.st) return;
      g.st = st;
      g.s = Math.random() * 97;
      const x = st / (steps - 1);
      if (g.type === 2) { g.a = 1; g.n = Math.round(5 * 1.55 ** st); } else g.a = peak * (1 - x * 0.85);
    },
    onComplete: () => { g.a = 0; bump(); },
  });
};
const enter = (s) => {
  const hv = s.hv;
  gsap.killTweensOf(hv);
  const go = () => {
    Object.assign(hv, newHover(s));
    gsap.to(hv, { a: 1, duration: rnd(0.45, 0.7), ease: 'expo.out', onUpdate: bump });
  };
  // si elle bougeait encore, elle se remet à plat d'un coup sec, puis prend sa nouvelle forme
  if (hv.a > 0.02) gsap.to(hv, { a: 0, duration: 0.1, ease: 'power2.in', onUpdate: bump, onComplete: go });
  else go();
  if (S.s === '2') burst(s, true); else reprint(s);
};
const leave = (s) => {
  gsap.killTweensOf(s.hv);
  gsap.to(s.hv, { a: 0, duration: 0.5, ease: 'power3.out', onUpdate: bump });
  if (S.s === '2' && Math.random() < 0.4) burst(s, false);
};

// ——————————————————————————————————————————————————————————————
// L'ANIMATION
// ——————————————————————————————————————————————————————————————
let P = 0, Pt = 0, mx = 0, my = 0, smx = 0, smy = 0, hovered = null, txtOn = false, lastAct = 0;
const bump = () => { lastAct = performance.now(); };
const progress = () => clamp((innerHeight - secA.getBoundingClientRect().top) / secH());
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const tmp = new THREE.Vector3(), qa = new THREE.Quaternion(), qw = new THREE.Quaternion(), qt = new THREE.Quaternion(), ax = new THREE.Vector3(1, 0, 0);
const order = [];
const F0 = 0.05; // la chute commence dès que la section entre par le bas de l'écran
const fallAt = (P) => clamp((P - F0) / 0.62);
const landedAt = (s) => clamp((fallAt(P) - s.d) / 0.5) >= 1;

let lastF = 0;
const frame = (now) => {
  const dt = Math.min(0.05, lastF ? (now - lastF) / 1000 : 1 / 60);
  lastF = now;
  const kP = 1 - Math.exp(-5.7 * dt), kM = 1 - Math.exp(-3.1 * dt);
  P += (Pt - P) * kP;
  smx += (mx - smx) * kM;
  smy += (my - smy) * kM;
  // la chute occupe le début de la section ; ensuite les feuilles restent, la caméra glisse doucement
  const F = fallAt(P);
  const D = clamp((P - 0.3) / 0.7);
  setCam(cam, D, smx, smy, stage.getBoundingClientRect().top);
  for (const s of sheets) {
    const t = clamp((F - s.d) / 0.5), e = ease(t), fl = 1 - t, hv = s.hv;
    s.on = t > 0;
    if (!s.on) { s.sh.visible = false; continue; }
    // trajectoire : descente, plus un flottement de côté qui s'éteint en se posant
    tmp.lerpVectors(s.start, s.end, 1 - fl ** 2.4).addScaledVector(s.side, Math.sin(t * Math.PI * 2.2 + s.ph) * 0.6 * fl);
    // elle garde un peu de hauteur en approche, et se soulève au survol
    tmp.addScaledVector(NV, fl * 0.45 * Math.max(s.w, s.h) + hv.lift * hv.a);
    s.g.position.copy(tmp);
    qa.slerpQuaternions(s.q0, s.q1, e);
    qw.setFromAxisAngle(ax, Math.sin(t * Math.PI * 3 + s.ph) * 0.55 * fl);
    qt.setFromAxisAngle(hv.tax, hv.tang * hv.a);
    s.g.quaternion.copy(qa).multiply(qw).multiply(qt);
    // elle se tord en l'air ; en approche la courbure passe vers le haut, les bords se relèvent puis se posent
    const up = clamp((t - 0.45) / 0.4), upE = up * up * (3 - 2 * up);
    const kx = s.K + (Math.abs(s.K) - s.K) * upE, ky = s.K2 + (Math.abs(s.K2) - s.K2) * upE;
    const U = s.mat.uniforms;
    U.uKx.value = kx * Math.sin(Math.PI * t) + hv.kx * hv.a;
    U.uKy.value = ky * Math.sin(Math.PI * Math.min(1, t * 1.1)) + hv.ky * hv.a;
    U.uFold.value.set(hv.fold[0], hv.fold[1], hv.fold[2], hv.fold[3] * hv.a);
    U.uFoldR.value = hv.fr || 0.06;
    U.uWave.value.set(hv.wave[0], hv.wave[1], hv.wave[2], hv.wave[3] * hv.a);
    U.uPh.value = (now / 1000) * hv.ws;
    U.uGl.value.set(s.gl.type, s.gl.a, s.gl.s, s.gl.n);
    // l'impression : dès qu'elle touche, après un court temps tiré au hasard, d'un geste continu
    if (t >= 0.93 && !s.printed) { s.printed = true; gsap.to(s.pr, { v: 1, duration: s.pd, delay: s.pdl, ease: S.p === '2' ? 'power1.inOut' : 'sine.inOut', overwrite: true, onUpdate: bump }); }
    if (t < 0.86 && s.printed) { s.printed = false; gsap.to(s.pr, { v: 0, duration: 0.3, ease: 'power1.in', overwrite: true, onUpdate: bump }); }
    U.uPrint.value = s.pr.v;
    U.uDir.value.set(Math.cos(s.pa), Math.sin(s.pa), S.p === '2' ? 1 : 0.4);
    // l'ombre, sur la surface, légèrement décalée par la lumière
    const hgt = Math.max(0, tmp.dot(NV) - O.dot(NV));
    s.sh.visible = true;
    s.sh.position.copy(tmp).addScaledVector(NV, 0.001 - hgt).addScaledVector(AX, hgt * 0.08).addScaledVector(UPV, -hgt * 0.14);
    s.sh.quaternion.copy(s.q1);
    const kk = 1 + hgt * 0.35;
    s.sh.scale.set(s.w * 1.2 * kk, s.h * 1.2 * kk, 1);
    s.sh.material.opacity = 0.3 * clamp(1 - hgt / 4) * clamp(t * 3);
  }
  // le texte arrive quand la moitié des feuilles est posée
  const want = F > 0.55;
  if (want !== txtOn) { txtOn = want; txtAnim(want); }

  renderer.clear();
  GL.depthRange(0, 1);
  renderer.render(shScene, cam);
  // d'abord les feuilles posées, dans leur ordre d'arrivée ; puis celles en l'air, de la plus loin à la plus proche.
  // Chacune est dessinée par-dessus les autres : deux feuilles ne peuvent jamais passer l'une dans l'autre.
  scene.updateMatrixWorld();
  order.length = 0;
  for (const s of sheets) {
    s.g.visible = false;
    if (!s.on) continue;
    s.flat = clamp((F - s.d) / 0.5) >= 1 && s.hv.a < 0.005;
    s.dist = s.flat ? 0 : s.g.position.distanceToSquared(cam.position);
    order.push(s);
  }
  order.sort((a, b) => (a.flat !== b.flat ? (a.flat ? -1 : 1) : a.flat ? a.layer - b.layer : b.dist - a.dist));
  // chacune reçoit une tranche de profondeur plus proche que la précédente : dessinée par-dessus, en une seule passe
  const N = order.length;
  order.forEach((s, i) => {
    s.ord = i;
    s.g.visible = true;
    s.mesh.renderOrder = i;
    s.dlo = (N - 1 - i) / N;
    s.dhi = (N - i) / N;
  });
  renderer.render(scene, cam);
  GL.depthRange(0, 1);
  for (const s of sheets) s.g.visible = true;
};

// ——— le texte, en vague comme le titre ———
let txtSplit = null;
const txtAnim = (on) => {
  if (!txtSplit) return;
  gsap.killTweensOf([...txtSplit.chars, '.mur-txt .mur-p', '.mur-txt .mur-k']);
  if (on) {
    gsap.fromTo(txtSplit.chars, { yPercent: 110, rotation: 14, transformOrigin: '0% 100%' }, { yPercent: 0, rotation: 0, duration: 1.2, ease: 'expo.out', stagger: 0.04 });
    gsap.fromTo(['.mur-txt .mur-p', '.mur-txt .mur-k'], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.35 });
  } else {
    gsap.to(txtSplit.chars, { yPercent: -110, duration: 0.4, ease: 'power3.in', stagger: 0.01 });
    gsap.to(['.mur-txt .mur-p', '.mur-txt .mur-k'], { opacity: 0, duration: 0.25 });
  }
};

// ——— souris et doigt ———
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let lastPt = null;
const pickAt = (x, y) => {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, cam);
  let best = null;
  for (const h of ray.intersectObjects(sheets.filter((s) => s.on).map((s) => s.pick), false)) {
    const s = sheets.find((x) => x.pick === h.object);
    if (s && landedAt(s) && (!best || s.ord > best.ord)) best = s;
  }
  return best;
};
const setHover = (s, x, y) => {
  if (s !== hovered) {
    if (hovered) leave(hovered);
    hovered = s;
    if (s) enter(s);
    document.body.style.cursor = s ? 'pointer' : '';
    bump();
  }
  showTag(s ? s.proj : '', x, y);
};
let visible = false;
if (!FLAT) {
  addEventListener('pointermove', (e) => {
    if (!visible) return;
    mx = (e.clientX / innerWidth) * 2 - 1;
    my = (e.clientY / innerHeight) * 2 - 1;
    bump();
    if (e.pointerType !== 'mouse') return;
    lastPt = [e.clientX, e.clientY];
    // au-dessus de la liste qui recouvre le mur, les feuilles ne réagissent plus
    if (e.target.closest && e.target.closest('.ls')) { if (hovered) setHover(null, 0, 0); return; }
    setHover(pickAt(e.clientX, e.clientY), e.clientX, e.clientY);
  }, { passive: true });
  let scrollPick = 0;
  addEventListener('scroll', () => {
    if (!visible || !lastPt || scrollPick) return;
    scrollPick = requestAnimationFrame(() => {
      scrollPick = 0;
      const el = document.elementFromPoint(...lastPt);
      if (el && el.closest('.ls')) { if (hovered) setHover(null, 0, 0); return; }
      setHover(pickAt(...lastPt), ...lastPt);
    });
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { if (hovered) setHover(null, 0, 0); });
  // au doigt : on touche une feuille, elle réagit et donne son projet un instant
  let tapT = 0;
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !visible) return;
    const s = pickAt(e.clientX, e.clientY);
    setHover(s, e.clientX - 60, e.clientY - 50);
    clearTimeout(tapT);
    tapT = setTimeout(() => setHover(null, 0, 0), 1600);
  }, { passive: true });
}
if (matchMedia('(hover: none)').matches) $$('.mur-k').forEach((k) => { k.textContent = 'Touche une image'; });

// ——————————————————————————————————————————————————————————————
// SANS 3D — le mur bitmap, à plat, révélé en pavés dans un ordre tiré au hasard
// ——————————————————————————————————————————————————————————————
grid.innerHTML = interleave().slice(0, 36).map(([name, proj, ratio]) => {
  const C = 8, R = Math.max(3, Math.round(C * ratio));
  let cells = '';
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    cells += `<i style="left:${(i * 100) / C}%;top:${(j * 100) / R}%;width:${100 / C + 0.4}%;height:${100 / R + 0.4}%;--d:${Math.round(Math.random() * 380)}ms"></i>`;
  }
  return `<figure class="mb" data-p="${proj}"><div class="mb-im" style="aspect-ratio:${1 / ratio}"><img src="${T(name)}" alt="" loading="lazy"><span class="mb-px">${cells}</span></div></figure>`;
}).join('');
const io = new IntersectionObserver((ens) => ens.forEach((en) => {
  if (!en.isIntersecting) return;
  const f = en.target;
  io.unobserve(f);
  setTimeout(() => {
    f.classList.add('in1');
    setTimeout(() => f.classList.add('in2'), 420);
  }, Math.random() * 260);
}), { threshold: 0.2 });
$$('.mb', grid).forEach((f) => {
  io.observe(f);
  f.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') showTag(f.dataset.p, e.clientX, e.clientY); });
  f.addEventListener('pointerleave', () => showTag(''));
});

// ——————————————————————————————————————————————————————————————
// MISE EN ROUTE
// ——————————————————————————————————————————————————————————————
if (!FLAT) {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, MQ.matches ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.domElement.className = 'mur-gl';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  document.body.appendChild(renderer.domElement);
  // si le navigateur perd le dessin 3D (page remplacée pendant qu'elle était ouverte, carte graphique occupée),
  // three.js le reconstruit ; on redessine dès qu'il revient
  renderer.domElement.addEventListener('webglcontextrestored', () => { lastAct = performance.now(); bump(); });
  scene = new THREE.Scene();
  shScene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false;
  cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 1, 60);
  GL = renderer.getContext();
  // l'ombre est floutée à la main : Safari ignore le flou des dessins (filter), et l'ombre y sortait en rectangle net.
  // Un carré noir de 68 px au centre d'une image de 128, flou gaussien de 14 px, calculé point par point
  shTex = (() => {
    const N = 128, A = 30, B = 98, S = 14 * Math.SQRT2;
    // erf (Abramowitz et Stegun 7.1.26, à 1,5e-7 près)
    const erf = (x) => { const s = Math.sign(x), t = 1 / (1 + 0.3275911 * Math.abs(x)); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); };
    const f = new Float32Array(N);
    for (let i = 0; i < N; i++) f[i] = 0.5 * (erf((B - i - 0.5) / S) - erf((A - i - 0.5) / S));
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    const im = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) im.data[(y * N + x) * 4 + 3] = Math.round(255 * f[x] * f[y]);
    g.putImageData(im, 0, 0);
    return new THREE.CanvasTexture(c);
  })();
  shGeo = new THREE.PlaneGeometry(1, 1);
  renderer.setSize(innerWidth, innerHeight, false);
  // on ne dessine que quand la section est à l'écran, et seulement si quelque chose bouge
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    renderer.domElement.style.visibility = visible ? '' : 'hidden';
    if (visible) bump(); else if (hovered) setHover(null, 0, 0);
  }).observe(secA);
  // en tête du tour d'horloge, avant que gsap n'écrive ses styles : la mesure de la section se fait sur une page à jour,
  // sans forcer le navigateur à recalculer les styles au milieu de l'image
  gsap.ticker.add(() => {
    if (!visible || !sheets.length) return;
    const now = performance.now();
    Pt = progress();
    const moving = Math.abs(Pt - P) > 0.0002 || Math.abs(mx - smx) > 0.002 || Math.abs(my - smy) > 0.002;
    if (moving || now - lastAct < 1400) { frame(now); perf(now); } else { lastF = 0; pfLast = 0; }
  }, false, true);
}

// si l'appareil n'arrive pas à suivre, on baisse un peu la résolution plutôt que de saccader
let pfN = 0, pfSum = 0, pfLast = 0, pfDrops = 0;
function perf(now) {
  const d = pfLast ? now - pfLast : 0;
  pfLast = now;
  if (!d || d > 120) { pfN = pfSum = 0; return; }
  pfSum += d; pfN++;
  if (pfN < 45) return;
  const avg = pfSum / pfN;
  pfN = pfSum = 0;
  if (avg > 24 && pfDrops < 3 && renderer.getPixelRatio() > 1) {
    pfDrops++;
    renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - 0.35));
    renderer.setSize(innerWidth, innerHeight, false);
  }
}

// ——— la barre d'essai ———
const rows = $('#lab .lab-rows');
rows.lastElementChild.insertAdjacentHTML('beforebegin',
  `<div class="lab-g"><span class="lab-k">Mur</span>${Object.entries(SURF).map(([k, v]) => `<button data-m="${k}">${k} · ${v.name}</button>`).join('')}</div>`
  + `<div class="lab-g"><span class="lab-k">Impression</span><button data-p="1">1 · Passage (sens au hasard)</button><button data-p="2">2 · Pavés dispersés</button></div>`
  + `<div class="lab-g"><span class="lab-k">Survol</span><button data-s="1">1 · Pavés réimprimés</button><button data-s="2">2 · Accidents (avant)</button></div>`
  + `<div class="lab-g"><span class="lab-k">Étiquette</span><button data-e="x" title="une des favorites au hasard, à chaque survol">★ Mélange</button>${VARS.map((v, i) => (v.hide ? '' : `<button data-e="${i}" title="${v.name}">${i}</button>`)).join('')}<button data-board>▦ Planche</button></div>`);
const capM = $('#capM');
const setCap = () => {
  const v = S.e === 'x' ? { name: 'Mélange', desc: `une variante au hasard à chaque survol (${MIX.map((i) => `${i} ${VARS[i].name}`).join(', ')}) ; passe vite d’une image à l’autre : la nouvelle mange l’ancienne avec sa texture` } : VARS[S.e];
  capM.innerHTML = (FLAT
    ? '<b>Mur à plat</b> — la version sans 3D, pour les vieux appareils et « réduire les animations »'
    : `<b>${S.m === '1' ? 'Retenu' : 'Écarté, gardé pour mémoire'} · ${SURF[S.m].name}</b> — descends sous le titre ; survole une image plusieurs fois, elle ne réagit jamais pareil ; remonte pour voir les feuilles repartir`)
    + `<br><b>Étiquette ${S.e === 'x' ? '★' : S.e} · ${v.name}</b> — ${v.desc}`;
  $$('#lab [data-e]').forEach((b) => b.classList.toggle('on', b.dataset.e === S.e));
};
const setE = (e) => {
  S.e = e === 'x' ? 'x' : String(e);
  cursor.variant(e);
  if (LABO) history.replaceState(null, '', hashNow());
  setCap();
};
const apply = (jump) => {
  secA.hidden = FLAT;
  secB.hidden = !FLAT;
  $$('#lab [data-m]').forEach((b) => { b.classList.toggle('on', b.dataset.m === S.m); b.disabled = FLAT; });
  $$('#lab [data-s]').forEach((b) => { b.classList.toggle('on', b.dataset.s === S.s); b.disabled = FLAT; });
  $$('#lab [data-p]').forEach((b) => { b.classList.toggle('on', b.dataset.p === S.p); b.disabled = FLAT; });
  if (LABO) history.replaceState(null, '', hashNow());
  setCap();
  build();
  if (jump) scrollTo({ top: (FLAT ? secB.offsetTop - 60 : secA.offsetTop), behavior: 'instant' });
};
$('#lab').addEventListener('click', (e) => {
  const ev = e.target.closest('[data-e]');
  if (ev) return setE(ev.dataset.e === 'x' ? 'x' : +ev.dataset.e);
  if (e.target.closest('[data-board]')) return openBoard([...new Set(IM.map((x) => x[1]))], S.e === 'x' ? -1 : +S.e, setE);
  const v = e.target.closest('[data-s]');
  if (v && !FLAT) {
    S.s = v.dataset.s;
    $$('#lab [data-s]').forEach((b) => b.classList.toggle('on', b.dataset.s === S.s));
    if (LABO) history.replaceState(null, '', hashNow());
    return;
  }
  // changer d'impression rejoue la chute, pour la voir
  const pr = e.target.closest('[data-p]');
  if (pr && !FLAT) {
    S.p = pr.dataset.p;
    apply(true);
    return;
  }
  const b = e.target.closest('[data-m]');
  if (!b || FLAT) return;
  S.m = b.dataset.m;
  apply(true);
});

let rz = 0, lastW = innerWidth, lastH = innerHeight;
addEventListener('resize', () => {
  if (FLAT) return;
  renderer.setSize(innerWidth, innerHeight, false);
  bump();
  // la barre d'adresse du téléphone qui bouge ne refait pas tout ; un vrai changement de taille, si
  if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 140) return;
  clearTimeout(rz);
  rz = setTimeout(() => { lastW = innerWidth; lastH = innerHeight; build(); }, 180);
});
document.fonts.ready.then(() => {
  txtSplit = SplitText.create('.mur-txt .mur-h', { type: 'lines,chars', mask: 'lines' });
  gsap.set(txtSplit.chars, { yPercent: 110 });
  gsap.set(['.mur-txt .mur-p', '.mur-txt .mur-k'], { opacity: 0 });
  if (!FLAT) build(); // la zone du texte est mesurée une fois la police chargée
});
apply(false);
window.MUR = { sheets: () => sheets, bump: () => bump() };
