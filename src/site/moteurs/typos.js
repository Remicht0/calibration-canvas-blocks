// « Chimère & Coulée » (décembre 2026, refait) : la page sous « just one / a cigarette ».
// Tout est en vectoriel, tiré des polices de Rémi par glyphes.py : la page ne charge aucune police,
// donc aucune lettre ne peut manquer ou arriver en retard.
// Le titre change de police, une lettre à la fois. Un curseur construit quatre lettres (le tracé, la règle,
// la lettre, puis le brut). Les huit styles passent du net au brut sous la ligne rouge, au défilement.
// Le moteur de Coulée encre un h. Les sept écritures s'écrivent en entrant à l'écran.
import { TYPOS } from './typos-data.js';
import { TITRE, MOTS } from './typos-titre.js';

const IMG = '/img/p/chimere-coulee';
const NS = 'http://www.w3.org/2000/svg';

// ——— le titre : une police par lettre (hauteur d'x = 100 unités), l'esperluette en Geist ———
const VB0 = -168, VBH = 222;
const glyphe = (g, c) => `<svg class="tt" data-c="${c}" viewBox="0 ${VB0} ${g.w} ${VBH}" style="width:${(g.w / VBH).toFixed(3)}em" aria-hidden="true"><path d="${g.d}"/></svg>`;
export const titreTypos = () => {
  const [a, b] = TITRE;
  return `<span class="tt-w" aria-hidden="true"><span class="tt-l">${a.map((g, k) => glyphe(g, 'chimère'[k])).join('')}<span class="tt-amp">&amp;</span></span>`
    + `<span class="tt-l">${b.map((g, k) => glyphe(g, 'coulée'[k])).join('')}</span></span><span class="sr">chimère &amp; coulée</span>`;
};

// ——— les quatre lettres construites : le dessin de Rémi (construction) et sa règle ———
const LETTRES = [
  { id: 'onciale-a', k: 'plume', w: 236, st: ['L’axe : le chemin de la plume.', 'La plume, large de 178, tenue à 30°, appuie tout le long de l’axe.'] },
  { id: 'textura-n', k: 'plume', w: 232, st: ['L’axe : deux fûts et leurs crochets.', 'Une plume plate de 172 à 40° : têtes et pieds en losange.'] },
  { id: 'marche-e', k: 'marche', w: 250, st: ['L’axe : des traits droits à 0, 45 et 90°.', 'Le trait de 140 habille l’axe, puis la tranche du milieu glisse de 46 vers la gauche.'] },
  { id: 'bloc-a', k: 'bloc', st: ['Un bloc noir, plein.', 'On dessine le blanc : deux fentes de 48, deux coins arrondis de 165.'] },
].map((l) => ({ ...l, ...TYPOS.lettres.find((x) => x.id === l.id) }));
const FIN = ['La lettre, telle qu’elle sort du fichier .otf.', 'Brut : le bord est recalculé, comme une encre passée à la photocopie.'];

// le curseur : une plume (la pointe en 0, 0)
const NIB = '<g class="sy-cur" opacity="0"><g class="sy-nib"><path d="M0 0L16 -44L44 -72L72 -44L44 -16Z"/><path class="sy-sl" d="M0 0L30 -30"/><circle class="sy-ho" cx="33" cy="-33" r="6"/><path d="M44 -72L58 -86L86 -58L72 -44Z"/></g></g>';

// les points d'un tracé SVG (M, L, C, Z en absolu) : les extrémités de chaque segment
const nodes = (d) => (d.match(/[MLCZ][^MLCZ]*/g) || []).flatMap((s) => {
  const n = (s.slice(1).match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number);
  return n.length >= 2 ? [[n[n.length - 2], n[n.length - 1]]] : [];
});

export function blocsTypos(K) {
  const { $, $$, esc, pad2, REDUCED, onTick, near, later, clamp, gsap, stepOn, setText } = K;
  const cache = {};
  const get = (u) => cache[u] || (cache[u] = fetch(u).then((r) => (r.ok ? r.text() : Promise.reject(r.status))));
  // un SVG de Rémi, prêt à vivre dans la page : sa feuille de style part (elle toucherait tout le site)
  const svgOf = (txt) => {
    const doc = new DOMParser().parseFromString(txt, 'image/svg+xml').documentElement;
    doc.querySelectorAll('style').forEach((s) => s.remove());
    return document.importNode(doc, true);
  };
  const el = (tag, attrs = {}, parent = null) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const ptsOf = (poly) => poly.getAttribute('points').trim().split(/\s+/).map((p) => p.split(',').map(Number));
  // un bloc qui joue tant qu'il est à l'écran
  const whileSeen = (node, onSeen, onHidden, threshold = 0.3) => {
    const o = new IntersectionObserver(([e]) => (e.isIntersecting ? onSeen() : onHidden()), { threshold });
    o.observe(node);
    later(() => o.disconnect());
  };
  let uid = 0;

  // ——— le titre : les lettres montent, puis l'une ou l'autre change de police ———
  const wireTitle = (main) => {
    const t = $('.pj-t', main), ls = $$('.tt', t);
    if (!ls.length) return;
    TITRE.flat().forEach((g, k) => { if (ls[k]) ls[k].dataset.f = g.f; });
    if (REDUCED) return;
    gsap.from(ls, { yPercent: 115, rotation: 12, transformOrigin: '0% 100%', duration: 0.8, ease: 'expo.out', stagger: 0.03, delay: 0.05 });
    gsap.from($('.tt-amp', t), { yPercent: 115, duration: 0.8, ease: 'expo.out', delay: 0.26 });
    let all = null, seen = true, id = 0, last = -1;
    const o = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.2 });
    o.observe(t);
    const swap = () => {
      if (!seen || !all || document.hidden) return;
      let k = Math.floor(Math.random() * ls.length);
      if (k === last) k = (k + 1) % ls.length;
      last = k;
      const sv = ls[k], pool = all[sv.dataset.c] || [];
      const taken = [ls[k - 1], sv, ls[k + 1]].filter(Boolean).map((x) => x.dataset.f);
      const opts = pool.filter((g) => !taken.includes(g.f));
      if (!opts.length) return;
      const g = opts[Math.floor(Math.random() * opts.length)];
      // la lettre s'éteint en deux pas, change de police, se rallume en deux pas
      sv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'steps(2)', fill: 'forwards' }).finished.then(() => {
        sv.dataset.f = g.f;
        sv.setAttribute('viewBox', `0 ${VB0} ${g.w} ${VBH}`);
        sv.style.width = `${(g.w / VBH).toFixed(3)}em`;
        sv.firstElementChild.setAttribute('d', g.d);
        sv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'steps(2)', fill: 'forwards' });
      }).catch(() => {});
    };
    const t0 = setTimeout(() => {
      get(`${IMG}/titre.json`).then((s) => { all = JSON.parse(s); }).catch(() => {});
      id = setInterval(swap, 1300);
    }, 1600);
    later(() => { clearTimeout(t0); clearInterval(id); o.disconnect(); });
  };

  // ——————————————————————————————————————————————————————————————
  // CONSTRUIRE UNE LETTRE : le curseur trace l'axe, appuie la plume (ou tire la tranche, ou taille le blanc),
  // la lettre sort, puis la ligne rouge la fait passer en brut. Les quatre lettres tournent tant qu'on regarde.
  // ——————————————————————————————————————————————————————————————
  const stylo = {
    html: (b, i) => `<div class="sy" data-b="${i}">
      <figure class="fg sy-fg">
        <div class="sy-tabs mono">${LETTRES.map((l, k) => `<button type="button" data-k="${k}" class="${k ? '' : 'on'}" aria-pressed="${k ? 'false' : 'true'}">${esc(l.t)}</button>`).join('')}</div>
        <div class="sy-fr" role="img" aria-label="Construction d’une lettre de Chimère : le tracé, la règle du style, la lettre, puis sa version brute"><div class="sy-svg"></div></div>
        <figcaption class="mono"><span class="sy-d">${esc(LETTRES[0].d)}</span><span class="sy-n">01 / ${pad2(LETTRES.length)}</span></figcaption>
      </figure>
      <ol class="st">${[...LETTRES[0].st, ...FIN].map((s, k) => `<li data-k="${k}"><span class="mono">${pad2(k + 1)}</span><p>${esc(s)}</p></li>`).join('')}</ol>
    </div>`,
    wire: (root) => {
      const box = $('.sy-svg', root), ol = $('.st', root), tabs = $$('.sy-tabs button', root);
      let cur = -1, tl = null, seen = false, started = false;
      near(root, () => LETTRES.forEach((l) => { get(`${IMG}/${l.id}.svg`); get(`${IMG}/brut-${l.id}.svg`); }), '120% 0px');

      const build = (L, svg, brutD) => {
        const n = ++uid, vb = svg.viewBox.baseVal;
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.classList.add('sy-s');
        const q = (s) => svg.querySelector(`[data-g="${s}"]`);
        const guides = q('guides'), lettre = q('lettre'), axe = q('axe'), plume = q('plume');
        const defs = el('defs');
        svg.insertBefore(defs, svg.firstChild);
        // la ligne de brut : à sa gauche le brut, à sa droite le net
        const cR = el('rect', { x: vb.x, y: vb.y, width: vb.width, height: vb.height }, el('clipPath', { id: `syR${n}` }, defs));
        const cL = el('rect', { x: vb.x, y: vb.y, width: 0, height: vb.height }, el('clipPath', { id: `syL${n}` }, defs));
        const net = el('g', { 'clip-path': `url(#syR${n})` });
        lettre.replaceWith(net);
        const ink = el('g', {}, net);
        ink.appendChild(lettre);
        net.after(el('path', { class: 'l', d: brutD, 'clip-path': `url(#syL${n})` }));
        const scan = el('line', { class: 'sy-scan', x1: vb.x, x2: vb.x, y1: vb.y, y2: vb.y + vb.height, opacity: 0 }, svg);
        const lb = lettre.getBBox();
        // l'encre : un trait large qui suit l'axe, en masque, découvre la lettre derrière la plume
        let mk = [], lens = [], polys = [];
        if (axe) {
          polys = $$('polyline', axe);
          const m = el('mask', { id: `syM${n}`, maskUnits: 'userSpaceOnUse', x: vb.x, y: vb.y, width: vb.width, height: vb.height }, defs);
          mk = polys.map((p) => el('polyline', { points: p.getAttribute('points'), fill: 'none', stroke: '#fff', 'stroke-width': L.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, m));
          lens = polys.map((p) => p.getTotalLength());
          polys.forEach((p, k) => { p.style.strokeDasharray = lens[k]; p.style.strokeDashoffset = lens[k]; });
          mk.forEach((p, k) => { p.style.strokeDasharray = lens[k] + 1; p.style.strokeDashoffset = lens[k] + 1; });
          ink.setAttribute('mask', `url(#syM${n})`);
        }
        svg.insertAdjacentHTML('beforeend', NIB);
        const pen = svg.lastElementChild, nib = pen.firstElementChild;
        const pos = { x: lb.x + lb.width + 160, y: lb.y + lb.height + 120 };
        const place = () => pen.setAttribute('transform', `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)})`);
        place();
        const T = gsap.timeline({ paused: true });
        const step = (k) => T.call(() => stepOn(ol, k));
        const moveTo = (x, y, d = 0.45) => T.to(pos, { x, y, duration: d, ease: 'power2.inOut', onUpdate: place });
        // un appui : la plume s'enfonce, un cercle rouge part du point
        const press = (x, y, at) => {
          const p0 = typeof at === 'number' ? at : T.duration();
          const r = el('circle', { class: 'sy-ring', cx: x, cy: y, r: 0, opacity: 0 }, svg);
          T.fromTo(r, { attr: { r: 4 }, opacity: 1 }, { attr: { r: 70 }, opacity: 0, duration: 0.42, ease: 'power2.out' }, p0);
          T.to(nib, { scale: 0.8, transformOrigin: '0% 100%', duration: 0.07, yoyo: true, repeat: 1, ease: 'power1.inOut' }, p0);
        };
        T.set(svg, { opacity: 1 });
        T.fromTo(guides, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'steps(3)' });
        T.to(pen, { opacity: 1, duration: 0.15 }, '<');

        if (L.k === 'plume' || L.k === 'marche') {
          // 1. l'axe : la plume le parcourt, il se dessine derrière elle
          step(0);
          polys.forEach((p, k) => {
            const pts = ptsOf(p), st = { p: 0 };
            moveTo(pts[0][0], pts[0][1], k ? 0.3 : 0.45);
            T.fromTo(st, { p: 0 }, { p: 1, duration: 0.55 + lens[k] / 2600, ease: 'power1.inOut', onUpdate() {
              const pt = p.getPointAtLength(st.p * lens[k]);
              pos.x = pt.x; pos.y = pt.y; place();
              p.style.strokeDashoffset = lens[k] * (1 - st.p);
            } });
          });
          // 2. la plume repasse : l'encre la suit, et chaque appui pose la forme de la plume
          step(1);
          const marche = L.k === 'marche';
          let slice = null, band = null, glisse = null;
          if (marche) {
            // la tranche 178–328 était 46 plus à droite : la lettre en deux, le milieu décalé
            band = q('tranche'); glisse = q('glisse');
            el('rect', { x: vb.x, y: -328, width: vb.width, height: 150 }, el('clipPath', { id: `syB${n}` }, defs));
            const out = el('clipPath', { id: `syO${n}` }, defs);
            el('rect', { x: vb.x, y: vb.y, width: vb.width, height: -328 - vb.y }, out);
            el('rect', { x: vb.x, y: -178, width: vb.width, height: vb.y + vb.height + 178 }, out);
            const outer = el('g', { 'clip-path': `url(#syO${n})` }, ink), inner = el('g', { 'clip-path': `url(#syB${n})` }, ink);
            slice = el('g', {}, inner);
            outer.appendChild(lettre);
            slice.appendChild(lettre.cloneNode(true));
            gsap.set(slice, { x: 46 });
            gsap.set([band, glisse], { opacity: 0 });
          }
          const stamps = plume ? $$('polygon', plume) : [];
          gsap.set(stamps, { opacity: 0 });
          // où tombe chaque appui : le point de l'axe le plus proche du centre de la forme
          const at = stamps.map((s) => {
            const c = ptsOf(s).reduce((m, pt, _, a) => [m[0] + pt[0] / a.length, m[1] + pt[1] / a.length], [0, 0]);
            let best = [1e12, 0, 0];
            polys.forEach((p, k) => {
              for (let d = 0; d <= lens[k]; d += 6) {
                const pt = p.getPointAtLength(d), e = (pt.x - c[0]) ** 2 + (pt.y - c[1]) ** 2;
                if (e < best[0]) best = [e, k, d];
              }
            });
            gsap.set(s, { svgOrigin: `${c[0]} ${c[1]}` });
            return { s, c, k: best[1], d: best[2] };
          });
          polys.forEach((p, k) => {
            const pts = ptsOf(p), dur = marche ? 0.5 + lens[k] / 3200 : 0.7 + lens[k] / 2400, s = { p: 0 };
            moveTo(pts[0][0], pts[0][1], 0.3);
            const t0 = T.duration();
            T.fromTo(s, { p: 0 }, { p: 1, duration: dur, ease: 'none', onUpdate() {
              const pt = p.getPointAtLength(s.p * lens[k]);
              pos.x = pt.x; pos.y = pt.y; place();
              mk[k].style.strokeDashoffset = (lens[k] + 1) * (1 - s.p);
            } }, t0);
            at.filter((a) => a.k === k).forEach((a) => {
              const w = t0 + dur * (a.d / lens[k]);
              T.fromTo(a.s, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.22, ease: 'back.out(2)' }, w);
              press(a.c[0], a.c[1], w);
            });
          });
          T.call(() => ink.removeAttribute('mask'));
          if (marche) {
            // la tranche glisse : la plume la prend et la tire de 46 vers la gauche
            T.to(band, { opacity: 1, duration: 0.25, ease: 'steps(3)' });
            moveTo(486, -253, 0.4);
            press(486, -253, '>');
            T.to(glisse, { opacity: 1, duration: 0.2, ease: 'steps(2)' }, '<');
            T.to(slice, { x: 0, duration: 0.6, ease: 'power2.inOut' }, '>+.08');
            T.to(pos, { x: 440, duration: 0.6, ease: 'power2.inOut', onUpdate: place }, '<');
            T.to([band, glisse], { opacity: 0.35, duration: 0.3, ease: 'steps(3)' }, '>+.2');
          }
          T.to([axe, plume].filter(Boolean), { opacity: 0.4, duration: 0.3, ease: 'steps(3)' }, '>+.1');
        } else {
          // le bloc : un rectangle noir tiré au curseur, puis on taille le blanc
          step(0);
          const bloc = q('bloc'), bx = +bloc.getAttribute('x'), by = +bloc.getAttribute('y'), bw = +bloc.getAttribute('width'), bh = +bloc.getAttribute('height');
          const m = el('mask', { id: `syM${n}`, maskUnits: 'userSpaceOnUse', x: vb.x, y: vb.y, width: vb.width, height: vb.height }, defs);
          el('rect', { x: vb.x, y: vb.y, width: vb.width, height: vb.height, fill: '#fff' }, m);
          // le bloc noir, au-dessus du rouge et de la lettre ; chaque coupe y ouvre un trou
          const cover = el('rect', { class: 'sy-cover', x: bx, y: by, width: 0, height: 0, mask: `url(#syM${n})` }, ink);
          gsap.set([bloc, lettre], { opacity: 0 });
          moveTo(bx, by, 0.45);
          press(bx, by, '>');
          T.to(cover, { attr: { width: bw, height: bh }, duration: 0.7, ease: 'power2.inOut' }, '>+.05');
          T.to(pos, { x: bx + bw, y: by + bh, duration: 0.7, ease: 'power2.inOut', onUpdate: place }, '<');
          T.set([bloc, lettre], { opacity: 1 });
          step(1);
          // les fentes : la plume les tire ; les coins : un appui chacun
          const cuts = [
            { r: [315, -506, 60, 0], to: { height: 212 }, from: [345, -500], end: [345, -300] },
            { r: [175, -380, 60, 0], to: { height: 260 }, from: [205, -374], end: [205, -126] },
            { r: [-6, -506, 0, 0], to: { width: 171, height: 171 }, from: [0, -500] },
            { r: [-6, 6, 0, 0], to: { width: 171, height: 171, y: -165 }, from: [0, 0] },
          ];
          cuts.forEach((c) => {
            const h = el('rect', { x: c.r[0], y: c.r[1], width: c.r[2], height: c.r[3], fill: '#000' }, m);
            moveTo(c.from[0], c.from[1], 0.35);
            press(c.from[0], c.from[1], '>');
            T.to(h, { attr: c.to, duration: c.end ? 0.45 : 0.3, ease: 'power2.inOut' }, '>+.05');
            if (c.end) T.to(pos, { x: c.end[0], y: c.end[1], duration: 0.45, ease: 'power2.inOut', onUpdate: place }, '<');
          });
          T.set(cover, { display: 'none' });
          T.to(bloc, { opacity: 0.3, duration: 0.3, ease: 'steps(3)' }, '>+.15');
        }
        // 3. la lettre : la plume s'en va
        step(2);
        T.to(pos, { x: lb.x + lb.width + 170, y: lb.y + lb.height + 110, duration: 0.45, ease: 'power2.in', onUpdate: place });
        T.to(pen, { opacity: 0, duration: 0.2 }, '>-.15');
        T.addLabel('net', '>+.35');
        // 4. le brut : la ligne rouge passe, la lettre derrière elle est brute
        T.call(() => stepOn(ol, 3), null, 'net');
        const x0 = lb.x - 40, x1 = lb.x + lb.width + 40, sw = { x: x0 };
        T.set(scan, { opacity: 1 }, 'net');
        T.fromTo(sw, { x: x0 }, { x: x1, duration: 0.95, ease: 'power1.inOut', onUpdate() {
          scan.setAttribute('x1', sw.x); scan.setAttribute('x2', sw.x);
          cR.setAttribute('x', sw.x); cR.setAttribute('width', vb.x + vb.width - sw.x);
          cL.setAttribute('width', sw.x - vb.x);
        } }, 'net');
        T.set(scan, { opacity: 0 });
        T.to(svg, { opacity: 0, duration: 0.3, ease: 'steps(3)' }, '>+1.7');
        return T;
      };

      const show = (k, play) => {
        if (tl) { tl.kill(); tl = null; }
        cur = k;
        const L = LETTRES[k];
        tabs.forEach((b, j) => { b.classList.toggle('on', j === k); b.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
        setText($('.sy-d', root), L.d);
        setText($('.sy-n', root), `${pad2(k + 1)} / ${pad2(LETTRES.length)}`);
        $$('li p', ol).forEach((p, j) => setText(p, [...L.st, ...FIN][j]));
        ol._k = -1;
        Promise.all([get(`${IMG}/${L.id}.svg`), get(`${IMG}/brut-${L.id}.svg`)]).then(([a, b2]) => {
          if (cur !== k) return;
          const svg = svgOf(a), brutD = svgOf(b2).querySelector('path').getAttribute('d');
          box.replaceChildren(svg);
          const T = build(L, svg, brutD);
          tl = T;
          if (!play) {
            // sans animation : la lettre construite, la construction en rouge par-dessus
            T.seek('net', false);
            stepOn(ol, 2);
            return;
          }
          T.eventCallback('onComplete', () => show((cur + 1) % LETTRES.length, true));
          if (seen) T.play();
        }).catch(() => {});
      };
      tabs.forEach((b) => b.addEventListener('click', () => show(+b.dataset.k, !REDUCED)));
      if (REDUCED) { ol.classList.add('flat'); near(root, () => show(0, false)); return; }
      whileSeen(root, () => {
        seen = true;
        if (!started) { started = true; show(0, true); } else if (tl) tl.play();
      }, () => { seen = false; if (tl) tl.pause(); }, 0.35);
      later(() => { if (tl) tl.kill(); });
    },
  };

  // ——————————————————————————————————————————————————————————————
  // HUIT STYLES : chaque mot d'exemple, net ; au défilement, la ligne rouge le fait passer en brut
  // ——————————————————————————————————————————————————————————————
  const styles = {
    html: (b, i) => `<ol class="sl" data-b="${i}">${TYPOS.styles.map((s, k) => {
      const vb = MOTS[s.f];
      return `<li class="sl-i">
        <div class="sl-h"><span class="mono">${pad2(k + 1)}</span><b>${esc(s.s)}</b>${s.src ? `<span class="mono sl-src">tiré de « ${esc(s.src)} »</span>` : ''}</div>
        <div class="sl-w" style="--w:${(vb[2] / 100).toFixed(3)}">
          <img class="sl-net" src="${IMG}/mots/${s.f}.svg" alt="« ${esc(s.ex)} » en Chimère ${esc(s.s)}, net" width="${Math.round(vb[2])}" height="${Math.round(vb[3])}" loading="lazy" decoding="async">
          <img class="sl-brut" src="${IMG}/mots/${s.f}Brut.svg" alt="« ${esc(s.ex)} » en Chimère ${esc(s.s)}, brut" loading="lazy" decoding="async">
          <span class="sl-ln" aria-hidden="true"><b class="mono">brut</b><b class="mono">net</b></span>
        </div>
        <p class="sl-r">${esc(s.r)}</p>
      </li>`;
    }).join('')}</ol>`,
    wire: (root) => {
      if (REDUCED) return;
      const rows = $$('.sl-w', root).map((w) => ({ w, a: $('.sl-net', w), b: $('.sl-brut', w), ln: $('.sl-ln', w), p: -1 }));
      onTick((vh) => {
        for (const r of rows) {
          const t = r.w.getBoundingClientRect().top;
          if (t > vh * 1.2 || t < -vh * 0.6) continue;
          const p = Math.round(clamp((vh * 0.8 - t) / (vh * 0.42)) * 1000) / 1000;
          if (p === r.p) continue;
          r.p = p;
          r.b.style.clipPath = `inset(-5% ${((1 - p) * 100).toFixed(1)}% -5% 0)`;
          r.a.style.clipPath = `inset(-5% 0 -5% ${(p * 100).toFixed(1)}%)`;
          r.ln.style.left = `${(p * 100).toFixed(1)}%`;
          r.ln.classList.toggle('on', p > 0.01 && p < 0.99);
        }
      });
    },
  };

  // ——————————————————————————————————————————————————————————————
  // LE MOTEUR DE COULÉE : squelette → tremblé → encré (cercle après cercle) → fondu (flou puis seuil, en direct)
  // → vectorisé (le contour et ses points). En boucle tant qu'on regarde.
  // ——————————————————————————————————————————————————————————————
  const coulee = {
    html: (b, i) => `<div class="cm" data-b="${i}">
      <figure class="fg cm-fg">
        <div class="cm-fr" role="img" aria-label="Le moteur de Coulée sur un h : squelette, tremblé, encré, fondu, vectorisé"><div class="cm-svg"></div></div>
        <figcaption class="mono"><span>${esc(TYPOS.mlettre)}</span><span class="cm-n">01 / ${pad2(TYPOS.metapes.length)}</span></figcaption>
      </figure>
      <ol class="st">${TYPOS.metapes.map((s, k) => `<li data-k="${k}"><span class="mono">${pad2(k + 1)}</span><p><b>${esc(s.t)}</b> : ${esc(s.d)}</p></li>`).join('')}</ol>
    </div>`,
    wire: (root) => {
      const box = $('.cm-svg', root), ol = $('.st', root), num = $('.cm-n', root), N = TYPOS.metapes.length;
      let T = null, seen = false;
      const make = (txt) => {
        const svg = svgOf(txt), n = ++uid, vb = svg.viewBox.baseVal;
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.classList.add('cm-s');
        const q = (s) => svg.querySelector(`[data-g="${s}"]`);
        q('fondu')?.remove(); // le fondu est refait en direct : flou, puis seuil
        const sq = $$('polyline', q('squelette')), tr = $$('polyline', q('tremble')), circ = $$('circle', q('cercles')), lettre = q('lettre');
        const defs = el('defs');
        svg.insertBefore(defs, svg.firstChild);
        const f = el('filter', { id: `cmF${n}`, x: vb.x, y: vb.y, width: vb.width, height: vb.height, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, defs);
        const blur = el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: 0 }, f);
        el('feFuncA', { type: 'discrete', tableValues: '0 1' }, el('feComponentTransfer', {}, f));
        const inkG = el('g', { filter: `url(#cmF${n})`, class: 'cm-ink' });
        q('cercles').before(inkG);
        const discs = circ.map((c) => el('circle', { cx: c.getAttribute('cx'), cy: c.getAttribute('cy'), r: c.getAttribute('r') }, inkG));
        // les points du contour vectorisé
        const aG = el('g', { class: 'cm-a' }, svg), s = 12;
        nodes(lettre.getAttribute('d')).forEach((p) => el('rect', { x: p[0] - s / 2, y: p[1] - s / 2, width: s, height: s }, aG));
        box.replaceChildren(svg);
        const lines = [...sq, ...tr], lens = lines.map((p) => p.getTotalLength());
        lines.forEach((p, k) => { p.style.strokeDasharray = lens[k]; p.style.strokeDashoffset = lens[k]; });
        gsap.set([...circ, ...discs, lettre, aG], { opacity: 0 });
        const t = gsap.timeline({ paused: true });
        const step = (k) => t.call(() => { stepOn(ol, k); setText(num, `${pad2(k + 1)} / ${pad2(N)}`); });
        const draw = (p, k, d, pos) => t.fromTo(p, { strokeDashoffset: lens[k] }, { strokeDashoffset: 0, duration: d, ease: 'power1.inOut' }, pos);
        t.set(svg, { opacity: 1 });
        t.set(lines, { opacity: 1 });
        step(0);
        sq.forEach((p, k) => draw(p, k, 0.8, k ? '<+.15' : '>'));
        step(1);
        t.to(sq, { opacity: 0.25, duration: 0.25, ease: 'steps(3)' }, '>+.1');
        tr.forEach((p, k) => draw(p, sq.length + k, 0.7, k ? '<+.12' : '<'));
        step(2);
        t.to(circ, { opacity: 1, duration: 0.04, stagger: 0.014, ease: 'none' }, '>+.15');
        t.to(discs, { opacity: 1, duration: 0.04, stagger: 0.014, ease: 'none' }, '<+.05');
        t.to(lines, { opacity: 0, duration: 0.25 }, '>-.3');
        step(3);
        t.to(circ, { opacity: 0.18, duration: 0.25, ease: 'steps(3)' }, '>+.2');
        t.fromTo(blur, { attr: { stdDeviation: 0 } }, { attr: { stdDeviation: 22 }, duration: 0.95, ease: 'power2.inOut' }, '<');
        step(4);
        t.to(lettre, { opacity: 1, duration: 0.2, ease: 'steps(2)' }, '>+.3');
        t.to([inkG, ...circ], { opacity: 0, duration: 0.2, ease: 'steps(2)' }, '<');
        t.to(aG, { opacity: 1, duration: 0.25, ease: 'steps(3)' }, '>+.1');
        t.addLabel('fin');
        t.to(aG, { opacity: 0, duration: 0.25, ease: 'steps(3)' }, '>+1.4');
        t.to(svg, { opacity: 0, duration: 0.3, ease: 'steps(3)' }, '>+1');
        t.set([inkG], { opacity: 1 });
        t.eventCallback('onComplete', () => t.restart());
        return t;
      };
      const start = () => get(`${IMG}/coulee-h.svg`).then((txt) => {
        if (T) return;
        T = make(txt);
        if (REDUCED) { T.seek('fin', false); ol.classList.add('flat'); return; }
        if (seen) T.play();
      }).catch(() => {});
      if (REDUCED) { near(root, start); return; }
      near(root, () => get(`${IMG}/coulee-h.svg`), '120% 0px');
      whileSeen(root, () => { seen = true; if (T) T.play(); else start(); }, () => { seen = false; if (T) T.pause(); }, 0.35);
      later(() => { if (T) T.kill(); });
    },
  };

  // ——————————————————————————————————————————————————————————————
  // SEPT ÉCRITURES : « cigarette » dans chacune ; le mot s'écrit en entrant à l'écran
  // ——————————————————————————————————————————————————————————————
  const ecritures = {
    html: (b, i) => `<ol class="ec" data-b="${i}">${TYPOS.ecr.map((e, k) => {
      const vb = MOTS[e.f];
      return `<li class="ec-i">
        <div class="ec-w ${REDUCED ? '' : 'w'}" style="--w:${(vb[2] / 100).toFixed(3)}"><img src="${IMG}/mots/${e.f}.svg" alt="« ${esc(e.ex)} » en Coulée ${esc(e.n)}" width="${Math.round(vb[2])}" height="${Math.round(vb[3])}" loading="lazy" decoding="async"><i class="ec-pen" aria-hidden="true"></i></div>
        <div class="ec-t"><span class="mono">${pad2(k + 1)} · ${esc(e.n)}</span><p>${esc(e.t)}</p></div>
      </li>`;
    }).join('')}</ol>`,
    wire: (root) => {
      if (REDUCED) return;
      const o = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        o.unobserve(e.target);
        const w = e.target, img = $('img', w), pen = $('.ec-pen', w);
        const go = () => {
          w.classList.remove('w');
          const opt = { duration: 1150, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'both' };
          img.animate([{ clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% 0% -20% 0)' }], opt);
          pen.animate([{ left: '0%', opacity: 1 }, { left: '100%', opacity: 1, offset: 0.92 }, { left: '100%', opacity: 0 }], opt);
        };
        if (img.complete && img.naturalWidth) go(); else { img.loading = 'eager'; img.addEventListener('load', go, { once: true }); }
      }), { threshold: 0.6 });
      $$('.ec-w', root).forEach((w) => o.observe(w));
      later(() => o.disconnect());
    },
  };

  return { blocks: { stylo, styles, coulee, ecritures }, wireTitle };
}
