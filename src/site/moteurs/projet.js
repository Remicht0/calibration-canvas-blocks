// Porté du labo de la refonte (décembre 2026) : voir src/site/README.md.
import { gsap, SplitText } from './gsap.js';
// Étape 7 — la fiche projet (v2 : on comprend la construction, de A à Z).
// projet.html#p=<slug>. La tête en teinte pleine (celle de la liste), le titre qui monte lettre à lettre,
// une couverture qui s'ouvre, le fil rouge en trois temps (le sujet, l'idée, la fabrication), puis les chapitres.
// Chaque chapitre : un repère, un titre, une explication courte, et un bloc qui montre le travail.
// Le grand bouge de façon fluide (vidéo pilotée au défilement, construction, avant/après) ;
// le petit s'imprime en pavés (24, 12, 6 px), comme le header. Sans animation : tout est posé, rien ne colle.
import { FICHES } from './fiches.js';
import { DPR, mk, clamp, printText } from './liste-fx.js';
import { shown, take } from './passage.js';
import { blocsCigarette, quad } from './cigarette.js';
import { blocsTypos, titreTypos } from './typos.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
// longueur des sections collantes : chaque bloc garde ses proportions, mais on défile 40 % de moins
// (vh : hauteur prévue du bloc, écran collant compris ; seul le défilement au-delà de cet écran est raccourci)
const LEN = 0.6;
const hv = (vh) => Math.round(100 + (vh - 100) * LEN);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#pj');
const LV = [24, 12, 6], STEP = 48;
const io3 = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad2 = (n) => String(n).padStart(2, '0');
const tc = (s) => `${pad2(Math.floor(s / 60))}:${pad2(Math.floor(s % 60))}`;
const preload = (srcs) => srcs.forEach((s) => { const im = new Image(); im.src = s; });

// ——————————————————————————————————————————————————————————————
// LE GABARIT
// ——————————————————————————————————————————————————————————————
const media = (it) => (it.video
  ? `<video data-src="${it.src}" muted loop playsinline preload="none" aria-label="${esc(it.cap)}"></video>`
  : `<img data-src="${it.src}" alt="${esc(it.cap)}" decoding="async">`);
const fig = (it, cls = '', style = '') => `
  <figure class="fg ${it.cut ? 'cut' : ''} ${it.big ? 'big' : ''} ${it.px ? 'px' : ''} ${it.w / it.h < 0.75 ? 'tall' : ''} ${it.ph ? 'ph' : ''} ${cls}" style="--r:${(it.w / it.h).toFixed(4)};${style}">
    <div class="fr wait" style="aspect-ratio:${it.w} / ${it.h}">${media(it)}</div>
    ${it.cap ? `<figcaption class="mono">${esc(it.cap)}</figcaption>` : ''}
  </figure>`;
// la liste des étapes d'un bloc piloté au défilement : un repère, une phrase ; l'étape en cours est pleine
const steps = (list, cls = '') => `<ol class="st ${cls}">${list.map((s, k) => `
  <li data-k="${k}"><span class="mono">${esc(s.m || pad2(k + 1))}</span><p>${esc(s.txt)}</p></li>`).join('')}</ol>`;

// Chaque bloc : html(b, i) et, au besoin, wire(el, b) pour l'animer. data-b = son numéro.
const BLOCK = {
  row: { html: (b) => `<div class="b-row ${b.wrap ? 'wrap' : ''}">${b.items.map((it) => fig(it)).join('')}</div>` },
  stack: { html: (b) => `<div class="b-stack">${b.items.map((it) => fig(it)).join('')}</div>` },
  band: { html: (b) => `<div class="b-band">${fig(b.item, 'pad')}</div>` },
  wide: { html: (b) => `<div class="b-wide">${fig(b.item)}</div>` },
  solo: { html: (b) => `<div class="b-solo">${fig(b.item, '', `grid-column:${b.col}`)}</div>` },
  strip: { html: (b) => `<div class="b-strip" style="--c:${b.cols}">${b.items.map((it) => fig(it)).join('')}</div>` },
  mosaic: { html: (b) => `<div class="b-mosaic">${b.items.map((it) => fig(it, '', `grid-column:${it.col};margin-top:${it.mt || 0}`)).join('')}</div>` },
  loops: { html: (b) => `<div class="b-loops" style="--c:${b.items.length}">${b.items.map((it) => fig(it)).join('')}</div>` },
  float: { html: (b) => `<div class="b-float">${b.items.map((it) => fig(it)).join('')}</div>` },
  phones: { html: (b) => `<div class="b-phones">${b.items.map((it) => fig(it, 'ph')).join('')}${fig(b.side)}</div>` },
  stamp: { html: (b, i) => `<div class="b-stamp" data-b="${i}">
      <div class="stp">
        <div class="stp-sheet" tabindex="0" role="button" aria-label="La feuille : appuie pour tamponner l’emblème"><canvas></canvas></div>
        <div class="stp-ui mono"><span>Encre<span class="stp-ink">${'<i></i>'.repeat(9)}</span></span><span><button type="button" class="stp-re">Réencrer</button> · <button type="button" class="stp-cl">Effacer</button></span></div>
      </div>${fig(b.side)}</div>`, wire: (el) => stamp(el) },
  // une suite d'images rejouée au défilement (le plongeon, le film en dix images)
  scrub: {
    html: (b, i) => (REDUCED
      ? `<div class="b-strip" style="--c:5">${b.frames.map((f, k) => fig({ src: f, w: b.w, h: b.h, px: b.px, cap: b.steps ? '' : (k ? '' : b.cap) })).join('')}</div>${b.steps ? steps(b.steps, 'flat') : ''}${b.side ? `<div class="b-row" style="margin-top:8vh;width:40%;margin-left:auto">${fig(b.side)}</div>` : ''}`
      : `<div class="scrub ${b.side ? '' : 'solo'}" data-b="${i}" style="--h:${hv(b.vh || 270)}vh">
      <div class="scrub-pin">
        <figure class="fg scrub-fr ${b.px ? 'px' : ''}" style="--r:${(b.w / b.h).toFixed(4)}"><div class="fr" style="aspect-ratio:${b.w} / ${b.h}"><img alt="${esc(b.cap)}" src="${b.frames[0]}"></div>
          <figcaption class="scrub-ui mono"><span>${esc(b.cap)}</span><span class="scrub-tl">${'<i></i>'.repeat(b.frames.length)}</span><span>${esc(b.unit || 'Image')} <b class="scrub-n">${esc(b.labels ? b.labels[0] : '01')}</b>${b.labels ? '' : ` / ${pad2(b.frames.length)}`}</span></figcaption></figure>
        ${b.side ? `<div class="scrub-side">${fig(b.side)}</div>` : ''}
        ${b.steps ? steps(b.steps) : ''}
      </div></div>`),
    wire: scrub,
  },
  // une vidéo pilotée au défilement : le défilement est la tête de lecture
  scrubv: {
    html: (b, i) => (REDUCED
      ? `<div class="sv flat" data-b="${i}"><figure class="fg sv-fr"><div class="fr" style="aspect-ratio:${b.w} / ${b.h}${b.bg ? `;background:${b.bg}` : ''}"><video src="${b.src}" muted playsinline controls preload="metadata" aria-label="${esc(b.cap)}"></video></div>
          <figcaption class="mono">${esc(b.cap)}</figcaption></figure>${steps(b.steps, 'flat')}</div>`
      : `<div class="sv" data-b="${i}" style="--h:${hv(b.vh || 400)}vh">
      <div class="sv-pin">
        <figure class="fg sv-fr" style="--r:${(b.w / b.h).toFixed(4)}"><div class="fr" style="aspect-ratio:${b.w} / ${b.h}${b.bg ? `;background:${b.bg}` : ''}"><video muted playsinline preload="none" aria-label="${esc(b.cap)}"></video></div>
          <figcaption class="sv-ui mono"><span>${esc(b.cap)}</span><span class="sv-bar"><i></i>${b.steps.map((s) => `<b style="left:${(100 * s.t / b.dur).toFixed(2)}%"></b>`).join('')}</span><span class="sv-tc">${b.fps ? `Image 01 / ${pad2(Math.round(b.dur * b.fps))}` : `${tc(0)} / ${tc(b.dur)}`}</span></figcaption></figure>
        ${steps(b.steps)}
      </div></div>`),
    wire: scrubv,
  },
  // la construction : l'image, puis ses contours, puis ses points (et un gros plan)
  build: {
    html: (b, i) => `<div class="bd ${REDUCED ? 'flat' : ''} ${b.svg ? 'has-svg' : ''}" data-b="${i}" data-s="${b.steps[0].s}" style="--h:${hv(b.vh || 80 * (b.steps.length + 1))}vh;--bbg:${b.bg || 'transparent'}">
      <div class="bd-pin">
        <figure class="fg bd-fg" style="--r:${(b.w / b.h).toFixed(4)}"><div class="bd-fr" style="aspect-ratio:${b.w} / ${b.h}">
          <div class="bd-z"><img class="bd-im" data-src="${b.img}" alt="${esc(b.cap)}">${b.trait ? `<img class="bd-tr" data-src="${b.trait}" alt="">` : ''}${b.svg ? '<div class="bd-svg"></div>' : ''}</div>
          ${b.zoom ? `<img class="bd-zm" data-src="${b.zoom.src}" alt="">` : ''}
        </div>
        <figcaption class="mono"><span>${esc(b.cap)}</span>${b.svg ? `<span class="bd-lg"><i class="sq"></i>point d’ancrage${b.handles ? ' <i class="hd"></i>poignée' : ''}</span>` : ''}</figcaption></figure>
        ${steps(b.steps)}
      </div></div>`,
    wire: build,
  },
  // avant / après : la photo, puis la maquette montée par-dessus
  ba: {
    html: (b, i) => (REDUCED
      ? `<div class="b-ba-flat">${b.pairs.map((p) => `<div class="b-row">${fig({ src: p.a, w: b.w, h: b.h, cap: `${b.la} : ${p.cap}` })}${fig({ src: p.b, w: b.w, h: b.h, cap: b.lb })}</div>`).join('')}</div>${steps(b.steps, 'flat')}`
      : `<div class="ba${b.large ? ' large' : ''}${b.bas ? ' bas' : ''}" data-b="${i}" style="--h:${hv(b.vh || 100 * b.pairs.length + 60)}vh">
      <div class="ba-pin">
        <figure class="fg ba-fg" style="--r:${(b.w / b.h).toFixed(4)}"><div class="ba-fr" style="aspect-ratio:${b.w} / ${b.h}">
          <img class="ba-a" src="${b.pairs[0].a}" alt="${esc(b.la)}"><img class="ba-b" src="${b.pairs[0].b}" alt="${esc(b.lb)}">
          <span class="ba-ln start"><b class="mono ba-la">${esc(b.la)}</b><b class="mono ba-lb">${esc(b.lb)}</b></span>
        </div><figcaption class="mono"><span class="ba-cap">${esc(b.pairs[0].cap)}</span><span class="cy-n">01 / ${pad2(b.pairs.length)}</span></figcaption></figure>
        ${steps(b.steps)}
      </div></div>`),
    wire: ba,
  },
  // le vocabulaire : chaque picto, détouré ; au survol (ou au toucher), son tracé
  vocab: {
    html: (b, i) => `<div class="b-vocab" data-b="${i}">${b.items.map((it) => `
      <figure class="fg vc" tabindex="0" aria-label="${esc(it.cap)} : forme pleine, puis tracé">
        <div class="fr wait"><img data-src="${it.a}" alt="${esc(it.cap)}" decoding="async"><img class="vc-b" data-src="${it.b}" alt="" decoding="async"></div>
        <figcaption class="mono">${esc(it.cap)}</figcaption></figure>`).join('')}</div>`,
    wire: (el) => vocab(el),
  },
  cycle: {
    html: (b, i) => `<div class="b-cycle ${b.ms ? 'fast' : ''}" data-b="${i}">${b.sets.map((s, k) => `
      <figure class="fg cy" data-set="${k}" style="--r:${(s.w / s.h).toFixed(4)};${s.col ? `grid-column:${s.col};margin-top:${s.mt || 0}` : ''}">
        <div class="fr wait" style="aspect-ratio:${s.w} / ${s.h}"><img data-src="${s.frames[0]}" alt="${esc(s.cap)}" decoding="async"></div>
        <figcaption class="mono">${esc(s.cap)}<span class="cy-n">${pad2(1)} / ${pad2(s.frames.length)}</span></figcaption>
      </figure>`).join('')}</div>`,
    wire: cycle,
  },
  // le film entier, avec son : il démarre muet à l'écran, le son se met d'un geste ; les étapes servent de chapitres
  film: {
    html: (b, i) => `<div class="fm" data-b="${i}">
      <figure class="fg fm-fg" style="--r:${(b.w / b.h).toFixed(4)}"><div class="fm-fr" style="aspect-ratio:${b.w} / ${b.h}">
        <video playsinline muted preload="none" poster="${b.poster}" aria-label="${esc(b.cap)}"></video>
        <button type="button" class="fm-big mono">Lire le film</button></div>
        <figcaption class="sv-ui fm-ui mono">
          <button type="button" class="fm-pp">Lire</button>
          <span class="sv-bar fm-bar" role="slider" tabindex="0" aria-label="Position dans le film" aria-valuemin="0" aria-valuemax="${Math.round(b.dur)}" aria-valuenow="0"><i></i>${b.steps.map((s) => `<b style="left:${(100 * s.t / b.dur).toFixed(2)}%"></b>`).join('')}</span>
          <span class="sv-tc fm-tc">${tc(0)} / ${tc(Math.round(b.dur))}</span>
          <button type="button" class="fm-snd" aria-pressed="false">Son coupé</button>
        </figcaption></figure>
      <ol class="st fm-st">${b.steps.map((s, k) => `
        <li data-k="${k}"><button type="button" class="mono" aria-label="Aller à ${tc(s.t)}">${tc(s.t)}</button><p>${esc(s.txt)}</p></li>`).join('')}</ol>
    </div>`,
    wire: film,
  },
  // un logo et un parcours en quelques temps (Augure)
  parcours: { html: (b) => `<div class="b-parc ${b.wide ? 'w8' : ''}">${fig(b.item)}${steps(b.steps, 'flat')}</div>` },
  // la plume : chaque barbe est un instant du chant ; au défilement, elles poussent une à une le long de la tige
  plume: {
    html: (b, i) => `<div class="pl ${REDUCED ? 'flat' : ''}" data-b="${i}" style="--h:${hv(b.vh || 320)}vh">
      <div class="pl-pin">
        <figure class="fg pl-fg"><div class="pl-fr"><canvas aria-label="${esc(b.cap)}" role="img"></canvas></div>
          <figcaption class="sv-ui mono"><span>${esc(b.cap)}</span><span class="sv-bar"><i></i></span><span class="sv-tc pl-n">Barbe 0 / 0</span></figcaption></figure>
        ${steps(b.steps, 'row')}
      </div></div>`,
    wire: plume,
  },
  travel: {
    html: (b, i) => `<div class="travel" data-b="${i}" style="--h:${hv(b.vh || 420)}vh"><div class="travel-pin">
      <div class="travel-tr">${b.items.map((f) => fig({ src: f, w: b.w, h: b.h, cap: '' })).join('')}</div>
      <div class="travel-ui mono"><span>${esc(b.unit || 'Plan')} <b class="tv-n">01</b> / ${pad2(b.items.length)}</span><span class="travel-bar"><i></i></span><span>${esc(b.cap || '')}</span></div>
    </div></div>`,
    wire: (el) => travel(el),
  },
};

const cover = (f) => {
  const c = f.cover;
  if (c.t === 'fold') return '';
  if (c.t === 'quad' || c.t === 'none') return '';
  return `<figure class="fg pj-cv" data-place="${c.place}"><div class="fr" style="aspect-ratio:${c.w} / ${c.h}">${c.video
    ? `<video src="${c.src}" muted loop playsinline autoplay preload="auto" aria-label="${esc(c.cap)}"></video>`
    : `<img src="${c.src}" alt="${esc(c.cap)}">`}</div><figcaption class="mono">${esc(c.cap)}</figcaption></figure>`;
};

const FIL = ['Le sujet', 'L’idée', 'La fabrication'];
// une page à part, ouverte depuis un projet (Chimère & Coulée, depuis « just one / a cigarette ») : hors de l'index
// et du compteur, et sans lien de retour vers ce projet
const MAIN = FICHES.filter((x) => !x.sous);
let B = []; // les blocs de la fiche en cours, par numéro
const render = (f) => {
  const up = f.sous ? FICHES.find((x) => x.slug === f.sous) : null, i = MAIN.indexOf(up || f), nx = MAIN[(i + 1) % MAIN.length];
  const place = f.cover.t === 'fold' ? 'fold' : f.cover.place;
  // le bandeau vers une autre fiche, sauf si c'est déjà le projet suivant : un seul lien en bas, pas deux
  // (« just one / a cigarette » → Chimère & Coulée : le projet suivant dit « les typos de la série »)
  const lien = f.lien && f.lien.href !== `/projet/${nx.slug}`;
  // les trois infos de la tête : type, année, cadre (ou, pour une page à part, ses propres libellés)
  const ml = f.ml || ['Type', 'Année', 'Cadre'];
  B = [];
  main.dataset.body = f.body;
  main.dataset.slug = f.slug;
  main.style.setProperty('--tbg', f.tint[0]);
  main.style.setProperty('--tfg', f.tint[1]);
  main.style.setProperty('--acc', f.acc || f.tint[0]);
  document.title = `${f.t} — MIRE, Rémi Marty`;
  main.innerHTML = `
    <section class="pj-head c-${place}">
      <p class="pj-n mono"><span>${up ? esc(f.k) : `(${f.n}) / ${pad2(MAIN.length)}`}</span><a href="/#ls">← Index</a></p>
      ${place === 'droite' ? cover(f) : ''}
      <h1 class="pj-t">${place === 'typos' ? titreTypos() : f.tl}</h1>
      <div class="pj-meta">
        ${(f.mv || [f.k, f.y, f.c]).map((v, k) => `<dl><dt class="mono">${ml[k]}</dt><dd class="pr0">${esc(v)}</dd></dl>`).join('')}
        <p class="pj-d pr0">${esc(f.d)}</p>
      </div>
    </section>
    ${place === 'pleine' ? `<section class="pj-full">${cover(f)}</section>` : ''}
    ${place === 'quad' ? quad(esc) : ''}
    ${place === 'fold' ? `<section class="fold" style="--h:${hv(220)}vh"><div class="fold-pin"><div class="fold-st">${f.cover.volets.map((s, k) => `<div class="v"><img src="${s}" alt="Volet ${k + 1}"><i></i></div>`).join('')}</div>
      <p class="fold-cap mono">${esc(f.cover.cap)}</p><p class="fold-ct mono">Défile : il se déplie</p></div></section>` : ''}
    ${f.fil ? `<section class="pj-fil"><h2 class="mono">Le fil rouge</h2><ol>${f.fil.map((t, k) => `
      <li><span class="mono">(${'ABC'[k]}) ${FIL[k]}</span><p class="pr1">${esc(t)}</p></li>`).join('')}</ol></section>` : ''}
    ${f.ch.map((c, k) => {
      const n = B.push(c.b) - 1;
      return `
    <section class="pj-ch ${k % 2 ? 'alt' : ''}" data-t="${c.b.t}"${c.id ? ` id="${c.id}"` : ''}>
      <header>${c.k === '' ? '' : `<span class="pj-k mono">${esc(c.k ?? `(${pad2(k + 1)})`)}</span>`}<h2 class="pj-h">${esc(c.h)}</h2></header>
      ${c.p || c.note ? `<div class="pj-x">${c.p ? `<p class="pj-p">${esc(c.p)}</p>` : ''}${c.note ? `<p class="pj-note mono">${esc(c.note)}</p>` : ''}</div>` : ''}
      <div class="pj-b">${BLOCK[c.b.t].html(c.b, n)}</div>
    </section>`;
    }).join('')}
    ${lien ? `<section class="pj-up" id="typos"><a href="${f.lien.href}">
      <span class="mono">${esc(f.lien.k)}</span><b>${esc(f.lien.t)} <span class="ar">→</span></b></a></section>` : ''}
    ${f.credits ? `<section class="pj-cr"><p class="mono">${esc(f.credits)}</p></section>` : '<section class="pj-cr"></section>'}
    <a class="pj-next" href="/projet/${nx.slug}"${f.lien && !lien ? ' id="typos"' : ''} style="--nbg:${nx.tint[0]};--nfg:${nx.tint[1]}">
      <span class="mono"><span>${f.lien && !lien ? `Projet suivant · ${esc(f.lien.k)}` : 'Projet suivant'}</span><span>(${nx.n})</span></span>
      <b>${nx.t} <span class="ar">→</span></b>
    </a>`;
};

// ——————————————————————————————————————————————————————————————
// LE MOTEUR : un seul tour de rAF, des « tickers » branchés sur le défilement
// ——————————————————————————————————————————————————————————————
let ticks = [], cleanups = [], dirty = true, lastY = -1;
const onTick = (fn) => ticks.push(fn);
const later = (fn) => cleanups.push(fn);
addEventListener('resize', () => { dirty = true; ticks.forEach((t) => t.size && t.size()); });
// Les animations suivent un défilement amorti (sy), pas le défilement brut : un cran de molette
// devient un glissé de ~0,3 s au lieu d'un saut. Un grand saut (ancre, changement de fiche) est suivi d'un coup.
// off : l'écart entre le défilement réel et l'amorti, à ajouter aux positions mesurées à l'écran.
const TAU = 90; // ms
let sy = -1, off = 0, lastT = 0;
const loop = (now) => {
  requestAnimationFrame(loop);
  const y = scrollY, dt = Math.min(64, now - lastT || 16);
  lastT = now;
  if (y === lastY && sy === y && !dirty) return;
  const d = y - sy;
  sy = REDUCED || sy < 0 || Math.abs(d) < 0.5 || Math.abs(d) > innerHeight * 2.5 ? y : sy + d * (1 - Math.exp(-dt / TAU));
  off = y - sy;
  lastY = y; dirty = false;
  const vh = innerHeight;
  for (const t of ticks) t(vh);
};
requestAnimationFrame(loop);
// progression d'une section collante : 0 quand elle touche le haut, 1 quand elle le quitte
const prog = (el, vh) => { const r = el.getBoundingClientRect(); return clamp(-(r.top + off) / Math.max(1, r.height - vh)); };
// une section proche de l'écran (pour ne rien calculer ni charger trop tôt)
const near = (el, fn, margin = '150% 0px') => {
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: margin });
  o.observe(el);
  later(() => o.disconnect());
};
// Le site sert ses vidéos sans « Range » (réponse 200 entière) : le navigateur ne peut pas y sauter
// à un instant et retombe à 0. Chargée en entier dans un Blob, une vidéo devient navigable partout.
// Une seule fois par vidéo et par visite ; si le chargement échoue, on garde l'adresse d'origine.
// « fresh » : la vidéo est déjà en cours de lecture en flux direct ; sans cache, la copie n'attend pas
// que ce premier téléchargement se termine (Chrome met en file deux requêtes sur la même adresse).
const blobs = new Map();
const asBlob = (src, fresh) => {
  if (!blobs.has(src)) {
    blobs.set(src, fetch(src, fresh ? { cache: 'no-store' } : undefined).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((bl) => URL.createObjectURL(bl)).catch(() => src));
  }
  return blobs.get(src);
};
const canSeek = (v, t) => {
  const s = v.seekable;
  for (let i = 0; i < s.length; i++) if (t >= s.start(i) - 0.01 && t <= s.end(i) + 0.01) return true;
  return false;
};
// la série « just one / a cigarette » : ses blocs (le RAW, l'atelier, les lettres), dans cigarette.js
const CG = blocsCigarette({ $, $$, esc, pad2, hv, REDUCED, onTick, near, later, prog, clamp, gsap, stepOn: (ol, k) => stepOn(ol, k), setText: (el, t) => setText(el, t) });
Object.assign(BLOCK, CG.blocks);
// la page « Chimère & Coulée » : les typos en vectoriel et leur construction, dans typos.js et construire.js
const TP = blocsTypos({ $, $$, esc, pad2, hv, REDUCED, onTick, near, later, prog, clamp, gsap, stepOn: (ol, k) => stepOn(ol, k), setText: (el, t) => setText(el, t) });
Object.assign(BLOCK, TP.blocks);

// l'étape en cours d'une liste : pleine ; les autres en retrait
// un texte n'est réécrit que s'il change (une écriture inutile oblige le navigateur à refaire la mise en page)
const setText = (el, s) => { if (el && el._t !== s) { el._t = s; el.textContent = s; } };
const stepOn = (ol, k) => {
  if (!ol || ol._k === k) return;
  ol._k = k;
  $$('li', ol).forEach((li, j) => { li.classList.toggle('on', j === k); li.classList.toggle('past', j < k); });
};

// ——————————————————————————————————————————————————————————————
// L'IMPRESSION : la petite image arrive en pavés de 24, puis 12, puis 6 px, puis nette
// ——————————————————————————————————————————————————————————————
const ready = (el) => new Promise((res) => {
  if (el.tagName === 'VIDEO') {
    if (el.readyState >= 2) return res();
    el.addEventListener('loadeddata', res, { once: true });
    el.addEventListener('error', res, { once: true });
  } else {
    if (el.complete && el.naturalWidth) return (el.decode ? el.decode().catch(() => {}) : Promise.resolve()).then(res);
    el.addEventListener('load', () => (el.decode ? el.decode().catch(() => {}) : Promise.resolve()).then(res), { once: true });
    el.addEventListener('error', res, { once: true });
  }
});
const load = (el) => {
  if (!el || !el.dataset.src || el.getAttribute('src')) return;
  if (el.tagName === 'VIDEO') el.preload = 'auto';
  el.src = el.dataset.src;
};
const capOf = (fr) => fr.parentElement.querySelector(':scope > figcaption');
function print(fr, el) {
  const reveal = () => {
    fr.classList.remove('wait');
    if (el.tagName === 'VIDEO' && fr.dataset.vis === '1') el.play().catch(() => {});
    const cap = capOf(fr);
    if (cap && !REDUCED && cap.textContent.trim()) printText(cap, getComputedStyle(cap).color, 0.34);
  };
  const r = fr.getBoundingClientRect(), W = r.width, H = r.height;
  const iw = el.naturalWidth || el.videoWidth, ih = el.naturalHeight || el.videoHeight;
  if (REDUCED || !W || !iw) return reveal();
  const cs = getComputedStyle(el), fit = cs.objectFit;
  // l'image peut avoir une marge intérieure (les pictos) : on imprime dans sa boîte de contenu
  const pl = parseFloat(cs.paddingLeft) || 0, pt = parseFloat(cs.paddingTop) || 0;
  const bw = W - 2 * pl, bh = H - 2 * pt;
  const s = fit === 'contain' ? Math.min(bw / iw, bh / ih) : Math.max(bw / iw, bh / ih);
  const dw = iw * s, dh = ih * s, dx = pl + (bw - dw) / 2, dy = pt + (bh - dh) / 2;
  const cv = mk(Math.round(W * DPR), Math.round(H * DPR)), g = cv.getContext('2d');
  cv.className = 'pv';
  fr.appendChild(cv);
  const lv = LV.map((p) => {
    const c = mk(Math.ceil(W / p), Math.ceil(H / p)), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(el, dx / p, dy / p, dw / p, dh / p);
    return [p, c];
  });
  let k = 0;
  const step = () => {
    if (k >= lv.length) { cv.remove(); return reveal(); }
    const [p, c] = lv[k++];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(c, 0, 0, c.width, c.height, 0, 0, Math.round(c.width * p * DPR), Math.round(c.height * p * DPR));
    if (k === 1) fr.classList.add('inked');
    setTimeout(step, STEP);
  };
  step();
}
let holdTo = 0; // jusqu'à quand la couverture attend le titre qui vole (head)
function wireFigures(root) {
  const frs = $$('.fr.wait', root);
  const nearO = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    nearO.unobserve(e.target);
    $$('[data-src]', e.target).forEach(load);
  }), { rootMargin: '120% 0px' });
  const see = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    see.unobserve(e.target);
    const el = e.target.querySelector('img, video');
    $$('[data-src]', e.target).forEach(load);
    // venue de l'index, la couverture attend que le titre soit posé (holdTo), puis s'imprime image après image
    const k = Math.max(0, $$('.pj-quad .fr', root).indexOf(e.target));
    ready(el).then(() => {
      const d = holdTo - performance.now();
      if (d > 0) setTimeout(() => print(e.target, el), d + k * 110);
      else print(e.target, el);
    });
  }), { threshold: 0.18 });
  frs.forEach((fr) => { nearO.observe(fr); see.observe(fr); });
  // les vidéos jouent à l'écran, s'arrêtent hors de l'écran
  const play = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target.querySelector('video');
    if (!v) return;
    e.target.dataset.vis = e.isIntersecting ? '1' : '0';
    if (e.isIntersecting && !e.target.classList.contains('wait')) v.play().catch(() => {});
    else if (!e.isIntersecting) v.pause();
  }), { threshold: 0.1 });
  $$('.fr', root).forEach((fr) => { if (fr.querySelector('video[data-src]')) play.observe(fr); });
  // les textes (fil rouge, explications) s'impriment en entrant
  const txt = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    txt.unobserve(e.target);
    e.target.style.visibility = '';
    printText(e.target, getComputedStyle(e.target).color, 0.38);
  }), { threshold: 0.5 });
  if (!REDUCED) $$('.pr1, .pj-p', root).forEach((el) => { el.style.visibility = 'hidden'; txt.observe(el); });
  later(() => { nearO.disconnect(); see.disconnect(); play.disconnect(); txt.disconnect(); });
}

// ——————————————————————————————————————————————————————————————
// LA TÊTE : le titre monte lettre à lettre, les infos s'impriment, la couverture s'ouvre
// ——————————————————————————————————————————————————————————————
// L'ordre de départ des lettres qui volent. Les lettres d'une ligne partent ensemble : avec une courbe aussi raide,
// le moindre décalage entre elles les étirait en escalier. Une ligne part un rien après celle du dessus, ici (la
// fiche) et plus encore là-bas (la vue agrandie) : une lettre qui passe à la ligne suivante (le « a » de « a
// cigarette » sur un grand écran) a fini de glisser quand la ligne d'en dessous arrive, elle ne la croise pas.
// a, b : pour chaque lettre, [haut, hauteur] au départ et à l'arrivée.
const VOL = { d: 1.15, t0: 0.08, pas: 0.07, leve: 0.06 }; // leve : chaque lettre monte un instant avant de glisser
function departs(a, b) {
  const ligne = (r) => { let n = -1, top = -1e9; return r.map(([y, h]) => { if (y > top + h * 0.5) { n++; top = y; } return n; }); };
  const la = ligne(a), lb = ligne(b);
  return la.map((n, k) => VOL.t0 + (2 * n + lb[k]) * VOL.pas);
}

// arr : ce que la vue agrandie de l'accueil a laissé (passage.js) ; la fiche reprend là où elle s'est arrêtée
function head(f, arr) {
  const t = $('.pj-t', main), cv = $('.pj-head .pj-cv .fr', main), root = document.documentElement;
  holdTo = 0;
  main.dataset.vol = '';
  // le fond et le titre peints par le <head> (PJ_PRE) s'effacent quand la vraie fiche est posée
  const unveil = () => { root.classList.remove('pj-pre'); const s = document.getElementById('pj-pre'); if (s) s.remove(); };
  if (REDUCED || !window.gsap) return unveil();
  let wait = 0, flown = false;
  // venue de la vue agrandie : chaque lettre part de sa place là-bas et rejoint le grand titre
  // la page des typos : son titre est dessiné (des SVG), typos.js le fait monter
  const svgT = f.cover.place === 'typos';
  if (arr && arr.g && window.SplitText && !svgT) {
    const sp = new SplitText(t, { type: 'chars', charsClass: 'ch' }), ch = sp.chars.filter((c) => c.textContent.trim());
    if (ch.length === arr.g.c.length) {
      // les lettres partent d'en dessous de la tête : elle ne les coupe pas pendant le trajet
      const hd = $('.pj-head', main);
      hd.style.overflow = 'visible';
      hd.style.zIndex = '2';
      setTimeout(() => { hd.style.overflow = ''; hd.style.zIndex = ''; }, 1800);
      const rg = document.createRange();
      const ns = ch.map((c) => { rg.selectNodeContents(c); return rg.getBoundingClientRect(); });
      const dep = departs(arr.g.c.map((o) => [o[1], o[3]]), ns.map((n) => [n.top, n.height]));
      ch.forEach((c, k) => {
        const n = ns[k], b = c.getBoundingClientRect(), o = arr.g.c[k];
        gsap.set(c, { transformOrigin: `${n.left - b.left}px ${n.top - b.top}px`, x: o[0] - n.left, y: o[1] - n.top, scale: o[3] / n.height });
        gsap.to(c, { y: 0, duration: VOL.d, ease: 'expo.inOut', delay: dep[k] });
        gsap.to(c, { x: 0, scale: 1, duration: VOL.d, ease: 'expo.inOut', delay: dep[k] + VOL.leve });
      });
      // les quatre affiches (just one / a cigarette) s'impriment une fois le titre posé, pas sous lui
      if (f.cover.place === 'quad') holdTo = performance.now() + (Math.max(...dep) + VOL.leve + VOL.d) * 1000;
      later(() => sp.revert());
      // la barre, le repère et la couverture arrivent après le titre (projet.css, html.pj-arr)
      root.classList.add('pj-arr');
      setTimeout(() => root.classList.remove('pj-arr'), 2600);
      flown = true;
      wait = 620;
    } else sp.revert();
  }
  // la page des typos : chaque lettre vole en Geist jusqu'au titre dessiné, puis passe dans sa typo
  if (arr && arr.g && svgT && volTypos(t, arr, f)) {
    root.classList.add('pj-arr');
    setTimeout(() => root.classList.remove('pj-arr'), 2600);
    flown = true;
    wait = 1200;
  }
  // sinon le titre monte lettre à lettre
  if (!flown && window.SplitText && !svgT) {
    const sp = new SplitText(t, { type: 'lines,chars', linesClass: 'lm', charsClass: 'ch' });
    gsap.from(sp.chars, { yPercent: 112, rotation: 14, transformOrigin: '0% 100%', duration: 0.8, ease: 'expo.out', stagger: 0.018, delay: 0.05 });
    later(() => sp.revert());
  }
  const prs = $$('.pr0', main);
  prs.forEach((el) => { el.style.visibility = 'hidden'; });
  document.fonts.ready.then(() => prs.forEach((el, k) => setTimeout(() => {
    el.style.visibility = '';
    printText(el, f.tint[1], 0.4);
  }, 260 + wait + k * 70)));
  if (cv) {
    gsap.fromTo(cv, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.inOut', delay: 0.12 + wait / 1000 });
    gsap.fromTo(cv.firstElementChild, { scale: 1.18 }, { scale: 1, duration: 1.2, ease: 'expo.out', delay: 0.12 + wait / 1000 });
  }
  unveil();
}

// Chimère & Coulée : le titre de la vue agrandie est en Geist, celui de la fiche est dessiné, une typo par lettre.
// Le titre vole en Geist, en mot (sans trou entre les lettres), jusqu'à la place du titre dessiné : à sa hauteur d'x,
// sur ses lignes de base. Puis le geste de « une lettre, une typo » (la série, cigarette.js) : de gauche à droite,
// chaque lettre Geist sort par le haut, la sienne monte du bas en se redressant, et la ligne se recale à mesure
// (la lettre qui change pousse les suivantes), sans qu'aucune ne passe sur une autre. L'esperluette reste en Geist :
// elle glisse à sa place et prend sa taille.
const MONTE = 250, PENTE = 14; // d'où monte la lettre dessinée (unités de la lettre) ; son inclinaison au départ
function volTypos(t, arr, f) {
  const els = $$('.tt, .tt-amp', t), g = arr.g, c = g.c;
  const chars = [...g.lines.join('')].filter((x) => x.trim());
  if (els.length !== c.length || chars.length !== c.length) return false;
  const FAM = 'Geist, system-ui, sans-serif', sx = scrollX, sy0 = scrollY;
  const svgs = els.map((el) => el.tagName.toLowerCase() === 'svg');
  // la couche des lettres Geist : dans la page (elle défile avec), au-dessus de la tête. Chaque lettre a sa fenêtre
  // (la boîte de la ligne) ; à l'intérieur, la lettre elle-même (b), qui en sort par le haut
  const lay = document.createElement('div');
  lay.className = 'tt-vol';
  lay.setAttribute('aria-hidden', 'true');
  const sp = chars.map((ch, k) => {
    const o = c[k], s = document.createElement('span'), b = document.createElement('b');
    s.style.cssText = `left:${o[0] + sx}px;top:${o[1] + sy0}px;font:${+g.fw} ${+g.fs}px/${o[3]}px ${FAM};color:${f.tint[1]}`;
    if (!svgs[k]) s.className = 'amp';
    b.textContent = ch;
    s.append(b, document.createElement('i')); // i : un repère de hauteur nulle, posé sur la ligne de base
    lay.appendChild(s);
    return s;
  });
  document.body.appendChild(lay);
  // les lettres dessinées attendent sous leur ligne ; l'esperluette, cachée, attend la sienne
  const poser = (on) => els.forEach((el, k) => {
    if (svgs[k]) {
      el.classList.toggle('tt-mt', on);
      el.firstElementChild.style.transform = on ? `translateY(${MONTE}px) rotate(${PENTE}deg)` : '';
    } else el.style.opacity = on ? '0' : '';
  });
  poser(true);
  main.dataset.vol = '1';
  const VB = 168 / 222; // la ligne de base dans la boîte d'une lettre dessinée (typos.js : viewBox 0 -168 w 222)
  const hd = $('.pj-head', main), st = { t: 0 };
  const fin = () => {
    gsap.killTweensOf(sp);
    gsap.killTweensOf(st);
    lay.remove();
    hd.style.overflow = '';
    hd.style.zIndex = '';
    poser(false);
  };
  const go = () => {
    if (!lay.isConnected) return;
    const cx = document.createElement('canvas').getContext('2d');
    cx.font = `${+g.fw} 100px ${FAM}`;
    const xr = (cx.measureText('x').actualBoundingBoxAscent || 53) / 100; // la hauteur d'x de Geist
    const D = VOL.d, L = VOL.leve, E = 'expo.inOut', n = sp.length;
    hd.style.overflow = 'visible';
    hd.style.zIndex = '2';
    const R = els.map((el) => el.getBoundingClientRect()), Rs = R.find((r, k) => svgs[k]);
    const kk = ((100 / 222) * Rs.height) / (xr * g.fs); // la lettre Geist, à la hauteur d'x des lettres dessinées
    const u = 222 / Rs.height; // des pixels aux unités des lettres dessinées
    const lag = departs(c.map((o) => [o[1], o[3]]), R.map((r) => [r.top, r.height]));
    // les lignes du titre, et la ligne de base de chacune
    const ln = [], Y = [];
    let li = -1, top = -1e9;
    R.forEach((r, k) => {
      if (r.top > top + r.height * 0.5) { li++; top = r.top; }
      ln.push(li);
      if (svgs[k] && Y[li] === undefined) Y[li] = r.top + VB * r.height;
    });
    // où se pose le mot Geist : au début de chaque ligne du titre, avec les écarts qu'il avait là-bas, mis à l'échelle
    const gx = [], base = [], dw = [];
    cx.font = `${+g.fw} ${+g.fs}px ${FAM}`;
    const ink = [], encre = (k) => ink[ln[k]] ?? (ink[ln[k]] = cx.measureText(chars.filter((x, i) => ln[i] === ln[k]).join('')).actualBoundingBoxAscent);
    sp.forEach((s, k) => {
      const sr = s.getBoundingClientRect();
      base.push(s.lastChild.getBoundingClientRect().top - sr.top);
      if (svgs[k]) s.style.clipPath = `inset(${Math.max(0, base[k] - encre(k) - 2).toFixed(1)}px -400% 0 -400%)`;
      gx.push(k && ln[k] === ln[k - 1] ? gx[k - 1] + (c[k][0] - c[k - 1][0]) * kk : R[k].left);
    });
    // ce que chaque lettre, en passant dans sa typo, ajoute à la ligne : la poussée des suivantes
    for (let k = 0; k < n; k++) dw.push(k + 1 < n && ln[k + 1] === ln[k] ? R[k + 1].left - R[k].left - (gx[k + 1] - gx[k]) : 0);
    sp.forEach((s, k) => {
      const o = c[k], y0 = o[1] + base[k];
      s.style.transformOrigin = `0px ${base[k]}px`;
      s.firstChild.style.transformOrigin = `0px ${base[k]}px`;
      gsap.to(s, { y: Y[ln[k]] - y0, duration: D, ease: E, delay: lag[k] });
      gsap.to(s, { x: gx[k] - o[0], scale: kk, duration: D, ease: E, delay: lag[k] + L });
    });
    // l'esperluette : sa place et sa taille dans le titre
    const ka = svgs.indexOf(false);
    let ax = 0, ay = 0, as = 1;
    if (ka >= 0) {
      const rg = document.createRange();
      rg.selectNodeContents(els[ka]);
      const b = rg.getBoundingClientRect(), fa = parseFloat(getComputedStyle(els[ka]).fontSize) / g.fs;
      ax = b.left;
      ay = b.top + base[ka] * fa;
      as = fa / kk;
    }
    // le geste, lettre après lettre (les temps de la série : sortie .5 s, montée .95 s qui part .14 s après).
    // La place se fait d'abord (.3 s) : la lettre dessinée monte dans un creux, sans passer sur la suivante
    const W0 = Math.max(...lag) + L + D * 0.66, PAS = 0.065, SORT = 0.5, DEC = 0.14, MON = 0.95, PLACE = 0.3;
    const sortie = gsap.parseEase('power3.in'), montee = gsap.parseEase('expo.out'), place = gsap.parseEase('power3.out');
    const at = (k) => W0 + k * PAS, END = at(n - 1) + DEC + MON;
    const m = new Array(n).fill(0), e = new Array(n).fill(0), last = new Array(n).fill('');
    const draw = () => {
      const tt = st.t;
      if (tt < W0) return;
      for (let k = 0; k < n; k++) {
        m[k] = montee(clamp((tt - at(k) - DEC) / MON));
        e[k] = place(clamp((tt - at(k)) / PLACE));
      }
      let push = 0;
      for (let k = 0; k < n; k++) {
        if (k && ln[k] !== ln[k - 1]) push = 0;
        const out = sortie(clamp((tt - at(k)) / SORT)), s = sp[k];
        if (svgs[k]) {
          // la lettre Geist, poussée, sort par le haut ; la lettre dessinée monte du bas, poussée elle aussi
          // jusqu'à ce que les précédentes aient fini de changer
          let rest = 0;
          for (let i = k - 1; i >= 0 && ln[i] === ln[k]; i--) rest += dw[i] * (1 - e[i]);
          const key = `${push.toFixed(1)}|${out.toFixed(3)}|${m[k].toFixed(4)}|${rest.toFixed(1)}`;
          if (key !== last[k]) {
            last[k] = key;
            s.firstChild.style.transform = `translate(${(push / kk).toFixed(2)}px, ${(-out * 100).toFixed(2)}%)`;
            els[k].firstElementChild.style.transform = m[k] >= 1 ? '' : `translate(${(-rest * u).toFixed(1)}px, ${((1 - m[k]) * MONTE).toFixed(1)}px) rotate(${((1 - m[k]) * PENTE).toFixed(2)}deg)`;
          }
        } else {
          // l'esperluette glisse de sa place dans le mot Geist à la sienne dans le titre
          const p = m[k], x0 = gx[k] + push, key = `${x0.toFixed(1)}|${p.toFixed(4)}`;
          if (key !== last[k]) {
            last[k] = key;
            s.firstChild.style.transform = `translate(${((x0 + (ax - x0) * p - gx[k]) / kk).toFixed(2)}px, ${(((ay - Y[ln[k]]) * p) / kk).toFixed(2)}px) scale(${(1 + (as - 1) * p).toFixed(4)})`;
          }
        }
        push += dw[k] * e[k];
      }
    };
    gsap.to(st, { t: END, duration: END, ease: 'none', onUpdate: draw, onComplete: fin });
  };
  // Geist est déjà là (la vue agrandie l'utilisait) ; sinon, on l'attend un instant
  const ok = document.fonts ? document.fonts.load(`${+g.fw} 100px Geist`) : Promise.resolve();
  Promise.race([ok, new Promise((r) => setTimeout(r, 400))]).then(go, go);
  later(fin);
  return true;
}

// la couverture pleine : elle part des marges et finit bord à bord
function fullCover() {
  const s = $('.pj-full', main);
  if (!s) return;
  const fr = $('.fr', s), v = $('video', s);
  if (v) { const o = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.05 }); o.observe(s); later(() => o.disconnect()); }
  if (REDUCED) return;
  let lastP = -1;
  const t = (vh) => {
    const r = s.getBoundingClientRect(), p = io3(clamp((vh - r.top - off) / (vh * 0.9)));
    if (p === lastP) return;
    lastP = p;
    const m = Math.max(16, Math.min(32, innerWidth * 0.022)) * (1 - p);
    fr.style.clipPath = `inset(0 ${m.toFixed(1)}px)`;
    fr.firstElementChild.style.transform = `scale(${(1.08 - 0.08 * p).toFixed(4)})`;
  };
  t.size = () => { lastP = -1; };
  onTick(t);
}

// ——————————————————————————————————————————————————————————————
// CHAMPITHÈQUE : le livret se déplie en zigzag
// ——————————————————————————————————————————————————————————————
function fold(f) {
  const sec = $('.fold', main);
  if (!sec) return;
  const st = $('.fold-st', sec), vs = $$('.v', st), sh = $$('.v i', st), ct = $('.fold-ct', sec);
  const n = vs.length, ratio = f.cover.w / f.cover.h, open = () => Math.cos((innerWidth < 820 ? 55 : 0) * Math.PI / 180);
  let pw = 0, ph = 0;
  const size = () => {
    pw = Math.min((innerWidth * 0.9) / (n * open()), innerHeight * 0.74 * ratio);
    ph = pw / ratio;
    st.style.width = `${pw * n}px`; st.style.height = `${ph}px`;
    vs.forEach((v) => { v.style.width = `${pw}px`; v.style.height = `${ph}px`; });
  };
  size();
  const draw = (p) => {
    const lo = innerWidth < 820 ? 55 : 0, th = (lo + (1 - p) * (80 - lo)) * (Math.PI / 180), c = Math.cos(th), s = Math.sin(th);
    const off = (pw * n - n * pw * c) / 2;
    vs.forEach((v, i) => {
      const x = off + i * pw * c;
      v.style.transformOrigin = '0 50%';
      v.style.transform = i % 2 === 0
        ? `translate3d(${x}px,0,0) rotateY(${th}rad)`
        : `translate3d(${x}px,0,${-pw * s}px) rotateY(${-th}rad)`;
      sh[i].style.opacity = ((i % 2 ? 0.32 : 0.08) * s).toFixed(3);
    });
    st.style.transform = `rotateX(${(8 * (1 - p)).toFixed(2)}deg)`;
    setText(ct, p > 0.97 ? 'Ouvert : sept volets' : 'Défile : il se déplie');
  };
  if (REDUCED) { draw(1); return; }
  let lastP = -1;
  const t = (vh) => { const p = io3(clamp(prog(sec, vh) / 0.85)); if (p === lastP) return; lastP = p; draw(p); };
  t.size = () => { size(); lastP = -1; };
  onTick(t);
}

// ——————————————————————————————————————————————————————————————
// UNE SUITE D'IMAGES rejouée au défilement (le plongeon, le film en dix images)
// ——————————————————————————————————————————————————————————————
function scrub(sec, b) {
  if (REDUCED) return;
  const img = $('.scrub-fr img', sec), tl = $$('.scrub-tl i', sec), num = $('.scrub-n', sec), ol = $('.st', sec);
  near(sec, () => preload(b.frames));
  let cur = -1;
  onTick((vh) => {
    const k = Math.min(b.frames.length - 1, Math.floor(clamp(prog(sec, vh) / 0.94) * b.frames.length));
    if (k === cur) return;
    cur = k;
    img.src = b.frames[k];
    tl.forEach((i, j) => i.classList.toggle('on', j <= k));
    setText(num, b.labels ? b.labels[k] : pad2(k + 1));
    if (ol) { let s = 0; b.steps.forEach((st, j) => { if (k >= st.k) s = j; }); stepOn(ol, s); }
  });
}

// ——————————————————————————————————————————————————————————————
// UNE VIDÉO PILOTÉE AU DÉFILEMENT : toutes les images sont des images clés, on peut sauter n'importe où
// ——————————————————————————————————————————————————————————————
function scrubv(sec, b) {
  if (REDUCED) {
    // mouvement réduit : la vidéo garde ses contrôles ; sa copie complète rend sa barre de lecture utilisable
    const v = $('video', sec);
    let gone = false;
    near(sec, () => asBlob(b.src).then((u) => { if (!gone && u !== b.src) v.src = u; }));
    later(() => { gone = true; });
    return;
  }
  const v = $('video', sec), bar = $('.sv-bar i', sec), out = $('.sv-tc', sec), ol = $('.st', sec);
  const nF = b.fps ? Math.round(b.dur * b.fps) : 0;
  const thr = 0.5 / (b.fps || 20);
  let want = 0, asked = -1, failed = -1, dead = false;
  const seek = () => {
    if (v.readyState < 1 || v.seeking) return;
    const d = v.duration || b.dur, t = Math.min(d - 0.04, want);
    if (Math.abs(v.currentTime - t) < thr || t === failed) return;
    asked = t;
    v.currentTime = t;
  };
  // un saut que le navigateur n'a pas pu faire n'est pas redemandé en boucle
  v.addEventListener('seeked', () => { if (Math.abs(v.currentTime - asked) > thr) failed = asked; seek(); });
  v.addEventListener('loadedmetadata', () => { failed = -1; seek(); });
  near(sec, () => {
    v.preload = 'auto';
    asBlob(b.src).then((u) => {
      if (dead) return;
      v.src = u;
      // certains navigateurs ne chargent rien tant que la vidéo n'a pas joué : un « play » muet, aussitôt arrêté
      const pr = v.play();
      if (pr) pr.then(() => { v.pause(); seek(); }).catch(() => {});
    });
  });
  let lastP = -1;
  onTick((vh) => {
    const p = clamp(prog(sec, vh) / 0.96);
    if (p === lastP) return;
    lastP = p;
    want = p * b.dur;
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    setText(out, nF ? `Image ${pad2(Math.min(nF, 1 + Math.floor(p * nF)))} / ${pad2(nF)}` : `${tc(want)} / ${tc(b.dur)}`);
    let s = 0;
    b.steps.forEach((st, j) => { if (want >= st.t) s = j; });
    stepOn(ol, s);
    seek();
  });
  later(() => { dead = true; v.pause(); v.removeAttribute('src'); v.load(); });
}

// ——————————————————————————————————————————————————————————————
// LE FILM ENTIER : muet quand il entre à l'écran (sauf mouvement réduit), en pause quand il sort.
// Le son, la lecture et la position restent à la main : barre cliquable, flèches, chapitres.
// ——————————————————————————————————————————————————————————————
function film(sec, b) {
  const v = $('video', sec), bar = $('.fm-bar', sec), fill = $('i', bar), out = $('.fm-tc', sec), ol = $('.st', sec);
  const pp = $('.fm-pp', sec), big = $('.fm-big', sec), snd = $('.fm-snd', sec);
  let held = false, seen = false, raf = 0;
  const dur = () => v.duration || b.dur;
  const arm = () => { if (!v.getAttribute('src')) { v.preload = 'auto'; v.src = b.src; } };
  const draw = () => {
    const t = v.currentTime || 0, p = clamp(t / dur());
    fill.style.transform = `scaleX(${p.toFixed(4)})`;
    out.textContent = `${tc(t)} / ${tc(Math.round(dur()))}`;
    bar.setAttribute('aria-valuenow', Math.round(t));
    let s = 0;
    b.steps.forEach((st, j) => { if (t >= st.t - 0.05) s = j; });
    stepOn(ol, s);
  };
  const run = () => { draw(); if (!v.paused) raf = requestAnimationFrame(run); };
  const play = () => { arm(); v.play().catch(() => {}); };
  const state = () => {
    const on = !v.paused && !v.ended;
    sec.classList.toggle('on', on);
    pp.textContent = on ? 'Pause' : (v.ended ? 'Revoir' : 'Lire');
    big.textContent = v.ended ? 'Revoir le film' : 'Lire le film';
  };
  v.addEventListener('play', () => { state(); cancelAnimationFrame(raf); run(); });
  v.addEventListener('pause', () => { state(); draw(); });
  v.addEventListener('ended', () => { held = true; state(); });
  v.addEventListener('loadedmetadata', draw);
  const toggle = () => {
    if (v.paused || v.ended) { held = false; if (v.ended) v.currentTime = 0; play(); } else { held = true; v.pause(); }
  };
  pp.addEventListener('click', toggle);
  big.addEventListener('click', toggle);
  v.addEventListener('click', toggle);
  snd.addEventListener('click', () => {
    v.muted = !v.muted;
    snd.textContent = v.muted ? 'Son coupé' : 'Son mis';
    snd.setAttribute('aria-pressed', String(!v.muted));
    if (!v.muted && v.paused) { held = false; play(); }
  });
  // aller à un instant : la barre (clic, glisser), les flèches, les chapitres.
  // Le film démarre en flux direct ; au premier saut que le navigateur ne peut pas faire, il passe
  // sur sa copie complète (Blob), à la même position, sans perdre la lecture en cours.
  let blob = 0, pend = 0; // 0 : flux direct ; 1 : copie en chargement ; 2 : copie en place (ou abandon)
  const go = (t) => {
    arm();
    const to = () => {
      pend = clamp(t / dur()) * dur();
      if (blob === 1) return;
      if (blob === 0 && pend > 0.05 && !canSeek(v, pend)) {
        blob = 1;
        asBlob(b.src, true).then((u) => {
          blob = 2;
          if (u === b.src) { v.currentTime = pend; draw(); return; }
          const on = !v.paused;
          v.addEventListener('loadedmetadata', () => { v.currentTime = pend; draw(); if (on) v.play().catch(() => {}); }, { once: true });
          v.src = u;
        });
        return;
      }
      v.currentTime = pend;
      draw();
    };
    if (v.readyState >= 1) to(); else v.addEventListener('loadedmetadata', to, { once: true });
  };
  const at = (e) => { const r = bar.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width) * dur(); };
  bar.addEventListener('pointerdown', (e) => {
    bar.setPointerCapture(e.pointerId);
    go(at(e));
    const mv = (ev) => go(at(ev));
    const up = () => { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); };
    bar.addEventListener('pointermove', mv);
    bar.addEventListener('pointerup', up);
    bar.addEventListener('pointercancel', up);
  });
  bar.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: -5, ArrowRight: 5, ArrowDown: -5, ArrowUp: 5 }[e.key];
    if (k) { e.preventDefault(); go((v.currentTime || 0) + k); } else if (e.key === 'Home') { e.preventDefault(); go(0); } else if (e.key === 'End') { e.preventDefault(); go(dur() - 0.1); }
  });
  ol.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    go(b.steps[+li.dataset.k].t);
    if (v.paused) { held = false; play(); }
  });
  near(sec, arm, '80% 0px');
  // à l'écran : il joue (muet, sauf si le son est mis) ; hors de l'écran : pause
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      if (!REDUCED && !held && (!seen || !v.ended)) play();
      seen = true;
    } else if (!v.paused) v.pause();
  }, { threshold: 0.55 });
  io.observe($('.fm-fr', sec));
  draw();
  state();
  later(() => { io.disconnect(); cancelAnimationFrame(raf); v.pause(); v.removeAttribute('src'); v.load(); });
}

// ——————————————————————————————————————————————————————————————
// LA PLUME : le vrai tracé (2 000 barbes vectorielles), redessiné sur une toile à chaque pas de défilement.
// La tige pousse, puis les barbes, de la base à la pointe ; sur un écran étroit la vue suit la pousse,
// et recule à la fin pour montrer la plume entière.
// ——————————————————————————————————————————————————————————————
function plume(sec, b) {
  const fr = $('.pl-fr', sec), cv = $('canvas', sec), cx = cv.getContext('2d');
  const bar = $('.sv-bar i', sec), out = $('.pl-n', sec), ol = $('.st', sec);
  let D = null, W = 0, H = 0, dpr = 1, last = -1;
  const size = () => {
    if (!D) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    W = fr.clientWidth;
    H = Math.round(REDUCED ? W * D.h / D.w : Math.min(innerHeight * 0.64, Math.max(1.5 * W * D.h / D.w, innerHeight * 0.42)));
    fr.style.height = `${H}px`;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = `${W}px`; cv.style.height = `${H}px`;
    last = -1;
  };
  // un bout de courbe de Bézier, de 0 à g (de Casteljau)
  const part = (q, g) => {
    if (g >= 1) return q;
    const L = (a, c) => a + (c - a) * g;
    const ax = L(q[0], q[2]), ay = L(q[1], q[3]), bx = L(q[2], q[4]), by = L(q[3], q[5]), cx2 = L(q[4], q[6]), cy2 = L(q[5], q[7]);
    const dx = L(ax, bx), dy = L(ay, by), ex = L(bx, cx2), ey = L(by, cy2);
    return [q[0], q[1], ax, ay, dx, dy, L(dx, ex), L(dy, ey)];
  };
  const draw = (P) => {
    if (!D || !W) return;
    const n = D.b.length, ink = getComputedStyle(fr).color;
    // les temps : la tige (0 → .08), les barbes (.06 → .86), le recul (.86 → 1)
    const tg = clamp(P / 0.08), tb = clamp((P - 0.06) / 0.8), tz = REDUCED ? 1 : clamp((P - 0.86) / 0.12);
    const kFit = Math.min(W / D.w, H / D.h), kZoom = Math.max(kFit, (H * 0.9) / D.h);
    const ez = tz * tz * (3 - 2 * tz), k = kZoom + (kFit - kZoom) * ez;
    // la pointe de la pousse : là où naît la dernière barbe
    const front = tb > 0 ? D.b[Math.min(n - 1, Math.floor(tb * (n - 1)))][0] : D.r[0] + (D.r[D.r.length - 2] - D.r[0]) * tg;
    const txGrow = clamp(W / 2 - front * k, W - D.w * k, 0) || 0;
    const txFit = (W - D.w * k) / 2;
    const tx = (D.w * k <= W) ? txFit : txGrow + (txFit - txGrow) * ez, ty = (H - D.h * k) / 2;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    cx.setTransform(dpr * k, 0, 0, dpr * k, dpr * tx, dpr * ty);
    cx.strokeStyle = ink; cx.lineCap = 'round';
    // la tige
    const R = D.r, xEnd = R[0] + (R[R.length - 2] - R[0]) * tg;
    cx.lineWidth = D.rw; cx.beginPath(); cx.moveTo(R[0], R[1]);
    for (let j = 2; j < R.length; j += 2) {
      if (R[j] > xEnd) { const f = (xEnd - R[j - 2]) / (R[j] - R[j - 2] || 1); cx.lineTo(R[j - 2] + (R[j] - R[j - 2]) * f, R[j - 1] + (R[j + 1] - R[j - 1]) * f); break; }
      cx.lineTo(R[j], R[j + 1]);
    }
    cx.stroke();
    // les barbes : chacune pousse depuis la tige, en vague de la base vers la pointe
    const Wv = 0.05, minW = 0.55 / (dpr * k);
    let shown = 0;
    for (let j = 0; j < n; j++) {
      const u = j / (n - 1), g = clamp((tb - u * (1 - Wv)) / Wv);
      if (g <= 0) break;
      const q = part(D.b[j], g);
      cx.lineWidth = Math.max(minW, D.b[j][8]);
      cx.beginPath(); cx.moveTo(q[0], q[1]); cx.bezierCurveTo(q[2], q[3], q[4], q[5], q[6], q[7]); cx.stroke();
      if (g > 0.5) shown++;
    }
    bar.style.transform = `scaleX(${P.toFixed(4)})`;
    setText(out, `Barbe ${shown.toLocaleString('fr-FR')} / ${n.toLocaleString('fr-FR')}`);
    let s = 0;
    b.steps.forEach((st, j) => { if (P >= st.at) s = j; });
    stepOn(ol, REDUCED ? b.steps.length - 1 : s);
  };
  near(sec, () => fetch(b.src).then((r) => r.json()).then((d) => { D = d; size(); dirty = true; if (REDUCED) draw(1); }), '200% 0px');
  const t = (vh) => {
    if (!D || REDUCED) return;
    const P = clamp(prog(sec, vh) / 0.96);
    if (Math.abs(P - last) < 0.0005) return;
    last = P;
    draw(P);
  };
  t.size = () => { size(); if (REDUCED) draw(1); };
  onTick(t);
}

// ——————————————————————————————————————————————————————————————
// LA CONSTRUCTION : l'image → ses contours (le tracé se dessine) → ses points d'ancrage → un gros plan
// ——————————————————————————————————————————————————————————————
function build(sec, b) {
  const z = $('.bd-z', sec), box = $('.bd-svg', sec), ol = $('.st', sec);
  // les points d'ancrage gardent la même taille à l'écran (5 px), quelle que soit l'échelle du dessin
  const fit = () => {
    const svg = box && $('svg', box);
    if (!svg || !box.clientWidth) return;
    const k = svg.viewBox.baseVal.width / box.clientWidth, s = 5 * k;
    $$('.a rect', svg).forEach((r) => {
      if (!r._c) r._c = [+r.getAttribute('x') + +r.getAttribute('width') / 2, +r.getAttribute('y') + +r.getAttribute('height') / 2];
      r.setAttribute('x', (r._c[0] - s / 2).toFixed(2)); r.setAttribute('y', (r._c[1] - s / 2).toFixed(2));
      r.setAttribute('width', s.toFixed(2)); r.setAttribute('height', s.toFixed(2));
    });
    $$('.h circle', svg).forEach((c) => c.setAttribute('r', (2.2 * k).toFixed(2)));
  };
  near(sec, () => {
    $$('[data-src]', sec).forEach(load);
    if (box) fetch(b.svg).then((r) => r.text()).then((t) => {
      box.innerHTML = t;
      $$('.c path', box).forEach((p) => p.setAttribute('pathLength', '1'));
      fit();
    }).catch(() => {});
  }, '200% 0px');
  const t0 = () => {};
  t0.size = fit;
  onTick(t0);
  // le gros plan : l'image s'agrandit jusqu'à remplir le cadre avec la zone choisie
  const zoomT = () => {
    const [x0, y0, x1, y1] = b.zoom.box, s = 1 / Math.max(x1 - x0, y1 - y0);
    return `scale(${s.toFixed(4)}) translate(${(-x0 * 100).toFixed(3)}%, ${(-y0 * 100).toFixed(3)}%)`;
  };
  const set = (k) => {
    if (sec._k === k) return;
    sec._k = k;
    const s = b.steps[k].s;
    sec.dataset.s = s;
    z.style.transform = s === 'zoom' && b.zoom ? zoomT() : '';
    stepOn(ol, k);
  };
  if (REDUCED) { set(b.steps.findIndex((s) => s.s === 'points') >= 0 ? b.steps.findIndex((s) => s.s === 'points') : 0); return; }
  set(0);
  onTick((vh) => {
    const p = clamp(prog(sec, vh) / 0.94);
    set(Math.min(b.steps.length - 1, Math.floor(p * b.steps.length)));
  });
}

// ——————————————————————————————————————————————————————————————
// AVANT / APRÈS : le volet glisse au défilement, d'une paire à l'autre
// ——————————————————————————————————————————————————————————————
function ba(sec, b) {
  if (REDUCED) return;
  const a = $('.ba-a', sec), bb = $('.ba-b', sec), ln = $('.ba-ln', sec), cap = $('.ba-cap', sec), num = $('.cy-n', sec), ol = $('.st', sec);
  near(sec, () => preload(b.pairs.flatMap((p) => [p.a, p.b])));
  let cur = 0, lastP = -1;
  onTick((vh) => {
    const p = clamp(prog(sec, vh)), n = b.pairs.length, x = Math.min(n - 1e-6, p * n), k = Math.floor(x);
    if (p === lastP) return;
    lastP = p;
    const w = io3(clamp((x - k - 0.25) / 0.55)); // un temps sur la photo seule, puis le volet
    if (k !== cur) {
      cur = k;
      a.src = b.pairs[k].a; bb.src = b.pairs[k].b;
      cap.textContent = b.pairs[k].cap;
      num.textContent = `${pad2(k + 1)} / ${pad2(n)}`;
    }
    bb.style.clipPath = `inset(0 ${((1 - w) * 100).toFixed(2)}% 0 0)`;
    ln.style.left = `${(w * 100).toFixed(2)}%`;
    ln.classList.toggle('end', w > 0.98);
    ln.classList.toggle('start', w < 0.02);
    // les étapes : la première tant que la photo est seule, la deuxième pendant le volet, la troisième ensuite
    const s = k === 0 ? (w < 0.02 ? 0 : 1) : 2;
    stepOn(ol, Math.min(b.steps.length - 1, s));
  });
}

// ——————————————————————————————————————————————————————————————
// LE VOCABULAIRE (Champithèque) : au survol ou au toucher, le picto montre son tracé
// ——————————————————————————————————————————————————————————————
function vocab(sec) {
  $$('.vc', sec).forEach((fg) => {
    const flip = () => fg.classList.toggle('on');
    fg.addEventListener('click', flip);
    fg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  });
}

// ——————————————————————————————————————————————————————————————
// LE TRAVELLING : une bande d'images, pilotée par le défilement
// ——————————————————————————————————————————————————————————————
function travel(sec) {
  if (REDUCED) return;
  $$('img', sec).forEach(load);
  const tr = $('.travel-tr', sec), bar = $('.travel-bar i', sec), num = $('.tv-n', sec), n = $$('.fg', tr).length;
  // la longueur de la bande ne change qu'au redimensionnement : mesurée une fois, pas à chaque image
  let max = -1, lastP = -1;
  const measure = () => { max = Math.max(0, tr.scrollWidth - innerWidth + parseFloat(getComputedStyle(tr).paddingLeft)); lastP = -1; };
  const t = (vh) => {
    if (max < 0) measure();
    const p = prog(sec, vh);
    if (p === lastP) return;
    lastP = p;
    tr.style.transform = `translate3d(${(-p * max).toFixed(1)}px,0,0)`;
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    setText(num, pad2(Math.min(n, 1 + Math.floor(p * n))));
  };
  t.size = () => { max = -1; };
  onTick(t);
}

// ——————————————————————————————————————————————————————————————
// LE CYCLE : trois états qui se remplacent en stop motion
// ——————————————————————————————————————————————————————————————
function cycle(sec, b) {
  if (REDUCED) return;
  $$('.cy', sec).forEach((fg) => {
    const s = b.sets[+fg.dataset.set], img = $('img', fg), nEl = $('.cy-n', fg);
    near(fg, () => preload(s.frames));
    let k = 0, vis = false;
    const o = new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { threshold: 0.3 });
    o.observe(fg);
    // b.ms : la cadence (la roulette de GNAF tourne vite) ; la seconde série part une demi-image plus tard
    const ms = b.ms || 820 + +fg.dataset.set * 140;
    let id = 0;
    const t0 = setTimeout(() => {
      id = setInterval(() => {
        if (!vis || fg.querySelector('.fr.wait')) return;
        k = (k + 1) % s.frames.length;
        img.src = s.frames[k];
        nEl.textContent = `${pad2(k + 1)} / ${pad2(s.frames.length)}`;
      }, ms);
    }, b.ms ? +fg.dataset.set * ms / 2 : 0);
    later(() => { clearTimeout(t0); clearInterval(id); o.disconnect(); });
  });
}

// ——————————————————————————————————————————————————————————————
// MOIRÉ : la feuille où l'on rejoue les neuf tirages d'essai de l'emblème, tels qu'ils sont sortis du tampon
// (le scan, découpé dans tirages.webp : 3 × 3, dans l'ordre, la part d'encre en gris). Un bleu, un noir, et l'encre
// pâlit d'un coup à l'autre ; deux coups qui se croisent foncent, comme sur le papier.
// ——————————————————————————————————————————————————————————————
const TIRAGES = { src: '/img/p/moire/tirages.webp', w: 408, h: 344, encre: 400 }; // une case, et la largeur de l'emblème dedans
function stamp(box) {
  const sheet = $('.stp-sheet', box), cv = $('canvas', sheet), g = cv.getContext('2d');
  const pips = $$('.stp-ink i', box), re = $('.stp-re', box), cl = $('.stp-cl', box);
  const MAX = 9;
  let left = MAX, W = 0, H = 0, used = false, prints = [], sp = null, asked = false;
  // l'ordre des tirages : celui de la planche au premier passage (bleu, noir, bleu…, l'encre qui pâlit).
  // Réencrer le tire au hasard : bleu et noir se mêlent autrement, mais chaque encre pâlit toujours
  // d'un coup à l'autre (ses tirages restent dans leur ordre). Tous les mélanges ont la même chance.
  let order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const reshuffle = () => {
    const b = [0, 2, 4, 6, 8], n = [1, 3, 5, 7], o = [];
    while (b.length || n.length) o.push((Math.random() * (b.length + n.length) < n.length ? n : b).shift());
    return o;
  };
  // le gris de la planche devient de l'encre posée sur rien : bleu Moiré pour les tirages pairs, noir pour les
  // autres, et la part d'encre en opacité (sur la feuille, le même mélange encre-papier que le scan)
  const load = () => {
    if (asked) return;
    asked = true;
    const im = new Image();
    im.src = TIRAGES.src;
    im.decode().then(() => {
      const o = document.createElement('canvas'), x = o.getContext('2d', { willReadFrequently: true });
      const ow = (o.width = im.naturalWidth), oh = (o.height = im.naturalHeight);
      x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, ow, oh), a = d.data;
      for (let y = 0; y < oh; y++) {
        const row = ((y / TIRAGES.h) | 0) * 3;
        for (let px = 0; px < ow; px++) {
          const j = (y * ow + px) * 4, blue = (row + ((px / TIRAGES.w) | 0)) % 2 === 0;
          a[j + 3] = 255 - a[j];
          a[j] = 0; a[j + 1] = blue ? 17 : 0; a[j + 2] = blue ? 255 : 0;
        }
      }
      x.putImageData(d, 0, 0);
      sp = o;
      size();
    }).catch(() => { asked = false; });
  };
  const draw = (p) => {
    if (!sp) return;
    const s = (Math.min(W * 0.26, 240) * DPR) / TIRAGES.encre, w = TIRAGES.w * s, h = TIRAGES.h * s;
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.translate(p.x * W * DPR, p.y * H * DPR);
    g.rotate(p.r);
    g.drawImage(sp, (p.k % 3) * TIRAGES.w, ((p.k / 3) | 0) * TIRAGES.h, TIRAGES.w, TIRAGES.h, -w / 2, -h / 2, w, h);
    g.restore();
  };
  const size = () => {
    const r = sheet.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    g.clearRect(0, 0, cv.width, cv.height);
    prints.forEach(draw);
  };
  // une encoche par tirage à venir, à sa couleur ; celles déjà tamponnées s'éteignent
  const ink = () => {
    pips.forEach((p, i) => { p.classList.toggle('off', i < MAX - left); p.classList.toggle('noir', order[i] % 2 === 1); });
    re.disabled = left === MAX;
  };
  const hit = (x, y) => {
    load();
    if (!W) size();
    if (!W) return;
    if (left <= 0) { sheet.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 180, easing: 'steps(3)' }); return; }
    // la main ne pose jamais le tampon tout à fait droit
    const p = { x, y, k: order[MAX - left], r: (Math.random() - 0.5) * 0.05 };
    left--;
    prints.push(p);
    draw(p);
    ink();
    if (!REDUCED) sheet.animate([{ transform: 'scale(.994)' }, { transform: 'none' }], { duration: 140, easing: 'steps(2)' });
  };
  sheet.addEventListener('pointerdown', (e) => {
    used = true;
    const r = sheet.getBoundingClientRect();
    hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });
  sheet.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    used = true;
    hit(0.2 + Math.random() * 0.6, 0.25 + Math.random() * 0.5);
  });
  re.addEventListener('click', () => { left = MAX; order = reshuffle(); ink(); });
  cl.addEventListener('click', () => { prints = []; size(); });
  const t = () => {};
  t.size = size;
  onTick(t);
  size();
  ink();
  // la planche des tirages (~240 Ko) se charge quand la feuille approche
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); load(); } }, { rootMargin: '100% 0px' });
  near.observe(sheet);
  later(() => near.disconnect());
  if (REDUCED) { hit(0.5, 0.5); return; }
  // la démo : trois coups quand la feuille arrive, si personne n'a encore tamponné
  const o = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    o.disconnect();
    size();
    [[0.3, 0.42], [0.56, 0.58], [0.74, 0.38]].forEach(([x, y], k) => {
      const id = setTimeout(() => { if (!used || k === 0) hit(x, y); }, 500 + k * 520);
      later(() => clearTimeout(id));
    });
  }, { threshold: 0.6 });
  o.observe(sheet);
  later(() => o.disconnect());
}

// ——————————————————————————————————————————————————————————————
// LE LABO : une fiche par bouton, et la légende du procédé
// ——————————————————————————————————————————————————————————————
const lab = $('#lab'), labP = $('#labP'), capF = $('#capF');
labP.insertAdjacentHTML('beforeend', MAIN.map((f) => `<button type="button" data-s="${f.slug}" title="${esc(f.t)}">${f.n}</button>`).join(''));
labP.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) location.href = `/projet/${b.dataset.s}`; });
$('#fold').addEventListener('click', (e) => {
  const m = lab.classList.toggle('min');
  e.currentTarget.textContent = m ? '+ Ouvrir' : '– Réduire';
});
// l'ancien choix de mise en page (labo) : on l'oublie
try { localStorage.removeItem('pj-cmp'); } catch (e) { /* stockage indisponible */ }
const labSet = (f) => {
  $$('button', labP).forEach((b) => b.classList.toggle('on', b.dataset.s === f.slug));
  capF.innerHTML = `<b>Étape 7 · ${esc(f.t)} :</b> ${esc(f.lab || '')}<br>Partout : le fil rouge en trois temps ; les petites images s’impriment en pavés (24, 12, 6 px).`;
};

// ——————————————————————————————————————————————————————————————
// LE ROUTAGE : #p=<slug> ; d'une fiche à l'autre, la teinte suivante monte et couvre la page
// ——————————————————————————————————————————————————————————————
// la fiche se lit dans l'adresse : /projet/<slug>
const slugOf = () => decodeURIComponent((location.pathname.match(/^\/projet\/([^/?#]+)/) || [])[1] || '');
const ficheOf = () => FICHES.find((f) => f.slug === slugOf()) || FICHES[0];
const wipe = document.createElement('div');
wipe.className = 'pj-wipe';
document.body.appendChild(wipe);

function mount(f, arr = null) {
  cleanups.forEach((fn) => fn());
  cleanups = []; ticks = [];
  render(f);
  scrollTo(0, 0);
  shown(f.slug);
  labSet(f);
  wireFigures(main);
  head(f, arr);
  fullCover();
  fold(f);
  if (f.cover.place === 'typos') TP.wireTitle(main);
  $$('[data-b]', main).forEach((el) => { const b = B[+el.dataset.b], w = BLOCK[b.t].wire; if (w) w(el, b); });
  dirty = true;
  // une ancre (#typos, le lien de la série vers ses typos) : on y va d'un coup, une fois la page posée
  const id = decodeURIComponent(location.hash.slice(1)), to = id && document.getElementById(id);
  if (to && main.contains(to)) {
    // la page bouge encore (images, lettres chargées au-dessus) : l'ancre reste en haut tant qu'on n'a pas touché au défilement
    const pin = () => scrollTo(0, to.getBoundingClientRect().top + scrollY);
    const EV = ['wheel', 'touchstart', 'keydown', 'pointerdown'], ro = new ResizeObserver(pin);
    const stop = () => { ro.disconnect(); clearTimeout(t); EV.forEach((e) => removeEventListener(e, stop)); };
    const t = setTimeout(stop, 2500);
    EV.forEach((e) => addEventListener(e, stop, { passive: true }));
    requestAnimationFrame(() => { pin(); ro.observe(main); });
    cleanups.push(stop);
  }
}

let busy = false;
const go = () => {
  const f = ficheOf();
  if (main.dataset.slug === f.slug) return;
  // la première fiche de la visite : venue de la vue agrandie de l'accueil ?
  if (!main.dataset.slug) return mount(f, take(f.slug));
  if (REDUCED || busy) return mount(f);
  busy = true;
  wipe.style.background = f.tint[0];
  wipe.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 440, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).finished.then(() => {
    mount(f);
    wipe.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 440, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).finished.then(() => { busy = false; });
  });
};
// d'une fiche à l'autre, c'est le routeur qui change l'adresse, puis appelle go()
window.PJ = { go };
go();
