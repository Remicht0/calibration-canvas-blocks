// Porté du labo de la refonte (décembre 2026) : voir src/site/README.md.
// Étape 4 — les effets de la liste.
// Le son (fabriqué sur place, rien à charger), la vibration au doigt, le texte qui s'imprime,
// et les cartes du rail qui ondulent comme du papier.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const DPR = Math.min(2, devicePixelRatio || 1);
export const mk = (w = 1, h = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rnd = (a, b) => a + Math.random() * (b - a);
export const ease = {
  io3: (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2),
  o3: (x) => 1 - (1 - x) ** 3,
  back: (x, c = 1.7) => 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2,
};

// ——————————————————————————————————————————————————————————————
// LE SON — coupé par défaut ; un clic l'allume (les navigateurs l'exigent)
// ——————————————————————————————————————————————————————————————
let ac = null, out = null, nb = null;
const boot = () => {
  if (ac) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ac = new AC();
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 5;
  out = ac.createGain();
  out.gain.value = 0.5;
  out.connect(comp);
  comp.connect(ac.destination);
  nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
};
export const sound = {
  on: false,
  set(v) {
    this.on = !!v && boot();
    if (this.on && ac.state !== 'running') ac.resume();
    return this.on;
  },
};
const live = () => sound.on && ac && ac.state === 'running';
const env = (g, t, a, d, v) => {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
};
const noise = (t, d, o = {}) => {
  const s = ac.createBufferSource();
  s.buffer = nb;
  const f = ac.createBiquadFilter();
  f.type = o.type || 'bandpass';
  f.Q.value = o.q ?? 0.9;
  f.frequency.setValueAtTime(o.f || 2000, t);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d);
  const g = ac.createGain();
  env(g, t, o.a ?? 0.002, d, o.v ?? 0.4);
  s.connect(f); f.connect(g); g.connect(out);
  s.start(t, Math.random() * 1.2);
  s.stop(t + d + (o.a ?? 0) + 0.1);
};
const tone = (t, d, o = {}) => {
  const s = ac.createOscillator();
  s.type = o.type || 'sine';
  s.frequency.setValueAtTime(o.f || 120, t);
  if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + d);
  const g = ac.createGain();
  env(g, t, o.a ?? 0.003, d, o.v ?? 0.4);
  let n = s;
  if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; s.connect(f); n = f; }
  n.connect(g); g.connect(out);
  s.start(t);
  s.stop(t + d + (o.a ?? 0) + 0.1);
};
const at = (dt = 0) => ac.currentTime + 0.01 + dt;
export const sfx = {
  // le clac de la presse : un coup sourd, le claquement du cadre, un frottement de papier
  step() {
    if (!live()) return;
    const t = at();
    tone(t, 0.18, { f: 130, f2: 46, v: 0.55 });
    noise(t, 0.05, { f: 2300, q: 0.7, v: 0.5 });
    noise(t + 0.008, 0.022, { type: 'highpass', f: 6000, v: 0.2 });
    noise(t + 0.03, 0.16, { f: 900, f2: 400, q: 0.6, v: 0.07, a: 0.02 });
  },
  // une image qui change : un tic de papier
  tick(v = 1) {
    if (!live()) return;
    const t = at();
    noise(t, 0.03, { type: 'highpass', f: 4200, v: 0.13 * v });
    tone(t, 0.025, { f: 2600, f2: 2100, v: 0.025 * v });
  },
  // les pavés qui tombent
  fall(dt, d) {
    if (!live()) return;
    for (let i = 0; i < 10; i++) noise(at(dt + Math.random() * d), 0.018, { type: 'highpass', f: rnd(2500, 6500), v: rnd(0.03, 0.09) });
  },
  // la photocopieuse : un ronronnement, la lumière qui passe, le petit bip
  scan(dt, d) {
    if (!live()) return;
    const t = at(dt);
    tone(t, d, { type: 'sawtooth', f: 96, f2: 92, lp: 420, v: 0.07, a: 0.06 });
    noise(t, d, { f: 2400, f2: 1600, q: 2, v: 0.04, a: 0.1 });
    tone(t + d, 0.06, { type: 'square', f: 880, f2: 700, v: 0.02, lp: 2000 });
  },
  // une image qui s'agrandit
  open() { if (live()) noise(at(), 0.5, { f: 250, f2: 2600, q: 0.8, v: 0.13, a: 0.25 }); },
};

// ——————————————————————————————————————————————————————————————
// LA VIBRATION — au doigt, à chaque projet. Android : l'API prévue pour ça.
// iPhone (iOS 18 et plus) : basculer un interrupteur caché pendant le geste donne un petit « tic ».
// ——————————————————————————————————————————————————————————————
let hl = null;
export const haptic = {
  on: true,
  tap() {
    if (!this.on) return;
    if (navigator.vibrate) { try { navigator.vibrate(9); } catch (e) { /* refusé */ } return; }
    if (!hl) {
      hl = document.createElement('label');
      hl.setAttribute('aria-hidden', 'true');
      hl.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      const i = document.createElement('input');
      i.type = 'checkbox';
      i.setAttribute('switch', '');
      i.tabIndex = -1;
      hl.appendChild(i);
      document.body.appendChild(hl);
    }
    hl.click();
  },
};

// ——————————————————————————————————————————————————————————————
// LE TEXTE QUI S'IMPRIME — de gros pixels qui se divisent jusqu'à la typo nette, de gauche à droite.
// Chaque lettre est redessinée à sa vraie place (mesurée dans la page), puis la page reprend la main.
// ——————————————————————————————————————————————————————————————
const CELLS = [12, 6, 3], CUT = [0.24, 0.3, 0.36];
export function printText(el, color, dur = 0.62) {
  if (el._tp) el._tp();
  const nodes = [], tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) nodes.push(tw.currentNode);
  const er = el.getBoundingClientRect();
  if (!er.width || !nodes.length) return;
  const cs = getComputedStyle(el), pad = 8;
  // la marge autour du texte ne dépasse jamais du bord de l'écran (pas de défilement horizontal pendant l'impression)
  const vw = document.documentElement.clientWidth;
  const pl = Math.max(0, Math.min(pad, Math.floor(er.left))), pr = Math.max(0, Math.min(pad, Math.floor(vw - er.right)));
  const W = Math.ceil(er.width + pl + pr), Hh = Math.ceil(er.height + pad * 2);
  const full = mk(W * DPR, Hh * DPR), fg = full.getContext('2d');
  fg.scale(DPR, DPR);
  fg.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  fg.fillStyle = color;
  const asc = fg.measureText('Hg').fontBoundingBoxAscent;
  const rg = document.createRange();
  for (const n of nodes) for (let i = 0; i < n.length; i++) {
    const ch = n.data[i];
    if (!ch.trim()) continue;
    rg.setStart(n, i);
    rg.setEnd(n, i + 1);
    const r = rg.getBoundingClientRect();
    fg.fillText(ch, r.left - er.left + pl, r.top - er.top + pad + (asc || r.height * 0.8));
  }
  const lv = CELLS.map((c) => {
    const cw = Math.ceil(W / c), chh = Math.ceil(Hh / c), s = mk(cw, chh), sg = s.getContext('2d', { willReadFrequently: true });
    sg.imageSmoothingEnabled = true;
    sg.imageSmoothingQuality = 'high';
    sg.drawImage(full, 0, 0, full.width, full.height, 0, 0, W / c, Hh / c);
    const d = sg.getImageData(0, 0, cw, chh).data, a = new Float32Array(cw * chh);
    for (let k = 0; k < a.length; k++) a[k] = d[k * 4 + 3] / 255;
    return { c, cw, ch: chh, a };
  });
  const cv = mk(W * DPR, Hh * DPR), g = cv.getContext('2d');
  cv.style.cssText = `position:absolute;left:${-pl}px;top:${-pad}px;width:${W}px;height:${Hh}px;pointer-events:none`;
  if (cs.position === 'static') el.style.position = 'relative';
  el.appendChild(cv);
  const tr = el.style.transition;
  el.style.transition = 'none';
  el.style.color = 'transparent';
  let raf = 0;
  const t0 = performance.now();
  const end = () => {
    cancelAnimationFrame(raf);
    cv.remove();
    el.style.color = '';
    requestAnimationFrame(() => { el.style.transition = tr; });
    el._tp = null;
  };
  el._tp = end;
  const B = CELLS[0], nb = Math.ceil(W / B);
  const fr = (now) => {
    const t = (now - t0) / 1000 / dur;
    if (t >= 1) return end();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.fillStyle = color;
    for (let b = 0; b < nb; b++) {
      const x0 = b * B, lt = (t - (x0 / W) * 0.38) / 0.62;
      if (lt <= 0) continue;
      const st = Math.floor(lt * 4);
      if (st >= 3) { g.drawImage(full, x0 * DPR, 0, B * DPR, Hh * DPR, x0, 0, B, Hh); continue; }
      const L = lv[st], per = B / L.c;
      g.beginPath();
      for (let j = 0; j < L.ch; j++) for (let i = b * per; i < (b + 1) * per && i < L.cw; i++) if (L.a[j * L.cw + i] > CUT[st]) g.rect(i * L.c, j * L.c, L.c, L.c);
      g.fill();
    }
    raf = requestAnimationFrame(fr);
  };
  raf = requestAnimationFrame(fr);
}
// une phrase qui arrive mot à mot, chaque mot sous un pavé d'encre (le style est dans ld.css : .pr .w)
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const words = (txt) => txt.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${esc(w)}</span>`).join(' ');

// ——————————————————————————————————————————————————————————————
// LE PAPIER — chaque image du rail est imprimée sur une feuille, avec sa marge blanche.
// Quand le rail bouge, la feuille est redessinée en fines bandes verticales, chacune plus ou moins proche :
// elle ondule, dépasse un peu, puis se repose en vibrant. Au repos, c'est la page qui dessine la feuille.
// ——————————————————————————————————————————————————————————————
export const PAPER = '#ffffff';
export class Paper {
  constructor(src, host) {
    this.src = src;
    this.host = host;
    this.cv = mk();
    this.cv.className = 'ls-paper';
    this.cv.setAttribute('aria-hidden', 'true');
    host.appendChild(this.cv);
    this.g = this.cv.getContext('2d');
    Object.assign(this, { b: 0, vb: 0, tb: 0, ph: Math.random() * 6, w: 0, h: 0, pm: 0, mx: 0, my: 0, raf: 0, lt: 0, on: false });
    this.tick = this.tick.bind(this);
  }
  size(w, h, pm) {
    Object.assign(this, { w, h, pm, mx: Math.round(w * 0.16), my: Math.round(h * 0.2) });
    const W = w + this.mx * 2, H = h + this.my * 2;
    this.cv.width = Math.round(W * DPR);
    this.cv.height = Math.round(H * DPR);
    this.cv.style.cssText = `left:${-this.mx}px;top:${-this.my}px;width:${W}px;height:${H}px`;
    if (this.on) this.draw();
  }
  // v : la vitesse du rail, de -1 à 1
  push(v) { if (Math.abs(v) > Math.abs(this.tb)) this.tb = clamp(v, -1, 1); this.kick(); }
  kick() { if (!this.raf) { this.lt = 0; this.raf = requestAnimationFrame(this.tick); } }
  kill() { cancelAnimationFrame(this.raf); this.raf = 0; }
  bend(on) {
    if (on === this.on) return;
    this.on = on;
    this.host.classList.toggle('bend', on);
    if (!on) { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.cv.width, this.cv.height); }
  }
  tick(now) {
    this.raf = 0;
    const dt = this.lt ? Math.min(0.04, (now - this.lt) / 1000) : 0.016;
    this.lt = now;
    // un ressort amorti : la feuille suit l'élan, le dépasse, revient
    this.vb += ((this.tb - this.b) * 70 - this.vb * 6) * dt;
    this.b += this.vb * dt;
    this.tb *= Math.exp(-dt * 5);
    this.ph += dt * 5;
    if (Math.abs(this.b) + Math.abs(this.vb) * 0.1 + Math.abs(this.tb) < 0.004) {
      this.b = this.vb = this.tb = 0;
      this.bend(false);
      return;
    }
    this.bend(true);
    this.draw();
    this.raf = requestAnimationFrame(this.tick);
  }
  draw() {
    const g = this.g, { w, h, pm, mx, my, b } = this, S = this.src, iw = w - 2 * pm, ih = h - 2 * pm, sx = S.width / Math.max(1, iw);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!w) return;
    const N = 40, D = w * 1.8 + 300, cx = mx + w / 2, cy = my + h / 2;
    // la forme de la feuille : un bord se soulève, l'autre suit, avec une petite onde qui court
    const z = (u) => b * w * (0.15 * u * u + 0.1 * u + 0.06 * Math.sin(u * 3 + this.ph));
    const X = [], Hh = [];
    for (let i = 0; i <= N; i++) {
      const s = D / (D - z((i / N) * 2 - 1));
      X.push(cx + (i / N - 0.5) * w * s);
      Hh.push(h * s);
    }
    // la feuille et son ombre
    g.save();
    g.shadowColor = 'rgba(0,0,0,.2)';
    g.shadowBlur = 26;
    g.shadowOffsetY = 12;
    g.beginPath();
    for (let i = 0; i <= N; i++) g.lineTo(X[i], cy - Hh[i] / 2);
    for (let i = N; i >= 0; i--) g.lineTo(X[i], cy + Hh[i] / 2);
    g.closePath();
    g.fillStyle = PAPER;
    g.fill();
    g.restore();
    // l'image, bande par bande ; un pli tourné vers la lumière s'éclaire, l'autre s'assombrit
    for (let i = 0; i < N; i++) {
      const x0 = X[i], x1 = X[i + 1], hm = (Hh[i] + Hh[i + 1]) / 2, sm = hm / h, top = cy - hm / 2;
      const a0 = (i / N) * w, a1 = ((i + 1) / N) * w, i0 = clamp(a0 - pm, 0, iw), i1 = clamp(a1 - pm, 0, iw);
      if (i1 > i0) {
        const d0 = x0 + ((i0 + pm - a0) / (a1 - a0)) * (x1 - x0), d1 = x0 + ((i1 + pm - a0) / (a1 - a0)) * (x1 - x0);
        g.drawImage(S, i0 * sx, 0, (i1 - i0) * sx, S.height, d0, top + pm * sm, d1 - d0 + 0.5, ih * sm);
      }
      const sl = ((Hh[i + 1] - Hh[i]) / h) * 22;
      g.fillStyle = sl > 0 ? `rgba(255,255,255,${Math.min(0.22, sl)})` : `rgba(0,0,0,${Math.min(0.24, -sl * 1.2)})`;
      g.fillRect(x0, top, x1 - x0 + 0.5, hm);
    }
  }
}
