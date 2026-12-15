// « just one / a cigarette » (décembre 2026, refait) : les blocs propres à la série, branchés dans projet.js.
// Le vocabulaire des autres fiches : la couverture (les quatre affiches, une seule fois), une affiche refaite
// calque par calque au défilement (comme les constructions de Dalton ou d'Amosia), les quatre photos qui
// prennent leur dégradé sous la ligne rouge, et les 51 lettres, qui passent de Geist (le RAW) à leur typo.
// Aucun clic n'est nécessaire : tout se montre au défilement. Les données : cigarette-data.js (les fichiers
// Photoshop de Rémi) ; les lettres en vectoriel : lettres.json (tiré des polices par glyphes.py).
import { AFFICHES } from './cigarette-data.js';

export const CIG = '/img/p/just-one-a-cigarette';
const dirOf = (a) => `${CIG}/${a.dir}`;
const pc = (v, t) => `${((100 * v) / t).toFixed(3)}%`;
const box = (b, W, H) => `left:${pc(b[0], W)};top:${pc(b[1], H)};width:${pc(b[2] - b[0], W)};height:${pc(b[3] - b[1], H)}`;
const gradCss = (arr) => `linear-gradient(90deg, ${arr.map(([p, c]) => `${c} ${(p * 100).toFixed(2)}%`).join(', ')})`;
// le nom du style, sans la famille ni la version (la famille se lit à la couleur)
const style = (f) => f.replace(/^(Chimere|Coulee)-/, '').replace(/(Brut|Liee)$/, '')
  .replace('Epine', 'Épine').replace('BrodeeLisse', 'Brodée lisse').replace('Brodee', 'Brodée').replace('Rongee', 'Rongée');
const io3 = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

// ——— la couverture : les quatre affiches, une fois ; elles s'impriment en pavés comme les autres images ———
export const quad = (esc) => `<section class="pj-quad" aria-label="Les quatre affiches">${AFFICHES.map((a) => `
  <figure class="fg qd" style="--r:${(a.W / a.H).toFixed(4)}">
    <div class="fr wait" style="aspect-ratio:${a.W} / ${a.H}"><img data-src="${dirOf(a)}/finale-s.webp" alt="${esc(a.alt)}" decoding="async"></div>
    <figcaption class="mono">${esc(a.titre)}</figcaption>
  </figure>`).join('')}</section>`;

// ——— l'affiche refaite : six temps, du fichier de Rémi ———
// [début, fin] de chaque temps dans le défilement de la section collante
const PH = [0, 0.15, 0.33, 0.47, 0.72, 0.87, 1];
const ETAPES = (a) => [
  ['La photo', 'Le bras, détouré à la sélection d’objet, sans retouche.'],
  ['Le dégradé', `Une courbe de dégradé remplace chaque gris par une couleur : ici « ${a.degrade.nom.split(' — ').pop()} ».`],
  ['La phrase', `Tapée en une ligne, en ${a.phrase.n}.`],
  ['Éclatée', `Chaque lettre devient un calque, avec sa typo : ${a.lettres.length} lettres, ${a.styles} styles.`],
  ['La texture', 'Un grain posé en mode Écran : il blanchit le fond et use les lettres.'],
  ['L’affiche', 'Les calques fusionnés : l’affiche finale, en A4.'],
];

export function blocsCigarette(K) {
  const { $, $$, esc, pad2, hv, REDUCED, onTick, near, later, prog, clamp, stepOn, setText } = K;

  const affiche = {
    html: (b, i) => {
      const a = AFFICHES[b.a || 0], W = a.W, H = a.H, d = dirOf(a), et = ETAPES(a);
      return `<div class="af ${REDUCED ? 'flat' : ''}" data-b="${i}" style="--h:${hv(540)}vh">
      <div class="af-pin">
        <figure class="fg af-fg" style="--r:${(W / H).toFixed(4)}">
          <div class="af-fr" style="aspect-ratio:${W} / ${H}" role="img" aria-label="${esc(a.titre)}, refaite calque par calque">
            <img class="af-ph" src="${d}/calques/photo.webp" style="${box(a.photo, W, H)}" alt="" loading="lazy" decoding="async">
            <img class="af-dg" src="${d}/calques/photo-degrade.webp" style="${box(a.photo, W, H)}" alt="" loading="lazy" decoding="async">
            <svg class="af-sel" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${a.sel}" pathLength="1"/></svg>
            <i class="af-scan" style="left:${pc(a.photo[0] - 40, W)};width:${pc(a.photo[2] - a.photo[0] + 80, W)}"></i>
            <img class="af-phr" src="${d}/calques/phrase.webp" style="${box(a.phrase.b, W, H)}" alt="" loading="lazy" decoding="async">
            <i class="af-car" style="top:${pc(a.phrase.b[1] - 6, H)};height:${pc(a.phrase.b[3] - a.phrase.b[1] + 12, H)}"></i>
            ${a.lettres.map((l) => `<img class="af-l" src="${d}/calques/lettres/${l.src}" style="${box(l.b, W, H)}" alt="" loading="lazy" decoding="async">`).join('')}
            <img class="af-tx" src="${d}/calques/texture.webp" style="${box(a.texture.b, W, H)}" alt="" loading="lazy" decoding="async">
            <img class="af-fin" src="${d}/finale.webp" alt="${esc(a.alt)}" loading="lazy" decoding="async">
          </div>
          <figcaption class="mono"><span class="af-cap">${esc(a.titre)} · 01 / 06</span>
            <span class="af-g"><i style="background:${gradCss(a.degrade.arrets)}"></i>${esc(a.degrade.nom)}</span></figcaption>
        </figure>
        <ol class="st ${REDUCED ? 'flat' : ''}">${et.map(([t, x], k) => `<li data-k="${k}"><span class="mono">${pad2(k + 1)}</span><p><b>${esc(t)}.</b> ${esc(x)}</p></li>`).join('')}</ol>
      </div></div>`;
    },
    wire: (sec, b) => {
      const a = AFFICHES[b.a || 0], W = a.W, H = a.H;
      const dg = $('.af-dg', sec), sel = $('.af-sel', sec), selP = $('.af-sel path', sec), scan = $('.af-scan', sec);
      const phr = $('.af-phr', sec), car = $('.af-car', sec), tx = $('.af-tx', sec), fin = $('.af-fin', sec);
      const ls = $$('.af-l', sec), ol = $('.st', sec), cap = $('.af-cap', sec), g = $('.af-g', sec), fg = $('.af-fg', sec);
      near(sec, () => $$('img', sec).forEach((im) => { im.loading = 'eager'; }), '160% 0px');
      // chaque lettre part de sa place dans la phrase (à la taille de la phrase), et rejoint la sienne
      const from = a.lettres.map((l) => {
        const fw = l.b[2] - l.b[0], fh = l.b[3] - l.b[1], ow = l.o[2] - l.o[0], oh = l.o[3] - l.o[1];
        const s = Math.min(ow / fw, oh / fh);
        return { s, x: (((l.o[0] + l.o[2]) / 2 - (l.b[0] + l.b[2]) / 2) / fw) * 100, y: (((l.o[1] + l.o[3]) / 2 - (l.b[1] + l.b[3]) / 2) / fh) * 100 };
      });
      const ph = [(a.photo[1]) / H, (a.photo[3]) / H];
      const pb = a.phrase.b;
      const n = ls.length, STG = 0.5 / Math.max(1, n - 1);
      const render = (p) => {
        const k = Math.max(0, PH.findIndex((v, j) => p < PH[j + 1] || j === PH.length - 2));
        const u = (j) => clamp((p - PH[j]) / (PH[j + 1] - PH[j]));
        stepOn(ol, k);
        setText(cap, `${a.titre} · ${pad2(k + 1)} / 06`);
        fg.dataset.k = k;
        // 1. la sélection : le contour se dessine autour du bras, puis s'efface
        selP.style.strokeDashoffset = (1 - clamp(u(0) / 0.85)).toFixed(4);
        sel.style.opacity = (1 - clamp(u(1) / 0.25)).toFixed(3);
        // 2. le dégradé : la ligne rouge descend sur la photo, la couleur au-dessus d'elle
        const u1 = io3(clamp(u(1) / 0.9));
        dg.style.clipPath = `inset(0 0 ${((1 - u1) * 100).toFixed(2)}% 0)`;
        const y = ph[0] + (ph[1] - ph[0]) * u1;
        scan.style.top = `${(Math.min(y, 1) * 100).toFixed(2)}%`;
        scan.style.opacity = u(1) > 0 && u(1) < 1 && y < 1 ? 1 : 0;
        // 3. la phrase se tape, le curseur texte la suit
        const u2 = clamp(u(2) / 0.8);
        phr.style.clipPath = `inset(-10% ${((1 - u2) * 100).toFixed(2)}% -10% 0)`;
        car.style.left = pc(pb[0] + (pb[2] - pb[0]) * u2 + 4, W);
        car.style.opacity = u(2) > 0 && u(2) < 1 ? 1 : 0;
        // 4. éclatée : chaque lettre quitte la phrase et prend sa place, l'une après l'autre
        const u3 = u(3);
        phr.style.opacity = (1 - clamp(u3 / 0.3)).toFixed(3);
        ls.forEach((l, j) => {
          const q = io3(clamp((u3 - j * STG) / 0.5)), f = from[j];
          if (l._q === q) return;
          l._q = q;
          l.style.opacity = u3 > 0 ? 1 : 0;
          l.style.transform = q >= 1 ? '' : `translate(${(f.x * (1 - q)).toFixed(2)}%, ${(f.y * (1 - q)).toFixed(2)}%) scale(${(f.s + (1 - f.s) * q).toFixed(4)})`;
        });
        // 5. la texture, en Écran ; 6. l'affiche finale (le fichier fusionné)
        tx.style.opacity = clamp(u(4) / 0.8).toFixed(3);
        fin.style.opacity = clamp(u(5) / 0.6).toFixed(3);
      };
      if (REDUCED) { render(1); g.classList.add('on'); return; }
      let last = -1;
      onTick((vh) => {
        const p = Math.round(prog(sec, vh) * 2000) / 2000;
        if (p === last) return;
        last = p;
        render(p);
      });
    },
  };

  // ——— les quatre photos : la ligne rouge descend, le dégradé prend la place des gris ———
  const degrades = {
    html: (b, i) => `<div class="dg" data-b="${i}">${AFFICHES.map((a) => {
      const pw = a.photo[2] - a.photo[0], ph = a.photo[3] - a.photo[1], d = dirOf(a);
      return `<figure class="fg dg-i" style="--r:${(pw / ph).toFixed(4)}">
        <div class="dg-fr" style="aspect-ratio:${pw} / ${ph}">
          <img class="dg-a" src="${d}/calques/photo-s.webp" alt="${esc(a.titre)} : la photo détourée" loading="lazy" decoding="async">
          <img class="dg-b" src="${d}/calques/photo-degrade-s.webp" alt="${esc(a.titre)} : la photo après le dégradé ${esc(a.degrade.nom)}" loading="lazy" decoding="async">
          <i class="dg-scan"></i>
        </div>
        <div class="dg-bar" aria-hidden="true"><i class="dg-gr"></i><i class="dg-c" style="background:${gradCss(a.degrade.arrets)}"></i></div>
        <figcaption class="mono"><span>${esc(a.titre)}</span><span>${esc(a.degrade.nom)}</span></figcaption>
      </figure>`;
    }).join('')}</div>`,
    wire: (root) => {
      if (REDUCED) return;
      const its = $$('.dg-i', root).map((f) => ({ b: $('.dg-b', f), s: $('.dg-scan', f), c: $('.dg-c', f), u: -1 }));
      onTick((vh) => {
        const r = root.getBoundingClientRect();
        if (r.top > vh * 1.2 || r.bottom < -vh * 0.2) return;
        const base = (vh * 0.95 - r.top) / (vh * 0.6);
        its.forEach((it, k) => {
          const u = Math.round(io3(clamp((base - k * 0.13) / 0.6)) * 1000) / 1000;
          if (u === it.u) return;
          it.u = u;
          it.b.style.clipPath = `inset(0 0 ${((1 - u) * 100).toFixed(1)}% 0)`;
          it.s.style.top = `${(u * 100).toFixed(1)}%`;
          it.s.style.opacity = u > 0.005 && u < 0.995 ? 1 : 0;
          it.c.style.clipPath = `inset(0 ${((1 - u) * 100).toFixed(1)}% 0 0)`;
        });
      });
    },
  };

  // ——— une lettre, une typo : les 51 signes, en Geist (comme dans le RAW), puis chacun dans sa police ———
  // unités : hauteur d'x = 100 (comme lettres.json) ; --u (CSS) donne la hauteur d'x en pixels
  const GEIST = 100 / 0.53; // corps de Geist pour une hauteur d'x de 100
  const lettres = {
    html: (b, i) => {
      const all = AFFICHES.flatMap((a) => a.lettres), nK = all.filter((l) => l.f.startsWith('Coulee')).length;
      return `<div class="lt" data-b="${i}">
        <p class="lt-lg mono"><span><i></i>Chimère · ${all.length - nK} lettres</span><span class="cl"><i></i>Coulée · ${nK} lettres</span><span class="lt-h">Dans le RAW, tout est en Geist. Dans l’affiche, chaque lettre a sa typo.</span></p>
        ${AFFICHES.map((a, k) => {
          let j = 0;
          const cells = [...a.titre].map((ch) => {
            if (ch === ' ') return '<li class="lt-sp" aria-hidden="true"></li>';
            const l = a.lettres[j++];
            return `<li class="lt-c ${l.f.startsWith('Coulee') ? 'cl' : ''}"><svg class="lt-g" viewBox="0 -160 120 222" style="--w:1.2;--h:2.22" aria-hidden="true">
              <text class="lt-ge" x="60" y="0" text-anchor="middle" font-size="${GEIST.toFixed(1)}">${esc(ch)}</text><path class="lt-p"/></svg>
              <span class="mono lt-n">${esc(style(l.f))}</span></li>`;
          }).join('');
          return `<div class="lt-ph"><p class="mono lt-t">${pad2(k + 1)} · ${esc(a.titre)}</p><ol class="lt-row" aria-label="« ${esc(a.titre)} », une typo par lettre">${cells}</ol></div>`;
        }).join('')}
      </div>`;
    },
    wire: (root) => {
      let data = null;
      const load = () => data || (data = fetch(`${CIG}/lettres.json`).then((r) => r.json()));
      const rows = $$('.lt-row', root);
      // la lettre de sa police ; même échelle partout, la boîte suit les jambages (la Brodée descend loin)
      const fill = (row, L) => {
        const y0 = Math.min(-150, ...L.map((g) => g.b[1])) - 6, y1 = Math.max(56, ...L.map((g) => g.b[3])) + 6;
        $$('.lt-c', row).forEach((c, j) => {
          const g = L[j], sv = $('.lt-g', c);
          if (!g) return;
          const x0 = Math.min(0, g.b[0]) - 6, x1 = Math.max(g.w, g.b[2]) + 6, w = Math.max(x1 - x0, 100), vx = x0 - (w - (x1 - x0)) / 2;
          sv.setAttribute('viewBox', `${vx.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${(y1 - y0).toFixed(1)}`);
          sv.style.setProperty('--w', (w / 100).toFixed(3));
          sv.style.setProperty('--h', ((y1 - y0) / 100).toFixed(3));
          $('.lt-ge', sv).setAttribute('x', (vx + w / 2).toFixed(1));
          $('.lt-p', sv).setAttribute('d', g.d);
        });
      };
      // sur grand écran, chaque phrase tient sur une ligne : la hauteur d'x (--u) se règle sur la plus longue
      const fit = () => {
        const W = root.clientWidth;
        if (W < 760 || !rows.every((r) => r._ok)) { root.style.removeProperty('--u'); return; }
        const m = parseFloat(getComputedStyle($('.lt-c', root)).minWidth) || 80;
        const sp = $('.lt-sp', root), spW = sp ? sp.getBoundingClientRect().width : 35;
        const need = (u) => Math.max(...rows.map((r) => $$('.lt-c', r).reduce((a, c) => a + Math.max(m, u * parseFloat($('.lt-g', c).style.getPropertyValue('--w'))), 0) + $$('.lt-sp', r).length * spW));
        let u = 52;
        while (u > 22 && need(u) > W) u -= 1;
        root.style.setProperty('--u', `${u}px`);
      };
      addEventListener('resize', fit);
      later(() => removeEventListener('resize', fit));
      const show = (row, k, anim) => load().then((L) => {
        if (!row._ok) { fill(row, L[k]); row._ok = 1; row.classList.add('ok'); fit(); }
        if (!anim) { row.classList.add('on'); return; }
        $$('.lt-c', row).forEach((c, j) => setTimeout(() => c.classList.add('on'), 160 + j * 75));
      }).catch(() => {});
      // les boîtes sont posées dès que le fichier arrive, avant que la rangée soit à l'écran
      near(root, () => load().then((L) => { rows.forEach((r, k) => { if (!r._ok) { fill(r, L[k]); r._ok = 1; r.classList.add('ok'); } }); fit(); }).catch(() => {}), '120% 0px');
      if (REDUCED) { near(root, () => rows.forEach((r, k) => show(r, k, false))); return; }
      const o = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        o.unobserve(e.target);
        show(e.target, rows.indexOf(e.target), true);
      }), { threshold: 0.6 });
      rows.forEach((r) => o.observe(r));
      later(() => o.disconnect());
    },
  };

  return { blocks: { affiche, degrades, lettres } };
}
