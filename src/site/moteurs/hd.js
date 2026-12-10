// Porté du labo de la refonte (décembre 2026) : voir src/site/README.md.
import { gsap, SplitText } from './gsap.js';
// Étape 2 — le header : la barre au défilement, le survol des liens et du bouton, le menu mobile.
// Chargé avant ld.js, qui se sert du logo construit ici (window.HD).
(() => {
  gsap.registerPlugin(SplitText);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const nav = $('.nav');

  // ——— le logo MIRE, lettre par lettre (chaque lettre fait 494 × 494), pour qu'il puisse se replier ———
  const GL = {
    M: { cx: 3, d: 'M403 3L3 3L3 497L97 497L97 89L203 89L203 497L297 497L297 89L403 89L403 497L497 497L497 3L403 3Z' },
    I: { cx: 603, d: 'M897 3L1097 3L1097 89L897 89L897 411L1097 411L1097 497L603 497L603 411L803 411L803 89L603 89L603 3L897 3Z' },
    R: { cx: 1203, d: 'M1697 3L1203 3L1203 497L1297 497L1297 293L1503 293L1503 497L1697 497L1697 411L1597 411L1597 293L1697 293L1697 3ZM1603 207L1297 207L1297 89L1603 89L1603 207Z' },
    E: { cx: 1803, d: 'M2297 3L1803 3L1803 497L2297 497L2297 411L1897 411L1897 293L2297 293L2297 207L1897 207L1897 89L2297 89L2297 3Z' },
  };
  const BLOC = [[0, 0], [600, 0], [0, 600], [600, 600]];
  const LIGNE = [[0, 0], [600, 0], [1200, 0], [1800, 0]];
  const BK = 13 / 494; // le logo fait 13 px de haut
  const pos = (lay, i) => ({ x: lay[i][0] * BK, y: lay[i][1] * BK });
  const brand = $('#brand');
  brand.setAttribute('aria-label', 'MIRE');
  brand.innerHTML = 'MIRE'.split('').map((ch) =>
    `<svg class="bl" viewBox="0 0 494 494" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" transform="translate(${-GL[ch].cx},-3)" d="${GL[ch].d}"/></svg>`).join('');
  const BL = $$('.bl', brand);
  brand.insertAdjacentHTML('afterend', '<span class="rd" aria-hidden="true"></span>');
  BL.forEach((l, i) => gsap.set(l, pos(LIGNE, i)));
  let bloc = false;
  // en bloc, M et I ne bougent pas : R et E viennent se ranger dessous
  const fold = (toBloc, instant) => {
    bloc = toBloc;
    BL.forEach((l, i) => gsap.to(l, { ...pos(toBloc ? BLOC : LIGNE, i), duration: instant ? 0 : 0.7, ease: 'expo.inOut', overwrite: 'auto' }));
  };

  // ——— les réglages à comparer ———
  const OPT = {
    n: ['Défilement', { 1: 'Fixe', 2: 'Se cache', 3: 'Logo bloc', 4: 'Les deux', 5: 'Les deux, en cascade' }],
    l: ['Liens', { 1: 'Trait', 2: 'Roulement', 3: 'Crans', 4: 'Trame' }],
    b: ['Bouton', { 1: 'Flèche', 2: 'Remplissage', 3: 'Pavés', 4: 'Pavés pleins', 5: 'Pavés qui remplissent' }],
  };
  // en plus, à activer ou non : r = le compteur de lecture, h = le logo qui change de forme au survol
  const XT = { r: 'Compteur de lecture', h: 'Logo au survol' };
  // validé : cascade en crans, liens en crans, pavés pleins, logo au survol ; le compteur de lecture est écarté
  const S = { n: '5', l: '3', b: '4', x: { r: 0, h: 1 } };
  const H = new URLSearchParams(location.hash.slice(1));
  Object.keys(OPT).forEach((k) => { if (OPT[k][1][H.get(k)]) S[k] = H.get(k); });
  if (/^[01]{2}$/.test(H.get('x') || '')) { S.x.r = +H.get('x')[0]; S.x.h = +H.get('x')[1]; }
  const hides = () => ['2', '4', '5'].includes(S.n), folds = () => ['3', '4', '5'].includes(S.n);

  // ——— la barre au défilement ———
  let lastY = scrollY, hidden = false, menuOpen = false;
  const items = () => [brand, $('.rd'), ...$$('.nav-links a'), $('#menuBtn'), $('#snd'), $('.pill')].filter((e) => e && e.offsetParent);
  const hide = (h, instant) => {
    if (h === hidden && !instant) return;
    hidden = h;
    if (S.n === '5') {
      // cascade en crans : le logo part en premier, le bouton en dernier ; ils reviennent dans le même ordre
      gsap.set(nav, { yPercent: 0 });
      gsap.to(items(), { y: h ? -64 : 0, duration: instant ? 0 : h ? 0.3 : 0.36, ease: 'steps(4)', stagger: instant ? 0 : 0.045, overwrite: 'auto' });
    } else {
      gsap.set(items(), { y: 0 });
      gsap.to(nav, { yPercent: h ? -110 : 0, duration: instant ? 0 : h ? 0.45 : 0.8, ease: h ? 'power3.in' : 'expo.out', overwrite: true });
    }
  };
  const onScroll = () => {
    const y = Math.max(0, scrollY), d = y - lastY;
    lastY = y;
    if (menuOpen || document.body.classList.contains('locked')) return;
    if (hides()) {
      if (y < 80) hide(false);
      else if (d > 0) hide(true);
      else if (d < 0) hide(false);
    }
    if (folds() && (y > 60) !== bloc && !overLogo) fold(y > 60);
  };
  // ——— le compteur de lecture : le compteur du chargement reste, et compte la page lue ———
  let reader = null, maxY = -1;
  // la hauteur de la page n'est relevée que quand elle change : lue à chaque défilement, elle forçait le navigateur
  // à refaire la mise en page au milieu du geste
  const readP = () => {
    if (!reader) return;
    if (maxY < 0) maxY = document.documentElement.scrollHeight - innerHeight;
    reader.set(maxY > 0 ? Math.round(Math.min(100, Math.max(0, (100 * scrollY) / maxY))) : 0);
  };
  const remax = () => { maxY = -1; readP(); };
  if (window.ResizeObserver) new ResizeObserver(remax).observe(document.body);
  addEventListener('scroll', readP, { passive: true });
  addEventListener('resize', remax);
  // ——— le logo au survol : il prend l'autre forme, et la rend en partant ———
  let overLogo = false;
  brand.addEventListener('mouseenter', () => { if (!S.x.h || matchMedia('(hover: none)').matches) return; overLogo = true; fold(!bloc); });
  brand.addEventListener('mouseleave', () => { if (!overLogo) return; overLogo = false; fold(folds() && scrollY > 60); });
  addEventListener('scroll', onScroll, { passive: true });

  // ——— les liens : chaque lettre en double, pour pouvoir rouler ———
  const links = $$('.nav-links a');
  links.forEach((a) => {
    const txt = a.textContent;
    if (!a.hasAttribute('aria-label')) a.setAttribute('aria-label', txt);
    a.innerHTML = `<span class="lk" aria-hidden="true">${[...txt].map((c, i) => {
      const ch = c === ' ' ? ' ' : c;
      return `<span class="c" style="--i:${i}"><i data-c="${ch}">${ch}</i></span>`;
    }).join('')}</span>`;
  });
  // la trame : un pavé tous les 3 px, autant de crans que de pavés
  const measure = () => links.forEach((a) => a.style.setProperty('--n', Math.max(4, Math.round(a.offsetWidth / 3))));

  // ——— le bouton « Écrire » ———
  const pill = $('.pill');
  pill.innerHTML = '<span class="pl-px" aria-hidden="true"></span><span class="pl-t">Écrire</span><span class="pl-a" aria-hidden="true"><i>→</i></span>';
  const px = $('.pl-px', pill);
  // les pavés se posent en balayage de gauche à droite, comme le compteur
  const buildPx = () => {
    const w = pill.offsetWidth, h = pill.offsetHeight, s = 4, C = Math.ceil(w / s), R = Math.ceil(h / s);
    let html = '';
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      html += `<i style="left:${i * s}px;top:${j * s}px;transition-delay:${Math.round(i * 11 + j * 7 + Math.random() * 40)}ms"></i>`;
    }
    px.innerHTML = html;
  };

  // ——— le menu mobile ———
  const mm = $('#mm'), mb = $('#menuBtn');
  let mmLines = [], mmChars = [], mtl = null;
  const toggleMenu = (open, instant) => {
    menuOpen = open;
    mb.setAttribute('aria-expanded', String(open));
    mm.setAttribute('aria-hidden', String(!open));
    mb.textContent = open ? 'Fermer' : 'Menu';
    document.body.classList.toggle('menu-open', open);
    if (mtl) mtl.kill();
    mtl = gsap.timeline();
    if (instant) { gsap.set(mm, { visibility: 'hidden', clipPath: 'inset(0% 0% 100% 0%)' }); return; }
    if (open) {
      hide(false);
      mtl.set(mm, { visibility: 'visible' })
        .fromTo(mm, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.75, ease: 'expo.inOut' }, 0);
      // les liens arrivent en vague, comme le titre
      mmLines.forEach((cs, k) => mtl.fromTo(cs, { yPercent: 110, rotation: 14, transformOrigin: '0% 100%' },
        { yPercent: 0, rotation: 0, duration: 1.2, ease: 'expo.out', stagger: 0.05 }, 0.35 + k * 0.09));
      mtl.fromTo('.mm-foot', { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.75);
    } else {
      mtl.to(mmChars, { yPercent: -110, duration: 0.4, ease: 'power3.in', stagger: 0.006 }, 0)
        .to('.mm-foot', { opacity: 0, duration: 0.25 }, 0)
        .to(mm, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.65, ease: 'expo.inOut' }, 0.15)
        .set(mm, { visibility: 'hidden' });
    }
  };
  mb.addEventListener('click', () => toggleMenu(!menuOpen));
  $$('a', mm).forEach((a) => a.addEventListener('click', () => toggleMenu(false)));


  // ——— la barre d'essai ———
  const rows = $('#lab .lab-rows');
  const LAB = false; // header validé : ses réglages ne s'affichent plus dans la barre d'essai
  if (LAB) Object.entries(OPT).reverse().forEach(([k, [name, o]]) => rows.insertAdjacentHTML('afterbegin',
    `<div class="lab-g"><span class="lab-k">${name}</span>${Object.entries(o).map(([v, n]) => `<button data-${k}="${v}">${v} · ${n}</button>`).join('')}</div>`));
  if (LAB) rows.lastElementChild.insertAdjacentHTML('beforebegin', `<div class="lab-g"><span class="lab-k">En plus</span>${Object.entries(XT).map(([k, n]) => `<button data-x="${k}">${n}</button>`).join('')}</div>`);
  const cap = $('#capH');
  const apply = () => {
    nav.dataset.l = S.l;
    nav.dataset.b = S.b;
    $$('#lab [data-n], #lab [data-l], #lab [data-b]').forEach((b) => {
      const k = ['n', 'l', 'b'].find((x) => b.dataset[x]);
      b.classList.toggle('on', b.dataset[k] === S[k]);
    });
    $$('#lab [data-x]').forEach((b) => b.classList.toggle('on', !!S.x[b.dataset.x]));
    if (LAB) history.replaceState(null, '', `#n=${S.n}&l=${S.l}&b=${S.b}&x=${S.x.r}${S.x.h}`);
    nav.classList.toggle('no-rd', !S.x.r);
    hide(false, true);
    fold(folds() && scrollY > 60, true);
    readP();
    if (cap) cap.innerHTML = `<b>Header</b> · défilement <b>${OPT.n[1][S.n]}</b> · liens <b>${OPT.l[1][S.l]}</b> · bouton <b>${OPT.b[1][S.b]}</b>`
      + ` · en plus : ${Object.keys(XT).filter((k) => S.x[k]).map((k) => XT[k].toLowerCase()).join(', ') || 'rien'}`;
  };
  $('#lab').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.x) { S.x[b.dataset.x] ^= 1; apply(); return; }
    if (b.id === 'fold') { $('#lab').classList.toggle('min'); b.textContent = $('#lab').classList.contains('min') ? '+ Labo' : '– Réduire'; return; }
    const k = ['n', 'l', 'b'].find((x) => b.dataset[x]);
    if (!k) return;
    S[k] = b.dataset[k];
    apply();
  });

  // sur téléphone, la barre d'essai démarre repliée pour laisser voir la page
  if (innerWidth < 820) { $('#lab').classList.add('min'); $('#fold').textContent = '+ Labo'; }

  document.fonts.ready.then(() => {
    measure();
    buildPx();
    // SplitText remplace l'aria-label par le texte : on remet celui du lien (Moiré, la boutique)
    const mmA = $$('.mm-links a'), mmAria = mmA.map((a) => a.getAttribute('aria-label'));
    const st = SplitText.create(mmA, { type: 'lines,chars', mask: 'lines' });
    mmA.forEach((a, i) => { if (mmAria[i]) a.setAttribute('aria-label', mmAria[i]); });
    mmLines = st.lines.map((l) => st.chars.filter((c) => l.contains(c)));
    mmChars = st.chars;
  });
  apply();

  window.HD = {
    GL, BL, BLOC, LIGNE, pos,
    // à chaque nouvelle entrée : barre visible, logo en ligne, menu fermé
    // lastY : là où la page est posée (en haut après l'entrée, sur le projet en arrivant par « ← Index »)
    reset: () => { hide(false, true); fold(false, true); if (menuOpen) toggleMenu(false, true); lastY = Math.max(0, scrollY); remax(); },
    mountReader: (C) => {
      reader = C;
      $('.rd').appendChild(C.el);
      C.intro(gsap.timeline(), 0);
      readP();
    },
  };
})();
