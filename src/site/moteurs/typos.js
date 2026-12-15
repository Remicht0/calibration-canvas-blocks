// « Chimère & Coulée » (décembre 2026, refait) : un projet à part, ouvert depuis « just one / a cigarette ».
// Tout est en vectoriel, tiré des polices de Rémi par glyphes.py : la page ne charge aucune police,
// donc aucune lettre ne peut manquer ou arriver en retard.
// Le titre change de police, une lettre à la fois. Les huit styles passent du net au brut au défilement.
// Une même construction pour les deux familles (construire.js) : le squelette, l'outil, la lettre, puis le brut ;
// Coulée encre le même squelette. Les sept écritures montent à l'écran comme les titres du site.
import { TYPOS } from './typos-data.js';
import { TITRE, MOTS } from './typos-titre.js';
import { construire } from './construire.js';

const IMG = '/img/p/chimere-coulee';

// ——— le titre : une police par lettre (hauteur d'x = 100 unités), l'esperluette en Geist ———
const VB0 = -168, VBH = 222;
const glyphe = (g, c) => `<svg class="tt" data-c="${c}" viewBox="0 ${VB0} ${g.w} ${VBH}" style="width:${(g.w / VBH).toFixed(3)}em" aria-hidden="true"><path d="${g.d}"/></svg>`;
export const titreTypos = () => {
  const [a, b] = TITRE;
  return `<span class="tt-w" aria-hidden="true"><span class="tt-l">${a.map((g, k) => glyphe(g, 'chimère'[k])).join('')}<span class="tt-amp">&amp;</span></span>`
    + `<span class="tt-l">${b.map((g, k) => glyphe(g, 'coulée'[k])).join('')}</span></span><span class="sr">chimère &amp; coulée</span>`;
};

// ——— les lettres construites : la règle de chaque outil (unités de la fonte) et ses quatre étapes ———
// plume : largeur w, épaisseur t, angle a ; trait : un carré de w, et la tranche y0–y1 qui glisse de dx ;
// bloc : le bloc (x, y, l, h), les fentes (x1, y1, x2, y2, bout) de sw, le coin r ; encre : le flou du fondu ; nom : l'onglet
const LA_LETTRE = ['La lettre', 'Le contour du fichier .otf, puis la lettre pleine.'];
const LE_BRUT = ['Le brut', 'Le bord est recalculé, comme une encre passée à la photocopie.'];
const CHIMERE = [
  { id: 'onciale-a', k: 'plume', w: 178, t: 60, a: 30, st: [['Le squelette', 'Le chemin de la main : une ligne, sans épaisseur.'], ['La plume', 'Large de 178, tenue à 30°. Elle repasse le squelette : les pleins et les déliés viennent seuls.'], LA_LETTRE, LE_BRUT] },
  { id: 'textura-n', k: 'plume', w: 172, t: 17, a: 40, st: [['Le squelette', 'Deux fûts et leurs crochets.'], ['La plume plate', 'Large de 172, tenue à 40° : les têtes et les pieds sortent en losange.'], LA_LETTRE, LE_BRUT] },
  { id: 'marche-e', k: 'trait', w: 140, t: 140, a: 0, glisse: [-328, -178, -46, 560], trace: [[440, -70], [160, -70], [0, -250], [160, -430], [440, -430], [440, -250], [60, -250]], st: [['Le squelette', 'Des traits droits, des angles vifs.'], ['Le trait carré', 'Un trait de 140 aux bouts carrés habille le squelette. Puis la tranche du milieu glisse de 46 vers la gauche.'], LA_LETTRE, LE_BRUT] },
  { id: 'bloc-a', k: 'bloc', bloc: [0, -500, 470, 500], sw: 48, r: 165, fentes: [[345, -540, 345, -300, 'butt'], [205, -350, 205, -150, 'round']], st: [['Le bloc', 'Un bloc noir, plein. Ici, pas de trait : on dessine le blanc.'], ['Le blanc', 'Deux fentes de 48, puis deux coins arrondis de 165.'], LA_LETTRE, LE_BRUT] },
].map((l) => ({ ...l, nom: TYPOS.lettres.find((x) => x.id === l.id).t }));
const COULEE = [
  { id: 'coulee-h', k: 'encre', flou: 14, nom: 'Coulée Ondule', st: [['Le squelette', 'Le même que pour Chimère. Puis il tremble, comme une main.'], ['L’encre', 'Une goutte par point du trait, de ×0,55 à ×1,6.'], ['Le fondu', 'Un flou de 14, puis un seuil : les gouttes se fondent en un trait.'], ['La lettre', 'Vectorisée, puis le fichier .otf.']] },
];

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
  // un bloc qui joue tant qu'il est à l'écran
  const whileSeen = (node, onSeen, onHidden, threshold = 0.3) => {
    const o = new IntersectionObserver(([e]) => (e.isIntersecting ? onSeen() : onHidden()), { threshold });
    o.observe(node);
    later(() => o.disconnect());
  };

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
  // CONSTRUIRE UNE LETTRE (Chimère : quatre lettres, Coulée : un h) : la même mise en page que l'affiche de la série,
  // la lettre à gauche, ses quatre étapes à droite avec leurs barres. Elle joue tant qu'on la regarde, puis passe à la suivante.
  // ——————————————————————————————————————————————————————————————
  const construction = (LS, label) => ({
    html: (b, i) => {
      const N = LS[0].st.length;
      const tabs = LS.length > 1
        ? LS.map((l, k) => `<button type="button" data-k="${k}" class="${k ? '' : 'on'}" aria-pressed="${k ? 'false' : 'true'}">${esc(l.nom)}</button>`).join('')
        : `<span class="on">${esc(LS[0].nom)}</span>`;
      return `<div class="cs" data-b="${i}">
        <figure class="fg cs-fg">
          <div class="cs-tabs mono">${tabs}</div>
          <div class="cs-fr" role="img" aria-label="${esc(label)}"><div class="cs-svg"></div></div>
        </figure>
        <div class="cs-st">
          <p class="mono af-k"><span class="af-n">01</span> / ${pad2(N)}</p>
          <div class="af-bars" aria-hidden="true">${LS[0].st.map(() => '<i><b></b></i>').join('')}</div>
          <ol class="af-ol">${LS[0].st.map(([h, t], k) => `<li><span class="mono">${pad2(k + 1)}</span><h3>${esc(h)}</h3><p>${esc(t)}</p></li>`).join('')}</ol>
        </div>
      </div>`;
    },
    wire: (root) => {
      const box = $('.cs-svg', root), ol = $('.af-ol', root), num = $('.af-n', root), bars = $$('.af-bars b', root), tabs = $$('.cs-tabs button', root);
      let cur = -1, run = null, seen = false, started = false, gen = 0;
      near(root, () => LS.forEach((l) => { get(`${IMG}/${l.id}.svg`); if (l.k !== 'encre') get(`${IMG}/brut-${l.id}.svg`); }), '120% 0px');
      const bar = (j, v) => { const b = bars[j]; if (b && b._v !== v) { b._v = v; b.style.transform = `scaleX(${v.toFixed(3)})`; } };
      const ro = new ResizeObserver(() => run && run.resize());
      ro.observe(box);
      const show = (k, play) => {
        if (run) { run.T.kill(); run = null; }
        cur = k;
        const L = LS[k], g = ++gen;
        tabs.forEach((b, j) => { b.classList.toggle('on', j === k); b.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
        $$('li', ol).forEach((li, j) => { setText($('h3', li), L.st[j][0]); setText($('p', li), L.st[j][1]); });
        ol._k = -1;
        stepOn(ol, 0);
        setText(num, '01');
        bars.forEach((_, j) => bar(j, 0));
        Promise.all([get(`${IMG}/${L.id}.svg`), L.k === 'encre' ? null : get(`${IMG}/brut-${L.id}.svg`)]).then(([a, b2]) => {
          if (g !== gen) return;
          const svg = svgOf(a);
          box.replaceChildren(svg);
          const step = (j) => { stepOn(ol, j); setText(num, pad2(j + 1)); };
          run = construire(svg, L, gsap, { brutD: b2 ? svgOf(b2).querySelector('path').getAttribute('d') : null, step });
          const { T } = run, m = run.marks();
          if (!play) {
            // sans animation : la lettre finie, nette, sur ses lignes
            T.seek(T.labels.net - 0.05, false); // juste avant que la ligne du brut n'apparaisse
            return;
          }
          // les barres suivent la timeline : pleine avant l'étape, qui se remplit pendant, vide après
          T.eventCallback('onUpdate', () => {
            const t = T.time();
            for (let j = 0; j < bars.length; j++) bar(j, clamp((t - m[j]) / Math.max(0.01, m[j + 1] - m[j])));
          });
          T.eventCallback('onComplete', () => show((cur + 1) % LS.length, true));
          if (seen) T.play();
        }).catch(() => {});
      };
      tabs.forEach((b) => b.addEventListener('click', () => show(+b.dataset.k, !REDUCED)));
      later(() => { ro.disconnect(); if (run) run.T.kill(); });
      if (REDUCED) { root.classList.add('flat'); ol.classList.add('flat'); near(root, () => show(0, false)); return; }
      whileSeen(root, () => {
        seen = true;
        if (!started) { started = true; show(0, true); } else if (run) run.T.play();
      }, () => { seen = false; if (run) run.T.pause(); }, 0.35);
    },
  });
  const stylo = construction(CHIMERE, 'Construction d’une lettre de Chimère : le squelette, l’outil du style, la lettre, puis sa version brute');
  const coulee = construction(COULEE, 'Construction d’un h de Coulée : le squelette qui tremble, les gouttes d’encre, le fondu, puis la lettre');

  // ——————————————————————————————————————————————————————————————
  // HUIT STYLES : chaque mot d'exemple, net ; au défilement, une ligne le fait passer en brut
  // ——————————————————————————————————————————————————————————————
  const styles = {
    html: (b, i) => `<ol class="sl" data-b="${i}">${TYPOS.styles.map((s, k) => {
      const vb = MOTS[s.f];
      return `<li class="sl-i">
        <div class="sl-h"><span class="mono">${pad2(k + 1)}</span><b>${esc(s.s)}</b></div>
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
          // près des bords, l'étiquette qui n'a plus la place s'efface (rien ne dépasse de l'écran)
          r.ln.classList.toggle('l', p < 0.15);
          r.ln.classList.toggle('r', p > 0.85);
        }
      });
    },
  };

  // ——————————————————————————————————————————————————————————————
  // SEPT ÉCRITURES : « lorem ipsum » dans chacune ; le mot monte de sous sa ligne en se redressant
  // (la montée des titres du site), puis son nom et sa règle suivent
  // ——————————————————————————————————————————————————————————————
  const ecritures = {
    html: (b, i) => `<ol class="ec" data-b="${i}">${TYPOS.ecr.map((e, k) => {
      const vb = MOTS[e.f];
      return `<li class="ec-i">
        <div class="ec-w" style="--w:${(vb[2] / 100).toFixed(3)}"><img src="${IMG}/mots/${e.f}.svg" alt="« ${esc(e.ex)} » en Coulée ${esc(e.n)}" width="${Math.round(vb[2])}" height="${Math.round(vb[3])}" loading="lazy" decoding="async"></div>
        <div class="ec-t"><span class="mono">${pad2(k + 1)} · ${esc(e.n)}</span><p>${esc(e.t)}</p></div>
      </li>`;
    }).join('')}</ol>`,
    wire: (root) => {
      const its = $$('.ec-i', root);
      if (REDUCED) { its.forEach((li) => li.classList.add('on', 'flat')); return; }
      const o = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        o.unobserve(e.target);
        const li = e.target, img = $('img', li);
        // le mot ne monte qu'une fois dessiné : sinon il arriverait vide
        if (img.complete && img.naturalWidth) li.classList.add('on');
        else { img.loading = 'eager'; img.addEventListener('load', () => li.classList.add('on'), { once: true }); }
      }), { threshold: 0.5 });
      its.forEach((li) => o.observe(li));
      later(() => o.disconnect());
    },
  };

  return { blocks: { stylo, styles, coulee, ecritures }, wireTitle };
}
