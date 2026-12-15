// « Chimère & Coulée » : le moteur de construction des lettres, commun aux deux familles (typos.js s'en sert, recettes.js
// dit quoi faire pour chaque lettre). Une scène par bloc : les lignes de la fonte restent d'une lettre à l'autre.
// Le curseur est la main : tout ce qui apparaît, c'est lui qui le pose, au point près. Jamais de pointillés qui filent
// devant lui : chaque trait est recalculé à chaque image, jusqu'à l'endroit où se trouve la main (geste.js règle ses vitesses).
// Le squelette, les cotes et le curseur sont en différence : noirs sur le papier, blancs sur l'encre.
import { graine, hasard, cumul, sur, debut, cap, txt, chemin, profil, trajet } from './geste.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent = null) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
const f1 = (v) => (Math.round(v * 10) / 10).toString();
const RAD = Math.PI / 180;
// la plume : un rectangle w × t tenu à a degrés (y vers le bas : l'angle monte vers la droite)
const nibPts = (x, y, w, t, a) => {
  const th = a * RAD, ux = Math.cos(th), uy = -Math.sin(th), vx = -uy, vy = ux, A = w / 2, B = t / 2;
  return [[x + ux * A + vx * B, y + uy * A + vy * B], [x - ux * A + vx * B, y - uy * A + vy * B], [x - ux * A - vx * B, y - uy * A - vy * B], [x + ux * A - vx * B, y + uy * A - vy * B]];
};
const poly = (c) => `M${c.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`;
// un point du cercle (degrés, sens trigonométrique à l'écran)
const PC = (c, r, a) => [c[0] + r * Math.cos(a * RAD), c[1] - r * Math.sin(a * RAD)];
// un secteur de disque, ou d'anneau (trou h), depuis l'angle a0, balayé de da degrés
const secteur = (c, r, h, a0, da) => {
  if (Math.abs(da) < 0.05) return '';
  const C = (rr, a) => PC(c, rr, a).map((v) => v.toFixed(1)).join(' ');
  if (Math.abs(da) >= 359.95) {
    const o = `M${C(r, a0)}A${r} ${r} 0 1 0 ${C(r, a0 + 180)}A${r} ${r} 0 1 0 ${C(r, a0)}Z`;
    return h ? `${o}M${C(h, a0)}A${h} ${h} 0 1 1 ${C(h, a0 + 180)}A${h} ${h} 0 1 1 ${C(h, a0)}Z` : o;
  }
  const a1 = a0 + da, lg = Math.abs(da) > 180 ? 1 : 0, sw = da > 0 ? 0 : 1;
  const o = `M${C(r, a0)}A${r} ${r} 0 ${lg} ${sw} ${C(r, a1)}`;
  return h ? `${o}L${C(h, a1)}A${h} ${h} 0 ${lg} ${1 - sw} ${C(h, a0)}Z` : `${o}L${c[0]} ${c[1]}Z`;
};
// les points d'ancrage d'un contour, pas trop serrés (l'œil doit pouvoir les suivre)
const ancres = (c, S, ecart) => {
  const out = [];
  let last = -1e9;
  c.anc.forEach((i) => { if (S[i] - last >= ecart) { out.push({ d: S[i], p: c.pts[i] }); last = S[i]; } });
  return out;
};

export function scene(box, gsap) {
  const svg = el('svg', { viewBox: '-500 -625 1000 1250', preserveAspectRatio: 'xMidYMid meet', class: 'cs-sv' });
  box.replaceChildren(svg);
  const defs = el('defs', {}, svg);
  el('rect', { x: -500, y: -625, width: 1000, height: 1250, class: 'cs-pp' }, svg);
  const W = el('g', {}, svg); // la lettre, en unités de la fonte
  const VEIL = el('rect', { x: -500, y: -625, width: 1000, height: 1250, class: 'cs-pp', opacity: 0 }, svg);
  const GD = el('g', { class: 'cs-gd' }, svg); // les lignes de la fonte
  const TG = el('g', { class: 'cs-gtg' }, svg); // leurs noms
  const AN = el('g', { class: 'cs-an' }, svg); // les cotes, les notes, le réglage du flou
  const CUR = el('g', { class: 'cs-cur', opacity: 0 }, svg);
  const toolG = el('g', {}, CUR);
  const brushL = el('line', { class: 'cs-br', opacity: 0 }, CUR);
  const dotG = el('g', {}, CUR);
  const ringE = el('circle', { r: 7 }, dotG);
  el('circle', { r: 1.6, class: 'cs-pt' }, dotG);

  // la main, en unités de la scène ; k : la pression (1 levée, 0,45 posée) ; a : l'angle de l'outil ; s : l'échelle de la lettre
  const H = { X: 400, Y: 520, k: 1, a: 0, s: 1 };
  let K = 1, kLetter = [];
  const kStage = [];
  const px = () => { const r = svg.getBoundingClientRect(); return Math.min(r.width / 1000, r.height / 1250) || 1; };
  const place = () => {
    CUR.setAttribute('transform', `translate(${H.X.toFixed(1)} ${H.Y.toFixed(1)})`);
    dotG.setAttribute('transform', `scale(${(K * H.k).toFixed(3)})`);
    toolG.setAttribute('transform', `scale(${H.s.toFixed(4)}) rotate(${(-H.a).toFixed(2)})`);
    toolG.setAttribute('opacity', Math.min(1, 0.5 + (1 - H.k) * 0.95).toFixed(2));
  };
  const resize = () => { K = 1 / px(); kStage.forEach((f) => f()); kLetter.forEach((f) => f()); place(); };
  K = 1 / px();

  // ——— les lignes de la fonte : elles restent d'une lettre à l'autre, et glissent quand la hauteur d'x change ———
  const guides = new Map();
  const mkGuide = (k) => {
    const line = el('line', { x1: -500, x2: -500, y1: 0, y2: 0 }, GD);
    const tag = el('text', { class: 'cs-gt', opacity: 0 }, TG);
    const g = { k, line, tag, Y: 0, upd() {
      line.setAttribute('y1', f1(g.Y)); line.setAttribute('y2', f1(g.Y));
      tag.setAttribute('x', f1(-500 + 14 * K)); tag.setAttribute('y', f1(g.Y - 7 * K)); tag.setAttribute('font-size', (9.5 * K).toFixed(2));
    } };
    kStage.push(() => g.upd());
    return g;
  };

  let T = null;
  // R : la recette de la lettre (recettes.js) ; D : ses données (cons/<id>.json)
  function play(R, D, { onStep = () => {} } = {}) {
    if (T) T.kill();
    W.replaceChildren(); AN.replaceChildren(); toolG.replaceChildren(); defs.replaceChildren();
    VEIL.setAttribute('opacity', 0); VEIL.style.opacity = ''; brushL.setAttribute('opacity', 0); ringE.setAttribute('opacity', 1); ringE.style.opacity = '';
    kLetter = [];
    const id = Math.random().toString(36).slice(2, 7);

    // la lettre dans la scène : Chimère sur ses lignes fixes (base à 250), Coulée centrée, à sa taille
    const [bx0, by0, bx1, by1] = D.bbox;
    let s, ox, oy;
    if (R.fam === 'chimere') { s = 1; ox = -(bx0 + bx1) / 2; oy = 250; } else {
      s = Math.min(1, 740 / (bx1 - bx0), 860 / (by1 - by0));
      ox = (-s * (bx0 + bx1)) / 2; oy = (-s * (by0 + by1)) / 2 + 10;
    }
    H.s = s;
    W.setAttribute('transform', `translate(${f1(ox)} ${f1(oy)}) scale(${s.toFixed(4)})`);
    const M = (p) => [ox + s * p[0], oy + s * p[1]];
    const Minv = (q) => [(q[0] - ox) / s, (q[1] - oy) / s];

    // les calques de la lettre
    const GH = el('g', { class: 'cs-gh' }, W); // les fantômes de construction (anneaux entiers, l'affiche sous le calque)
    const cR = el('rect', { x: -3000, y: -3000, width: 6000, height: 6000 }, el('clipPath', { id: `csR${id}` }, defs));
    const cL = el('rect', { x: -3000, y: -3000, width: 0, height: 6000 }, el('clipPath', { id: `csL${id}` }, defs));
    const NET = el('g', { 'clip-path': `url(#csR${id})` }, W);
    const INK = el('g', { class: 'cs-ink' }, NET);
    const LET = el('path', { d: D.d, class: 'cs-l', opacity: 0 }, NET);
    const BRUT = D.brut ? el('path', { d: D.brut, class: 'cs-l', 'clip-path': `url(#csL${id})` }, W) : null;
    const OUT = el('g', { class: 'cs-ct' }, W);
    const ANC = el('g', { class: 'cs-anc' }, W);
    const SK = el('g', { class: 'cs-sk' }, W);
    const scan = el('line', { class: 'cs-scan', opacity: 0 }, W);
    const ghosts = [INK];

    T = gsap.timeline({ paused: true });
    let t = 0;
    const rnd = hasard(graine(R.id));
    const marks = [];
    let live = []; // les notes de l'étape en cours : elles s'en vont avec elle
    const fane = (list, at0, d = 0.3) => { if (list.length) T.to(list, { opacity: 0, duration: d, ease: 'power1.in' }, at0); };
    const etape = (k) => { fane(live, t); live = []; marks[k] = t; T.call(() => onStep(k), null, t); };
    const attends = (dt) => { t += dt; };
    const at = { X: H.X, Y: H.Y, a: H.a };

    // ——— la main ———
    const vaS = (Q, o = {}) => {
      const tr = trajet([at.X, at.Y], Q, rnd, o);
      if (!tr) return;
      const p = { u: 0 };
      T.to(p, { u: 1, duration: tr.dur, ease: 'none', onUpdate() { const v = tr.p1(p.u); H.X = v[0]; H.Y = v[1]; place(); } }, t);
      t += tr.dur;
      if (tr.dur2) {
        const q = { u: 0 };
        T.to(q, { u: 1, duration: tr.dur2, ease: 'none', onUpdate() { const v = tr.p2(q.u); H.X = v[0]; H.Y = v[1]; place(); } }, t);
        t += tr.dur2;
      }
      at.X = Q[0]; at.Y = Q[1];
    };
    const va = (p, o) => vaS(M(p), o);
    const pose = (dwell = 0.05) => { T.to(H, { k: 0.45, duration: 0.09, ease: 'power2.out', onUpdate: place }, t); t += 0.09 + dwell; };
    const leve = () => { T.to(H, { k: 1, duration: 0.12, ease: 'power2.out', onUpdate: place }, t); t += 0.12; };
    const clic = () => { pose(0.03); leve(); };
    // l'outil tourne vers a (sym : 90 pour un carré, 180 pour une plume ou un bord plat : on prend le plus court)
    const tourne = (a, sym = 360, dur = null) => {
      const d = ((((a - at.a) % sym) + sym * 1.5) % sym) - sym / 2;
      if (Math.abs(d) < 0.3) return;
      const to = at.a + d, du = dur ?? 0.1 + Math.abs(d) / 700;
      T.to(H, { a: to, duration: du, ease: 'power2.inOut', onUpdate: place }, t);
      t += du; at.a = to;
    };
    // un trait, crayon posé : la main suit P à sa vitesse (geste.js) ; draw(d) dessine jusqu'à elle
    const trace = (P, draw, o = {}) => {
      const S = cumul(P), L = S[S.length - 1], MM = o.scene ? (v) => v : M, sc = o.scene ? 1 : s;
      const pr = profil(P, S, { V: (o.V || 1100) / sc, seed: (rnd() * 1e9) | 0, arrets: o.arrets || [], depart: o.depart ?? 70, arrivee: o.arrivee ?? 80, souffle: o.souffle ?? 0.07 });
      const pos = o.pos || ((d) => sur(P, S, d));
      const p = { u: 0 };
      T.to(p, { u: pr.dur, duration: pr.dur, ease: 'none', onUpdate() {
        const d = pr.s(p.u), q = MM(pos(d));
        H.X = q[0]; H.Y = q[1];
        if (o.orient) H.a = cap(P, S, d, o.lisse || 6) + (o.aoff || 0);
        place();
        if (draw) draw(d, S, L);
      } }, t);
      t += pr.dur;
      const e = MM(pos(L)); at.X = e[0]; at.Y = e[1];
      if (o.orient) at.a = cap(P, S, L, o.lisse || 6) + (o.aoff || 0);
      return { S, L };
    };

    // ——— l'outil que tient la main (en unités de la fonte) ———
    let toolCur = null;
    const OUTILS = {
      plume: (w, th) => (g) => el('path', { d: poly(nibPts(0, 0, w, th, 0)) }, g),
      carre: (w) => (g) => el('rect', { x: -w / 2, y: -w / 2, width: w, height: w }, g),
      plat: (w) => (g) => el('rect', { x: -4, y: -w / 2, width: 8, height: w }, g),
      rond: (w) => (g) => el('circle', { r: w / 2 }, g),
      goutte: () => (g) => el('circle', { r: 40, class: 'cs-drop' }, g),
      lame: () => (g) => el('path', { d: 'M-90 0L46 0L70 -16L46 -16Z' }, g),
    };
    const outil = (kind, ...a) => {
      const build = OUTILS[kind] ? OUTILS[kind](...a) : null;
      if (!build && !toolCur) return null;
      if (toolCur) T.to(toolCur, { opacity: 0, duration: 0.15 }, t);
      let g = null;
      if (build) { g = el('g', { opacity: 0 }, toolG); build(g); T.to(g, { opacity: 1, duration: 0.2 }, t); }
      T.to(ringE, { opacity: build ? 0 : 1, duration: 0.2 }, t);
      toolCur = g; t += 0.12;
      return g;
    };

    // ——— les notes : cotes, angles, étiquettes (en différence, à la taille de l'écran) ———
    const note = (p, text, o = {}) => {
      const e = el('text', { class: 'cs-nt', opacity: 0, 'text-anchor': o.anchor || 'start' }, AN);
      e.textContent = text;
      const upd = () => {
        const q = o.scene ? p : M(p), fs = 10 * K, w = text.length * 0.62 * fs, an = o.anchor || 'start';
        let x = q[0] + (o.dx ?? 12) * K;
        const lo = an === 'start' ? x : an === 'end' ? x - w : x - w / 2;
        x += Math.max(0, -488 - lo) - Math.max(0, lo + w - 488);
        e.setAttribute('x', f1(x)); e.setAttribute('y', f1(q[1] + (o.dy ?? -10) * K)); e.setAttribute('font-size', fs.toFixed(2));
      };
      upd(); kLetter.push(upd);
      T.to(e, { opacity: 1, duration: 0.16, ease: 'steps(2)' }, o.at ?? t);
      if (!o.reste) live.push(e);
      return e;
    };
    // une cote : une ligne parallèle à AB, décalée de off pixels, avec ses deux bouts ; elle se tire de A vers B
    const cote = (A, B, text, o = {}) => {
      const g = el('g', { opacity: 0 }, AN), ln = el('line', {}, g), t1 = el('line', {}, g), t2 = el('line', {}, g);
      const tx = el('text', { class: 'cs-nt', 'text-anchor': 'middle' }, g);
      tx.textContent = text;
      const st = { u: 0 }, sg = Math.sign(o.off ?? 14) || 1;
      const upd = () => {
        const a = M(A), b = M(B), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, off = (o.off ?? 14) * K;
        const a2 = [a[0] + nx * off, a[1] + ny * off], b2 = [a2[0] + (b[0] - a[0]) * st.u, a2[1] + (b[1] - a[1]) * st.u], tk = 5 * K;
        ln.setAttribute('x1', f1(a2[0])); ln.setAttribute('y1', f1(a2[1])); ln.setAttribute('x2', f1(b2[0])); ln.setAttribute('y2', f1(b2[1]));
        t1.setAttribute('x1', f1(a2[0] - nx * tk)); t1.setAttribute('y1', f1(a2[1] - ny * tk)); t1.setAttribute('x2', f1(a2[0] + nx * tk)); t1.setAttribute('y2', f1(a2[1] + ny * tk));
        t2.setAttribute('x1', f1(b2[0] - nx * tk)); t2.setAttribute('y1', f1(b2[1] - ny * tk)); t2.setAttribute('x2', f1(b2[0] + nx * tk)); t2.setAttribute('y2', f1(b2[1] + ny * tk));
        t2.setAttribute('opacity', st.u > 0.98 ? 1 : 0);
        const m = [a2[0] + (b[0] - a[0]) / 2 + nx * 12 * K * sg, a2[1] + (b[1] - a[1]) / 2 + ny * 12 * K * sg];
        tx.setAttribute('x', f1(m[0])); tx.setAttribute('y', f1(m[1] + 3.5 * K)); tx.setAttribute('font-size', (10 * K).toFixed(2));
        tx.setAttribute('opacity', st.u > 0.6 ? 1 : 0);
      };
      upd(); kLetter.push(upd);
      const at0 = o.at ?? t;
      T.set(g, { opacity: 1 }, at0);
      T.to(st, { u: 1, duration: 0.45, ease: 'power2.out', onUpdate: upd }, at0);
      if (!o.reste) live.push(g);
      return g;
    };
    // un rapporteur : une ligne de référence, un arc et la valeur ; st.u (0 → 1) le fait tourner de a0 à a1
    const rapporteur = (c, r, a0, a1, fmt, o = {}) => {
      const g = el('g', { opacity: 0 }, AN), ref = el('line', {}, g), arm = el('line', {}, g), arc = el('path', {}, g);
      const tx = el('text', { class: 'cs-nt' }, g);
      const st = { u: 0 };
      const upd = () => {
        const q = o.scene ? c : M(c), R = r * (o.scene ? 1 : s), a = a0 + (a1 - a0) * st.u, ext = R * 1.35;
        const p0 = PC(q, ext, a0), p1 = PC(q, ext, a), r0 = PC(q, R, a0), r1 = PC(q, R, a);
        ref.setAttribute('x1', f1(q[0])); ref.setAttribute('y1', f1(q[1])); ref.setAttribute('x2', f1(p0[0])); ref.setAttribute('y2', f1(p0[1]));
        arm.setAttribute('x1', f1(q[0])); arm.setAttribute('y1', f1(q[1])); arm.setAttribute('x2', f1(p1[0])); arm.setAttribute('y2', f1(p1[1]));
        const da = a - a0;
        arc.setAttribute('d', Math.abs(da) < 0.2 ? '' : `M${f1(r0[0])} ${f1(r0[1])}A${f1(R)} ${f1(R)} 0 0 ${da > 0 ? 0 : 1} ${f1(r1[0])} ${f1(r1[1])}`);
        const m = PC(q, R + 16 * K, a0 + da / 2);
        tx.textContent = fmt(Math.abs(da));
        tx.setAttribute('x', f1(m[0] + (o.dx ?? 4) * K)); tx.setAttribute('y', f1(m[1] + 4 * K)); tx.setAttribute('font-size', (10 * K).toFixed(2));
      };
      upd(); kLetter.push(upd);
      T.to(g, { opacity: 1, duration: 0.16, ease: 'steps(2)' }, o.at ?? t);
      if (!o.reste) live.push(g);
      return { st, upd };
    };

    // ——— 0. les lignes de la fonte ———
    const lignes = (spec) => {
      const want = new Set(spec.map((g) => g.k));
      guides.forEach((g, k) => { if (!want.has(k)) T.to([g.line, g.tag], { opacity: 0, duration: 0.3 }, 0); });
      const neu = [];
      spec.forEach((sp) => {
        const Y = oy + s * sp.y;
        let g = guides.get(sp.k);
        if (!g) { g = mkGuide(sp.k); guides.set(sp.k, g); g.Y = Y; g.upd(); g.tag.textContent = sp.t; neu.push(g); return; }
        const y0 = +g.line.getAttribute('y1');
        g.tag.textContent = sp.t;
        T.set(g.line, { attr: { x1: -500, x2: 500 } }, 0);
        T.fromTo(g, { Y: y0 }, { Y, duration: 0.7, ease: 'power3.inOut', onUpdate: () => g.upd() }, 0);
        T.to([g.line, g.tag], { opacity: 1, duration: 0.3 }, 0);
      });
      T.to(CUR, { opacity: 1, duration: 0.3 }, 0);
      if (!neu.length) { t = Math.max(t, 0.55); return; }
      // la première fois, la main tire chaque ligne depuis le bord
      neu.forEach((g) => {
        vaS([-470, g.Y], { vite: 1.3 });
        pose(0.02);
        trace([[-470, g.Y], [470, g.Y]], (d) => g.line.setAttribute('x2', f1(-470 + d)), { scene: true, V: 2600, depart: 60, arrivee: 120, souffle: 0.03 });
        T.set(g.line, { attr: { x1: -500, x2: 500 } }, t);
        T.to(g.tag, { opacity: 1, duration: 0.18, ease: 'steps(2)' }, t - 0.2);
        leve();
      });
    };

    // ——— le squelette : le chemin de la main, une ligne sans épaisseur ———
    const squelette = (lines, o = {}) => lines.map((P) => {
      const e = el('polyline', { points: '' }, SK);
      va(P[0]); pose();
      trace(P, (d, S) => e.setAttribute('points', txt(debut(P, S, d))), { V: 1350, ...o });
      leve();
      return e;
    });
    const skFade = (op, at0 = t, d = 0.4) => { const ps = [...SK.children]; if (ps.length) T.to(ps, { opacity: op, duration: d }, at0); };

    // ——— la plume : la main la tourne à son angle, puis repasse le squelette ; l'encre suit, empreinte après empreinte ———
    const plumeOutil = (w, th, a, label) => {
      outil('plume', w, th);
      const c = [at.X, at.Y];
      const rp = rapporteur(c, w * 0.42 * s, 0, a, (v) => `${Math.round(v)}°`, { scene: true });
      if (label) note(c, label, { scene: true, dx: 0, dy: (w * 0.62 * s) / K + 16, anchor: 'middle' });
      T.to(rp.st, { u: 1, duration: 0.7, ease: 'power3.inOut', onUpdate: rp.upd }, t);
      tourne(a, 360, 0.7);
      attends(0.3);
    };
    const plume = (lines, { w, t: th, a, V = 950 }) => lines.forEach((P) => {
      const S = cumul(P), L = S[S.length - 1], STEP = 3, N = Math.max(2, Math.ceil(L / STEP) + 1), CH = 10;
      const st = [];
      for (let i = 0; i < N; i++) { const v = sur(P, S, (L * i) / (N - 1)); st.push(poly(nibPts(v[0], v[1], w, th, a))); }
      const chunks = [];
      for (let i = 0; i < N; i += CH) chunks.push({ i, e: el('path', { d: '' }, INK), full: st.slice(i, i + CH).join(''), n: -1 });
      va(P[0]); pose(0.06);
      trace(P, (d) => {
        const m = Math.min(N, Math.floor((d / L) * (N - 1)) + 1);
        chunks.forEach((c) => {
          const v = Math.max(0, Math.min(CH, m - c.i));
          if (v === c.n) return;
          c.n = v; c.e.setAttribute('d', v === CH ? c.full : st.slice(c.i, c.i + v).join(''));
        });
      }, { V });
      leve();
    });

    // ——— le trait : une épaisseur w, des bouts carrés (ou coupés à plat), des angles vifs (ou ronds) ———
    // pivot : dans chaque angle, l'outil s'arrête, tourne sur place, repart (Marche). Sinon il tourne en avançant.
    const dir = (A, B) => (Math.atan2(A[1] - B[1], B[0] - A[0]) * 180) / Math.PI;
    const trait = (P, o) => {
      const into = o.into || [INK], butt = o.cap === 'butt', sym = butt ? 180 : 90;
      const es = into.map((g) => el('polyline', { class: 'cs-tc', 'stroke-width': o.w, 'stroke-linejoin': o.join || 'miter', 'stroke-linecap': o.cap || 'square' }, g));
      const S = cumul(P);
      const draw = (d) => { const pts = txt(debut(P, S, d)); es.forEach((e) => e.setAttribute('points', pts)); };
      va(P[0]);
      tourne(dir(P[0], P[1]), sym, 0.22);
      pose(0.04);
      if (o.pivot !== false) {
        let D0 = 0;
        for (let i = 1; i < P.length; i++) {
          const Lp = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
          if (Lp < 0.5) continue;
          const d0 = D0;
          trace([P[i - 1], P[i]], (d) => draw(d0 + d), { V: o.V || 1100, depart: 45, arrivee: 55 });
          D0 += Lp;
          if (i < P.length - 1) { attends(0.03); tourne(dir(P[i], P[i + 1]), sym); attends(0.03); }
        }
      } else trace(P, draw, { V: o.V || 1050, orient: true, lisse: o.lisse || 34 });
      leve();
      return es;
    };

    // ——— le pinceau plat : il suit deux bords à la fois ; sa largeur change avec eux ———
    const bande = (E1, E2, o = {}) => {
      const S1 = cumul(E1), S2 = cumul(E2), L1 = S1[S1.length - 1], L2 = S2[S2.length - 1], N = 90, mid = [];
      for (let i = 0; i < N; i++) { const f = i / (N - 1), a = sur(E1, S1, f * L1), b = sur(E2, S2, f * L2); mid.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
      const Sm = cumul(mid);
      const fOf = (d) => { let lo = 0, hi = N - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Sm[m] <= d) lo = m; else hi = m; } return (lo + (d - Sm[lo]) / ((Sm[hi] - Sm[lo]) || 1)) / (N - 1); };
      const e = el('path', { d: '' }, o.into || INK);
      outil('pointe');
      va(mid[0]);
      T.set(brushL, { opacity: 1 }, t);
      pose(0.05);
      trace(mid, (d) => {
        const f = Math.min(1, fOf(d)), A = debut(E1, S1, f * L1), B = debut(E2, S2, f * L2), a = M(A[A.length - 1]), b = M(B[B.length - 1]);
        e.setAttribute('d', chemin([...A, ...B.reverse()], true));
        brushL.setAttribute('x1', f1(a[0] - H.X)); brushL.setAttribute('y1', f1(a[1] - H.Y));
        brushL.setAttribute('x2', f1(b[0] - H.X)); brushL.setAttribute('y2', f1(b[1] - H.Y));
      }, { V: o.V || 800 });
      leve();
      T.set(brushL, { opacity: 0 }, t);
      return mid;
    };

    // ——— le compas : la pointe au centre, on l'ouvre jusqu'au rayon, puis on fait le tour ———
    const compas = (c, r, o = {}) => {
      const a0 = o.a0 ?? 90, sens = o.sens ?? 1;
      outil('pointe');
      va(c); pose(0.08);
      const g = el('g', { opacity: 0 }, AN), ray = el('line', {}, g), cross = el('path', {}, g);
      const tx = el('text', { class: 'cs-nt', 'text-anchor': 'middle' }, g);
      tx.textContent = o.label || `r ${r}`;
      const st = { rr: 0, a: a0 };
      const upd = () => {
        const q = M(c), p = M(PC(c, st.rr, st.a)), k = 5 * K;
        ray.setAttribute('x1', f1(q[0])); ray.setAttribute('y1', f1(q[1])); ray.setAttribute('x2', f1(p[0])); ray.setAttribute('y2', f1(p[1]));
        cross.setAttribute('d', `M${f1(q[0] - k)} ${f1(q[1])}H${f1(q[0] + k)}M${f1(q[0])} ${f1(q[1] - k)}V${f1(q[1] + k)}`);
        const m = PC(q, (st.rr * s) / 2, st.a), nx = -Math.sin(st.a * RAD), ny = -Math.cos(st.a * RAD);
        tx.setAttribute('x', f1(m[0] + nx * 12 * K)); tx.setAttribute('y', f1(m[1] + ny * 12 * K + 3.5 * K)); tx.setAttribute('font-size', (10 * K).toFixed(2));
        tx.setAttribute('opacity', st.rr > r * 0.5 ? 1 : 0);
      };
      upd(); kLetter.push(upd);
      T.to(g, { opacity: 1, duration: 0.16, ease: 'steps(2)' }, t);
      trace([c, PC(c, r, a0)], (d) => { st.rr = d; upd(); }, { V: 520, depart: 30, arrivee: 60 });
      attends(0.08);
      const N = 160, ring = [];
      for (let i = 0; i <= N; i++) ring.push(PC(c, r, a0 + (sens * 360 * i) / N));
      const e = el('path', { d: '', 'fill-rule': 'evenodd' }, o.into || INK);
      trace(ring, (d, S, L) => { const da = (sens * 360 * d) / L; st.a = a0 + da; upd(); e.setAttribute('d', secteur(c, r, o.trou || 0, a0, da)); }, { V: o.V || 1300, depart: 60, arrivee: 60 });
      leve();
      if (o.trou) {
        // le trou : on referme le compas jusqu'à son rayon
        const sh = { rr: r };
        T.to(sh, { rr: o.trou, duration: 0.4, ease: 'power2.inOut', onUpdate() { st.rr = sh.rr; upd(); const q = M(PC(c, sh.rr, st.a)); H.X = q[0]; H.Y = q[1]; place(); } }, t);
        t += 0.4;
        const B = M(PC(c, o.trou, a0)); at.X = B[0]; at.Y = B[1];
        note(PC(c, o.trou * 0.5, a0 + 180), `r ${o.trou}`, { dx: 0, dy: 4, anchor: 'middle' });
      }
      live.push(g);
      return e;
    };

    // ——— la lame : un coup le long du bord, le morceau tombe ———
    const groupeCoupe = () => {
      const m = el('mask', { id: `csK${id}`, maskUnits: 'userSpaceOnUse', x: -3000, y: -3000, width: 6000, height: 6000 }, defs);
      el('rect', { x: -3000, y: -3000, width: 6000, height: 6000, fill: '#fff' }, m);
      return { g: el('g', { mask: `url(#csK${id})` }, INK), m };
    };
    const lame = (coinP, bord, mask) => {
      const cut = el('polyline', { class: 'cs-cut', points: '' }, W);
      va(bord[0]);
      tourne(dir(bord[0], bord[1]), 360, 0.12);
      pose(0.02);
      trace(bord, (d, S) => cut.setAttribute('points', txt(debut(bord, S, d))), { V: 2100, depart: 25, arrivee: 30, orient: true, lisse: 10 });
      leve();
      const pts = [coinP, ...bord];
      const hole = el('polygon', { points: txt(pts), fill: '#000', opacity: 0 }, mask);
      const fall = el('polygon', { points: txt(pts), class: 'cs-fall', opacity: 0 }, W);
      const cx = pts.reduce((v, p) => v + p[0], 0) / pts.length, cy = pts.reduce((v, p) => v + p[1], 0) / pts.length;
      const side = coinP[0] < (bord[0][0] + bord[bord.length - 1][0]) / 2 ? -1 : 1, rot = side * (10 + rnd() * 10);
      T.set([hole, fall], { attr: { opacity: 1 } }, t);
      const p = { u: 0 };
      T.to(p, { u: 1, duration: 0.75, ease: 'power2.in', onUpdate() {
        fall.setAttribute('transform', `translate(${f1(side * 26 * p.u)} ${f1(150 * p.u * p.u)}) rotate(${f1(rot * p.u)} ${f1(cx)} ${f1(cy)})`);
        fall.setAttribute('opacity', (1 - p.u).toFixed(3));
      } }, t);
      T.to(cut, { opacity: 0, duration: 0.4 }, t + 0.3);
      attends(0.18);
    };

    // ——— le cadre de sélection (Bloc) : on tire un rectangle, il se remplit ———
    const cadre = (x, y, w, h, into) => {
      outil('pointe');
      const frame = el('rect', { class: 'cs-mq', x, y, width: 0, height: 0 }, W);
      const fill = el('rect', { x, y, width: w, height: h, opacity: 0 }, into || INK);
      va([x, y]); pose(0.06);
      trace([[x, y], [x + w, y + h]], (d, S, L) => { frame.setAttribute('width', f1((w * d) / L)); frame.setAttribute('height', f1((h * d) / L)); }, { V: 900, depart: 90, arrivee: 140 });
      leve();
      T.to(fill, { opacity: 1, duration: 0.3, ease: 'steps(3)' }, t);
      T.to(frame, { opacity: 0, duration: 0.3 }, t + 0.15);
      attends(0.35);
      return fill;
    };

    // ——— la pente (Italique) : la main attrape le haut de la lettre et la penche ; la ligne de base ne bouge pas ———
    const penche = (deg, grab, cibles) => {
      outil('pointe');
      const top = grab[1], dx = -top * Math.tan(deg * RAD);
      const rp = rapporteur([grab[0] + 150, 0], 230, 90, 90 - deg, (v) => `${v.toFixed(v < 9.95 ? 1 : 0).replace('.', ',')}°`, { dx: 6 });
      va(grab); pose(0.08);
      trace([grab, [grab[0] + dx, grab[1]]], (d) => {
        const th = (Math.atan(d / -top) * 180) / Math.PI;
        cibles.forEach((c) => c.setAttribute('transform', `skewX(${(-th).toFixed(3)})`));
        rp.st.u = th / deg; rp.upd();
      }, { V: 230, depart: 50, arrivee: 60, souffle: 0.02 });
      leve();
    };

    // ——— Coulée : le squelette tremble (derrière la main), l'encre tombe goutte à goutte, le fondu ———
    const tremble = (lines, trem, o = {}) => {
      outil('pointe');
      lines.forEach((e, k) => {
        const P = D.skel[k], Q = trem[k], S = cumul(P);
        va(P[0]); pose(0.03);
        trace(P, (d) => {
          e.setAttribute('points', P.map((v, i) => {
            const m = Math.max(0, Math.min(1, (d - S[i]) / 70 + 0.5)), u = m * m * (3 - 2 * m);
            return `${(v[0] + (Q[i][0] - v[0]) * u).toFixed(1)},${(v[1] + (Q[i][1] - v[1]) * u).toFixed(1)}`;
          }).join(' '));
        }, { V: o.V || 1900, depart: 40, arrivee: 40 });
        leve();
      });
    };
    const encre = (trem, circ, o = {}) => {
      const into = o.into || INK, segs = trem.map((P) => ({ P, S: cumul(P) }));
      // où tombe chaque goutte le long du trait
      const drops = circ.map(([x, y, r]) => {
        let best = [1e18, 0, 0];
        segs.forEach((sg, k) => { const L = sg.S[sg.S.length - 1]; for (let d = 0; d <= L; d += 3) { const v = sur(sg.P, sg.S, d), e = (v[0] - x) ** 2 + (v[1] - y) ** 2; if (e < best[0]) best = [e, k, d]; } });
        return { x, y, r, k: best[1], d: best[2], e: el('circle', { cx: x, cy: y, r: 0 }, into), shown: -1 };
      });
      const g = outil('goutte'), dropE = g.firstChild;
      segs.forEach((sg, k) => {
        const mine = drops.filter((q) => q.k === k).sort((a, b) => a.d - b.d);
        if (!mine.length) return;
        va(sg.P[0]); pose(0.04);
        trace(sg.P, (d) => {
          let rr = mine[0].r, bd = 1e9;
          for (const q of mine) {
            const v = Math.max(0, Math.min(1, (d - q.d) / 30 + 0.35)), r = q.r * v * (2 - v);
            if (Math.abs(r - q.shown) > 0.05) { q.shown = r; q.e.setAttribute('r', r.toFixed(1)); }
            const e = Math.abs(q.d - d); if (e < bd) { bd = e; rr = q.r; }
          }
          dropE.setAttribute('r', rr.toFixed(1));
        }, { V: o.V || 1000, depart: 40, arrivee: 40 });
        leve();
      });
      outil('pointe');
      return drops;
    };
    // le réglage du flou : un curseur que la main tire, sous la lettre ; le seuil coupe à mi-hauteur
    const fondu = (flou, o = {}) => {
      const f = el('filter', { id: `csF${id}`, x: bx0 - 300, y: by0 - 300, width: bx1 - bx0 + 600, height: by1 - by0 + 600, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, defs);
      const blur = el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: 0 }, f);
      el('feFuncA', { type: 'discrete', tableValues: '0 1' }, el('feComponentTransfer', {}, f));
      const Y = Math.min(566, 625 - 26 * K), X0 = -150, X1 = 150;
      const g = el('g', { opacity: 0 }, AN), track = el('line', { x1: X0, x2: X1, y1: Y, y2: Y, class: 'cs-trk' }, g), fillL = el('line', { x1: X0, x2: X0, y1: Y, y2: Y }, g);
      const knob = el('circle', { cy: Y, cx: X0, r: 5 }, g), lab = el('text', { class: 'cs-nt', 'text-anchor': 'end' }, g), val = el('text', { class: 'cs-nt' }, g), seuil = el('text', { class: 'cs-nt', 'text-anchor': 'middle' }, g);
      lab.textContent = 'flou'; val.textContent = '0'; seuil.textContent = 'seuil 0,5';
      const st = { x: X0 };
      const upd = () => {
        lab.setAttribute('x', f1(X0 - 14 * K)); lab.setAttribute('y', f1(Y + 3.5 * K)); val.setAttribute('x', f1(X1 + 14 * K)); val.setAttribute('y', f1(Y + 3.5 * K));
        seuil.setAttribute('x', 0); seuil.setAttribute('y', f1(Y - 12 * K));
        [lab, val, seuil].forEach((e) => e.setAttribute('font-size', (10 * K).toFixed(2)));
        knob.setAttribute('cx', f1(st.x)); knob.setAttribute('r', f1(5 * K)); fillL.setAttribute('x2', f1(st.x));
      };
      upd(); kLetter.push(upd);
      track.setAttribute('opacity', 0.4);
      T.to(g, { opacity: 1, duration: 0.16, ease: 'steps(2)' }, t);
      T.set(INK, { attr: { filter: `url(#csF${id})` } }, t);
      outil('pointe');
      vaS([X0, Y]); pose(0.08);
      trace([[X0, Y], [X1, Y]], (d, S, L) => {
        st.x = X0 + d; upd();
        const v = (flou * d) / L;
        blur.setAttribute('stdDeviation', v.toFixed(2));
        val.textContent = String(Math.round(v));
      }, { scene: true, V: o.V || 330, depart: 70, arrivee: 110, souffle: 0.03 });
      leve();
      attends(0.25);
      live.push(g);
    };
    // Brodée : le fil au point bourdon. L'aiguille va et vient de part et d'autre du trait ; derrière elle, le fil
    const fil = (trem, circ) => {
      const m = el('mask', { id: `csB${id}`, maskUnits: 'userSpaceOnUse', x: -3000, y: -3000, width: 6000, height: 6000 }, defs);
      const thread = el('path', { d: D.d, class: 'cs-l', mask: `url(#csB${id})` });
      NET.insertBefore(thread, LET);
      ghosts.push(thread);
      const segs = trem.map((P) => ({ P, S: cumul(P) }));
      const near = (k, d) => { let rr = 40, bd = 1e9; const v = sur(segs[k].P, segs[k].S, d); circ.forEach(([x, y, r]) => { const e = (v[0] - x) ** 2 + (v[1] - y) ** 2; if (e < bd) { bd = e; rr = r; } }); return rr; };
      outil('pointe');
      segs.forEach((sg, k) => {
        const L = sg.S[sg.S.length - 1], N = Math.max(4, Math.ceil(L / 14)), pts = [];
        for (let i = 0; i <= N; i++) { const d = (L * i) / N, v = sur(sg.P, sg.S, d); pts.push({ d, r: near(k, d) * 1.7 + 12, e: el('circle', { cx: v[0].toFixed(1), cy: v[1].toFixed(1), r: 0, fill: '#fff' }, m), n: -1 }); }
        const rs = pts.map((p) => p.r);
        const pos = (d) => {
          const v = sur(sg.P, sg.S, d), a = cap(sg.P, sg.S, d, 8) * RAD, nx = -Math.sin(a), ny = -Math.cos(a);
          const r = (rs[Math.min(N, Math.round((d / L) * N))] - 12) / 1.7 * 0.95, z = Math.sin((d / 9) * Math.PI);
          return [v[0] + nx * r * z, v[1] + ny * r * z];
        };
        va(pos(0)); pose(0.03);
        trace(sg.P, (d) => pts.forEach((p) => { const v = d >= p.d ? 1 : 0; if (v !== p.n) { p.n = v; p.e.setAttribute('r', v ? p.r.toFixed(1) : 0); } }), { V: 1000, pos, depart: 30, arrivee: 30 });
        leve();
      });
    };

    // ——— Rongée : la lettre de l'affiche sous un calque, puis le décalque point par point, à l'outil plume ———
    const calque = () => {
      const f = el('filter', { id: `csG${id}`, x: bx0 - 100, y: by0 - 100, width: bx1 - bx0 + 200, height: by1 - by0 + 200, filterUnits: 'userSpaceOnUse' }, defs);
      el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.035', numOctaves: 3, seed: 7, result: 'n' }, f);
      el('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 26, xChannelSelector: 'R', yChannelSelector: 'G' }, f);
      const e = el('path', { d: D.d, class: 'cs-calque', filter: `url(#csG${id})`, opacity: 0 }, GH);
      T.to(e, { opacity: 1, duration: 0.5, ease: 'steps(4)' }, t);
      attends(0.6);
      return e;
    };
    const anchorsOf = (A, z0) => {
      const sq = A.map((a) => el('rect', { class: 'cs-a', opacity: 0, 'data-x': a.p[0], 'data-y': a.p[1] }, ANC));
      const upd = () => sq.forEach((r) => { const z = (z0 * K) / s; r.setAttribute('x', f1(+r.dataset.x - z)); r.setAttribute('y', f1(+r.dataset.y - z)); r.setAttribute('width', f1(2 * z)); r.setAttribute('height', f1(2 * z)); });
      upd(); kLetter.push(upd);
      return sq;
    };
    const decalque = (o = {}) => {
      outil('pointe');
      D.contours.forEach((c) => {
        const P = c.pts, S = cumul(P), A = ancres(c, S, o.ecart || 85);
        if (A[A.length - 1].d < S[S.length - 1] - 1) A.push({ d: S[S.length - 1], p: P[P.length - 1] });
        const line = el('polyline', { points: '' }, OUT), sq = anchorsOf(A, 4.5);
        va(A[0].p); clic(); T.set(sq[0], { attr: { opacity: 1 } }, t - 0.1);
        for (let j = 1; j < A.length; j++) {
          const a = A[j - 1].d, b = A[j].d, Pj = [];
          for (let d = a; d < b; d += 4) Pj.push(sur(P, S, d));
          Pj.push(sur(P, S, b));
          trace(Pj, (d) => line.setAttribute('points', txt(debut(P, S, a + d))), { V: o.V || 1500, depart: 26, arrivee: 34, souffle: 0.1 });
          clic(); T.set(sq[j], { attr: { opacity: 1 } }, t - 0.1);
        }
      });
    };

    // ——— la lettre au propre : le contour du fichier, ses points, puis un clic à l'intérieur la remplit ———
    const vectorise = (o = {}) => {
      T.to(ghosts, { opacity: 0.16, duration: 0.45 }, t);
      skFade(0.3);
      T.to(GH, { opacity: 0, duration: 0.45 }, t);
      outil('pointe');
      const V = o.V || Math.max(2800, (D.lc || 3000) / 1.2);
      const big = (c) => { const S = cumul(c.pts); return S[S.length - 1] >= 0.08 * (D.lc || 1); };
      if (!o.deja) D.contours.filter(big).forEach((c) => {
        const P = c.pts, S = cumul(P), A = ancres(c, S, o.ecart || 26);
        const line = el('polyline', { points: '' }, OUT), sq = anchorsOf(A, 3);
        va(P[0]); pose(0.03);
        trace(P, (d) => {
          line.setAttribute('points', txt(debut(P, S, d)));
          for (let j = 0; j < A.length; j++) { const v = A[j].d <= d + 0.5 ? 1 : 0; if (sq[j]._v !== v) { sq[j]._v = v; sq[j].setAttribute('opacity', v); } }
        }, { V, depart: 30, arrivee: 40, souffle: 0.04 });
        leve();
      });
      // le clic : la lettre se remplit depuis la main
      va(D.in); clic();
      const cc = el('circle', { cx: D.in[0], cy: D.in[1], r: 0 }, el('clipPath', { id: `csP${id}` }, defs));
      LET.setAttribute('clip-path', `url(#csP${id})`);
      const Rm = Math.max(...[[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]].map(([x, y]) => Math.hypot(x - D.in[0], y - D.in[1]))) + 10;
      T.set(LET, { attr: { opacity: 1 } }, t);
      T.to(cc, { attr: { r: Rm }, duration: 0.7, ease: 'power2.inOut' }, t);
      const rest = [...OUT.children, ...ANC.children];
      if (rest.length) T.to(rest, { opacity: 0, duration: 0.4 }, t + 0.45);
      T.to(ghosts, { opacity: 0, duration: 0.4 }, t + 0.45);
      skFade(0, t + 0.45);
      attends(0.9);
      T.addLabel('net', t);
    };
    // la main s'écarte vers le coin
    const coin = () => vaS([400, 520], { vite: 0.9 });

    // ——— le brut : la main tire la ligne ; derrière elle, la lettre est brute ———
    const brut = () => {
      if (!BRUT) return;
      const x0 = bx0 - 40, x1 = bx1 + 40, yA = Math.min(by0, -560) - 30, yB = Math.max(by1, 40) + 30, ym = Math.max(by1, 40) + 10;
      scan.setAttribute('y1', yA); scan.setAttribute('y2', yB); scan.setAttribute('x1', x0); scan.setAttribute('x2', x0);
      outil('pointe');
      va([x0, ym]);
      T.to(scan, { opacity: 1, duration: 0.16, ease: 'steps(2)' }, t - 0.1);
      pose(0.06);
      trace([[x0, ym], [x1, ym]], (d) => {
        const x = x0 + d;
        scan.setAttribute('x1', f1(x)); scan.setAttribute('x2', f1(x));
        cR.setAttribute('x', f1(x)); cR.setAttribute('width', f1(3000 - x));
        cL.setAttribute('width', f1(x + 3000));
      }, { V: 700, depart: 140, arrivee: 160, souffle: 0.03 });
      leve();
      T.to(scan, { opacity: 0, duration: 0.25 }, t);
    };

    const C = {
      D, s, M, Minv, T, INK, GH, SK, W, rnd, el,
      etape, attends, va, vaS, pose, leve, clic, tourne, trace, outil, note, cote, rapporteur,
      squelette, skFade, plumeOutil, plume, trait, bande, compas, groupeCoupe, lame, cadre, penche,
      tremble, encre, fondu, fil, calque, decalque, vectorise, brut,
      maintenant: () => t,
      groupe: (attrs = {}, into = INK) => el('g', attrs, into),
      masque: () => {
        const mid = `csM${id}${Math.random().toString(36).slice(2, 5)}`, m = el('mask', { id: mid, maskUnits: 'userSpaceOnUse', x: -3000, y: -3000, width: 6000, height: 6000 }, defs);
        el('rect', { x: -3000, y: -3000, width: 6000, height: 6000, fill: '#fff' }, m);
        return { m, url: `url(#${mid})` };
      },
      decoupe: (shape) => { const cid = `csC${id}${Math.random().toString(36).slice(2, 5)}`, cp = el('clipPath', { id: cid }, defs); cp.appendChild(shape); return `url(#${cid})`; },
    };

    // les lignes de la fonte
    lignes(R.fam === 'chimere'
      ? [{ k: 'asc', y: -750, t: 'ascendante 750' }, { k: 'x', y: -500, t: 'x 500' }, { k: 'base', y: 0, t: 'base 0' }, { k: 'desc', y: 250, t: 'descendante −250' }]
      : [{ k: 'x', y: -R.xh, t: `x ${R.xh}` }, { k: 'base', y: 0, t: 'base 0' }]);
    attends(0.15);
    // la recette de la lettre
    R.run(C);
    if (T.labels.net === undefined) T.addLabel('net', t);
    fane(live, t + 0.2);
    coin();
    T.addLabel('fin', t);
    // la lettre reste un moment, puis s'efface
    T.to(VEIL, { opacity: 1, duration: 0.45, ease: 'power2.in' }, t + 1.5);
    t += 2;
    T.to({}, { duration: 0.01 }, t);

    // sans animation : la lettre finie, nette, sur ses lignes
    const statique = () => {
      T.seek(T.labels.net, false);
      CUR.style.opacity = 0;
      [...AN.children].forEach((e) => { e.style.opacity = 0; });
      guides.forEach((g) => { g.line.setAttribute('x1', -500); g.line.setAttribute('x2', 500); g.line.style.opacity = 1; g.tag.style.opacity = 1; });
    };
    return { T, marks: () => [...marks, T.labels.fin], statique };
  }

  return { play, resize, kill: () => T && T.kill() };
}
