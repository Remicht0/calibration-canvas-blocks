// Porté du labo de la refonte (décembre 2026) : voir src/site/README.md.
// L'ÉTIQUETTE AU SURVOL — toujours la pastille noire ; onze façons d'y faire apparaître le texte.
// Tout est dessiné à la main sur une petite toile : la pastille, les pixels du bitmap, puis la typo nette.
// Chaque variante est une fonction du temps : la sortie rejoue simplement l'entrée à l'envers, plus vite.

const FONT = '500 14px Geist, system-ui, sans-serif';
const H = 32, R = H / 2, PADX = 15, M = 64;
const INK = '#121212', PAPER = '#f2f2f0', GREY = '#8d8d89';
const DPR = Math.min(2, window.devicePixelRatio || 1);
const C = DPR >= 2 ? 1.5 : 2; // un pixel du bitmap, en px : toujours un nombre entier de pixels de l'écran
const OUT = 0.24; // durée de la sortie

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const K = (t, a, b) => clamp((t - a) / (b - a));
const o3 = (x) => 1 - (1 - x) ** 3;
const o5 = (x) => 1 - (1 - x) ** 5;
const back = (x, c = 1.4) => 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
const spring = (x) => (x >= 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(9 * x));
const hs = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

const capPath = (g, x, y, w, h, r = h / 2) => {
  r = Math.max(0, Math.min(r, h / 2, w / 2));
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};
const capsule = (g, x, y, w, h, r, col = INK) => {
  if (w <= 0.2 || h <= 0.2) return;
  capPath(g, x, y, w, h, r);
  g.fillStyle = col;
  g.fill();
};
const text = (g, L, col = PAPER) => { g.font = FONT; g.fillStyle = col; g.fillText(L.text, PADX, L.base); };

const inCap = (x, y, W) => { const ex = Math.max(R - x, x - (W - R), 0); return ex * ex + (y - R) ** 2 <= R * R + 1e-6; };
const sio = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);

// ——— la mise en page d'un texte : sa largeur, son masque, et sa grille de pixels ———
const LC = new Map();
const layout = (txt) => {
  if (LC.has(txt)) return LC.get(txt);
  const m = mk(4, 4).getContext('2d');
  m.font = FONT;
  const tw = Math.ceil(m.measureText(txt).width);
  const cap = m.measureText('H').actualBoundingBoxAscent || 10;
  const W = tw + PADX * 2, base = Math.round(R + cap / 2);
  const arr = [...txt];
  const chars = arr.map((ch, i) => ({ ch, x: PADX + m.measureText(arr.slice(0, i).join('')).width, w: m.measureText(ch).width }));
  // le texte seul, et l'étiquette nette, à la résolution de l'écran
  const mask = mk(W * DPR, H * DPR), mg = mask.getContext('2d');
  mg.scale(DPR, DPR); mg.font = FONT; mg.fillStyle = '#fff'; mg.fillText(txt, PADX, base);
  const full = mk(W * DPR, H * DPR), fg = full.getContext('2d');
  fg.scale(DPR, DPR); capsule(fg, 0, 0, W, H); fg.font = FONT; fg.fillStyle = PAPER; fg.fillText(txt, PADX, base);
  // la grille : pour chaque pixel du bitmap, sa part de texte, s'il est dans la pastille, et deux tirages au hasard
  const cols = Math.ceil(W / C), rows = Math.ceil(H / C), n = cols * rows;
  const S = 4, big = mk(W * S, H * S), bg = big.getContext('2d');
  bg.scale(S, S); bg.font = FONT; bg.fillStyle = '#fff'; bg.fillText(txt, PADX, base);
  const px = bg.getImageData(0, 0, big.width, big.height).data, BW = big.width, BH = big.height;
  const tc = new Float32Array(n), pc = new Uint8Array(n), rim = new Uint8Array(n), r1 = new Float32Array(n), r2 = new Float32Array(n), T = [];
  const cs = C * S;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      const x0 = Math.floor(i * cs), x1 = Math.min(BW, Math.floor((i + 1) * cs)), y0 = Math.floor(j * cs), y1 = Math.min(BH, Math.floor((j + 1) * cs));
      let s = 0, c = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += px[(y * BW + x) * 4 + 3]; c++; }
      tc[k] = c ? s / c / 255 : 0;
      const cx = (i + 0.5) * C, cy = (j + 0.5) * C;
      pc[k] = inCap(cx, cy, W) ? 1 : 0;
      rim[k] = pc[k] && !(inCap(i * C, j * C, W) && inCap((i + 1) * C, j * C, W) && inCap(i * C, (j + 1) * C, W) && inCap((i + 1) * C, (j + 1) * C, W)) ? 1 : 0;
      r1[k] = Math.random();
      r2[k] = Math.random();
      if (tc[k] > 0.42) T.push(k);
    }
  }
  const L = { text: txt, W, base, cap, chars, mask, full, cols, rows, n, tc, pc, rim, r1, r2, T: Int32Array.from(T), cache: {} };
  LC.set(txt, L);
  return L;
};
const cx = (L, k) => (k % L.cols) * C;
const cy = (L, k) => ((k / L.cols) | 0) * C;

// la largeur de la pastille ; quand on passe d'une image à l'autre, elle glisse de l'ancienne largeur à la nouvelle
const PW = (st, t, w) => {
  const v = st.mf == null ? w : st.mf + (w - st.mf) * o3(K(t, st.ms, st.ms + 0.24));
  st.wNow = v;
  return v;
};

// la netteté gagne par un front doux : sous lui, la pastille lisse et la typo nette remplacent les pixels
const hc = mk(1, 1), hg = hc.getContext('2d');
const heal = (g, L, w, grad) => {
  const W2 = Math.ceil(Math.max(w, L.W) * DPR) + 2, H2 = Math.ceil(H * DPR);
  if (hc.width < W2 || hc.height < H2) { hc.width = Math.max(W2, hc.width); hc.height = Math.max(H2, hc.height); }
  hg.setTransform(1, 0, 0, 1, 0, 0);
  hg.globalCompositeOperation = 'source-over';
  hg.clearRect(0, 0, hc.width, hc.height);
  hg.setTransform(DPR, 0, 0, DPR, 0, 0);
  capsule(hg, 0, 0, w, H);
  text(hg, L);
  hg.globalCompositeOperation = 'destination-in';
  hg.fillStyle = grad(hg);
  hg.fillRect(-2, -2, w + 4, H + 4);
  hg.globalCompositeOperation = 'source-over';
  g.drawImage(hc, 0, 0, W2, H2, 0, 0, W2 / DPR, H2 / DPR);
};
const linGrad = (fx, soft) => (c) => {
  const gr = c.createLinearGradient(fx - soft, 0, fx + soft, 0);
  gr.addColorStop(0, 'rgba(0,0,0,1)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  return gr;
};
const radGrad = (x, y, rr, soft) => (c) => {
  const gr = c.createRadialGradient(x, y, Math.max(0, rr - soft), x, y, Math.max(0.01, rr + soft));
  gr.addColorStop(0, 'rgba(0,0,0,1)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  return gr;
};

// ——— les variantes ———
export const VARS = [];
const def = (o) => VARS.push(o);

// 0 — la référence
def({
  name: 'Nette', desc: 'la pastille et son texte, sans effet — pour comparer',
  Tin: 0.16, skip: 0,
  draw(g, L, t, st) {
    const e = o3(K(t, 0, 0.16)), w = PW(st, t, L.W);
    g.globalAlpha = e;
    g.translate(0, R); g.scale(0.92 + 0.08 * e, 0.92 + 0.08 * e); g.translate(0, -R);
    capsule(g, 0, 0, w, H);
    text(g, L);
  },
});

// 1 — la boule qui s'étire, le texte qui pousse
def({
  name: 'Gélule', desc: 'une boule naît sous le curseur et s’étire en gélule ; le texte y pousse en pixels, puis se précise',
  Tin: 1.02, skip: 0.3,
  draw(g, L, t, st) {
    const s0 = back(K(t, 0, 0.16), 1.7), s1 = K(t, 0.1, 0.44), e1 = back(s1, 0.8);
    const h = H * s0 * (1 - 0.2 * Math.sin(Math.PI * s1));
    const w = PW(st, t, h + (L.W - h) * e1), x0 = (R - h / 2) * (1 - Math.min(1, e1));
    g.save();
    capsule(g, x0, R - h / 2, w, h);
    g.clip();
    // puis un front doux balaie le mot : sous lui, chaque pixel rétrécit et fond dans la lettre nette
    const soft = Math.max(22, L.W * 0.3), fx = -soft + (L.W + soft * 2) * sio(K(t, 0.5, 1.0));
    g.fillStyle = PAPER;
    g.beginPath();
    for (const k of L.T) {
      const x = cx(L, k), y = cy(L, k), d = 0.28 + (x / L.W) * 0.26 + L.r1[k] * 0.09, p = K(t, d, d + 0.09);
      if (p <= 0) continue;
      const z = C * o3(p) * (1 - clamp((fx + soft - x - C / 2) / (soft * 2)));
      if (z > 0.05) g.rect(x + (C - z) / 2, y + (C - z) / 2, z, z);
    }
    g.fill();
    if (t > 0.5) heal(g, L, w, linGrad(fx, soft));
    g.restore();
  },
});

// 2 — une colonie qui part du curseur, gagne la pastille et ne garde que les lettres
const noise = (L) => {
  // un bruit doux, pour que le front avance en lobes et pas en cercle parfait
  const S = 6, gw = Math.ceil(L.cols / S) + 2, gh = Math.ceil(L.rows / S) + 2, v = Array.from({ length: gw * gh }, Math.random);
  return (i, j) => {
    const x = i / S, y = j / S, a = Math.floor(x), b = Math.floor(y), fx = x - a, fy = y - b;
    const q = (u, w) => v[w * gw + u];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (q(a, b) * (1 - sx) + q(a + 1, b) * sx) * (1 - sy) + (q(a, b + 1) * (1 - sx) + q(a + 1, b + 1) * sx) * sy;
  };
};
const colony = (L) => L.cache.col || (L.cache.col = (() => {
  const { cols, rows, n, pc, r1 } = L, d = new Float32Array(n), nz = noise(L), si = 2, sj = rows / 2;
  let mx = 0;
  for (let k = 0; k < n; k++) {
    if (!pc[k]) { d[k] = 1e9; continue; }
    const i = k % cols, j = (k / cols) | 0;
    d[k] = Math.hypot(i - si, (j - sj) * 1.4) + nz(i, j) * 14 + r1[k] * 2.5;
    mx = Math.max(mx, d[k]);
  }
  return { d, mx };
})());
def({
  name: 'Culture', desc: 'le texte se développe comme une colonie : il part du curseur, gagne la pastille et ne garde que les lettres',
  Tin: 1.04, skip: 0, under: true,
  draw(g, L, t, st) {
    const { d, mx } = colony(L), { n, pc, rim, tc, r2 } = L;
    const f = (mx + 9) * K(t, 0.02, 0.6) ** 0.9, band = 6;
    // la vague de netteté part du même point que la colonie, un peu derrière elle
    const sx = 2.5 * C, sy = R, soft = 26, rr = -soft + (Math.hypot(L.W, R) + soft * 2) * sio(K(t, 0.4, 1.02));
    const q = (k) => clamp((rr + soft - Math.hypot(cx(L, k) + C / 2 - sx, cy(L, k) + C / 2 - sy)) / (soft * 2));
    const sq = (k, z) => { if (z > 0.05) g.rect(cx(L, k) + (C - z) / 2, cy(L, k) + (C - z) / 2, z, z); };
    g.fillStyle = INK;
    g.beginPath();
    // l'intérieur de la colonie reste plein ; seuls les pixels qui débordent du bord lisse fondent
    for (let k = 0; k < n; k++) if (pc[k] && d[k] < f) sq(k, rim[k] ? C * (1 - q(k)) : C);
    g.fill();
    g.fillStyle = PAPER;
    g.beginPath();
    for (let k = 0; k < n; k++) {
      if (!pc[k] || d[k] >= f) continue;
      if (tc[k] > 0.42 ? d[k] < f - 1.5 : d[k] > f - band * (0.3 + r2[k])) sq(k, C * (1 - q(k)));
    }
    g.fill();
    if (t > 0.4) heal(g, L, PW(st, t, L.W), radGrad(sx, sy, rr, soft));
  },
});

// 3 — le bitmap se décompose en typo nette : de gros pavés qui se divisent
const levels = (L) => L.cache.lv || (L.cache.lv = (() => {
  const fw = L.full.width, fh = L.full.height, px = L.full.getContext('2d').getImageData(0, 0, fw, fh).data;
  return (DPR >= 2 ? [12, 7.5, 4.5, 3, C] : [12, 8, 5, 3, C]).map((c, li) => {
    const ink = [], pap = [], cw = Math.ceil(L.W / c), ch = Math.ceil(H / c), thr = [0.18, 0.24, 0.3, 0.38, 0.45][li];
    for (let j = 0; j < ch; j++) {
      for (let i = 0; i < cw; i++) {
        const x0 = Math.floor(i * c * DPR), x1 = Math.min(fw, Math.floor((i + 1) * c * DPR)), y0 = Math.floor(j * c * DPR), y1 = Math.min(fh, Math.floor((j + 1) * c * DPR));
        let a = 0, w = 0, s = 0;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = (y * fw + x) * 4; a += px[o + 3]; w += px[o + 3] > 128 && px[o] > 128 ? 1 : 0; s++; }
        if (!s || a / s < 128) continue;
        (w / s > thr ? pap : ink).push(i * c, j * c, Math.random());
      }
    }
    return { c, ink, pap };
  });
})());
def({
  name: 'Mise au point', desc: 'tout part de gros pavés qui se divisent jusqu’à la typo nette : le bitmap se décompose en texte',
  Tin: 0.46, skip: 0,
  draw(g, L, t) {
    const lv = levels(L), stp = 0.075, fade = K(t, 0.37, 0.46);
    if (fade < 1) {
      const v = lv[Math.min(lv.length - 1, Math.floor(Math.max(0, t) / stp))], pop = t < stp ? K(t, 0, stp) * 1.25 : 2;
      g.globalAlpha = 1 - fade;
      for (const [list, col] of [[v.ink, INK], [v.pap, PAPER]]) {
        g.fillStyle = col;
        g.beginPath();
        for (let q = 0; q < list.length; q += 3) if (list[q + 2] < pop) g.rect(list[q], list[q + 1], v.c, v.c);
        g.fill();
      }
    }
    g.globalAlpha = fade;
    g.drawImage(L.full, 0, 0, L.W, H);
  },
});

// 4 — une trame de points qui grossissent et se soudent ; le texte reste en réserve
const tAt = (L, x, y) => L.tc[clamp(Math.floor(y / C), 0, L.rows - 1) * L.cols + clamp(Math.floor(x / C), 0, L.cols - 1)];
def({
  name: 'Trame', desc: 'la pastille se forme en points de trame qui grossissent et se soudent ; le texte reste en réserve',
  Tin: 0.7, skip: 0.18,
  draw(g, L, t, st) {
    const S = 4, rmax = S * 0.66, w = PW(st, t, L.W), fade = K(t, 0.54, 0.68);
    g.save();
    capPath(g, 0, 0, w, H);
    g.clip();
    g.globalAlpha = 1 - fade;
    g.fillStyle = INK;
    g.beginPath();
    let row = 0;
    for (let y = 1; y < H + S; y += S * 0.866, row++) {
      for (let x = (row % 2) * S * 0.5; x < w + S; x += S) {
        const dl = (x / L.W) * 0.24 + hs(x, y) * 0.08, p = K(t, dl, dl + 0.28);
        if (p <= 0) continue;
        const r = rmax * o3(p);
        if (r < 0.2) continue;
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    g.fill();
    g.fillStyle = PAPER;
    g.beginPath();
    for (const k of L.T) {
      const x = cx(L, k), y = cy(L, k), dl = (x / L.W) * 0.24 + 0.2 + L.r1[k] * 0.06;
      if (t > dl) g.rect(x, y, C, C);
    }
    g.fill();
    g.globalAlpha = fade;
    capsule(g, 0, 0, w, H);
    text(g, L);
    g.restore();
  },
});

// 5 — trois passages de sérigraphie mal calés, qui se recalent
const cells = (g, L, col, dx, dy) => {
  g.fillStyle = col;
  g.beginPath();
  for (const k of L.T) g.rect(cx(L, k) + dx, cy(L, k) + dy, C, C);
  g.fill();
};
def({
  hide: true, name: 'Repérage', desc: 'trois passages de sérigraphie mal calés, qui se recalent d’un coup — gris, noir, puis blanc',
  Tin: 0.66, skip: 0.14,
  draw(g, L, t, st) {
    const w = PW(st, t, L.W), e0 = o3(K(t, 0, 0.24));
    if (e0 < 1) { g.globalAlpha = 0.55 * (1 - e0) * K(t, 0, 0.05); capsule(g, -5, 4, w, H, R, GREY); }
    g.globalAlpha = K(t, 0, 0.06);
    capsule(g, 5 * (1 - e0), -4 * (1 - e0), w, H);
    const fade = K(t, 0.56, 0.66);
    const a = 1 - spring(K(t, 0.14, 0.46)), b = 1 - spring(K(t, 0.22, 0.54));
    g.globalAlpha = K(t, 0.12, 0.18) * (1 - K(t, 0.46, 0.54)) * (1 - fade);
    if (g.globalAlpha > 0) cells(g, L, GREY, -5 * a, -3 * a);
    g.globalAlpha = K(t, 0.2, 0.26) * (1 - fade);
    if (g.globalAlpha > 0) cells(g, L, PAPER, 4 * b, 3 * b);
    g.globalAlpha = fade;
    text(g, L);
  },
});

// 6 — une fente qui s'ouvre, et une imprimante thermique
def({
  hide: true, name: 'Ticket', desc: 'une fente s’ouvre, le texte s’imprime ligne par ligne, comme une imprimante thermique',
  Tin: 0.68, skip: 0.22,
  draw(g, L, t, st) {
    const a = o3(K(t, 0, 0.11)), b = o5(K(t, 0.1, 0.22));
    const w = PW(st, t, L.W * a), h = 2 + (H - 2) * b;
    g.save();
    capsule(g, 0, R - h / 2, w, h);
    g.clip();
    const t0 = 0.22, t1 = 0.5, fade = K(t, 0.56, 0.68);
    g.globalAlpha = 1 - fade;
    g.fillStyle = PAPER;
    g.beginPath();
    for (const k of L.T) {
      const j = (k / L.cols) | 0, tj = t0 + (j / L.rows) * (t1 - t0);
      if (t < tj) continue;
      const jit = (hs(j, 3.1) - 0.5) * 5 * C * (1 - o3(K(t, tj, tj + 0.09)));
      g.rect(cx(L, k) + jit, cy(L, k), C, C);
    }
    g.fill();
    if (t > t0 && t < t1 + 0.03) { g.globalAlpha = 0.85; g.fillRect(0, H * K(t, t0, t1) - 0.5, w, 1); }
    g.globalAlpha = fade;
    text(g, L);
    g.restore();
  },
});

// 7 — les pixels tombent, comme les feuilles du mur
def({
  name: 'Chute', desc: 'les pixels tombent du dessus, comme les feuilles du mur, et se posent dans la pastille',
  Tin: 0.86, skip: 0.2,
  draw(g, L, t, st) {
    const e = o5(K(t, 0, 0.22)), h = H * Math.min(1.15, back(K(t, 0, 0.13), 1.7));
    capsule(g, 0, R - h / 2, PW(st, t, h + (L.W - h) * e), h);
    const fade = K(t, 0.74, 0.86), ink = [], pap = [];
    for (const k of L.T) {
      const x = cx(L, k), y = cy(L, k), d = 0.1 + L.r2[k] * 0.32 + (x / L.W) * 0.1, p = K(t, d, d + 0.3);
      if (p <= 0) continue;
      const dy = p < 0.72 ? -(16 + L.r1[k] * 44) * (1 - (p / 0.72) ** 2) : -2.5 * Math.sin((Math.PI * (p - 0.72)) / 0.28);
      const dx = (L.r1[k] - 0.5) * 12 * (1 - o3(p));
      (y + dy < 1 ? ink : pap).push(x + dx, y + dy);
    }
    g.globalAlpha = 1 - fade;
    for (const [list, col] of [[ink, INK], [pap, PAPER]]) {
      g.fillStyle = col;
      g.beginPath();
      for (let q = 0; q < list.length; q += 2) g.rect(list[q], list[q + 1], C, C);
      g.fill();
    }
    g.globalAlpha = fade;
    text(g, L);
  },
});

// 8 — deux trames qui interfèrent : le texte apparaît par le moiré
const scratch = mk(1, 1), sg = scratch.getContext('2d');
def({
  name: 'Moiré', desc: 'deux trames de lignes qui interfèrent ; le texte apparaît dans le moiré, puis se remplit',
  Tin: 0.74, skip: 0, under: true,
  draw(g, L, t, st) {
    const e = o3(K(t, 0, 0.12)), w = PW(st, t, L.W), p = 3, lw = 1.1;
    g.save();
    g.globalAlpha = e;
    capsule(g, 0, 0, w, H);
    g.clip();
    const bgA = 0.6 * (1 - K(t, 0.4, 0.62)) * e;
    if (bgA > 0) {
      g.fillStyle = PAPER;
      g.globalAlpha = bgA;
      g.beginPath();
      for (let x = 0; x < w; x += p) g.rect(x, 0, lw, H);
      g.fill();
      // une deuxième trame, à peine plus large : les franges glissent
      const p2 = p * 1.09, ph = (t * 30) % p2;
      g.globalAlpha = bgA * 0.75;
      g.beginPath();
      for (let x = ph - p2; x < w; x += p2) g.rect(x, 0, lw, H);
      g.fill();
    }
    // le texte : la même trame décalée d'une demi-période, puis les traits s'épaississent jusqu'au plein
    const sh = (p / 2) * o3(K(t, 0.05, 0.38)), lw2 = lw + (p - lw) * o3(K(t, 0.42, 0.62));
    const W2 = Math.ceil(L.W * DPR), H2 = Math.ceil(H * DPR);
    if (scratch.width < W2 || scratch.height < H2) { scratch.width = Math.max(W2, scratch.width); scratch.height = Math.max(H2, scratch.height); }
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.globalCompositeOperation = 'source-over';
    sg.clearRect(0, 0, scratch.width, scratch.height);
    sg.setTransform(DPR, 0, 0, DPR, 0, 0);
    sg.fillStyle = PAPER;
    sg.beginPath();
    for (let x = sh - p; x < L.W; x += p) sg.rect(x, 0, lw2, H);
    sg.fill();
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.globalCompositeOperation = 'destination-in';
    sg.drawImage(L.mask, 0, 0);
    sg.globalCompositeOperation = 'source-over';
    const fade = K(t, 0.62, 0.74);
    // au départ, le texte a exactement la trame du fond : invisible ; il se détache en se décalant
    g.globalAlpha = e * (0.6 + 0.4 * K(t, 0.1, 0.5)) * (1 - fade);
    g.drawImage(scratch, 0, 0, W2, H2, 0, 0, W2 / DPR, H2 / DPR);
    g.globalAlpha = fade;
    text(g, L);
    g.restore();
  },
});

// 9 — la mire de réglage : un clin d'œil au nom
const BARS = ['#e6e6e1', '#f0d800', '#00b2d6', '#00ad4e', '#d1008c', '#e0142b', '#1b31d2'];
def({
  name: 'Mire', desc: 'un clin d’œil au nom : la mire de réglage s’allume, s’éteint barre par barre, le texte reste',
  Tin: 0.58, skip: 0.1,
  draw(g, L, t, st) {
    const w = PW(st, t, L.W), on = o5(K(t, 0, 0.09)), h = Math.max(1, H * on);
    g.save();
    capsule(g, 0, R - h / 2, w, h);
    g.clip();
    const bw = w / BARS.length, tb = (b) => 0.14 + b * 0.034;
    BARS.forEach((col, b) => {
      const c = o3(K(t, tb(b), tb(b) + 0.09));
      if (c >= 1) return;
      const bh = H * (1 - c), jx = t > tb(b) ? (hs(b, Math.floor(t * 40)) - 0.5) * 5 * Math.sin(Math.PI * c) : 0;
      g.fillStyle = col;
      g.fillRect(b * bw + jx - 0.3, R - bh / 2, bw + 0.6, bh);
    });
    const fade = K(t, 0.46, 0.58);
    g.globalAlpha = 1 - fade;
    g.fillStyle = PAPER;
    g.beginPath();
    for (const k of L.T) {
      const x = cx(L, k), b = Math.min(BARS.length - 1, Math.floor(x / bw));
      if (t > tb(b) + 0.05 + L.r1[k] * 0.04) g.rect(x, cy(L, k), C, C);
    }
    g.fill();
    g.globalAlpha = fade;
    text(g, L);
    g.restore();
  },
});

// 10 — chaque lettre grésille en bitmap avant de se fixer
const stepOf = (L) => Math.min(0.035, 0.3 / Math.max(1, L.chars.length));
def({
  name: 'Brouillage', desc: 'chaque lettre grésille en bitmap, passe par son propre pixel, puis se fixe, de gauche à droite',
  Tin: (L) => 0.2 + (L.chars.length - 1) * stepOf(L) + 0.1, skip: 0.12,
  draw(g, L, t, st) {
    const e = o5(K(t, 0, 0.22)), h = H * Math.min(1.15, back(K(t, 0, 0.12), 1.7));
    const w = PW(st, t, h + (L.W - h) * e);
    g.save();
    capsule(g, 0, R - h / 2, w, h);
    g.clip();
    const stp = stepOf(L), j0 = Math.floor((L.base - L.cap) / C), j1 = Math.ceil(L.base / C);
    g.fillStyle = PAPER;
    g.font = FONT;
    L.chars.forEach((c, n) => {
      if (c.ch === ' ') return;
      const a = 0.1 + n * stp * 0.5, s = 0.2 + n * stp, i0 = Math.floor(c.x / C), i1 = Math.ceil((c.x + c.w) / C);
      if (t < a) return;
      if (t < s) {
        const fr = Math.floor(t / 0.04);
        g.beginPath();
        for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) if (hs(j * 131 + i, fr + n * 7) < 0.42) g.rect(i * C, j * C, C, C);
        g.fill();
      } else if (t < s + 0.07) {
        g.beginPath();
        for (let j = 0; j < L.rows; j++) for (let i = i0; i < i1; i++) if (L.tc[j * L.cols + i] > 0.42) g.rect(i * C, j * C, C, C);
        g.fill();
      } else g.fillText(c.ch, c.x, L.base);
    });
    g.restore();
  },
});

// le mélange : toutes les variantes animées (la 0 est trop simple, la 5 et la 6 sont écartées)
export const MIX = [1, 2, 3, 4, 7, 8, 9, 10];
const tinOf = (V, L) => (typeof V.Tin === 'function' ? V.Tin(L) : V.Tin);

// ——— les fondus enchaînés ———
// Quand on passe d'une image à l'autre, la nouvelle étiquette entre avec sa propre texture et mange l'ancienne,
// qui, elle, continue sa vie là où elle n'est pas encore recouverte : chaque couple donne un mélange différent.
// La texture dépend de celle qui arrive : une bulle, une colonie, des pavés, une trame, une pluie, des lignes, des barres, des lettres.
const WIPE = { 1: 'bubble', 2: 'colony', 3: 'blocks', 4: 'dots', 7: 'drop', 8: 'lines', 9: 'bars', 10: 'chars' };
const WIPE_T = 0.44;
const band = (m, x0, x1) => m.fillRect(x0, -14, x1 - x0, H + 28);
const WIPES = {
  // une bulle qui gonfle depuis le curseur, au bord légèrement ondulé
  bubble: {
    mask(m, p, c) {
      const rad = sio(p) * (c.Wm + R * 2) * 1.08;
      if (rad <= 0) return;
      m.beginPath();
      for (let i = 0; i <= 56; i++) {
        const a = (i / 56) * Math.PI * 2, r = rad * (1 + 0.045 * Math.sin(a * 5 + p * 9));
        if (i) m.lineTo(R + Math.cos(a) * r, R + Math.sin(a) * r); else m.moveTo(R + Math.cos(a) * r, R + Math.sin(a) * r);
      }
      m.fill();
    },
    // son bord passe comme le reflet d'une bulle de savon
    fx(g, p, c) {
      const rad = sio(p) * (c.Wm + R * 2) * 1.08;
      if (rad < 2 || p >= 1) return;
      g.save();
      capPath(g, 0, 0, c.Wm, H);
      g.clip();
      g.globalAlpha = 0.55 * (1 - p);
      g.strokeStyle = PAPER;
      g.lineWidth = 1.2;
      g.beginPath();
      for (let i = 0; i <= 56; i++) {
        const a = (i / 56) * Math.PI * 2, r = rad * (1 + 0.045 * Math.sin(a * 5 + p * 9));
        if (i) g.lineTo(R + Math.cos(a) * r, R + Math.sin(a) * r); else g.moveTo(R + Math.cos(a) * r, R + Math.sin(a) * r);
      }
      g.stroke();
      g.restore();
    },
  },
  // une colonie qui part du curseur, en lobes, avec son front de pixels blancs
  colony: {
    grid(c) {
      const Q = 3;
      return { Q, si: -c.X0 / Q + 1, sj: (R - c.Y0) / Q, i1: Math.ceil((c.X1 - c.X0) / Q), j0: Math.floor((-16 - c.Y0) / Q), j1: Math.ceil((H + 16 - c.Y0) / Q), f: (p) => p * (c.Wm / Q + 24) };
    },
    dist(c, G, i, j) {
      const nz = c.ly.nz || (c.ly.nz = noise({ cols: G.i1 + 4, rows: G.j1 + 4 }));
      return Math.hypot(i - G.si, (j - G.sj) * 1.3) + nz(i, j) * 12 + hs(i, j) * 2;
    },
    mask(m, p, c) {
      const G = this.grid(c), f = G.f(p);
      m.beginPath();
      for (let j = G.j0; j < G.j1; j++) for (let i = 0; i < G.i1; i++) if (this.dist(c, G, i, j) < f) m.rect(c.X0 + i * G.Q, c.Y0 + j * G.Q, G.Q, G.Q);
      m.fill();
    },
    fx(g, p, c) {
      if (p >= 1) return;
      const G = this.grid(c), f = G.f(p);
      g.save();
      capPath(g, 0, 0, c.Wm, H);
      g.clip();
      g.fillStyle = PAPER;
      g.beginPath();
      for (let j = G.j0; j < G.j1; j++) {
        for (let i = 0; i < G.i1; i++) {
          const d = this.dist(c, G, i, j);
          if (d < f && d > f - 2.2 * (0.4 + hs(j, i))) g.rect(c.X0 + i * G.Q + 0.75, c.Y0 + j * G.Q + 0.75, 1.5, 1.5);
        }
      }
      g.fill();
      g.restore();
    },
  },
  // de gros pavés qui basculent, dans le désordre, du curseur vers le bout
  blocks: {
    mask(m, p, c) {
      const B = 9, e = p * 1.12;
      m.beginPath();
      for (let y = -18; y < H + 18; y += B) for (let x = c.X0; x < c.X1; x += B) if (clamp(x / c.Wm) * 0.62 + hs(x, y) * 0.38 < e) m.rect(x, y, B, B);
      m.fill();
    },
  },
  // une trame de points qui grossissent jusqu'à se souder
  dots: {
    mask(m, p, c) {
      const S = 5, rm = S * 0.72;
      m.beginPath();
      let row = 0;
      for (let y = -14; y < H + 14 + S; y += S * 0.866, row++) {
        for (let x = c.X0 + (row % 2) * S * 0.5; x < c.X1 + S; x += S) {
          const r = rm * clamp((p * 1.4 - clamp(x / c.Wm) * 0.9 - hs(x, y) * 0.12) * 3.2);
          if (r < 0.2) continue;
          m.moveTo(x + r, y);
          m.arc(x, y, r, 0, Math.PI * 2);
        }
      }
      m.fill();
    },
  },
  // une pluie : chaque colonne tombe du dessus, plus ou moins tôt
  drop: {
    mask(m, p, c) {
      const Q = 3;
      m.beginPath();
      for (let x = c.X0; x < c.X1; x += Q) {
        const f = clamp((p * 1.3 - clamp(x / c.Wm) * 0.5 - hs(x, 1.7) * 0.32) * 3);
        if (f > 0) m.rect(x, c.Y0, Q, (c.Y1 - c.Y0) * f * f);
      }
      m.fill();
    },
  },
  // des lignes qui naissent fines et s'épaississent jusqu'au plein
  lines: {
    mask(m, p, c) {
      const P = 4;
      m.beginPath();
      for (let x = c.X0; x < c.X1; x += P) {
        const w = P * clamp((p * 1.5 - clamp(x / c.Wm) * 0.85) * 2.4);
        if (w > 0.1) m.rect(x, -14, w + 0.02, H + 28);
      }
      m.fill();
    },
  },
  // la mire : sept barres qui accrochent, chacune avec un éclair de sa couleur
  bars: {
    each(p, c, fn) {
      const n = BARS.length, bw = c.Wm / n;
      for (let b = 0; b < n; b++) {
        const a = 0.04 + b * 0.12, q = K(p, a, a + 0.1);
        if (q > 0) fn(b, q, b === 0 ? c.X0 : b * bw, b === n - 1 ? c.X1 : (b + 1) * bw);
      }
    },
    mask(m, p, c) {
      this.each(p, c, (b, q, x0, x1) => {
        if (q >= 1) return band(m, x0, x1);
        for (let s = 0; s < 6; s++) {
          const hh = (H + 28) / 6, jx = (hs(b * 9 + s, Math.floor(p * 60)) - 0.5) * 8 * (1 - q);
          m.fillRect(x0 + jx, -14 + s * hh, (x1 - x0) * Math.min(1, q * 1.6), hh + 0.3);
        }
      });
    },
    fx(g, p, c) {
      g.save();
      capPath(g, 0, 0, c.Wm, H);
      g.clip();
      this.each(p, c, (b, q, x0, x1) => {
        if (q >= 1) return;
        g.globalAlpha = 0.95 * (1 - q);
        g.fillStyle = BARS[b];
        g.fillRect(x0, 0, x1 - x0, H);
      });
      g.restore();
    },
  },
  // lettre après lettre : chaque case grésille puis bascule
  chars: {
    mask(m, p, c) {
      const L = c.ly.L, xs = [c.X0, ...L.chars.map((ch) => ch.x), L.W - PADX], n = xs.length, Q = 3, fr = Math.floor(c.now / 40);
      for (let s = 0; s < n; s++) {
        const a = 0.04 + (s / n) * 0.62, q = K(p, a, a + 0.2), x0 = xs[s], x1 = s < n - 1 ? xs[s + 1] : c.X1;
        if (q <= 0) continue;
        if (q >= 1) { band(m, x0, x1); continue; }
        m.beginPath();
        for (let y = -14; y < H + 14; y += Q) for (let x = x0; x < x1; x += Q) if (hs(x * 7 + y, fr + s) < 0.2 + q * 0.65) m.rect(x, y, Q, Q);
        m.fill();
      }
    },
  },
};

// les toiles de travail, partagées (on dessine une étiquette à la fois)
const work = () => { const c = mk(1, 1); return [c, c.getContext('2d')]; };
const [acc, ag] = work(), [tmp, tg] = work(), [msk, mg] = work();
const fit = (c, w, h) => { if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } };

// ——— une étiquette, sur sa toile ———
// Elle tient une pile de couches : la première est l'étiquette en place ; chaque nouvelle image en ajoute une,
// qui entre par sa texture ; dès qu'une couche couvre tout, celles du dessous disparaissent.
export class Tag {
  constructor(cv, opt = {}) {
    this.cv = cv;
    this.g = cv.getContext('2d');
    this.v = opt.v ?? 1; // un numéro, ou 'x' pour le mélange
    this.center = !!opt.center;
    this.layers = [];
    this.lastV = -1;
    this.ox = M;
    this.cw = 0;
    this.ch = 0;
    if (opt.w) this.size(opt.w);
  }
  size(W) {
    const cw = Math.ceil(W + M * 2), ch = H + M * 2;
    if (cw <= this.cw && ch === this.ch) return;
    this.cw = Math.max(cw, this.cw);
    this.ch = ch;
    this.cv.width = Math.round(this.cw * DPR);
    this.cv.height = Math.round(this.ch * DPR);
    this.cv.style.width = `${this.cw}px`;
    this.cv.style.height = `${this.ch}px`;
  }
  get top() { return this.layers[this.layers.length - 1]; }
  get W() { const t = this.top; return t ? t.L.W : 0; }
  pick(prev) {
    if (this.v !== 'x') return this.v;
    const o = MIX.filter((v) => v !== prev && v !== this.lastV);
    return o[Math.floor(Math.random() * o.length)];
  }
  lt(ly, now) {
    const Tin = tinOf(VARS[ly.v], ly.L);
    if (!ly.out) return clamp(ly.tS + (now - ly.born) / 1000, 0, Tin);
    return Math.max(0, ly.tOut - ((now - ly.out) / 1000) * (Tin / OUT));
  }
  wp(ly, now) { return ly.wb == null ? 1 : clamp((now - ly.wb) / 1000 / WIPE_T); }
  // un texte : elle apparaît, ou passe au suivant ; rien : elle s'en va
  set(txt, now) {
    const top = this.top;
    if (!txt) {
      for (const ly of this.layers) if (!ly.out) { ly.tOut = this.lt(ly, now); ly.out = now; }
      return;
    }
    const resume = () => { for (const ly of this.layers) if (ly.out) { ly.tS = this.lt(ly, now); ly.born = now; ly.out = 0; } };
    if (top && top.L.text === txt) return resume();
    const L = layout(txt);
    this.size(L.W);
    if (!top) {
      const v = this.pick(-1);
      this.lastV = v;
      this.layers = [{ v, L, tS: 0, born: now, out: 0, wb: null, mf: null, under: false }];
      this.ox = M + (this.center ? (this.cw - M * 2 - L.W) / 2 : 0);
      return;
    }
    resume();
    const v = this.pick(top.v);
    this.lastV = v;
    this.layers.push({ v, L, tS: VARS[v].skip, born: now, out: 0, wb: now, mf: null, under: true, wipe: WIPE[v] || 'blocks' });
    if (this.layers.length > 4) this.layers.splice(0, this.layers.length - 4);
  }
  reset() { this.layers = []; this.draw(0); }
  paint(g, ly, now) {
    const V = VARS[ly.v], t = this.lt(ly, now);
    g.setTransform(DPR, 0, 0, DPR, Math.round(this.ox * DPR), M * DPR);
    g.save();
    if (ly.under) { g.globalAlpha = ly.out ? clamp(t / 0.3) : 1; capsule(g, 0, 0, ly.L.W, H); g.globalAlpha = 1; }
    V.draw(g, ly.L, t, ly);
    g.restore();
    g.globalAlpha = 1;
  }
  // dessine l'instant présent ; renvoie vrai tant qu'il reste quelque chose à animer
  draw(now) {
    const g = this.g, w = this.cv.width, h = this.cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    const ls = this.layers;
    if (!ls.length) return false;
    if (ls.every((ly) => ly.out && this.lt(ly, now) <= 0)) { this.layers = []; return false; }
    // une couche qui couvre tout rend inutiles celles du dessous
    for (let i = ls.length - 1; i > 0; i--) if (this.wp(ls[i], now) >= 1) { ls.splice(0, i); break; }
    if (ls.length === 1) this.paint(g, ls[0], now);
    else {
      fit(acc, w, h); fit(tmp, w, h); fit(msk, w, h);
      ag.setTransform(1, 0, 0, 1, 0, 0);
      ag.clearRect(0, 0, acc.width, acc.height);
      this.paint(ag, ls[0], now);
      for (let i = 1; i < ls.length; i++) {
        const ly = ls[i], p = this.wp(ly, now), W = WIPES[ly.wipe];
        const c = { Wm: Math.max(ly.L.W, ls[i - 1].L.W), X0: -this.ox, X1: this.cw - this.ox, Y0: -M, Y1: H + M, ly, now };
        tg.setTransform(1, 0, 0, 1, 0, 0);
        tg.clearRect(0, 0, tmp.width, tmp.height);
        this.paint(tg, ly, now);
        mg.setTransform(1, 0, 0, 1, 0, 0);
        mg.clearRect(0, 0, msk.width, msk.height);
        mg.setTransform(DPR, 0, 0, DPR, Math.round(this.ox * DPR), M * DPR);
        mg.fillStyle = '#fff';
        if (p >= 1) mg.fillRect(c.X0, c.Y0, c.X1 - c.X0, c.Y1 - c.Y0); else W.mask(mg, p, c);
        tg.setTransform(1, 0, 0, 1, 0, 0);
        tg.globalCompositeOperation = 'destination-in';
        tg.drawImage(msk, 0, 0);
        tg.globalCompositeOperation = 'source-over';
        ag.setTransform(1, 0, 0, 1, 0, 0);
        ag.globalCompositeOperation = 'destination-out';
        ag.drawImage(msk, 0, 0);
        ag.globalCompositeOperation = 'source-over';
        ag.drawImage(tmp, 0, 0);
        if (W.fx) { ag.setTransform(DPR, 0, 0, DPR, Math.round(this.ox * DPR), M * DPR); W.fx(ag, p, c); }
      }
      g.drawImage(acc, 0, 0, w, h, 0, 0, w, h);
    }
    return ls.length > 1 || ls.some((ly) => ly.out || this.lt(ly, now) < tinOf(VARS[ly.v], ly.L));
  }
}

// ——— l'étiquette qui suit la souris ———
export const cursor = (() => {
  const cv = document.createElement('canvas');
  cv.className = 'tg';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const tag = new Tag(cv);
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0, last = 0;
  const place = () => {
    const W = tag.W, flip = tx + 16 + W > innerWidth - 8;
    const px = flip ? x - 16 - W - M : x + 16 - M, py = y + 14 - M;
    cv.style.transform = `translate(${Math.round(px * DPR) / DPR}px, ${Math.round(py * DPR) / DPR}px)`;
  };
  const loop = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    // elle suit le curseur avec un tout petit retard, comme tenue par un fil
    const k = 1 - Math.exp(-dt * 24);
    x += (tx - x) * k;
    y += (ty - y) * k;
    const busy = tag.draw(now);
    place();
    if (busy || Math.abs(tx - x) > 0.15 || Math.abs(ty - y) > 0.15) raf = requestAnimationFrame(loop);
    else last = 0;
  };
  return {
    set(txt, px, py) {
      if (txt && !tag.layers.length) { x = px; y = py; }
      tx = px;
      ty = py;
      tag.set(txt, performance.now());
      if (!raf) raf = requestAnimationFrame(loop);
    },
    variant(v) { tag.v = v === 'x' ? 'x' : +v; tag.reset(); },
  };
})();

// ——— la planche : le mélange en enchaînements rapides, puis chaque variante seule, en boucle ———
export const openBoard = (names, current, onPick) => {
  const card = (i, name, desc, on) => `<button class="tgp-c${on ? ' on' : ''}" data-i="${i}"><span class="tgp-s"><canvas></canvas></span><span class="tgp-n mono">${i === 'x' ? '★' : String(i).padStart(2, '0')}</span><b>${name}</b><span class="tgp-d">${desc}</span></button>`;
  const el = document.createElement('div');
  el.className = 'tgp';
  el.innerHTML = `<div class="tgp-top"><h2>L’étiquette au survol</h2><p class="mono">Toujours la pastille noire · clique une carte pour l’essayer sur le mur</p><button class="tgp-x mono">Fermer ✕</button></div>
    <div class="tgp-grid">${card('x', 'Mélange et enchaînements', 'une variante au hasard à chaque survol ; en passant vite d’une image à l’autre, la nouvelle mange l’ancienne avec sa texture', current === -1)}${VARS.map((v, i) => (v.hide ? '' : card(i, v.name, v.desc, i === current))).join('')}</div>`;
  document.body.appendChild(el);
  document.documentElement.style.overflow = 'hidden';
  const wMax = Math.max(...names.map((n) => layout(n).W));
  const now0 = performance.now();
  const cards = [...el.querySelectorAll('.tgp-c')].map((b, i) => {
    const mix = b.dataset.i === 'x';
    return { b, mix, tag: new Tag(b.querySelector('canvas'), { v: mix ? 'x' : +b.dataset.i, center: !mix, w: wMax }), next: now0 + 300 + i * 110, step: 0, n: i };
  });
  // le mélange enchaîne quatre images vite, puis s'en va ; les autres montrent une entrée et une sortie
  const seqMix = [0.55, 0.45, 0.6, 1.3, 0.7];
  const tick = (c, now) => {
    if (c.mix) {
      const s = c.step % seqMix.length;
      c.tag.set(s < 4 ? names[c.n++ % names.length] : '', now);
      c.next = now + seqMix[s] * 1000;
    } else if (c.step % 2) {
      c.tag.set('', now);
      c.next = now + 650;
    } else {
      const txt = names[c.n++ % names.length];
      c.tag.set(txt, now);
      c.next = now + (tinOf(VARS[c.tag.v], layout(txt)) + 1.1) * 1000;
    }
    c.step++;
  };
  let raf = 0, alive = true;
  const loop = (now) => {
    if (!alive) return;
    for (const c of cards) {
      if (now >= c.next) tick(c, now);
      c.tag.draw(now);
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  const close = () => { alive = false; cancelAnimationFrame(raf); el.remove(); document.documentElement.style.overflow = ''; removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', esc);
  el.addEventListener('click', (e) => {
    if (e.target.closest('.tgp-x')) return close();
    const b = e.target.closest('.tgp-c');
    if (!b) return;
    onPick(b.dataset.i === 'x' ? 'x' : +b.dataset.i);
    close();
  });
  // au survol d'une carte, elle rejoue tout de suite
  cards.forEach((c) => c.b.addEventListener('pointerenter', () => { c.tag.reset(); c.step = 0; c.next = 0; }));
};
