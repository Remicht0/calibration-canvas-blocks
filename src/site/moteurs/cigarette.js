// « just one / a cigarette » (décembre 2026, refait) : les blocs propres à la série, branchés dans projet.js.
// Le vocabulaire des autres fiches : la couverture (les quatre affiches, une seule fois), une affiche refaite
// calque par calque au défilement (comme les constructions de Dalton ou d'Amosia), les quatre photos qui
// prennent leur dégradé sous une ligne de balayage, et les 51 lettres, qui passent d'Inter à leur typo.
// Aucun clic n'est nécessaire : tout se montre au défilement. Les données : cigarette-data.js (les fichiers
// Photoshop de Rémi) ; les lettres en vectoriel : lettres.json (tiré des polices par glyphes.py).
import { AFFICHES } from './cigarette-data.js';
import { PHRASE, INK, BASE } from './cigarette-inter.js';

export const CIG = '/img/p/just-one-a-cigarette';
const dirOf = (a) => `${CIG}/${a.dir}`;
const pc = (v, t) => `${((100 * v) / t).toFixed(3)}%`;
const box = (b, W, H) => `left:${pc(b[0], W)};top:${pc(b[1], H)};width:${pc(b[2] - b[0], W)};height:${pc(b[3] - b[1], H)}`;
const gradCss = (arr) => `linear-gradient(90deg, ${arr.map(([p, c]) => `${c} ${(p * 100).toFixed(2)}%`).join(', ')})`;
// le nom du style, sans la famille ni la version (la famille se lit au repère : carré Chimère, rond Coulée)
const style = (f) => f.replace(/^(Chimere|Coulee)-/, '').replace(/(Brut|Liee)$/, '')
  .replace('Epine', 'Épine').replace('BrodeeLisse', 'Brodée lisse').replace('Brodee', 'Brodée').replace('Rongee', 'Rongée');
const io3 = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

// ——— la couverture : les quatre affiches, une fois ; elles s'impriment en pavés comme les autres images ———
export const quad = (esc) => `<section class="pj-quad" aria-label="Les quatre affiches">${AFFICHES.map((a) => `
  <figure class="fg qd" style="--r:${(a.W / a.H).toFixed(4)}">
    <div class="fr wait" style="aspect-ratio:${a.W} / ${a.H}"><img data-src="${dirOf(a)}/finale-s.webp" alt="${esc(a.alt)}" decoding="async"></div>
    <figcaption class="mono">${esc(a.titre)}</figcaption>
  </figure>`).join('')}</section>`;

// ——— l'affiche refaite : sept temps, du fichier de Rémi ———
// la main seule ; le détourage ; le dégradé ; la phrase tapée simplement (Inter) ; chaque lettre bascule dans sa typo,
// à sa place dans la ligne ; puis chacune rejoint la sienne sur l'affiche ; la texture et l'affiche.
// [début de chaque temps] dans le défilement de la section collante
const T7 = [0, 0.06, 0.19, 0.34, 0.46, 0.625, 0.81, 1];
const ETAPES = (a) => [
  ['La photo', 'Le bras, sans retouche.'],
  ['Le détourage', 'Une sélection d’objet suit le bord du bras.'],
  ['Le dégradé', `Une courbe de dégradé remplace chaque gris par une couleur : ${a.degrade.nom.split(' — ').pop()}.`],
  ['La phrase', 'Tapée simplement, en une ligne.'],
  ['Une lettre, une typo', `Chaque lettre bascule dans la sienne : ${a.lettres.length} lettres, ${a.styles} styles de Chimère et Coulée.`],
  ['Le placement', 'Chaque lettre quitte la ligne et prend sa place sur l’affiche.'],
  ['L’affiche', 'Un grain en mode Écran, puis les calques fusionnés.'],
];
const ease3 = (x) => 1 - (1 - x) ** 3;
export function blocsCigarette(K) {
  const { $, $$, esc, pad2, hv, REDUCED, onTick, near, later, prog, clamp, stepOn, setText } = K;

  const affiche = {
    html: (b, i) => {
      const a = AFFICHES[b.a || 0], W = a.W, H = a.H, d = dirOf(a), et = ETAPES(a), N = et.length;
      const P = a === AFFICHES[0] ? PHRASE : [];
      return `<div class="af ${REDUCED ? 'flat' : ''}" data-b="${i}" style="--h:${hv(560)}vh">
      <div class="af-pin">
        <figure class="fg af-fg" style="--r:${(W / H).toFixed(4)}">
          <div class="af-fr" style="aspect-ratio:${W} / ${H}" role="img" aria-label="${esc(a.titre)}, refaite calque par calque">
            <img class="af-ph" src="${d}/calques/photo.webp" style="${box(a.photo, W, H)}" alt="" loading="lazy" decoding="async">
            <img class="af-dg" src="${d}/calques/photo-degrade.webp" style="${box(a.photo, W, H)}" alt="" loading="lazy" decoding="async">
            <i class="af-scan" style="left:${pc(a.photo[0], W)};width:${pc(Math.min(a.photo[2], W) - a.photo[0], W)}"></i>
            <svg class="af-sv" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
              <defs><mask id="afM${i}" maskUnits="userSpaceOnUse" x="-50" y="-50" width="${W + 100}" height="${H + 100}"><path class="af-rv" d="${a.sel}" pathLength="1"/></mask></defs>
              <g class="af-sel" mask="url(#afM${i})"><path class="af-a0" d="${a.sel}"/><path class="af-a1" d="${a.sel}"/></g>
              <g class="af-br"><circle r="30"/><path d="M-9 0H9M0 -9V9"/></g>
              <g class="af-in">${P.map((g) => `<path d="${g.d}"/>`).join('')}</g>
              <rect class="af-car" width="3" height="${P.length ? Math.round((P[0].b[3] - P[0].b[1]) * 1.5) : 60}"/>
            </svg>
            ${a.lettres.map((l) => `<img class="af-l" src="${d}/calques/lettres/${l.src}" style="${box(l.b, W, H)}" alt="" loading="lazy" decoding="async">`).join('')}
            <img class="af-tx" src="${d}/calques/texture.webp" style="${box(a.texture.b, W, H)}" alt="" loading="lazy" decoding="async">
            <img class="af-fin" src="${d}/finale.webp" alt="${esc(a.alt)}" loading="lazy" decoding="async">
          </div>
          <figcaption class="mono"><span>${esc(a.titre)}</span><span class="af-g"><i style="background:${gradCss(a.degrade.arrets)}"></i>${esc(a.degrade.nom)}</span></figcaption>
        </figure>
        <div class="af-st">
          <p class="mono af-k"><span class="af-n">01</span> / ${pad2(N)}</p>
          <div class="af-bars" aria-hidden="true">${et.map(() => '<i><b></b></i>').join('')}</div>
          <ol class="af-ol ${REDUCED ? 'flat' : ''}">${et.map(([t, x], k) => `<li data-k="${k}"><span class="mono">${pad2(k + 1)}</span><h3>${esc(t)}</h3><p>${esc(x)}</p></li>`).join('')}</ol>
        </div>
      </div></div>`;
    },
    wire: (sec, b) => {
      const a = AFFICHES[b.a || 0], W = a.W, H = a.H;
      const dg = $('.af-dg', sec), scan = $('.af-scan', sec), rv = $('.af-rv', sec), sel = $('.af-sel', sec), a0 = $('.af-a0', sec);
      const br = $('.af-br', sec), ins = $$('.af-in path', sec), car = $('.af-car', sec), tx = $('.af-tx', sec), fin = $('.af-fin', sec);
      const ls = $$('.af-l', sec), ol = $('.af-ol', sec), num = $('.af-n', sec), bars = $$('.af-bars b', sec), g = $('.af-g', sec);
      near(sec, () => $$('img', sec).forEach((im) => { im.loading = 'eager'; }), '160% 0px');
      const P = a === AFFICHES[0] ? PHRASE : [];
      const n = ls.length;
      // chaque calque lettre, à la hauteur de la lettre Inter qu'il remplace (même encre) ; sa largeur pousse la suite de la ligne
      const M = a.lettres.map((l, j) => {
        const fw = l.b[2] - l.b[0], fh = l.b[3] - l.b[1], k = INK[j] || [0, 0, 1, 1], q = P[j];
        if (!q) return null;
        const iw = (k[2] - k[0]) * fw, ih = (k[3] - k[1]) * fh;
        const tw = q.b[2] - q.b[0], th = q.b[3] - q.b[1];
        const s = Math.min(th / ih, (tw * 2.2) / iw);
        return { fw, fh, s, th, cx: (l.b[0] + l.b[2]) / 2, cy: (l.b[1] + l.b[3]) / 2,
          ix: l.b[0] + ((k[0] + k[2]) / 2) * fw, iy: l.b[1] + ((k[1] + k[3]) / 2) * fh,
          qx: (q.b[0] + q.b[2]) / 2, qy: (q.b[1] + q.b[3]) / 2, dw: iw * s - tw };
      });
      const L = a0.getTotalLength();
      const ph = [a.photo[1] / H, Math.min(a.photo[3], H) / H];
      // le curseur texte : de la hampe la plus haute au jambage le plus bas de la ligne
      const top = P.length ? Math.min(...P.map((q) => q.b[1])) : 0, bot = P.length ? Math.max(...P.map((q) => q.b[3])) : 0;
      car.setAttribute('y', (top - 6).toFixed(1));
      car.setAttribute('height', (bot - top + 12).toFixed(1));
      const u = (p, a0_, a1_) => clamp((p - a0_) / (a1_ - a0_));
      const STG = 0.5 / Math.max(1, n - 1), SW = 0.32, SWS = (1 - SW) / Math.max(1, n - 1);
      let last = { k: -1 };
      const render = (p) => {
        let k = 0;
        while (k < T7.length - 2 && p >= T7[k + 1]) k++;
        if (last.k !== k) {
          last.k = k;
          stepOn(ol, k);
          setText(num, pad2(k + 1));
          g.classList.toggle('on', k >= 2);
        }
        bars.forEach((bb, j) => { const v = j < k ? 1 : j > k ? 0 : u(p, T7[k], T7[k + 1]); if (bb._v !== v) { bb._v = v; bb.style.transform = `scaleX(${v.toFixed(3)})`; } });
        // 2. le détourage : la sélection court le long du bras, le pinceau en tête ; les fourmis tournent jusqu'au dégradé
        const r = io3(u(p, 0.07, 0.18));
        rv.style.strokeDashoffset = (1 - r).toFixed(4);
        sel.style.opacity = p < 0.065 ? 0 : (1 - u(p, 0.3, 0.335)).toFixed(3);
        if (r > 0 && r < 1) {
          const pt = a0.getPointAtLength(r * L);
          br.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
          br.style.opacity = 1;
        } else br.style.opacity = 0;
        // 3. le dégradé : il descend sur la photo
        const gd = io3(u(p, 0.2, 0.32));
        dg.style.clipPath = `inset(0 0 ${((1 - gd) * 100).toFixed(2)}% 0)`;
        scan.style.top = `${((ph[0] + (ph[1] - ph[0]) * gd) * 100).toFixed(2)}%`;
        scan.style.opacity = gd > 0 && gd < 1 ? 1 : 0;
        // 4. la phrase, tapée : une lettre après l'autre, le curseur texte derrière
        const typ = u(p, 0.35, 0.45), shown = Math.floor(typ * P.length + 1e-6);
        const sw = u(p, 0.47, 0.61), pl = u(p, 0.63, 0.8);
        // 5. une lettre, une typo : chaque lettre Inter monte et s'efface, la sienne arrive par en dessous, à sa place ;
        // la ligne se recale à mesure (la lettre qui change pousse les suivantes), sans qu'aucune ne passe sur une autre
        let push = 0;
        for (let j = 0; j < n; j++) {
          const f = M[j], path = ins[j], l = ls[j];
          const e = ease3(clamp((sw - j * SWS) / SW)), mv = io3(clamp((pl - j * STG) / 0.5));
          const dx = f ? push + (f.dw * e) / 2 : 0;
          if (f) push += f.dw * e;
          if (path) {
            const o = j < shown ? 1 - clamp(e * 1.8) : 0, key = `${o.toFixed(3)}|${dx.toFixed(1)}|${e.toFixed(3)}`;
            if (path._k !== key) { path._k = key; path.style.opacity = o.toFixed(3); path.style.transform = `translate(${(dx - (f ? f.dw * e / 2 : 0)).toFixed(1)}px, ${(f ? -e * 0.6 * f.th : 0).toFixed(1)}px)`; }
          }
          if (!f) continue;
          // l'encre du calque, posée sur la lettre Inter (centre + poussée), ramenée vers sa place sur l'affiche
          const sc = (f.s + (1 - f.s) * mv) * (0.92 + 0.08 * e);
          const tx = (f.qx + dx - f.cx - f.s * (f.ix - f.cx)) * (1 - mv), ty = (f.qy - f.cy - f.s * (f.iy - f.cy)) * (1 - mv) + (1 - e) * 0.6 * f.th;
          const key = `${e.toFixed(4)}|${mv.toFixed(4)}|${tx.toFixed(1)}`;
          if (l._k === key) continue;
          l._k = key;
          l.style.opacity = clamp((e - 0.25) / 0.75).toFixed(3);
          l.style.transform = mv >= 1 && e >= 1 ? '' : `translate(${((tx / f.fw) * 100).toFixed(2)}%, ${((ty / f.fh) * 100).toFixed(2)}%) scale(${sc.toFixed(4)})`;
        }
        car.setAttribute('x', (shown ? P[shown - 1].x1 + 4 : P[0] ? P[0].b[0] - 6 : 0).toFixed(1));
        car.style.visibility = p >= 0.345 && sw === 0 ? 'visible' : 'hidden';
        car.classList.toggle('blink', typ >= 1 || typ === 0);
        // 7. la texture, en Écran ; puis l'affiche finale (le fichier fusionné)
        tx.style.opacity = u(p, 0.82, 0.88).toFixed(3);
        fin.style.opacity = u(p, 0.88, 0.94).toFixed(3);
      };
      if (REDUCED) { render(1); return; }
      let lastP = -1;
      onTick((vh) => {
        const p = Math.round(prog(sec, vh) * 2000) / 2000;
        if (p === lastP) return;
        lastP = p;
        render(p);
      });
    },
  };

  // ——— les quatre photos : une ligne descend, le dégradé prend la place des gris ———
  const degrades = {
    html: (b, i) => `<div class="dg" data-b="${i}">${AFFICHES.map((a) => {
      const pw = a.photo[2] - a.photo[0], ph = a.photo[3] - a.photo[1], d = dirOf(a);
      return `<figure class="fg dg-i" style="--r:${(pw / ph).toFixed(4)}">
        <div class="dg-fr" style="aspect-ratio:${pw} / ${ph}">
          <img class="dg-a" src="${d}/calques/photo-s.webp" alt="${esc(a.titre)} : la photo détourée" loading="lazy" decoding="async">
          <img class="dg-b" src="${d}/calques/photo-degrade-s.webp" alt="${esc(a.titre)} : la photo après le dégradé ${esc(a.degrade.nom)}" loading="lazy" decoding="async">
          <i class="dg-scan" style="background:${gradCss(a.degrade.arrets)}"></i>
        </div>
        <div class="dg-bar" aria-hidden="true"><i class="dg-gr"></i><i class="dg-c" style="background:${gradCss(a.degrade.arrets)}"></i></div>
        <figcaption class="mono"><span>${esc(a.titre)}</span><span>${esc(a.degrade.nom)}</span></figcaption>
      </figure>`;
    }).join('')}</div>`,
    // Le balayage ne suit plus le défilement (il finissait avant qu'on ait vu la photo) : il part quand la photo
    // est bien à l'écran et prend son temps, une photo après l'autre. La ligne a les couleurs du dégradé,
    // la barre sous la photo se remplit avec elle. Mouvement réduit : tout est posé (projet.css).
    wire: (root) => {
      if (REDUCED) return;
      const DUR = 2600, PAS = 420, EASE = 'cubic-bezier(.42, 0, .22, 1)';
      let n = 0, t0 = 0;
      const play = (f) => {
        const now = performance.now();
        if (now - t0 > 700) n = 0; // une nouvelle vague : la première photo part tout de suite
        t0 = now;
        const o = { duration: DUR, delay: n++ * PAS, easing: EASE, fill: 'both' };
        $('.dg-b', f).animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], o);
        $('.dg-c', f).animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], o);
        $('.dg-scan', f).animate([
          { top: '0%', opacity: 0 }, { top: '4%', opacity: 1, offset: 0.04 },
          { top: '96%', opacity: 1, offset: 0.96 }, { top: '100%', opacity: 0 },
        ], o);
      };
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        play(e.target.closest('.dg-i'));
      }), { threshold: 0.6 });
      $$('.dg-fr', root).forEach((fr) => io.observe(fr));
      later(() => io.disconnect());
    },
  };

  // ——— une lettre, une typo : chaque signe des quatre phrases, tapé en Inter, puis dans sa police ———
  // unités : hauteur d'x = 100, ligne de base à 0 (comme lettres.json) ; --u (CSS) donne la hauteur d'x en pixels.
  // Chaque lettre est centrée sur son encre ; l'Inter sort par le haut, la lettre de la typo monte du bas
  // (la montée des titres du site). Grand écran : une phrase par ligne. Téléphone : les mots en escalier.
  const MQ = '(max-width: 820px)';
  const BOX = (ink, y0, y1) => {
    const w = Math.max(...ink.map((b) => b[2] - b[0])) + 14;
    return { vb: `${(-w / 2).toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${(y1 - y0).toFixed(1)}`, w, h: y1 - y0 };
  };
  const ext = (gs) => [Math.min(-150, ...gs.map((g) => g.b[1])) - 6, Math.max(56, ...gs.map((g) => g.b[3])) + 6];
  const mid = (g) => (-(g.b[0] + g.b[2]) / 2).toFixed(1);
  const lettres = {
    html: (b, i) => {
      const all = AFFICHES.flatMap((a) => a.lettres), nK = all.filter((l) => l.f.startsWith('Coulee')).length;
      return `<div class="lt" data-b="${i}">
        <p class="lt-lg mono"><span><i></i>Chimère · ${all.length - nK} lettres</span><span class="cl"><i></i>Coulée · ${nK} lettres</span><span class="lt-h">Tapées en Inter, puis chacune dans sa typo.</span></p>
        ${AFFICHES.map((a, k) => {
          const [y0, y1] = ext([...a.titre].filter((ch) => BASE[ch]).map((ch) => BASE[ch]));
          let j = 0;
          const words = a.titre.split(' ').map((w) => `<li class="lt-w">${[...w].map((ch) => {
            const l = a.lettres[j], g = BASE[ch], bx = BOX([g.b], y0, y1);
            return `<span class="lt-c${l.f.startsWith('Coulee') ? ' cl' : ''}" style="--j:${j++}"><svg class="lt-g" viewBox="${bx.vb}" style="--w:${(bx.w / 100).toFixed(3)};--h:${(bx.h / 100).toFixed(3)};--H:${bx.h.toFixed(1)}" aria-hidden="true">
              <g transform="translate(${mid(g)} 0)"><path class="lt-ge" d="${g.d}"/></g><g class="lt-pg"><path class="lt-p"/></g></svg>
              <i class="lt-m"></i><span class="mono lt-n">${esc(style(l.f))}</span></span>`;
          }).join('')}</li>`).join('');
          return `<div class="lt-ph"><p class="mono lt-t">${pad2(k + 1)} · ${esc(a.titre)}</p><ol class="lt-row" aria-label="« ${esc(a.titre)} », une typo par lettre">${words}</ol></div>`;
        }).join('')}
      </div>`;
    },
    wire: (root) => {
      let data = null;
      const load = () => data || (data = fetch(`${CIG}/lettres.json`).then((r) => r.json()));
      const rows = $$('.lt-row', root), mq = matchMedia(MQ);
      // la lettre de sa police ; même échelle partout, la boîte suit les jambages (la Brodée descend loin)
      const fill = (row, k, L) => {
        const B = [...AFFICHES[k].titre.replace(/ /g, '')].map((ch) => BASE[ch]);
        const [y0, y1] = ext([...L, ...B]);
        $$('.lt-c', row).forEach((c, j) => {
          const g = L[j], sv = $('.lt-g', c);
          if (!g) return;
          const bx = BOX([g.b, B[j].b], y0, y1);
          sv.setAttribute('viewBox', bx.vb);
          sv.style.setProperty('--w', (bx.w / 100).toFixed(3));
          sv.style.setProperty('--h', (bx.h / 100).toFixed(3));
          sv.style.setProperty('--H', bx.h.toFixed(1));
          $('.lt-pg', sv).setAttribute('transform', `translate(${mid(g)} 0)`);
          $('.lt-p', sv).setAttribute('d', g.d);
        });
        row._ok = 1;
        row.classList.add('ok');
      };
      // la hauteur d'x (--u) : grand écran, la plus longue phrase tient sur une ligne ;
      // téléphone, le plus long mot tient dans la largeur, et chaque mot descend d'une marche vers la droite
      const fit = () => {
        if (!rows.every((r) => r._ok)) return;
        const W = root.clientWidth, mob = mq.matches;
        const m = parseFloat(getComputedStyle($('.lt-c', root)).minWidth) || 0, gap = parseFloat(getComputedStyle(rows[0]).columnGap) || 0;
        const cw = (c, u) => Math.max(m, u * parseFloat($('.lt-g', c).style.getPropertyValue('--w')));
        const ww = (w, u) => $$('.lt-c', w).reduce((a, c) => a + cw(c, u), 0);
        const need = (u) => (mob
          ? Math.max(...$$('.lt-w', root).map((w) => ww(w, u)))
          : Math.max(...rows.map((r) => $$('.lt-w', r).reduce((a, w) => a + ww(w, u), 0) + ($$('.lt-w', r).length - 1) * gap)));
        let u = mob ? 36 : 52;
        while (u > (mob ? 16 : 22) && need(u) > W) u -= 1;
        root.style.setProperty('--u', `${u}px`);
        rows.forEach((r) => {
          const ws = $$('.lt-w', r), n = ws.length;
          ws.forEach((w, i) => { w.style.marginLeft = mob && n > 1 ? `${((Math.max(0, W - ww(w, u)) * i) / (n - 1)).toFixed(1)}px` : ''; });
        });
      };
      addEventListener('resize', fit);
      mq.addEventListener('change', fit);
      later(() => { removeEventListener('resize', fit); mq.removeEventListener('change', fit); });
      const ready = () => load().then((L) => { rows.forEach((r, k) => r._ok || fill(r, k, L[k])); fit(); });
      // les boîtes sont posées dès que le fichier arrive, avant que la rangée soit à l'écran
      near(root, () => ready().catch(() => {}), '120% 0px');
      if (REDUCED) { near(root, () => ready().then(() => rows.forEach((r) => r.classList.add('on', 'flat'))).catch(() => {})); return; }
      const o = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        o.unobserve(e.target);
        ready().then(() => requestAnimationFrame(() => e.target.classList.add('on'))).catch(() => {});
      }), { threshold: 0.5 });
      rows.forEach((r) => o.observe(r));
      later(() => o.disconnect());
    },
  };

  return { blocks: { affiche, degrades, lettres } };
}
