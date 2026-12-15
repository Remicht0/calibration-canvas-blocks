// Porté du labo de la refonte (décembre 2026) : voir src/site/README.md.
import { gsap, SplitText } from './gsap.js';
import { LABO } from './labo.js';
// Étape 1 — le chargement retenu : la pile (C).
// Trois retouches à comparer, la version courte pour un retour le même jour, et les compteurs 1, 5 et 6.
(() => {
  gsap.registerPlugin(SplitText);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const R = gsap.utils.random;
  const pad = (n) => String(n).padStart(3, '0');
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const T = (n) => `/img/s/${n}.webp`;

  // ——— tes treize projets et leurs images (js/images.js) ———
  // Moiré : le vrai logo est le tampon bleu ; les logotypes typographiques n'entrent pas dans la pile
  const PROJ = [];
  (window.MIRE_IMG || []).forEach(([id, , t]) => {
    let p = PROJ.find(([n]) => n === t);
    if (!p) PROJ.push(p = [t, []]);
    p[1].push(id);
  });
  // les images assez fortes pour finir sur le dessus de la pile
  const FINALS = window.MIRE_FINALS || [];
  const projOf = (n) => PROJ.find(([, ims]) => ims.includes(n))[0];

  // ——— ce que le navigateur retient, et rien d'autre : la date du jour et la dernière image finale.
  // Ça reste sur l'appareil de la personne, rien n'est envoyé nulle part. ———
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* navigation privée : on fait sans */ } },
  };
  const today = () => new Date().toLocaleDateString('sv'); // AAAA-MM-JJ, à l'heure de la personne
  const seenToday = () => store.get('mire-jour') === today();

  // à chaque visite : une image finale différente de la dernière fois, et une pile tirée au sort
  let SEQ = [], FIN = '', FINAL_T = '';
  const draw = () => {
    const last = store.get('mire-fin');
    const cand = FINALS.filter((f) => f !== last);
    FIN = cand[Math.floor(Math.random() * cand.length)];
    store.set('mire-fin', FIN);
    FINAL_T = T(FIN);
    // deux images qui se suivent ne viennent jamais du même projet
    const lists = shuffle(PROJ).map(([, ims]) => shuffle(ims.filter((n) => n !== FIN)));
    const out = [];
    for (let r = 0; out.length < 11 && r < 8; r++) lists.forEach((l) => { if (l[r] && out.length < 11) out.push(l[r]); });
    SEQ = out.map(T);
  };

  // tout ce qui doit tourner image par image
  // TICKS est vidé à chaque nouvelle entrée ; PERM garde ce qui vit toute la visite (le compteur de lecture)
  const TICKS = new Set(), PERM = new Set();
  gsap.ticker.add(() => { const now = performance.now(); TICKS.forEach((f) => f(now)); PERM.forEach((f) => f(now)); });

  // ——— le vrai chargement : le compteur n'affiche jamais plus que ce qui est réellement arrivé ———
  let playId = 0, live = null, realP = Promise.resolve();
  const real = { v: 100 };
  const load = (srcs) => {
    const me = playId;
    let n = 0;
    real.v = 0;
    realP = new Promise((res) => srcs.forEach((s) => {
      const i = new Image();
      i.onload = i.onerror = () => {
        if (me !== playId) return;
        n++;
        real.v = n >= srcs.length ? 100 : Math.floor((100 * n) / srcs.length);
        if (live) live();
        if (n >= srcs.length) res();
      };
      i.src = s;
    }));
  };
  // si les images ne sont pas encore là, on attend
  const gate = (t) => () => {
    if (real.v >= 100) return;
    const me = playId;
    t.pause();
    realP.then(() => { if (me === playId) { if (live) live(); t.resume(); } });
  };

  // ——— un plan de chargement différent à chaque visite ———
  const EASES = ['power2.out', 'power3.inOut', 'power1.inOut', 'expo.out', 'power2.inOut', 'sine.inOut', 'power4.out'];
  let PLAN = null;
  const makePlan = () => {
    const n = Math.round(R(2, 4));
    const cuts = [];
    for (let g = 0; cuts.length < n && g < 300; g++) {
      const x = Math.round(R(2, 97));
      if (cuts.every((c) => Math.abs(c - x) >= 7)) cuts.push(x);
    }
    cuts.sort((a, b) => a - b);
    if (Math.random() < 0.35 && cuts[cuts.length - 1] < 92) cuts.push(99);
    cuts.push(100);
    let tt = R(0.05, 0.25), prev = 0;
    const steps = cuts.map((to, i) => {
      const dist = to - prev, jump = Math.random() < 0.25;
      prev = to;
      const dur = jump ? R(0.1, 0.18) : (0.16 + dist * 0.008) * R(0.75, 1.3);
      const s = { at: tt, dur, to, ease: jump ? 'power2.out' : EASES[Math.floor(Math.random() * EASES.length)] };
      tt += dur + (i === cuts.length - 1 ? 0 : to === 99 ? R(0.3, 0.5) : R(0.05, 0.32));
      return s;
    });
    const k = R(1.6, 2.3) / tt;
    steps.forEach((s) => { s.at *= k; s.dur *= k; });
    return { steps, total: tt * k, cuts };
  };
  // l'instant exact où le compteur passe une valeur donnée (pour caler la chute des images dessus)
  const easeInv = (ease, y) => {
    const f = gsap.parseEase(ease);
    let lo = 0, hi = 1;
    for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (f(m) < y) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const timeAt = (P, at0, q) => {
    let prev = 0;
    for (const s of P.steps) {
      if (q <= s.to) return at0 + s.at + s.dur * easeInv(s.ease, (q - prev) / (s.to - prev));
      prev = s.to;
    }
    return at0 + P.total;
  };

  // ——————————————————————————————————————————————————————————————
  // LES COMPTEURS
  // ——————————————————————————————————————————————————————————————
  const DIG = (v) => {
    const uu = v % 10;
    const tt = (Math.floor(v / 10) % 10) + Math.max(0, uu - 9);
    const hh = Math.floor(v / 100) + (v >= 99 ? Math.max(0, (v % 100) - 99) : 0);
    return [hh, tt, uu];
  };
  const mk = (cls, html) => {
    const el = document.createElement('div');
    el.className = `ctr ${cls}`;
    el.innerHTML = html;
    return el;
  };
  const maskIO = (el) => ({
    intro: (t, at) => t.fromTo(el, { yPercent: 105 }, { yPercent: 0, duration: 0.9, ease: 'expo.out' }, at),
    outro: (t, at) => t.to(el, { yPercent: -105, duration: 0.55, ease: 'expo.in' }, at),
  });

  // 1. Rouleaux — simple, intemporel
  const cRoll = () => {
    const col = (n) => `<span class="d"><span class="s">${Array.from({ length: n }, (_, i) => `<span>${i % 10}</span>`).join('')}</span></span>`;
    const el = mk('roll', col(2) + col(11) + col(11));
    const S = $$('.s', el);
    const set = (v) => DIG(v).forEach((x, i) => (S[i].style.transform = `translateY(${-x}em)`));
    set(0);
    return { el, set, ...maskIO(el) };
  };

  // 5. Brouillage — chaque chiffre qui change passe par des signes au hasard avant de se fixer
  const cScramble = () => {
    const el = mk('scr', '<span class="d"></span>'.repeat(3));
    const D = [...el.children], GLY = '0123456789#%*+=/<>?';
    const st = D.map(() => ({ tgt: '', until: 0, last: 0 }));
    let on = false;
    const want = (s, now, base, spread) => st.forEach((o, i) => {
      if (s[i] !== o.tgt) { o.tgt = s[i]; o.until = Math.max(o.until, now + base + spread * (2 - i)); }
    });
    TICKS.add((now) => st.forEach((o, i) => {
      const d = D[i];
      if (now < o.until) {
        if (now - o.last > 45) { o.last = now; d.textContent = GLY[Math.floor(Math.random() * GLY.length)]; d.classList.add('x'); }
      } else if (d.textContent !== o.tgt || d.classList.contains('x')) { d.textContent = o.tgt; d.classList.remove('x'); }
    }));
    const set = (v) => { if (on) want(pad(Math.floor(v)), performance.now(), R(70, 150), 25); };
    return { el, set,
      intro: (t, at) => t.add(() => { on = true; want('000', performance.now(), 260, 90); }, at),
      outro: (t, at) => t.add(() => { on = false; want('   ', performance.now(), 160, 60); }, at) };
  };

  // 6. Grille — les chiffres de la typo du site (Geist), redessinés sur une grille de pavés.
  //    6a nette : gros pavés pleins, aucun point sur les bords · 6b nette fine : pareil, en plus fin
  //    6c tramée : l'ancienne version, avec des pavés de tailles variables sur les bords
  const PIXV = { '6a': [7, 8, true], '6b': [10, 11, true], '6c': [10, 11, false] };
  const pixCache = {};
  const pixTable = (C, Rr, bin) => {
    const key = `${C}-${Rr}-${bin}`;
    if (pixCache[key]) return pixCache[key];
    const K = 16, cv = document.createElement('canvas');
    cv.width = C * K; cv.height = Rr * K;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.font = '500 100px Geist';
    const fs = (100 * Rr * K) / g.measureText('0').actualBoundingBoxAscent; // le chiffre fait pile Rr pavés de haut
    g.font = `500 ${fs}px Geist`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    const tab = [];
    for (let dg = 0; dg < 10; dg++) {
      g.clearRect(0, 0, cv.width, cv.height);
      g.fillText(String(dg), (C * K) / 2, Rr * K);
      const a = g.getImageData(0, 0, C * K, Rr * K).data, cov = [];
      for (let j = 0; j < Rr; j++) for (let i = 0; i < C; i++) {
        let sum = 0;
        for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) sum += a[((j * K + y) * C * K + i * K + x) * 4 + 3];
        const c = sum / (K * K * 255);
        cov.push(bin ? (c >= 0.5 ? 1.02 : 0) : c < 0.2 ? 0 : c > 0.85 ? 1.04 : c ** 0.75);
      }
      tab.push(cov);
    }
    return (pixCache[key] = tab);
  };
  const cPix = (key, ticks = TICKS) => () => {
    const [C, Rr, bin] = PIXV[key], tab = pixTable(C, Rr, bin), ps = 0.73 / Rr, f = (x) => x.toFixed(4);
    let cells = '';
    // les pavés changent en balayage, du haut vers le bas, plutôt qu'au hasard : moins de bruit
    for (let j = 0; j < Rr; j++) for (let i = 0; i < C; i++) {
      cells += `<i style="left:${f(i * ps)}em;top:${f(j * ps)}em;width:${f(ps)}em;height:${f(ps)}em;transition-delay:${Math.round((j / Rr) * 90 + (i / C) * 30 + R(0, 14))}ms"></i>`;
    }
    const el = mk('px', `<span class="pd" style="width:${f(C * ps)}em">${cells}</span>`.repeat(3));
    el.style.gap = `${f(ps * 0.8)}em`; // un pavé d'écart entre deux chiffres, à peu près
    const CE = $$('.pd', el).map((g) => $$('i', g));
    const shown = [-1, -1, -1], want = [0, 0, 0], last = [0, 0, 0];
    let on = false;
    const paint = (i, dg) => { shown[i] = dg; CE[i].forEach((c, k) => (c.style.transform = `scale(${dg < 0 ? 0 : tab[dg][k]})`)); };
    ticks.add((now) => { if (on) want.forEach((dg, i) => { if (dg !== shown[i] && now - last[i] > 70) { last[i] = now; paint(i, dg); } }); });
    const set = (v) => { const s = pad(Math.floor(v)); [0, 1, 2].forEach((i) => (want[i] = +s[i])); };
    return { el, set,
      intro: (t, at) => t.add(() => { on = true; }, at),
      outro: (t, at) => t.add(() => { on = false; [0, 1, 2].forEach((i) => paint(i, -1)); }, at) };
  };

  const CTR = {
    1: ['Rouleaux', cRoll], 5: ['Brouillage', cScramble],
    '6a': ['Grille nette', cPix('6a')], '6b': ['Grille nette fine', cPix('6b')], '6c': ['Grille tramée', cPix('6c')],
  };

  // ——————————————————————————————————————————————————————————————
  // LA PILE
  // ——————————————————————————————————————————————————————————————
  // validé : compteur 6a en moyen, les trois retouches, le titre en vague. La visite est réglée sur « auto ».
  const S = { c: '6a', s: 'm', r: [1, 1, 1], v: 'a', h: '2' };
  const ld = $('#ld'), lab = $('#lab'), cap = $('#cap');
  let tl = null, hl, hr;
  const tag = '<p class="ld-tag mono">Rémi Marty — Portfolio 2026</p>';

  const frame = (inner) => {
    ld.className = 'ld';
    ld.innerHTML = `${inner}<div class="odo-wrap"></div>${tag}`;
    const C = CTR[S.c][1]();
    const w = $('.odo-wrap', ld);
    w.classList.toggle('mid', S.s === 'm');
    w.appendChild(C.el);
    return C;
  };
  const count = (t, at, C) => {
    const P = (PLAN = makePlan()), c = { v: 0 };
    const up = () => C.set(Math.min(c.v, real.v));
    live = up;
    P.steps.forEach((s) => t.to(c, { v: s.to, duration: s.dur, ease: s.ease, onUpdate: up }, at + s.at));
    const end = at + P.total;
    t.add(gate(t), end);
    return end;
  };

  // ——— l'arrivée du titre ———
  // chaque lettre monte de derrière sa ligne, l'une après l'autre : R, puis é, puis m, puis i…
  // lg = décalage entre deux lignes d'un même bloc · rb = retard du bloc de droite
  const TXT = {
    0: ['Actuelle', null],
    1: ['Cascade', { from: { yPercent: 110 }, dur: 1.1, ease: 'power4.out', st: 0.065, lg: 0.14, rb: 0.22 }],
    2: ['Vague', { from: { yPercent: 110, rotation: 14 }, dur: 1.3, ease: 'expo.out', st: 0.05, lg: 0.12, rb: 0.18 }],
    3: ['Crans', { from: { yPercent: 110 }, dur: 0.5, ease: 'steps(5)', st: 0.05, lg: 0.14, rb: 0.2 }],
    4: ['Lecture', { from: { yPercent: 110 }, dur: 1, ease: 'power4.out', st: 0.035, seq: true }],
  };
  const byLine = (st) => st.lines.map((l) => st.chars.filter((c) => l.contains(c)));
  const resetHero = () => {
    gsap.set([...hl.chars, ...hr.chars], { yPercent: 110, rotation: 0 });
    gsap.set('.fade', { opacity: 0, y: 12 });
    gsap.set('.nav > *', { opacity: 0, yPercent: -120 });
  };
  const heroIn = (t, at, skipBrand) => {
    const v = TXT[S.h][1];
    let end = at + 0.5;
    if (!v) {
      t.to(hl.chars, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.03 }, at)
        .to(hr.chars, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.03 }, at + 0.12);
    } else {
      let acc = 0;
      [byLine(hl), byLine(hr)].forEach((lines, b) => lines.forEach((cs, k) => {
        // en ordre de lecture, chaque ligne attend la fin de la précédente ; sinon les lignes se chevauchent en diagonale
        const off = v.seq ? acc : b * v.rb + k * v.lg;
        acc += cs.length * v.st;
        t.fromTo(cs, { ...v.from, transformOrigin: '0% 100%' }, { yPercent: 0, rotation: 0, duration: v.dur, ease: v.ease, stagger: v.st }, at + off);
        end = Math.max(end, at + off + cs.length * v.st * 0.6);
      }));
    }
    t.add(() => document.body.classList.remove('locked'), at);
    t.to(skipBrand ? '.nav > *:not(#brand)' : '.nav > *', { opacity: 1, yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07 }, at + 0.3)
      .to('.fade', { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 }, end);
  };

  // retouche 3 — le logo de l'en-tête apparaît en bloc, puis se déplie en ligne
  const logoIn = (t, at) => {
    const { BL, BLOC, LIGNE, pos } = HD;
    gsap.set('#brand', { opacity: 1, yPercent: 0 });
    BL.forEach((l, i) => gsap.set(l, { ...pos(BLOC, i), clipPath: 'inset(100% 0% 0% 0%)' }));
    t.to(BL, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'expo.out', stagger: 0.06 }, at);
    BL.forEach((l, i) => t.to(l, { ...pos(LIGNE, i), duration: 0.8, ease: 'expo.inOut' }, at + 0.5 + (i >= 2 ? 0 : 0.04)));
  };

  const sheetW = () => (innerWidth < 820 ? innerWidth * 0.5 : Math.min(innerWidth * 0.22, 300));
  const SIZES = [0.62, 0.74, 0.86, 1, 1.12, 1.26];

  const runC = () => {
    const [rRythme, rFormats, rLogo] = S.r;
    const C = frame('<div class="ld-bg"></div>');
    const N = 12, base = sheetW(), sheets = [];
    for (let i = 0; i < N; i++) {
      const s = document.createElement('div');
      s.className = 'c-sheet';
      s.innerHTML = `<img src="${i === N - 1 ? FINAL_T : SEQ[i]}" alt="">`;
      ld.insertBefore(s, $('.odo-wrap', ld));
      // retouche 2 — des formats variés ; la dernière, un peu plus grande, se pose au centre
      const w = base * (rFormats ? (i === N - 1 ? 1.1 : SIZES[Math.floor(Math.random() * SIZES.length)]) : 1);
      gsap.set(s, { width: w, xPercent: -50, yPercent: -50 });
      s.maxX = Math.max(0, (innerWidth - w) / 2 - 10); // jamais coupée par le bord de l'écran
      sheets.push(s);
    }
    const t = gsap.timeline();
    t.from('.ld-tag', { opacity: 0, duration: 0.6 }, 0.2);
    C.intro(t, 0.1);
    // avec le rythme, la dernière image tombe pile à 100 : on lui laisse un temps de pose avant l'envol
    const at0 = 0.15, end = count(t, at0, C), d = end + (rRythme ? 0.4 : 0.15);
    sheets.forEach((s, i) => {
      const last = i === N - 1;
      // retouche 1 — chaque image tombe au moment où le compteur passe sa part : les à-coups font tomber des paquets
      const at = rRythme ? Math.max(0, timeAt(PLAN, at0, ((i + 1) / N) * 100) - 0.08) : at0 + (end - 0.6) * (i / (N - 1)) ** 0.78;
      const to = rFormats
        ? { x: last ? 0 : gsap.utils.clamp(-s.maxX, s.maxX, R(-1, 1) * base * 0.55), y: last ? 0 : R(-1, 1) * base * 0.34, rotation: last ? 0 : R(-2.5, 2.5) }
        : { x: R(-22, 22), y: R(-14, 14), rotation: last ? R(-2, 2) : R(-8, 8) };
      t.fromTo(s, { y: -innerHeight * 1.1, x: to.x + R(-90, 90), rotation: R(-18, 18) }, { ...to, duration: 0.8, ease: 'expo.out' }, at);
    });
    C.outro(t, d);
    t.to('.ld-tag', { opacity: 0, duration: 0.3 }, d)
      .to([...sheets].reverse(), { y: () => -innerHeight * 1.2, rotation: () => R(-12, 12), duration: 0.9, ease: 'expo.in', stagger: 0.025 }, d + 0.1)
      .to('.ld-bg', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut' }, d + 0.45);
    heroIn(t, d + 0.95, !!rLogo);
    if (rLogo) logoIn(t, d + 1.2);
    return t;
  };

  // le retour le même jour : une seule image (le dessus de la pile), qui s'envole tout de suite
  const runShort = () => {
    ld.className = 'ld';
    ld.innerHTML = `<div class="ld-bg"></div><div class="c-sheet"><img src="${FINAL_T}" alt=""></div>`;
    const s = $('.c-sheet', ld);
    gsap.set(s, { width: sheetW() * 1.1, xPercent: -50, yPercent: -50 });
    PLAN = null;
    live = null;
    const t = gsap.timeline();
    t.fromTo(s, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.45, ease: 'expo.out' }, 0)
      .add(gate(t), 0.3)
      .to(s, { y: () => -innerHeight * 1.2, rotation: R(-8, 8), duration: 0.7, ease: 'expo.in' }, 0.32)
      .to('.ld-bg', { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.8, ease: 'expo.inOut' }, 0.45);
    heroIn(t, 0.75, !!S.r[2]);
    if (S.r[2]) logoIn(t, 1.0);
    return t;
  };

  // ——————————————————————————————————————————————————————————————
  // LA BARRE D'ESSAI
  // ——————————————————————————————————————————————————————————————
  const caption = (mode, wasToday) => {
    const how = mode === 'r'
      ? `version courte${S.v === 'a' ? ' (déjà ouvert aujourd’hui)' : ''}`
      : `version complète${S.v === 'a' ? ' (première ouverture du jour)' : ''} : 0 → ${PLAN.cuts.join(' → ')}`;
    cap.innerHTML = `Entrée validée : la pile, ${how} · dessus de la pile : ${projOf(FIN)}`;
  };

  const play = () => {
    playId++;
    if (tl) tl.kill();
    gsap.killTweensOf('*');
    TICKS.clear();
    live = null;
    lab.classList.add('hide');
    document.body.classList.add('locked');
    scrollTo(0, 0);
    HD.reset();
    resetHero();
    draw();
    const wasToday = seenToday();
    const mode = S.v === 'a' ? (wasToday ? 'r' : 'p') : S.v;
    store.set('mire-jour', today());
    load(mode === 'r' ? [FINAL_T] : [...SEQ, FINAL_T]);
    tl = mode === 'r' ? runShort() : runC();
    caption(mode, wasToday);
    tl.eventCallback('onComplete', () => lab.classList.remove('hide'));
  };
  $('#replay').addEventListener('click', () => { S.v = 'p'; play(); });
  let rz, lastW = innerWidth;
  if (LABO) addEventListener('resize', () => {
    if (Math.abs(innerWidth - lastW) < 2) return;
    lastW = innerWidth;
    clearTimeout(rz); rz = setTimeout(play, 250);
  });

  // arrivée sur une ancre (« ← Index » depuis une fiche) : pas d'entrée, on va droit à la section
  const ARRIVE = !LABO && /^#(murA|ls|rv|ft)$/.test(location.hash) ? document.querySelector(location.hash) : null;
  const skip = () => {
    ld.innerHTML = '';
    document.body.classList.remove('locked');
    HD.reset();
    store.set('mire-jour', today());
    // la liste se pose elle-même (sur le projet qu'on vient de voir) ; les autres sections, par l'ancre
    requestAnimationFrame(() => { if (!(ARRIVE.id === 'ls' && window.LS && window.LS.land())) ARRIVE.scrollIntoView(); });
  };
  ld.innerHTML = ARRIVE ? '' : '<div class="ld-bg"></div>';
  document.documentElement.classList.remove('ld-pre');
  document.fonts.ready.then(() => {
    hl = SplitText.create('.h-left', { type: 'lines,chars', mask: 'lines' });
    hr = SplitText.create('.h-right', { type: 'lines,chars', mask: 'lines' });
    if (ARRIVE) skip(); else play();
    HD.mountReader(cPix('6a', PERM)());
  });
})();
