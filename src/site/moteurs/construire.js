// « Chimère & Coulée » : le moteur de construction, commun aux deux familles (typos.js s'en sert).
// Une même grammaire pour toutes les lettres : les lignes de la fonte, le squelette (le même pour les deux familles),
// l'outil qui l'habille (plume, trait carré, bloc, goutte d'encre), la lettre au propre (le contour du .otf, puis pleine)
// et, pour Chimère, le brut. Le curseur devient l'outil, dessiné au trait, en différence : il se lit sur le papier comme sur l'encre.
// Les fichiers SVG viennent des constructions de Rémi (groupes data-g : guides, axe ou squelette, tremble, cercles, lettre).
const NS = 'http://www.w3.org/2000/svg';

const el = (tag, attrs = {}, parent = null) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
const ptsOf = (s) => s.trim().split(/\s+/).map((p) => p.split(',').map(Number));
const lenOf = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
// un point le long d'une suite de points, à la distance d
const along = (P, d) => {
  for (let i = 1; i < P.length; i++) {
    const s = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (d <= s || i === P.length - 1) { const t = s ? Math.min(1, d / s) : 0; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; }
    d -= s;
  }
  return P[P.length - 1];
};
// le début d'une suite de points, jusqu'à la distance d (au moins un point : un bout carré seul est un carré)
const upTo = (P, d) => {
  const out = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const s = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (d < s) { const t = s ? d / s : 0; out.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]); break; }
    out.push(P[i]); d -= s;
  }
  if (out.length === 1) out.push(P[0]);
  return out.map((v) => `${v[0].toFixed(1)},${v[1].toFixed(1)}`).join(' ');
};
// la plume : un rectangle w × t tenu à a degrés (y vers le bas : l'angle monte vers la droite)
const nibPts = (x, y, w, t, a) => {
  const th = (a * Math.PI) / 180, ux = Math.cos(th), uy = -Math.sin(th), vx = -uy, vy = ux, A = w / 2, B = t / 2;
  return [[x + ux * A + vx * B, y + uy * A + vy * B], [x - ux * A + vx * B, y - uy * A + vy * B], [x - ux * A - vx * B, y - uy * A - vy * B], [x + ux * A - vx * B, y + uy * A - vy * B]];
};
const poly = (c) => `M${c.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`;

// svg : le fichier de la lettre, déjà dans la page ; S : sa règle (k : plume, trait, bloc ou encre) ;
// step(k) : l'étape en cours. Rend la timeline (en pause), resize() et marks() : le début de chaque étape, puis la fin.
export function construire(svg, S, gsap, { brutD = null, step = () => {} } = {}) {
  svg.querySelectorAll('style').forEach((s) => s.remove());
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const vb = svg.viewBox.baseVal;
  const q = (k) => svg.querySelector(`[data-g="${k}"]`);
  const lines = (k) => (q(k) ? [...q(k).querySelectorAll('polyline')].map((p) => ptsOf(p.getAttribute('points'))) : []);
  // S.trace : le squelette aux angles exacts (Marche), là où le fichier l'a échantillonné en arrondissant les coins
  const skel = S.trace ? [S.trace] : S.k === 'encre' ? lines('squelette') : lines('axe');
  const trem = S.k === 'encre' ? lines('tremble') : [];
  const circ = S.k === 'encre' ? [...q('cercles').querySelectorAll('circle')].map((c) => ['cx', 'cy', 'r'].map((a) => +c.getAttribute(a))) : [];
  const letterD = q('lettre').getAttribute('d');
  // les lignes de la fonte (unités : base 0, x 500, ascendante 750, descendante 250) ; Coulée n'en a pas dans son fichier
  const gl = q('guides') ? [...q('guides').querySelectorAll('line')].map((l) => ({ y: +l.getAttribute('y1'), k: l.dataset.ligne }))
    : [[0, 'base'], [-500, 'x'], [-750, 'ascendante'], [250, 'descendante']].map(([y, k]) => ({ y, k }));
  svg.replaceChildren();
  // le cadre : les lignes de la fonte (de l'ascendante à la descendante) et la lettre, avec une marge
  {
    const tmp = el('path', { d: letterD }, svg), bb = tmp.getBBox(); tmp.remove();
    const xs = [bb.x, bb.x + bb.width, ...skel.flat().map((v) => v[0])], ys = [bb.y, bb.y + bb.height, -750, 250];
    const P = 70, x0 = Math.min(...xs) - P, x1 = Math.max(...xs) + P, y0 = Math.min(...ys) - P, y1 = Math.max(...ys) + P;
    svg.setAttribute('viewBox', `${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)}`);
  }
  const n = Math.random().toString(36).slice(2, 7);
  const defs = el('defs', {}, svg);
  el('rect', { x: vb.x, y: vb.y, width: vb.width, height: vb.height, class: 'cs-pp' }, svg);

  // 1. les lignes de la fonte
  const G = el('g', { class: 'cs-gd' }, svg);
  const guides = gl.map((g) => el('line', { x1: vb.x, x2: vb.x + vb.width, y1: g.y, y2: g.y }, G));
  // leur nom et leur hauteur, en petit, à gauche (la taille suit l'écran : voir fit()) ; posés au-dessus de tout,
  // en différence : gris sur le papier comme sur l'encre, quand la lettre passe dessus
  const NOM = { base: 'base 0', x: 'x 500', ascendante: 'ascendante 750', descendante: 'descendante −250' };
  const TG = el('g', { class: 'cs-gtg' });
  const tags = gl.map((g) => { const t = el('text', { class: 'cs-gt', opacity: 0 }, TG); t.textContent = NOM[g.k] || ''; return t; });

  // 2. la matière : ce que l'outil dépose (net), et le brut derrière la ligne de balayage
  const cR = el('rect', { x: vb.x, y: vb.y, width: vb.width, height: vb.height }, el('clipPath', { id: `csR${n}` }, defs));
  const cL = el('rect', { x: vb.x, y: vb.y, width: 0, height: vb.height }, el('clipPath', { id: `csL${n}` }, defs));
  const net = el('g', { 'clip-path': `url(#csR${n})` }, svg);
  const matter = el('g', { class: 'cs-ink' }, net);
  const lettre = el('path', { d: letterD, class: 'cs-l', opacity: 0 }, net);
  const brut = brutD ? el('path', { d: brutD, class: 'cs-l', 'clip-path': `url(#csL${n})` }, svg) : null;
  const contour = el('path', { d: letterD, class: 'cs-ct' }, svg);
  const skG = el('g', { class: 'cs-sk' }, svg);
  const scan = el('line', { class: 'cs-scan', x1: vb.x, x2: vb.x, y1: vb.y, y2: vb.y + vb.height, opacity: 0 }, svg);

  // le curseur : un point (le crayon) qui devient l'outil
  svg.appendChild(TG);
  const cur = el('g', { class: 'cs-cur', opacity: 0 }, svg);
  const dotG = el('g', {}, cur);
  const ring = el('circle', { r: 7 }, dotG);
  el('circle', { r: 1.6, class: 'cs-pt' }, dotG);
  const tool = el('g', { class: 'cs-tool', opacity: 0 }, cur);
  const ang = el('g', { class: 'cs-ang', opacity: 0 }, cur);
  const pos = { x: vb.x + vb.width * 0.9, y: vb.y + vb.height * 0.85, a: 0, k: 1 };
  const px = () => { const r = svg.getBoundingClientRect(); return Math.min(r.width / vb.width, r.height / vb.height) || 1; };
  let K = 1 / px();
  const fit = () => tags.forEach((t, i) => {
    t.setAttribute('x', (vb.x + 12 * K).toFixed(1)); t.setAttribute('y', (gl[i].y - 7 * K).toFixed(1));
    t.setAttribute('font-size', (9.5 * K).toFixed(2));
  });
  fit();
  const place = () => {
    cur.setAttribute('transform', `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)})`);
    dotG.setAttribute('transform', `scale(${(K * pos.k).toFixed(3)})`);
    tool.setAttribute('transform', `rotate(${(-pos.a).toFixed(2)})`);
  };
  place();

  const T = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
  // une étape commence : on note quand (les barres de progression), et on l'annonce
  const marks = [];
  const say = (k, at) => { marks[k] = at ? T.labels[at] : T.duration(); T.call(() => step(k), null, at || '>'); };
  // un déplacement plume levée : sa durée suit la distance depuis la position prévue
  let at = { x: pos.x, y: pos.y };
  const moveTo = (x, y, d) => { const dd = d ?? 0.3 + Math.hypot(x - at.x, y - at.y) / 2400; T.to(pos, { x, y, duration: dd, ease: 'power3.inOut', onUpdate: place }); at = { x, y }; };

  // les lignes se tirent de gauche à droite
  guides.forEach((l) => { const L = vb.width; l.style.strokeDasharray = `${L} ${L}`; l.style.strokeDashoffset = L; });
  T.set(svg, { opacity: 1 });
  T.to(guides, { strokeDashoffset: 0, duration: 0.7, ease: 'expo.out', stagger: 0.06 });
  T.to(tags, { opacity: 1, duration: 0.4, ease: 'power1.out', stagger: 0.06 }, '<+.25');
  T.to(cur, { opacity: 1, duration: 0.3 }, '<+.2');
  T.fromTo(pos, { k: 0 }, { k: 1, duration: 0.5, ease: 'back.out(2)', onUpdate: place }, '<');

  // ——— 01. le squelette (Chimère et Coulée), ou le bloc ———
  const skLines = skel.map((P) => {
    const L = lenOf(P), p = el('polyline', { points: P.map((v) => v.join(',')).join(' ') }, skG);
    p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = L;
    return { P, L, p };
  });
  const drawLine = (o, dur) => {
    const s = { p: 0 };
    moveTo(o.P[0][0], o.P[0][1]);
    T.to(s, { p: 1, duration: dur ?? 0.35 + o.L / 2100, ease: 'sine.inOut', onUpdate() {
      const v = along(o.P, s.p * o.L); pos.x = v[0]; pos.y = v[1]; place();
      o.p.style.strokeDashoffset = o.L * (1 - s.p);
    } });
    at = { x: o.P[o.P.length - 1][0], y: o.P[o.P.length - 1][1] };
  };

  if (S.k === 'bloc') {
    // le bloc : tiré comme un rectangle de sélection, puis rempli
    say(0);
    const [bx, by, bw, bh] = S.bloc;
    const m = el('mask', { id: `csM${n}`, maskUnits: 'userSpaceOnUse', x: vb.x, y: vb.y, width: vb.width, height: vb.height }, defs);
    const r = { v: 0 };
    const blocD = () => { const R = r.v; return `M${bx + R} ${by}H${bx + bw}V${by + bh}H${bx + R}${R ? `A${R} ${R} 0 0 1 ${bx} ${by + bh - R}` : ''}V${by + R}${R ? `A${R} ${R} 0 0 1 ${bx + R} ${by}` : ''}Z`; };
    const mb = el('path', { d: blocD(), fill: '#fff' }, m);
    const frame = el('rect', { class: 'cs-mq', x: bx, y: by, width: 0, height: 0 }, svg);
    const fill = el('rect', { x: bx, y: by, width: bw, height: bh, mask: `url(#csM${n})`, opacity: 0 }, matter);
    const box = { w: 0, h: 0 };
    moveTo(bx, by);
    T.to(box, { w: bw, h: bh, duration: 0.85, ease: 'power3.inOut', onUpdate() {
      frame.setAttribute('width', box.w); frame.setAttribute('height', box.h);
      pos.x = bx + box.w; pos.y = by + box.h; place();
    } });
    at = { x: bx + bw, y: by + bh };
    T.to(fill, { opacity: 1, duration: 0.35, ease: 'power2.out' });
    T.to(frame, { opacity: 0, duration: 0.3 }, '<');
    // ——— 02. le blanc : deux fentes de 48, tirées comme un trait ; deux coins de 165 ———
    say(1);
    T.to(pos, { k: 0, duration: 0.25, onUpdate: place });
    el('rect', { x: -S.sw / 2, y: -S.sw / 2, width: S.sw, height: S.sw, rx: S.sw / 2 }, tool);
    T.to(tool, { opacity: 1, duration: 0.25 }, '<');
    S.fentes.forEach(([x1, y1, x2, y2, cap]) => {
      const L = Math.hypot(x2 - x1, y2 - y1), f = el('line', { x1, y1, x2, y2, stroke: '#000', 'stroke-width': S.sw, 'stroke-linecap': cap }, m);
      f.style.strokeDasharray = `${L} ${L}`; f.style.strokeDashoffset = L;
      moveTo(x1, y1);
      const s = { p: 0 };
      T.to(s, { p: 1, duration: 0.45 + L / 900, ease: 'sine.inOut', onUpdate() {
        pos.x = x1 + (x2 - x1) * s.p; pos.y = y1 + (y2 - y1) * s.p; place();
        f.style.strokeDashoffset = L * (1 - s.p);
      } });
      at = { x: x2, y: y2 };
    });
    // les coins : le rayon passe de 0 à 165, l'outil suit le milieu de l'arc
    const R = S.r, mid = (rr) => [bx + rr - rr * Math.SQRT1_2, by + rr - rr * Math.SQRT1_2];
    moveTo(bx, by);
    T.to(tool, { opacity: 0, duration: 0.2 }, '<');
    T.to(pos, { k: 1, duration: 0.25, onUpdate: place }, '<');
    T.to(r, { v: R, duration: 0.9, ease: 'power3.inOut', onUpdate() {
      mb.setAttribute('d', blocD());
      const v = mid(r.v); pos.x = v[0]; pos.y = v[1]; place();
    } });
    at = { x: mid(R)[0], y: mid(R)[1] };
  } else {
    say(0);
    skLines.forEach((o) => drawLine(o));
  }

  if (S.k === 'plume' || S.k === 'trait') {
    // ——— 02. l'outil : la plume (ou le trait carré) se pose à son angle, puis repasse le squelette ———
    say(1);
    el('path', { d: poly(nibPts(0, 0, S.w, S.t, 0)) }, tool);
    if (S.a) {
      el('line', { x1: 0, y1: 0, x2: S.w * 0.75, y2: 0 }, ang);
      const R = S.w * 0.42, th = (S.a * Math.PI) / 180;
      el('path', { d: `M${R} 0A${R} ${R} 0 0 0 ${(R * Math.cos(th)).toFixed(1)} ${(-R * Math.sin(th)).toFixed(1)}` }, ang);
      const tx = el('text', { x: R + 14, y: -14, class: 'cs-tx' }, ang);
      tx.textContent = `${S.a}°`;
    }
    const first = skLines[0].P[0];
    moveTo(first[0], first[1]);
    T.to(pos, { k: 0, duration: 0.3, onUpdate: place }, '<');
    T.fromTo(tool, { opacity: 0 }, { opacity: 1, duration: 0.3 });
    if (S.a) {
      T.to(ang, { opacity: 1, duration: 0.25 }, '<');
      T.to(pos, { a: S.a, duration: 0.7, ease: 'power3.inOut', onUpdate: place }, '<');
      T.to(ang, { opacity: 0, duration: 0.25 }, '>+.1');
    }
    // Marche : la tranche du milieu (S.glisse) glissera. Le trait se dessine d'un seul tenant (whole) ; pour le glissement,
    // il passe à deux moitiés (split : hors tranche, et la tranche, qui bouge), puis à la lettre exacte (fin) :
    // deux découpes lissées laissent un liseré clair entre elles, il ne se voit que le temps du glissement, sous la bande.
    let bm = null, ink = [matter], whole = null, split = null, fin = null;
    if (S.glisse) {
      const [y0, y1] = S.glisse;
      const inside = el('clipPath', { id: `csB${n}` }, defs), out = el('clipPath', { id: `csO${n}` }, defs);
      el('rect', { x: vb.x, y: y0, width: vb.width, height: y1 - y0 }, inside);
      el('rect', { x: vb.x, y: vb.y, width: vb.width, height: y0 - vb.y }, out);
      el('rect', { x: vb.x, y: y1, width: vb.width, height: vb.y + vb.height - y1 }, out);
      whole = el('g', {}, matter);
      split = el('g', { opacity: 0 }, matter);
      bm = el('g', {}, el('g', { 'clip-path': `url(#csB${n})` }, split));
      fin = el('path', { d: letterD, opacity: 0 }, matter);
      ink = [whole, el('g', { 'clip-path': `url(#csO${n})` }, split), bm];
    }
    if (S.k === 'trait') {
      // le trait carré : un trait de S.w, angles vifs, bouts carrés, pousse le long du squelette. Le carré de l'outil
      // est son bout : il ralentit dans chaque angle, pivote sur place (dans le sens du tracé), puis repart.
      const dir = (A, B) => (Math.atan2(A[1] - B[1], B[0] - A[0]) * 180) / Math.PI;
      skLines.forEach((o, k) => {
        const es = ink.map((g) => el('polyline', { class: 'cs-tc', 'stroke-width': S.w }, g));
        if (k) moveTo(o.P[0][0], o.P[0][1]);
        const s = { d: 0 }, draw = () => {
          const v = along(o.P, s.d); pos.x = v[0]; pos.y = v[1]; place();
          const pts = upTo(o.P, s.d);
          es.forEach((e) => e.setAttribute('points', pts));
        };
        let D = 0, a = pos.a;
        for (let i = 1; i < o.P.length; i++) {
          const L = Math.hypot(o.P[i][0] - o.P[i - 1][0], o.P[i][1] - o.P[i - 1][1]);
          if (L < 0.5) continue;
          D += L;
          T.to(s, { d: D, duration: 0.1 + L / 1250, ease: 'sine.inOut', onUpdate: draw });
          if (i < o.P.length - 1) {
            const turn = ((dir(o.P[i], o.P[i + 1]) - dir(o.P[i - 1], o.P[i]) + 540) % 360) - 180;
            a += turn;
            T.to(pos, { a, duration: 0.07 + Math.abs(turn) / 1100, ease: 'power2.inOut', onUpdate: place });
          }
        }
        at = { x: o.P[o.P.length - 1][0], y: o.P[o.P.length - 1][1] };
      });
    }
    // la plume : l'encre suit son chemin, empreinte après empreinte (toutes les 3 unités)
    const STEP = 3, CH = 8;
    if (S.k === 'plume') skLines.forEach((o, k) => {
      const N = Math.max(2, Math.ceil(o.L / STEP) + 1), st = [];
      for (let i = 0; i < N; i++) { const v = along(o.P, (o.L * i) / (N - 1)); st.push(poly(nibPts(v[0], v[1], S.w, S.t, S.a))); }
      const chunks = [];
      for (let i = 0; i < N; i += CH) chunks.push({ i, e: el('path', { d: '' }, matter), full: st.slice(i, i + CH).join(''), shown: -1 });
      const show = (m) => chunks.forEach((c) => {
        const v = Math.max(0, Math.min(CH, m - c.i));
        if (v === c.shown) return;
        c.shown = v;
        c.e.setAttribute('d', v === CH ? c.full : st.slice(c.i, c.i + v).join(''));
      });
      if (k) moveTo(o.P[0][0], o.P[0][1]);
      const s = { p: 0 };
      T.to(s, { p: 1, duration: 0.45 + o.L / 1500, ease: 'sine.inOut', onUpdate() {
        const v = along(o.P, s.p * o.L); pos.x = v[0]; pos.y = v[1]; place();
        show(Math.round(s.p * (N - 1)) + 1);
      } });
      at = { x: o.P[o.P.length - 1][0], y: o.P[o.P.length - 1][1] };
    });
    if (S.glisse) {
      // Marche : la tranche du milieu glisse de 46 vers la gauche ; le curseur la tire
      const [y0, y1, dx] = S.glisse;
      const band = el('rect', { class: 'cs-band', x: vb.x, y: y0, width: vb.width, height: y1 - y0, opacity: 0 }, svg);
      svg.insertBefore(band, net);
      T.to(tool, { opacity: 0, duration: 0.25 });
      T.to(pos, { k: 1, duration: 0.25, onUpdate: place }, '<');
      T.to(band, { opacity: 1, duration: 0.3 }, '<');
      T.set(whole, { opacity: 0 }, '<');
      T.set(split, { opacity: 1 }, '<');
      const gx = S.glisse[3], gy = (y0 + y1) / 2;
      moveTo(gx, gy);
      const s = { x: 0 };
      T.to(s, { x: dx, duration: 0.8, ease: 'power3.inOut', onUpdate() { bm.setAttribute('transform', `translate(${s.x.toFixed(1)} 0)`); pos.x = gx + s.x; place(); } });
      T.set(split, { opacity: 0 });
      T.set(fin, { opacity: 1 }, '<');
      T.to(band, { opacity: 0, duration: 0.4 }, '>+.1');
      at = { x: gx + dx, y: gy };
    } else {
      T.to(tool, { opacity: 0, duration: 0.3 });
      T.to(pos, { k: 1, duration: 0.3, onUpdate: place }, '<');
    }
  }

  let lastStep = 2;
  if (S.k === 'encre') {
    // ——— 01 (suite). le squelette tremble : chaque point glisse vers sa place tremblée ———
    const mor = { t: 0 };
    T.to(mor, { t: 1, duration: 0.9, ease: 'sine.inOut', onUpdate() {
      skLines.forEach((o, k) => {
        const Q = trem[k];
        o.p.setAttribute('points', o.P.map((v, i) => `${(v[0] + (Q[i][0] - v[0]) * mor.t).toFixed(1)},${(v[1] + (Q[i][1] - v[1]) * mor.t).toFixed(1)}`).join(' '));
      });
    } }, '>+.15');
    T.call(() => skLines.forEach((o) => { o.p.style.strokeDasharray = 'none'; }), null, '<');
    // ——— 02. l'encre : une goutte par point, sa taille suit le trait ———
    say(1);
    const f = el('filter', { id: `csF${n}`, x: vb.x, y: vb.y, width: vb.width, height: vb.height, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, defs);
    const blur = el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: 0 }, f);
    el('feFuncA', { type: 'discrete', tableValues: '0 1' }, el('feComponentTransfer', {}, f));
    matter.setAttribute('filter', `url(#csF${n})`);
    const discs = circ.map(([x, y]) => el('circle', { cx: x, cy: y, r: 0 }, matter));
    // où tombe chaque goutte le long du tremblé
    const segs = trem.map((P) => ({ P, L: lenOf(P) }));
    const near = circ.map(([x, y]) => {
      let best = [1e12, 0, 0];
      segs.forEach((s, k) => { for (let d = 0; d <= s.L; d += 4) { const v = along(s.P, d), e = (v[0] - x) ** 2 + (v[1] - y) ** 2; if (e < best[0]) best = [e, k, d]; } });
      return best;
    });
    const ring2 = el('circle', { r: 50, class: 'cs-drop' }, tool);
    tool.setAttribute('opacity', 0);
    T.to(pos, { k: 0, duration: 0.25, onUpdate: place });
    T.to(tool, { opacity: 1, duration: 0.25 }, '<');
    segs.forEach((s, k) => {
      if (k) moveTo(s.P[0][0], s.P[0][1]); else moveTo(s.P[0][0], s.P[0][1]);
      const t0 = T.duration(), dur = 0.4 + s.L / 1300, sp = { p: 0 };
      const mine = circ.map((c, i) => ({ c, i, d: near[i][2] })).filter((o, i) => near[i][1] === k);
      T.to(sp, { p: 1, duration: dur, ease: 'sine.inOut', onUpdate() {
        const d = sp.p * s.L, v = along(s.P, d); pos.x = v[0]; pos.y = v[1]; place();
        // la goutte prend la taille du cercle le plus proche
        let rr = 40, bd = 1e9; mine.forEach((o) => { const e = Math.abs(o.d - d); if (e < bd) { bd = e; rr = o.c[2]; } });
        ring2.setAttribute('r', rr.toFixed(1));
      } }, t0);
      mine.forEach((o) => T.to(discs[o.i], { attr: { r: o.c[2] }, duration: 0.45, ease: 'power3.out' }, t0 + dur * invSine(o.d / s.L)));
      at = { x: s.P[s.P.length - 1][0], y: s.P[s.P.length - 1][1] };
    });
    T.to(tool, { opacity: 0, duration: 0.25 });
    T.to(pos, { k: 1, duration: 0.25, onUpdate: place }, '<');
    T.to(skG, { opacity: 0, duration: 0.4 }, '<');
    // ——— 03. le fondu : flou, puis seuil — les gouttes se fondent en un trait ———
    say(2);
    T.to(blur, { attr: { stdDeviation: S.flou }, duration: 0.9, ease: 'power2.inOut' }, '>+.05');
    lastStep = 3;
  }

  // ——— la lettre au propre : son contour (le fichier .otf), puis plein ———
  say(lastStep);
  const CL = Math.ceil(contour.getTotalLength()) + 10;
  contour.style.strokeDasharray = `${CL} ${CL}`; contour.style.strokeDashoffset = CL;
  T.to(pos, { x: vb.x + vb.width * 0.92, y: vb.y + vb.height * 0.9, duration: 0.6, ease: 'power3.in', onUpdate: place });
  T.to(cur, { opacity: 0, duration: 0.3 }, '>-.25');
  T.to(matter, { opacity: 0.16, duration: 0.5 }, '<');
  T.to(skG, { opacity: S.k === 'encre' ? 0 : 0.35, duration: 0.5 }, '<');
  T.to(contour.style, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut' }, '<');
  T.to(lettre, { opacity: 1, duration: 0.45, ease: 'power2.out' }, '>-.15');
  T.to([contour, matter, skG], { opacity: 0, duration: 0.4 }, '<+.15');
  T.addLabel('net', '>+.25');
  if (brut) {
    // ——— le brut : la ligne passe, la lettre derrière elle est brute ———
    say(lastStep + 1, 'net');
    const x0 = vb.x + vb.width * 0.05, x1 = vb.x + vb.width * 0.95, sw = { x: x0 };
    T.set(scan, { opacity: 1 }, 'net');
    T.fromTo(sw, { x: x0 }, { x: x1, duration: 1.1, ease: 'power2.inOut', onUpdate() {
      scan.setAttribute('x1', sw.x); scan.setAttribute('x2', sw.x);
      cR.setAttribute('x', sw.x); cR.setAttribute('width', Math.max(0, vb.x + vb.width - sw.x));
      cL.setAttribute('width', Math.max(0, sw.x - vb.x));
    } }, 'net');
    T.to(scan, { opacity: 0, duration: 0.2 });
  }
  T.addLabel('fin');
  T.to(svg, { opacity: 0, duration: 0.4, ease: 'power2.in' }, '>+1.3');
  const resize = () => { K = 1 / px(); place(); fit(); };
  return { T, resize, marks: () => [...marks, T.labels.fin] };
}
// la réciproque de sine.inOut : à quel moment la plume passe-t-elle à la fraction u du chemin
function invSine(u) { return Math.acos(1 - 2 * Math.min(1, Math.max(0, u))) / Math.PI; }
