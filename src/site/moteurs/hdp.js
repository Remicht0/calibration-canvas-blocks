// Porté du labo de la refonte (décembre 2026) : voir src/site/README.md.
// Le header — « L'image, la couleur, le bitmap. » Le vide du milieu sert de page :
// sous la souris, les travaux s'impriment en pavés (24, 12, puis 6 px) et se défont de même.
// Chaque trait imprime un projet ; au trait suivant, le projet d'après. Sans souris (téléphone, ou souris
// immobile), un curseur fantôme trace lentement au milieu, pour que le header ne soit jamais vide.
// Le grand reste immobile, le petit bouge en bitmap. Avec « réduire les animations », rien.
import { DPR, mk } from './liste-fx.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const box = document.querySelector('.stage-hero');
if (box && !REDUCED) {
  // les images des treize projets (js/images.js) : [id, numéro, projet, format]
  const IMG = (window.MIRE_IMG || []).map(([id, n, t]) => [n, t, id]);
  const CELL = 24; // le pavé : un pas de la grille, comme dans la liste
  const LV = [24, 12, 6]; // les trois finesses d'impression
  const STEP = 70; // ms par cran
  const LIFE = 1300; // ms entre l'impression et le début du retour en gros pavés
  const R = 2.2; // rayon de la brosse, en pavés

  const cv = document.createElement('canvas');
  cv.className = 'hdp';
  cv.setAttribute('aria-hidden', 'true');
  box.prepend(cv);
  const g = cv.getContext('2d');
  // la légende : le projet en train de s'imprimer, dans la colonne vide du pied du header
  const cap = box.querySelector('.h-p0') || document.createElement('p');

  let W = 0, H = 0, cols = 0, rows = 0;
  // pour chaque image, trois petites toiles : l'image posée « en couverture » sur le header, réduite à 1 px par pavé
  // on ne charge une image qu'au moment où elle approche (la courante et les trois suivantes)
  const src = IMG.map(([n, t, id]) => ({ n, t, id, img: null, ok: false, lv: [] }));
  const want = (o) => {
    if (o.img) return;
    o.img = new Image();
    o.img.decoding = 'async';
    o.img.onload = () => { o.ok = true; bake(o); };
    o.img.src = `/img/s/${o.id}.webp`;
  };
  // l'ordre : tout est mélangé à chaque visite, deux traits de suite ne viennent jamais du même projet,
  // et aucune image ne revient avant qu'on ait vu toutes les autres
  const shuffle = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const deal = (prevT) => {
    const by = {};
    shuffle(src.map((o, i) => i)).forEach((i) => (by[src[i].t] = by[src[i].t] || []).push(i));
    const out = [];
    let last = prevT;
    while (out.length < src.length) {
      // un projet tiré au sort, d'autant plus souvent qu'il lui reste d'images (rien ne finit en grappe), jamais deux fois de suite
      const ks = Object.keys(by).filter((q) => by[q].length && q !== last);
      let k = ks.length ? null : Object.keys(by).find((q) => by[q].length);
      if (!k) {
        let r = Math.random() * ks.reduce((t, q) => t + by[q].length, 0);
        k = ks.find((q) => (r -= by[q].length) < 0) || ks[ks.length - 1];
      }
      out.push(by[k].pop());
      last = k;
    }
    return out;
  };
  let ORDER = deal(''), pos = 0;
  const ahead = () => { for (let i = 0; i < 4; i++) want(src[ORDER[(pos + i) % ORDER.length]]); };
  const bake = (o) => {
    if (!o.ok || !W) return;
    const iw = o.img.naturalWidth, ih = o.img.naturalHeight, s = Math.max(W / iw, H / ih);
    o.lv = LV.map((p) => {
      const c = mk(Math.ceil(W / p), Math.ceil(H / p)), x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(o.img, ((W - iw * s) / 2) / p, ((H - ih * s) / 2) / p, (iw * s) / p, (ih * s) / p);
      return c;
    });
  };
  const size = () => {
    const r = box.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    // que des pavés entiers, et rien sur le pied du header : pas de pavé coupé au bord (il laissait un trait d'un pixel)
    const foot = box.querySelector('.h-foot'), fy = foot ? foot.getBoundingClientRect().top - r.top - 16 : H;
    cols = Math.floor(W / CELL); rows = Math.max(0, Math.floor(Math.min(H, fy) / CELL));
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = `${W}px`; cv.style.height = `${H}px`;
    src.forEach(bake);
    resAt = 0;
    resKey = '';
    resDirty = true;
  };

  // ——— la réserve : sous les lettres du titre, le papier reste nu, comme sur un écran de sérigraphie ———
  // Le titre est redessiné en tout petit (un point = un carré de 6 px), élargi d'un carré : l'image
  // s'imprime autour des lettres, jamais dessous, avec un fin liseré de papier, quelle que soit sa finesse.
  // La mesure suit les lettres (entrée, entrée rejouée, redimensionnement) : refaite tant que l'image s'imprime.
  const F = LV[LV.length - 1], K = CELL / F;
  const tc = mk(1, 1), tx = tc.getContext('2d', { willReadFrequently: true });
  const MSK = mk(1, 1), mx = MSK.getContext('2d');
  const rg = document.createRange();
  let resAt = 0, resOn = false, resKey = '', resCell = null, resDirty = true;
  // on ne remesure que si quelque chose a bougé dans le titre (son entrée, une entrée rejouée, une police arrivée) :
  // titre immobile, aucune mesure, donc aucun recalcul de la page pendant que l'image s'imprime
  new MutationObserver((recs) => { if (recs.some((r) => !cap.contains(r.target))) resDirty = true; })
    .observe(box, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style', 'class'] });
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { resDirty = true; });
  const reserve = () => {
    const fc = Math.ceil(W / F), fr = Math.ceil(H / F);
    const r = box.getBoundingClientRect(), clips = new Map();
    // le cache de ligne de SplitText (overflow masqué) : une lettre encore cachée dessous ne compte pas
    const clipOf = (e0, root) => {
      for (let e = e0; e && e !== root; e = e.parentElement) {
        if (!clips.has(e)) clips.set(e, getComputedStyle(e).overflow !== 'visible' ? e.getBoundingClientRect() : null);
        if (clips.get(e)) return clips.get(e);
      }
      return null;
    };
    // d'abord on relève tout (où est chaque lettre, ce qui la cache) ; si rien n'a bougé depuis la dernière fois, le masque est bon
    const runs = [];
    let key = `${fc}x${fr}`;
    const px = (v) => Math.round(v * 4) / 4;
    box.querySelectorAll('.h-left, .h-right').forEach((el) => {
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        const pe = n.parentElement, cs = getComputedStyle(pe), s = n.textContent, cl = clipOf(pe, el);
        const run = { font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, cl, ch: [] };
        key += `|${run.font}`;
        if (cl) key += `[${px(cl.left - r.left)},${px(cl.top - r.top)},${px(cl.width)},${px(cl.height)}]`;
        for (let i = 0; i < s.length; i++) {
          if (!s[i].trim()) continue;
          rg.setStart(n, i); rg.setEnd(n, i + 1);
          const q = rg.getBoundingClientRect();
          if (!q.width) continue;
          run.ch.push([s[i], q.left - r.left, q.top - r.top]);
          key += `${s[i]}${px(q.left - r.left)},${px(q.top - r.top)}`;
        }
        runs.push(run);
      }
    });
    if (key === resKey) return;
    resKey = key;
    if (tc.width !== fc || tc.height !== fr) { tc.width = MSK.width = fc; tc.height = MSK.height = fr; }
    tx.setTransform(1, 0, 0, 1, 0, 0);
    tx.clearRect(0, 0, fc, fr);
    tx.setTransform(1 / F, 0, 0, 1 / F, 0, 0);
    tx.textBaseline = 'alphabetic';
    for (const { font, cl, ch } of runs) {
      tx.font = font;
      if (cl) { tx.save(); tx.beginPath(); tx.rect(cl.left - r.left, cl.top - r.top, cl.width, cl.height); tx.clip(); }
      for (const [c, x, y] of ch) tx.fillText(c, x, y + tx.measureText(c).fontBoundingBoxAscent);
      if (cl) tx.restore();
    }
    // les carrés qu'une lettre touche, puis un carré de marge tout autour
    const d = tx.getImageData(0, 0, fc, fr).data, hit = new Uint8Array(fc * fr), img = mx.createImageData(fc, fr), o = img.data;
    let any = false;
    for (let k = 0; k < fc * fr; k++) if (d[k * 4 + 3] > 24) { hit[k] = 1; any = true; }
    if (any) for (let v = 0; v < fr; v++) for (let u = 0; u < fc; u++) {
      if (!hit[u + v * fc]) continue;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const a = u + i, b = v + j;
        if (a >= 0 && b >= 0 && a < fc && b < fr) o[(a + b * fc) * 4 + 3] = 255;
      }
    }
    mx.putImageData(img, 0, 0);
    resOn = any;
    // les pavés de 24 px que la réserve touche : les autres n'ont pas besoin d'être découpés
    resCell = new Uint8Array(cols * rows);
    if (any) for (let v = 0; v < fr; v++) for (let u = 0; u < fc; u++) {
      if (!o[(u + v * fc) * 4 + 3]) continue;
      const a = Math.floor(u / K), b = Math.floor(v / K);
      if (a < cols && b < rows) resCell[a + b * cols] = 1;
    }
  };

  // les pavés vivants : clé = colonne + rangée * cols
  const live = new Map();
  let cur = ORDER[0], strokeT = 0, lastMove = -1e9, lastStamp = 0;
  const setCap = () => { const o = src[cur]; cap.innerHTML = `<span>${o.n}</span> ${o.t}`; };
  const stamp = (x, y, now) => {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), r = Math.ceil(R);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (i * i + j * j > R * R + 0.3) continue;
      const a = cx + i, b = cy + j;
      if (a < 0 || b < 0 || a >= cols || b >= rows) continue;
      const k = a + b * cols, c = live.get(k), held = now - LV.length * STEP;
      // un pavé déjà imprimé reste net tant que la brosse repasse ; sinon il (re)naît
      if (c && c.s === cur) { if (c.t0 < held) c.t0 = held; } else live.set(k, { a, b, s: cur, t0: now });
    }
  };
  // le trait : des tampons tous les 10 px, pour ne pas laisser de trous
  let px = null, py = null, who = '';
  const brush = (x, y, now, by) => {
    if (px === null || now - lastStamp > 400 || by !== who) { px = x; py = y; who = by; }
    const d = Math.hypot(x - px, y - py), n = Math.max(1, Math.ceil(d / 10));
    for (let i = 1; i <= n; i++) stamp(px + ((x - px) * i) / n, py + ((y - py) * i) / n, now);
    px = x; py = y;
    // un trait = un projet : après une pause, ou après un long trait, on passe au suivant
    if (now - lastStamp > 650 || now - strokeT > 2600) { if (lastStamp) advance(); strokeT = now; setCap(); }
    lastStamp = now;
  };

  // le trait suivant : l'image d'après dans l'ordre (si elle n'est pas encore arrivée, la première prête qui suit)
  function advance() {
    for (let tries = 0; tries < 6; tries++) {
      pos++;
      if (pos >= ORDER.length) { ORDER = deal(src[cur].t); pos = 0; }
      if (src[ORDER[pos]].ok || tries === 5) break;
    }
    cur = ORDER[pos];
    ahead();
  }

  const locked = () => document.body.classList.contains('locked');
  const onMove = (e) => {
    if (locked()) return;
    const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > rows * CELL) return;
    lastMove = performance.now();
    brush(x, y, lastMove, 'souris');
  };
  addEventListener('pointermove', onMove, { passive: true });

  // le curseur fantôme : une boucle lente au milieu du header
  let ghostT = Math.random() * 10;
  const ghost = (now, dt) => {
    ghostT += dt / 1000;
    const x = W * (0.5 + 0.3 * Math.sin(ghostT * 0.47)), y = H * (0.52 + 0.2 * Math.sin(ghostT * 0.83 + 1.3));
    brush(x, y, now, 'fantome');
  };

  let prev = performance.now(), vis = true;
  // header hors de l'écran : on efface tout, rien ne reste figé sur la toile
  const wipe = () => { live.clear(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); };
  new IntersectionObserver(([en]) => { vis = en.isIntersecting; if (!vis) wipe(); }).observe(box);
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(64, now - prev);
    prev = now;
    if (!vis || !W) return;
    if (!locked() && now - lastMove > 2200 && src[cur].ok) ghost(now, dt);
    if (!live.size) resAt = 0;
    else if (resDirty && now >= resAt) { resDirty = false; reserve(); resAt = now + 100; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.imageSmoothingEnabled = false;
    const n = LV.length, drawn = [];
    for (const [k, c] of live) {
      const o = src[c.s];
      if (!o.lv.length) continue;
      const age = now - c.t0;
      // impression : 24 → 12 → 6 ; tenue ; retour : 6 → 12 → 24 → plus rien
      let l;
      if (age < n * STEP) l = Math.floor(age / STEP);
      else if (age < n * STEP + LIFE) l = n - 1;
      else { const back = Math.floor((age - n * STEP - LIFE) / STEP); l = n - 2 - back; }
      if (l < 0) { if (age > n * STEP + LIFE) live.delete(k); continue; }
      // calé sur les pixels de l'écran : pas de jour ni de chevauchement entre deux pavés
      const m = CELL / LV[l], x0 = Math.round(c.a * CELL * DPR), y0 = Math.round(c.b * CELL * DPR);
      const w = Math.round((c.a + 1) * CELL * DPR) - x0, h = Math.round((c.b + 1) * CELL * DPR) - y0;
      g.drawImage(o.lv[l], c.a * m, c.b * m, m, m, x0, y0, w, h);
      if (resCell && resCell[c.a + c.b * cols]) drawn.push([c.a, c.b, x0, y0, w, h]);
    }
    // puis on retire la réserve : toujours à 6 px, même sous les gros pavés
    if (resOn && drawn.length) {
      g.globalCompositeOperation = 'destination-out';
      for (const [a, b, x0, y0, w, h] of drawn) g.drawImage(MSK, a * K, b * K, K, K, x0, y0, w, h);
      g.globalCompositeOperation = 'source-over';
    }
  };
  addEventListener('resize', () => { size(); wipe(); });
  ahead();
  size();
  setCap();
  requestAnimationFrame(frame);
}
