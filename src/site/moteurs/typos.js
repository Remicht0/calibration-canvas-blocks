// « Chimère & Coulée » (décembre 2026, refait) : un projet à part, ouvert depuis « just one / a cigarette ».
// Tout est en vectoriel, tiré des polices de Rémi par glyphes.py : la page ne charge aucune police,
// donc aucune lettre ne peut manquer ou arriver en retard.
// Le titre change de police, une lettre à la fois. Les huit styles passent du net au brut au défilement.
// Une même construction pour les deux familles (construire.js, recettes.js) : une lettre par style, tracée par la main,
// du squelette au brut ; Coulée encre le squelette. Les sept écritures montent à l'écran comme les titres du site.
import { TYPOS } from './typos-data.js';
import { TITRE, MOTS } from './typos-titre.js';
import { scene } from './construire.js';
import { CHIMERE, COULEE, SOURCES } from './recettes.js';

const IMG = '/img/p/chimere-coulee';

// ——— le titre : une police par lettre (hauteur d'x = 100 unités), l'esperluette en Geist ———
const VB0 = -168, VBH = 222;
const glyphe = (g, c) => `<svg class="tt" data-c="${c}" viewBox="0 ${VB0} ${g.w} ${VBH}" style="width:${(g.w / VBH).toFixed(3)}em" aria-hidden="true"><path d="${g.d}"/></svg>`;
export const titreTypos = () => {
  const [a, b] = TITRE;
  return `<span class="tt-w" aria-hidden="true"><span class="tt-l">${a.map((g, k) => glyphe(g, 'chimère'[k])).join('')}<span class="tt-amp">&amp;</span></span>`
    + `<span class="tt-l">${b.map((g, k) => glyphe(g, 'coulée'[k])).join('')}</span></span><span class="sr">chimère &amp; coulée</span>`;
};

const CONS = `${IMG}/cons`;

export function blocsTypos(K) {
  const { $, $$, esc, pad2, REDUCED, onTick, near, later, clamp, gsap, stepOn, setText } = K;
  const cache = {};
  const get = (u) => cache[u] || (cache[u] = fetch(u).then((r) => (r.ok ? r.text() : Promise.reject(r.status))));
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
    // venu de l'index, le titre arrive en vol (projet.js, volTypos) : il ne remonte pas en plus
    if (main.dataset.vol !== '1') {
      gsap.from(ls, { yPercent: 115, rotation: 12, transformOrigin: '0% 100%', duration: 0.8, ease: 'expo.out', stagger: 0.03, delay: 0.05 });
      gsap.from($('.tt-amp', t), { yPercent: 115, duration: 0.8, ease: 'expo.out', delay: 0.26 });
    }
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
    }, main.dataset.vol === '1' ? 3400 : 1600);
    later(() => { clearTimeout(t0); clearInterval(id); o.disconnect(); });
  };

  // ——————————————————————————————————————————————————————————————
  // CONSTRUIRE UNE LETTRE (Chimère : huit styles, Coulée : sept écritures) : la lettre à gauche, ses étapes à droite
  // avec leurs barres. Elle joue tant qu'on la regarde, puis passe à la suivante. La scène garde ses lignes d'une lettre
  // à l'autre (construire.js) ; ce que fait la main pour chaque lettre est dans recettes.js.
  // ——————————————————————————————————————————————————————————————
  const lettreDe = (l) => l.id.split('-')[1];
  const barres = (L) => L.st.map(() => '<i><b></b></i>').join('');
  const items = (L) => L.st.map(([h, t], k) => `<li><span class="mono">${pad2(k + 1)}</span><h3>${esc(h)}</h3><p>${esc(t)}</p></li>`).join('');
  const construction = (LS, label) => ({
    html: (b, i) => `<div class="cs" data-b="${i}">
        <figure class="fg cs-fg">
          <div class="cs-tabs mono">${LS.map((l, k) => `<button type="button" data-k="${k}" class="${k ? '' : 'on'}" aria-pressed="${k ? 'false' : 'true'}">${esc(l.nom)}<i>${esc(lettreDe(l))}</i></button>`).join('')}</div>
          <div class="cs-fr" role="img" aria-label="${esc(label)}"><div class="cs-svg"></div></div>
          <figcaption class="mono cs-src">${esc(SOURCES[LS[0].src])}</figcaption>
        </figure>
        <div class="cs-st">
          <p class="mono af-k"><span class="af-n">01</span> / <span class="af-t">${pad2(LS[0].st.length)}</span></p>
          <div class="af-bars" aria-hidden="true" style="--n:${LS[0].st.length}">${barres(LS[0])}</div>
          <ol class="af-ol">${items(LS[0])}</ol>
        </div>
      </div>`,
    wire: (root) => {
      const box = $('.cs-svg', root), ol = $('.af-ol', root), num = $('.af-n', root), tot = $('.af-t', root), barsEl = $('.af-bars', root);
      const tabsEl = $('.cs-tabs', root), tabs = $$('.cs-tabs button', root), src = $('.cs-src', root);
      let cur = -1, run = null, seen = false, started = false, gen = 0, sc = null, bars = [];
      const parsed = {};
      const data = (id) => parsed[id] || (parsed[id] = get(`${CONS}/${id}.json`).then((t) => JSON.parse(t)));
      near(root, () => { data(LS[0].id); data(LS[1].id); }, '120% 0px');
      const bar = (j, v) => { const b = bars[j]; if (b && b._v !== v) { b._v = v; b.style.transform = `scaleX(${v.toFixed(3)})`; } };
      const ro = new ResizeObserver(() => sc && sc.resize());
      ro.observe(box);
      // l'onglet choisi glisse dans la rangée (sur téléphone, elle défile de côté) sans faire bouger la page
      const reveal = (b) => {
        const l = b.offsetLeft - tabsEl.offsetLeft, r = l + b.offsetWidth, w = tabsEl.clientWidth, x = tabsEl.scrollLeft;
        if (l < x + 8 || r > x + w - 8) tabsEl.scrollTo({ left: Math.max(0, l - (w - b.offsetWidth) / 2), behavior: REDUCED ? 'auto' : 'smooth' });
      };
      const show = (k, play) => {
        if (run) { run.T.kill(); run = null; }
        if (!sc) sc = scene(box, gsap);
        cur = k;
        const L = LS[k], g = ++gen;
        tabs.forEach((b, j) => { b.classList.toggle('on', j === k); b.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
        if (tabs[k] && tabsEl.scrollWidth > tabsEl.clientWidth) reveal(tabs[k]);
        setText(src, SOURCES[L.src]);
        // les étapes de cette lettre : leur nombre change d'une lettre à l'autre
        ol.innerHTML = items(L);
        ol._k = -1;
        barsEl.innerHTML = barres(L);
        barsEl.style.setProperty('--n', L.st.length);
        bars = $$('b', barsEl);
        setText(tot, pad2(L.st.length));
        setText(num, '01');
        stepOn(ol, 0);
        data(L.id).then((D) => {
          if (g !== gen) return;
          const step = (j) => { stepOn(ol, j); setText(num, pad2(j + 1)); };
          run = sc.play(L, D, { onStep: step });
          if (!play) { run.statique(); return; }
          const { T } = run, m = run.marks();
          // une main sûre : la lettre se joue un peu plus vite que son geste, et les plus longues davantage
          T.timeScale(Math.min(1.6, Math.max(1.15, T.duration() / 17)));
          root.dataset.dur = (T.duration() / T.timeScale()).toFixed(1);
          // les barres suivent la timeline : pleine avant l'étape, qui se remplit pendant, vide après
          T.eventCallback('onUpdate', () => {
            const t = T.time();
            for (let j = 0; j < bars.length; j++) bar(j, clamp((t - m[j]) / Math.max(0.01, m[j + 1] - m[j])));
          });
          T.eventCallback('onComplete', () => show((cur + 1) % LS.length, true));
          if (seen) T.play();
          data(LS[(k + 1) % LS.length].id);
        }).catch(() => {});
      };
      tabs.forEach((b) => b.addEventListener('click', () => show(+b.dataset.k, !REDUCED)));
      later(() => { ro.disconnect(); if (sc) sc.kill(); });
      if (REDUCED) { root.classList.add('flat'); ol.classList.add('flat'); near(root, () => show(0, false)); return; }
      whileSeen(root, () => {
        seen = true;
        if (!started) { started = true; show(0, true); } else if (run) run.T.play();
      }, () => { seen = false; if (run) run.T.pause(); }, 0.35);
    },
  });
  const stylo = construction(CHIMERE, 'Construction d’une lettre de chacun des huit styles de Chimère : le squelette, l’outil du style, la lettre, puis sa version brute');
  const coulee = construction(COULEE, 'Construction d’une lettre de chacune des sept écritures de Coulée : le squelette qui tremble, les gouttes d’encre, le fondu, puis la lettre');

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
