// « just one / a cigarette » (décembre 2026) : les blocs propres à la série, branchés dans projet.js.
// L'ouverture (les 4 affiches, cliquables), le RAW qui bascule vers l'affiche sous la ligne de scan,
// l'atelier (la logique de Photoshop redessinée en blocs : canevas, outils, Calques, Historique),
// et les 51 signes. Les données viennent des fichiers de Rémi : cigarette-data.js.
// Desktop : l'atelier colle à l'écran et le défilement fait avancer les étapes.
// Téléphone, tablette, sans animation : on avance par l'Historique (tap) ou d'un glissé sur le canevas.
import { AFFICHES, SERIE } from './cigarette-data.js';

export const CIG = '/img/p/just-one-a-cigarette';
export const TYPOS = '/projet/chimere-coulee';
const dirOf = (a) => `${CIG}/${a.dir}`;
const pc = (v, t) => `${((100 * v) / t).toFixed(3)}%`;
const box = (b, W, H) => `left:${pc(b[0], W)};top:${pc(b[1], H)};width:${pc(b[2] - b[0], W)};height:${pc(b[3] - b[1], H)}`;

// les outils, dessinés en blocs sur 16 × 16 (pas d'icônes d'Adobe)
const TOOLS = [
  ['sel', 'Sélection d’objet', 'M1 1h4v1H1zM7 1h2v1H7zM11 1h4v1h-4zM1 14h4v1H1zM7 14h2v1H7zM11 14h4v1h-4zM1 2h1v3H1zM1 7h1v2H1zM1 11h1v3H1zM14 2h1v3h-1zM14 7h1v2h-1zM14 11h1v3h-1zM5 5h6v6H5z'],
  ['pin', 'Pinceau', 'M12 1h3v3h-3zM10 3h3v3h-3zM8 5h3v3H8zM2 8h6v6H2z'],
  ['deg', 'Dégradé', 'M1 3h14v1H1zM1 12h14v1H1zM1 4h1v8H1zM14 4h1v8h-1zM2 4h4v8H2zM6 5h3v6H6zM9 6h2v4H9zM11 7h2v2h-2z'],
  ['txt', 'Texte', 'M2 2h12v3h-2V4H9v9h2v1H5v-1h2V4H4v1H2z'],
  ['main', 'Main', 'M3 7h2v4H3zM5 3h2v7H5zM7 2h2v8H7zM9 3h2v7H9zM11 5h2v6h-2zM4 10h9v4H4z'],
  ['zoom', 'Zoom', 'M3 1h6v2H3zM1 3h2v6H1zM9 3h2v6H9zM3 9h6v2H3zM10 10h2v2h-2zM12 12h3v3h-3z'],
];
const TOOL_OF = ['main', 'sel', 'deg', 'txt', 'txt', 'main', 'main'];
const HISTO = ['Ouvrir', 'Sélection d’objet', 'Courbe de transfert de dégradé', 'Texte', 'Une lettre, une typo', 'Texture : Écran', 'Fusionner les calques'];
// le calque sélectionné à chaque étape, et le mode affiché en tête du panneau Calques
const SEL_OF = ['fond', 'photo', 'deg', 'phrase', 'grp', 'tex', 'fin'];
const MODE_OF = ['Normal', 'Normal', 'Normal', 'Normal', 'Transfert', 'Écran', 'Normal'];
const MODES = ['Normal', 'Fondu', 'Obscurcir', 'Produit', 'Éclaircir', 'Écran', 'Incrustation'];
// l'œil, en pixels (11 × 7)
const EYE = '<svg viewBox="0 0 11 7" aria-hidden="true"><path d="M2 0h7v1H2zM1 1h1v1H1zM9 1h1v1H9zM0 2h1v3H0zM10 2h1v3h-1zM4 2h3v3H4zM1 5h1v1H1zM9 5h1v1H9zM2 6h7v1H2z"/></svg>';
const gradCss = (arr) => `linear-gradient(90deg, ${arr.map(([p, c]) => `${c} ${(p * 100).toFixed(2)}%`).join(', ')})`;
const finale = (a) => `${dirOf(a)}/finale-s.webp`;

// ——— l'ouverture : les 4 affiches ; un clic descend à leur atelier ———
export const quad = (esc) => `<section class="pj-quad" aria-label="Les quatre affiches">${AFFICHES.map((a) => `
  <a class="fg qd" href="#affiche-${a.id}" style="--r:${(a.W / a.H).toFixed(4)}">
    <span class="fr wait" style="aspect-ratio:${a.W} / ${a.H}"><img data-src="${finale(a)}" alt="${esc(a.alt)}" decoding="async"></span>
    <span class="mono qd-c"><span>${esc(a.titre)}</span><span aria-hidden="true">↓</span></span>
  </a>`).join('')}</section>`;

export function blocsCigarette(K) {
  const { $, $$, esc, pad2, hv, REDUCED, onTick, near, later, prog, clamp, gsap, stepOn, setText } = K;

  // ——— la descente vers une affiche (l'ouverture, et le retour depuis la page des typos) ———
  const toAnchor = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
  };
  const wireQuad = (root) => {
    const on = (e) => {
      const a = e.target.closest('a.qd');
      if (!a) return;
      e.preventDefault();
      toAnchor(a.getAttribute('href').slice(1));
    };
    root.addEventListener('click', on);
    later(() => root.removeEventListener('click', on));
    // venue de la page des typos : /projet/just-one-a-cigarette#une-lettre-une-typo
    if (location.hash.length > 1) {
      const id = decodeURIComponent(location.hash.slice(1));
      setTimeout(() => { const el = document.getElementById(id); if (el) el.scrollIntoView({ block: 'start' }); }, 60);
    }
  };

  // ——————————————————————————————————————————————————————————————
  // LE RAW : le même fichier avant la matière ; au passage, la ligne de scan rouge descend et l'affiche arrive dessous
  // ——————————————————————————————————————————————————————————————
  const raw = {
    html: (b, i) => `<div class="b-raw" data-b="${i}">${AFFICHES.map((a) => `
      <figure class="fg rw" style="--r:${(a.W / a.H).toFixed(4)}">
        <button type="button" class="fr wait rw-fr" style="aspect-ratio:${a.W} / ${a.H}" aria-pressed="false" aria-label="${esc(a.titre)} : voir le raw ou l’affiche">
          <img data-src="${dirOf(a)}/raw-s.webp" alt="${esc(a.titre)}, le raw : fond gris du PSD, photo brute, lettres remises en Geist" decoding="async">
          <img class="rw-fin" data-src="${finale(a)}" alt="" decoding="async"><i class="rw-scan" aria-hidden="true"></i>
        </button>
        <figcaption class="mono"><span>${esc(a.titre)}</span><span class="rw-st">raw</span></figcaption>
      </figure>`).join('')}</div>`,
    wire: (el) => {
      const figs = $$('.rw', el);
      const set = (f, on, anim) => {
        const fin = $('.rw-fin', f), sc = $('.rw-scan', f), btn = $('.rw-fr', f);
        f._on = on;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        setText($('.rw-st', f), on ? 'affiche' : 'raw');
        gsap.killTweensOf([fin, sc]);
        if (!anim || REDUCED) {
          gsap.set(fin, { clipPath: on ? 'inset(0% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' });
          gsap.set(sc, { autoAlpha: 0 });
          return null;
        }
        const st = { p: on ? 0 : 1 };
        return gsap.timeline()
          .set(sc, { autoAlpha: 1 })
          .to(st, { p: on ? 1 : 0, duration: 1.05, ease: 'steps(21)', onUpdate: () => {
            fin.style.clipPath = `inset(0% 0% ${((1 - st.p) * 100).toFixed(2)}% 0%)`;
            sc.style.transform = `translateY(${(st.p * 100).toFixed(2)}%)`;
          } })
          .set(sc, { autoAlpha: 0 });
      };
      figs.forEach((f) => set(f, false, false));
      el.addEventListener('click', (e) => {
        const f = e.target.closest('.rw');
        if (f && !$('.rw-fr', f).classList.contains('wait')) set(f, !f._on, true);
      });
      if (REDUCED) return;
      // au passage : une affiche après l'autre, une fois les quatre raw imprimés
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const go = () => {
          if ($$('.rw-fr.wait', el).length) return setTimeout(go, 200);
          figs.forEach((f, k) => setTimeout(() => { if (!f._on) set(f, true, true); }, 700 + k * 420));
        };
        go();
      }, { threshold: 0.55 });
      io.observe(el);
      later(() => io.disconnect());
    },
  };

  // ——————————————————————————————————————————————————————————————
  // L'ATELIER : un espace de travail façon Photoshop, redessiné en blocs
  // ——————————————————————————————————————————————————————————————
  const layersHtml = (a) => {
    const W = a.W, H = a.H, D = dirOf(a);
    return `<i class="ly ly-fond"></i>
      <img class="ly ly-photo" data-src="${D}/calques/photo.webp" alt="" style="${box(a.photo, W, H)}">
      <img class="ly ly-deg" data-src="${D}/calques/photo-degrade.webp" alt="" style="${box(a.photo, W, H)}">
      <img class="ly ly-phrase" data-src="${D}/calques/phrase.webp" alt="" style="${box(a.phrase.b, W, H)}">
      ${a.lettres.map((l, j) => `<img class="ly ly-l" data-l="${j}" data-src="${D}/calques/lettres/${l.src}" alt="" style="${box(l.b, W, H)}">`).join('')}
      <img class="ly ly-avant" data-src="${D}/etapes/05a-avant-texture.webp" alt="">
      <img class="ly ly-tex" data-src="${D}/calques/texture.webp" alt="" style="${box(a.texture.b, W, H)}">
      <img class="ly ly-fin" data-src="${D}/finale.webp" alt="">
      <svg class="at-sel" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        <g class="at-rect">${['w', 'k'].map((c) => `<rect class="${c}" x="${a.photo[0]}" y="${a.photo[1]}" width="${a.photo[2] - a.photo[0]}" height="${a.photo[3] - a.photo[1]}"/>`).join('')}</g>
        <g class="at-ants"><path class="w" d="${a.sel}"/><path class="k" d="${a.sel}"/></g>
      </svg>
      <i class="at-scan" aria-hidden="true" style="left:${pc(a.photo[0], W)};width:${pc(a.photo[2] - a.photo[0], W)}"></i><i class="at-caret" aria-hidden="true"></i>
      <div class="at-tb" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><span class="mono"></span></div>`;
  };
  // dans le fichier, les calques du groupe sont listés avant lui : à l'écran, le groupe passe en tête de ses calques
  const ordre = (a) => { const kids = a.calques.filter((c) => c.in); return a.calques.filter((c) => !c.in).flatMap((c) => (c.ty === 'groupe' ? [c, ...kids] : [c])); };
  const rowsHtml = (a) => ordre(a).map((c, j) => {
    const ty = c.ty === 'texte' ? '<b class="at-ty">T</b>' : c.ty === 'groupe' ? '<b class="at-ty at-chev"></b>' : c.k === 'deg' ? '<b class="at-ty at-adj"></b>' : '<b class="at-ty at-px"></b>';
    const mode = [c.ecr ? 'écrêté' : '', c.mode || ''].filter(Boolean).join(' · ');
    const dead = c.cache && c.k !== 'phrase';
    return `<li data-k="${c.k}"${c.in ? ' data-in' : ''}${j === 0 ? ' data-top' : ''}>
      <button type="button" class="at-eye"${dead ? ' disabled' : ''} aria-pressed="false" aria-label="Œil : ${esc(c.nom)}">${EYE}</button>
      ${c.ty === 'groupe' ? `<button type="button" class="at-ln at-gr" aria-expanded="false">${ty}${esc(c.nom)}</button>` : `<span class="at-ln">${ty}${esc(c.nom)}</span>`}
      ${mode ? `<span class="at-lm mono">${esc(mode)}</span>` : ''}
    </li>`;
  }).join('');

  const atelierHtml = (b, i) => {
    const a = AFFICHES[b.a];
    return `<div class="at" data-b="${i}" style="--h:${hv(b.vh || 640)}vh;--r:${(a.W / a.H).toFixed(4)}">
      <div class="at-pin">
        <ol class="at-st">${a.etapes.map((e) => `
          <li data-k="${e.n}"><span class="mono">${pad2(e.n)}</span><p>${esc(e.t)}<span class="mono">${esc(e.d)}</span></p></li>`).join('')}</ol>
        <div class="at-tools" role="group" aria-label="Outils">${TOOLS.map(([k, n, d]) => `<span class="at-tl" data-t="${k}" title="${n}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg><span class="sr">${n}</span></span>`).join('')}</div>
        <div class="at-doc">
          <p class="at-tab mono"><span>${esc(a.psd)} @ 50 %</span><span class="at-xy">X — · Y —</span></p>
          <div class="at-cv" role="img" aria-label="${esc(a.alt)}" style="aspect-ratio:${a.W} / ${a.H}">${layersHtml(a)}</div>
          <div class="at-nav"><button type="button" class="at-pv mono" aria-label="Étape précédente">←</button><p class="at-cap mono" aria-live="polite"></p><button type="button" class="at-nx mono" aria-label="Étape suivante">→</button></div>
        </div>
        <div class="at-pan">
          <section class="at-p at-ctx"><h3 class="mono"></h3><div class="at-ctxb"></div></section>
          <section class="at-p at-cal"><h3 class="mono">Calques</h3>
            <div class="at-mode mono"><span class="at-menu"><span class="at-modev">Normal</span><ul class="at-modes" hidden>${MODES.map((m) => `<li>${m}</li>`).join('')}</ul></span><span>Opacité 100 %</span></div>
            <ul class="at-rows">${rowsHtml(a)}</ul></section>
          <section class="at-p at-his"><h3 class="mono">Historique</h3><ol>${HISTO.map((h, k) => `<li><button type="button" data-k="${k}">${h}</button></li>`).join('')}</ol></section>
        </div>
      </div></div>`;
  };

  function atelier(sec, b) {
    const a = AFFICHES[b.a], W = a.W, H = a.H, n = a.lettres.length;
    const cv = $('.at-cv', sec);
    const L = { fond: $('.ly-fond', cv), photo: $('.ly-photo', cv), deg: $('.ly-deg', cv), phrase: $('.ly-phrase', cv), avant: $('.ly-avant', cv), tex: $('.ly-tex', cv), fin: $('.ly-fin', cv) };
    const LS = $$('.ly-l', cv);
    const rect = $('.at-rect', cv), ants = $('.at-ants', cv), scan = $('.at-scan', cv), caret = $('.at-caret', cv), tb = $('.at-tb', cv);
    const ctxH = $('.at-ctx h3', sec), ctxB = $('.at-ctxb', sec), modeV = $('.at-modev', sec), modes = $('.at-modes', sec);
    const rowsUl = $('.at-rows', sec), rows = $$('.at-rows > li', sec), grpBtn = $('.at-gr', sec);
    const his = $$('.at-his li', sec), st = $('.at-st', sec), tools = $$('.at-tl', sec), cap = $('.at-cap', sec), xy = $('.at-xy', sec);
    const mq = matchMedia('(min-width: 1101px) and (min-height: 600px)'), small = matchMedia('(max-width: 820px)');
    let scrollMode = false, cur = -1, tl = null, ov = {}, grpOpen = null, seen = false;

    // les images de l'affiche : chargées à l'approche
    near(sec, () => $$('[data-src]', cv).forEach((im) => { im.src = im.dataset.src; }));

    // ——— l'état d'une étape, posé d'un coup ———
    const FROM = { fond: 0, photo: 1, deg: 2, phrase: 3, grp: 4, tex: 5, fin: 6 };
    const inPlay = (key, k) => (key[0] === 'L' ? k >= 4 : k >= FROM[key] && !(key === 'phrase' && k > 3));
    const vis = (key, k) => (key in ov ? ov[key] : inPlay(key, k));
    const UNDER = ['fond', 'photo', 'deg', 'phrase', 'grp', ...a.lettres.map((_, j) => `L${j}`)];
    const show = (el, on) => { el.style.opacity = on ? '1' : '0'; el.style.visibility = on ? 'visible' : 'hidden'; };
    const trueBox = (l) => {
      // une lettre à sa place dans la phrase en ligne : sa case, au centre, sans la déformer
      const [x0, y0, x1, y1] = l.b, [o0, p0, o1, p1] = l.o, w = x1 - x0, h = y1 - y0;
      const s = Math.min((o1 - o0) / w, (p1 - p0) / h);
      const tx = o0 + ((o1 - o0) - s * w) / 2 - x0, ty = p0 + ((p1 - p0) - s * h) / 2 - y0;
      return { xPercent: (100 * tx) / w, yPercent: (100 * ty) / h, scale: s, transformOrigin: '0 0' };
    };

    const ctx = (k) => {
      const e = a.etapes[k - 1];
      if (k === 0) { setText(ctxH, 'Document'); ctxB.innerHTML = `<p>${esc(a.psd)}</p><p class="mono">${2 * W} × ${2 * H} px · affiché à 50 %</p>`; }
      else if (k === 1) { setText(ctxH, 'Sélection d’objet'); ctxB.innerHTML = `<p>${esc(e.d)}</p>`; }
      else if (k === 2) {
        setText(ctxH, 'Propriétés');
        ctxB.innerHTML = `<p class="mono">Courbe de transfert de dégradé</p><div class="at-grad"><i style="background:${gradCss(a.degrade.arrets)}"></i>${a.degrade.arrets.map(([p, c]) => `<b style="left:${(p * 100).toFixed(2)}%;background:${c}"></b>`).join('')}</div><p>${esc(a.degrade.nom)}</p>`;
      } else if (k === 3) { setText(ctxH, 'Caractère'); ctxB.innerHTML = `<p class="at-font">${esc(a.phrase.n)}</p><p class="mono">« ${esc(a.phrase.t)} » · une ligne</p>`; }
      else if (k === 4) { setText(ctxH, 'Caractère'); ctxB.innerHTML = `<p class="at-font">${a.styles} styles</p><p class="mono">${esc(e.d)}</p>`; }
      else if (k === 5) { setText(ctxH, 'Objet dynamique'); ctxB.innerHTML = `<p>${esc(a.texture.nom)}</p><p class="mono">Mode de fusion : Écran · Opacité 100 %</p>`; }
      else { setText(ctxH, 'Fusionner les calques'); ctxB.innerHTML = `<p>${esc(e.d)}</p>`; }
    };
    const panels = (k) => {
      tools.forEach((t) => t.classList.toggle('on', t.dataset.t === TOOL_OF[k]));
      his.forEach((li, j) => { li.classList.toggle('on', j === k); li.classList.toggle('fut', j > k); });
      stepOn(st, k - 1);
      setText(cap, k === 0 ? `00 ouvrir — ${a.psd}` : `${pad2(k)} ${a.etapes[k - 1].t} — ${a.etapes[k - 1].d}`);
      ctx(k);
      modes.hidden = true;
      setText(modeV, MODE_OF[k]);
      const open = grpOpen ?? (k >= 4 && !small.matches);
      grpBtn?.setAttribute('aria-expanded', open ? 'true' : 'false');
      rowsUl.classList.toggle('merged', k >= 6);
      rows.forEach((li) => {
        const key = li.dataset.k, eye = $('.at-eye', li);
        const lit = !eye.disabled && (key[0] === 'L' ? vis('grp', k) && vis(key, k) : vis(key, k));
        eye.classList.toggle('on', lit);
        eye.setAttribute('aria-pressed', lit ? 'true' : 'false');
        li.classList.toggle('dim', !inPlay(key, k) && !(key in ov));
        li.classList.toggle('sel', key === SEL_OF[k] && (k < 6 ? true : li.hasAttribute('data-top')));
        li.hidden = (li.hasAttribute('data-in') && !open) || (k >= 6 && !li.hasAttribute('data-top'));
      });
      gsap.set(rows, { clearProps: 'transform,opacity' });
      if (rowsUl.scrollHeight > rowsUl.clientHeight + 1) {
        const sel = rows.find((li) => li.classList.contains('sel') && !li.hidden);
        if (sel) rowsUl.scrollTop = Math.max(0, sel.offsetTop - rowsUl.offsetTop - 2 * sel.offsetHeight);
      } else rowsUl.scrollTop = 0;
    };
    const canvas = (k) => {
      const flat = k >= 5 && !UNDER.some((x) => x in ov);
      show(L.fond, vis('fond', k) && !flat);
      const ph = vis('photo', k) && !flat;
      show(L.photo, ph);
      show(L.deg, ph && vis('deg', k));
      L.deg.style.clipPath = 'inset(0% 0% 0% 0%)';
      show(L.phrase, vis('phrase', k) && !flat);
      L.phrase.style.clipPath = 'inset(0% 0% 0% 0%)';
      gsap.set(LS, { clearProps: 'transform' });
      LS.forEach((im, j) => show(im, !flat && vis('grp', k) && vis(`L${j}`, k)));
      show(L.avant, flat);
      show(L.tex, vis('tex', k));
      L.tex.style.mixBlendMode = k >= 5 ? 'screen' : 'normal';
      show(L.fin, vis('fin', k));
      rect.style.visibility = 'hidden';
      ants.style.visibility = k === 1 ? 'visible' : 'hidden';
      scan.style.visibility = 'hidden';
      caret.style.visibility = 'hidden';
    };
    const apply = (k) => { canvas(k); panels(k); };

    // ——— le passage d'une étape à la suivante, animé ———
    const play = (k) => {
      const T = gsap.timeline({ onComplete: () => { if (tl === T) tl = null; } });
      if (k === 1) {
        show(L.photo, false);
        ants.style.visibility = 'hidden';
        T.set(rect, { visibility: 'visible' })
          .set(rect, { visibility: 'hidden' }, 0.75)
          .set(ants, { visibility: 'visible' }, 0.75)
          .to(L.photo, { autoAlpha: 1, duration: 0.42, ease: 'steps(5)' }, 0.95);
      } else if (k === 2) {
        const y0 = a.photo[1] / H, y1 = a.photo[3] / H, s = { p: 0 };
        L.deg.style.clipPath = 'inset(0% 0% 100% 0%)';
        show(L.deg, true);
        const stops = $$('.at-grad b', ctxB), bar = $('.at-grad', ctxB);
        const bw = bar ? bar.getBoundingClientRect().width : 0;
        if (bw) T.fromTo(stops, { x: (j) => -bw * a.degrade.arrets[j][0] }, { x: 0, duration: 1.1, ease: 'power3.out' }, 0);
        T.set(scan, { visibility: 'visible' }, 0)
          .to(s, { p: 1, duration: 1.35, ease: 'none', onUpdate: () => {
            L.deg.style.clipPath = `inset(0% 0% ${((1 - s.p) * 100).toFixed(2)}% 0%)`;
            scan.style.transform = `translateY(${((y0 + (y1 - y0) * s.p) * 100).toFixed(2)}%)`;
          } }, 0)
          .set(scan, { visibility: 'hidden' })
          .set(ants, { visibility: 'hidden' });
      } else if (k === 3) {
        // la phrase tapée : le masque s'ouvre case après case, le curseur suit
        const [x0, , x1] = a.phrase.b, w = x1 - x0;
        L.phrase.style.clipPath = 'inset(0% 100% 0% 0%)';
        show(L.phrase, true);
        const ends = a.lettres.map((l) => clamp((l.o[2] - x0) / w)).sort((p, q) => p - q);
        ends.push(1);
        T.set(caret, { visibility: 'visible', left: pc(x0, W), top: pc(a.phrase.b[1], H), height: pc(a.phrase.b[3] - a.phrase.b[1], H) }, 0);
        ends.forEach((p, j) => T.call(() => {
          L.phrase.style.clipPath = `inset(0% ${((1 - p) * 100).toFixed(2)}% 0% 0%)`;
          caret.style.left = pc(x0 + p * w, W);
        }, null, 0.15 + j * 0.075));
        T.set(caret, { visibility: 'hidden' }, 0.15 + ends.length * 0.075 + 0.5);
      } else if (k === 4) {
        // l'éclatement : chaque lettre part de sa case dans la phrase et rejoint sa place
        const font = $('.at-font', ctxB);
        LS.forEach((im, j) => { show(im, true); im.style.opacity = '0'; gsap.set(im, trueBox(a.lettres[j])); });
        T.to(L.phrase, { autoAlpha: 0, duration: 0.3, ease: 'steps(3)' }, 0.1)
          .to(LS, { opacity: 1, duration: 0.01, stagger: 0 }, 0.1);
        LS.forEach((im, j) => T.to(im, {
          xPercent: 0, yPercent: 0, scale: 1, duration: 0.7, ease: 'expo.inOut',
          onStart: () => { if (font) font.textContent = a.lettres[j].n; },
        }, 0.45 + j * 0.075));
        T.call(() => { if (font) font.textContent = `${a.styles} styles`; }, null, 0.45 + n * 0.075 + 0.7);
      } else if (k === 5) {
        // la texture se pose en Normal, puis le menu passe à Écran
        show(L.avant, false); show(L.tex, false);
        L.tex.style.mixBlendMode = 'normal';
        modeV.textContent = 'Normal';
        T.to(L.avant, { autoAlpha: 1, duration: 0.3, ease: 'steps(3)' }, 0)
          .to(L.tex, { autoAlpha: 1, duration: 0.36, ease: 'steps(4)' }, 0.35)
          .call(() => { modes.hidden = false; $$('li', modes).forEach((li) => li.classList.toggle('on', li.textContent === 'Normal')); }, null, 1.1)
          .call(() => $$('li', modes).forEach((li) => li.classList.toggle('on', li.textContent === 'Écran')), null, 1.55)
          .call(() => { modes.hidden = true; modeV.textContent = 'Écran'; L.tex.style.mixBlendMode = 'screen'; }, null, 1.9);
      } else if (k === 6) {
        // les calques se fusionnent : la liste se replie sur « Calque 1 », puis l'affiche
        rowsUl.classList.remove('merged');
        rows.forEach((li) => { li.hidden = li.hasAttribute('data-in') && grpOpen === false; });
        const rest = rows.filter((li) => !li.hidden && !li.hasAttribute('data-top'));
        show(L.fin, false);
        const top = rows[0].getBoundingClientRect().top;
        T.to(rest, { y: (j) => top - rest[j].getBoundingClientRect().top, opacity: 0, duration: 0.45, ease: 'power3.in', stagger: 0.012 }, 0)
          .call(() => { rowsUl.classList.add('merged'); rest.forEach((li) => { li.hidden = true; }); gsap.set(rest, { clearProps: 'transform,opacity' }); }, null, 0.45 + rest.length * 0.012)
          .to(L.fin, { autoAlpha: 1, duration: 0.7, ease: 'power1.inOut' }, 0.5);
      }
      return T;
    };

    const go = (k, animate = true) => {
      k = Math.max(0, Math.min(6, k));
      if (k === cur) return;
      if (tl) { tl.kill(); tl = null; }
      const prev = cur;
      cur = k; ov = {}; grpOpen = null; tb.style.visibility = 'hidden';
      if (animate && !REDUCED && k === prev + 1 && k > 0) {
        canvas(prev);
        panels(k);
        tl = play(k);
      } else apply(k);
    };

    // ——— le défilement (desktop) ou le tap (téléphone, tablette, sans animation) ———
    const setMode = () => {
      scrollMode = !REDUCED && mq.matches;
      sec.classList.toggle('scroll', scrollMode);
    };
    setMode();
    mq.addEventListener('change', setMode);
    later(() => mq.removeEventListener('change', setMode));
    onTick((vh) => {
      if (!scrollMode) return;
      const p = clamp(prog(sec, vh));
      go(Math.min(6, Math.floor(p * 7)));
    });
    const jump = (k) => {
      if (!scrollMode) return go(k, k === cur + 1);
      const r = sec.getBoundingClientRect(), y = scrollY + r.top + ((k + 0.5) / 7) * (sec.offsetHeight - innerHeight);
      scrollTo({ top: Math.round(y), behavior: 'instant' });
    };
    sec.addEventListener('click', (e) => {
      const h = e.target.closest('.at-his button');
      if (h) return jump(+h.dataset.k);
      if (e.target.closest('.at-nx')) return jump(cur + 1);
      if (e.target.closest('.at-pv')) return jump(cur - 1);
      const g = e.target.closest('.at-gr');
      if (g) { grpOpen = !(grpOpen ?? (cur >= 4 && !small.matches)); panels(cur); return; }
      const eye = e.target.closest('.at-eye');
      if (eye && !eye.disabled) {
        // un vrai jouet : l'œil masque ou affiche le calque sur le canevas
        if (tl) { tl.progress(1); tl.kill(); tl = null; }
        const key = eye.closest('li').dataset.k;
        const now = key[0] === 'L' ? vis('grp', cur) && vis(key, cur) : vis(key, cur);
        ov[key] = !now;
        if (key[0] === 'L' && !now && !vis('grp', cur)) ov.grp = true;
        canvas(cur); panels(cur);
      }
    });

    // un glissé sur le canevas : étape suivante ou précédente (hors défilement)
    let x0 = null, y0 = null;
    cv.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; });
    cv.addEventListener('pointerup', (e) => {
      if (x0 === null || scrollMode) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) jump(cur + (dx < 0 ? 1 : -1));
    });

    // l'info : X / Y en px du canevas ; sur une lettre, sa boîte de transformation et son style
    const hit = (x, y) => {
      if (cur < 4 || !vis('grp', cur)) return -1;
      for (let j = n - 1; j >= 0; j--) {
        const l = a.lettres[j];
        if (!vis(`L${j}`, cur)) continue;
        if (x >= l.b[0] && x <= l.b[2] && y >= l.b[1] && y <= l.b[3]) return j;
      }
      return -1;
    };
    const info = (e) => {
      const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
      setText(xy, `X ${Math.round(x)} · Y ${Math.round(y)}`);
      const j = hit(x, y);
      if (j < 0 || (tl && cur === 4)) { tb.style.visibility = 'hidden'; return; }
      const l = a.lettres[j];
      tb.setAttribute('style', `${box(l.b, W, H)};visibility:visible`);
      setText($('span', tb), l.n);
    };
    cv.addEventListener('pointermove', info);
    cv.addEventListener('pointerleave', () => { setText(xy, 'X — · Y —'); tb.style.visibility = 'hidden'; });

    // départ : l'affiche finie sans animation ; sinon « Ouvrir », puis, à l'écran, la première étape en tap
    if (REDUCED) apply(6);
    else {
      apply(0);
      cur = 0;
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting || seen || scrollMode) return;
        seen = true;
        io.disconnect();
        setTimeout(() => { if (cur === 0) go(1); }, 500);
      }, { threshold: 0.6 });
      io.observe(cv);
      later(() => io.disconnect());
    }
    later(() => { if (tl) tl.kill(); });
  }

  // ——————————————————————————————————————————————————————————————
  // UNE LETTRE, UNE TYPO : les 51 signes, affiche par affiche, et le chemin vers la page des typos
  // ——————————————————————————————————————————————————————————————
  const lettres = {
    html: () => `<div class="b-let">${AFFICHES.map((a) => `
      <div class="lt-g"><p class="mono lt-h"><span>${esc(a.titre)}</span><span>${a.lettres.length} signes · ${a.styles} styles</span></p>
        <ol class="lt-row">${a.lettres.map((l) => `
          <li class="fg lt"><span class="fr wait" style="aspect-ratio:1"><img data-src="${dirOf(a)}/calques/lettres/${l.src}" alt="${esc(l.c)}, en ${esc(l.n)}" decoding="async"></span><span class="mono lt-n">${esc(l.n)}</span></li>`).join('')}</ol></div>`).join('')}
      <p class="lt-tot">${esc(SERIE.total.note)}</p>
      <a class="lt-go" href="${TYPOS}">${esc(SERIE.textes.bouton_vers_typos.replace(/\s*→\s*$/, ''))} <span class="ar">→</span></a>
    </div>`,
  };

  return { blocks: { raw, atelier: { html: atelierHtml, wire: atelier }, lettres }, wireQuad };
}
