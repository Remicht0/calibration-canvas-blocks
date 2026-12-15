// « Chimère & Coulée » : la page sous la série « just one / a cigarette ». Les deux familles de typos de Rémi,
// en vraies polices (26 fichiers dans /fonts/chimere-coulee/, déclarés dans projet.css).
// Une police ne se télécharge que quand son texte s'affiche : chaque texte porte sa police dans data-f,
// et on ne la pose qu'à l'approche de sa section (le titre de l'ouverture, lui, est préchargé par la route, en polices réduites).
// Pour mêler les polices dans un mot, chaque lettre est ramenée à la même hauteur de x :
// taille = hauteur voulue / hauteur de x de la police (typos.json).
import { TYPOS as TY } from './typos-data.js';

const SVG = '/img/p/chimere-coulee';
export const RETOUR = '/projet/just-one-a-cigarette#une-lettre-une-typo';
const XH = 0.5; // la hauteur de x visée, en em du texte
const fz = (f, x = XH) => `${(x / TY.xh[f]).toFixed(3)}em`;
const ok = (f, c) => !(c === 'œ' && f === 'Coulee-Rongee'); // Rongée n'a pas d'œ
const nom = (f) => f.replace('-', ' ').replace(/Brut$/, ' brut').replace(/Liee$/, ' liée').replace('Chimere', 'Chimère').replace('Coulee', 'Coulée')
  .replace('Epine', 'Épine').replace('BrodeeLisse', 'Brodée lisse').replace('Brodee', 'Brodée').replace('Rongee', 'Rongée');

// ——— l'ouverture : « chimère & coulée », une police par lettre (l'esperluette reste en Geist, la police du site) ———
// Le titre prend les familles « T- » : les mêmes fichiers réduits aux lettres du titre (fonts/chimere-coulee/titre).
const ORDRE = ['Chimere-Onciale', 'Coulee-Ondule', 'Chimere-Marche', 'Coulee-Tag', 'Chimere-Racine', 'Coulee-Flaque', 'Chimere-Textura',
  'Coulee-Rongee', 'Chimere-Bloc', 'Coulee-Bavure', 'Chimere-Anneau', 'Chimere-Italique', 'Chimere-Epine'];
export const titreTypos = (esc) => {
  let k = 0;
  const lettre = (c) => {
    if (c === ' ') return ' ';
    if (c === '&') return '<span class="tt-amp">&amp;</span>';
    const f = ORDRE[k++ % ORDRE.length];
    return `<span class="tt" style="font-family:'T-${f}';font-size:${fz(f)}">${esc(c)}</span>`;
  };
  return `<span class="tt-w" aria-hidden="true">${[...'chimère &'].map(lettre).join('')}<br>${[...'coulée'].map(lettre).join('')}</span><span class="sr">chimère &amp; coulée</span>`;
};

export function blocsTypos(K) {
  const { $, $$, esc, pad2, hv, REDUCED, onTick, near, later, prog, clamp, gsap, stepOn, setText } = K;

  // un texte dans une police : caché tant que la police n'est pas posée et chargée
  const run = (f, s, cls = '') => `<span class="ty ${cls}" data-f="${f}" style="font-size:${fz(f)}">${esc(s)}</span>`;
  const pose = (el) => {
    const f = el.dataset.f;
    el.style.fontFamily = `'${f}'`;
    return document.fonts.load(`1em '${f}'`, el.textContent).catch(() => {}).then(() => el.classList.add('on'));
  };
  const poseAll = (root) => Promise.all($$('.ty[data-f]', root).map(pose));

  // ——— l'ouverture : les lettres changent de police l'une après l'autre ———
  const wireTitle = (main) => {
    const t = $('.pj-t', main);
    if (!t || REDUCED) return;
    const ls = $$('.tt', t);
    let on = false, last = -1, id = 0;
    const tick = () => {
      if (on && !document.hidden) {
        // une police du titre déjà chargée, autre que celle de la lettre et de ses voisines
        const pool = ORDRE.filter((f) => document.fonts.check(`1em 'T-${f}'`));
        let j = Math.floor(Math.random() * ls.length);
        if (j === last) j = (j + 1) % ls.length;
        last = j;
        const near3 = [ls[j - 1], ls[j], ls[j + 1]].filter(Boolean).map((el) => el.style.fontFamily.replace(/['"]/g, '').replace(/^T-/, ''));
        const c = ls[j].textContent, opts = pool.filter((f) => !near3.includes(f) && ok(f, c));
        if (opts.length) {
          const f = opts[Math.floor(Math.random() * opts.length)];
          ls[j].style.fontFamily = `'T-${f}'`;
          ls[j].style.fontSize = fz(f);
        }
      }
      id = setTimeout(tick, 420);
    };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { threshold: 0.2 });
    io.observe(t);
    // on laisse le titre monter avant de faire tourner les polices
    const t0 = setTimeout(tick, 1600);
    later(() => { io.disconnect(); clearTimeout(t0); clearTimeout(id); });
  };

  // ——————————————————————————————————————————————————————————————
  // CHIMÈRE, HUIT RÈGLES : le mot exemple dans sa police, le style, le mot d'origine, la règle
  // ——————————————————————————————————————————————————————————————
  const styles = {
    html: (b, i) => `<ol class="b-sty" data-b="${i}">${TY.styles.map((s) => `
      <li class="sty"><p class="sty-w">${run(s.f, s.ex)}</p>
        <p class="sty-n">${esc(s.s)}</p>${s.src ? `<p class="sty-s mono">d’après « ${esc(s.src)} »</p>` : ''}
        <p class="sty-r">${esc(s.r)}</p></li>`).join('')}</ol>`,
    wire: (el) => near(el, () => poseAll(el), '80% 0px'),
  };

  // ——————————————————————————————————————————————————————————————
  // CONSTRUIRE UNE LETTRE : les 4 tracés de Rémi (SVG en ligne), en rouge la construction, en noir la lettre
  // ——————————————————————————————————————————————————————————————
  const construction = {
    html: (b, i) => `<div class="b-con" data-b="${i}"><ol class="con-g">${TY.lettres.map((l) => `
      <li class="con"><button type="button" class="con-sv" data-id="${l.id}" aria-label="${esc(l.t)} : ${esc(l.d)}. Rejouer la construction"></button>
        <p class="con-t">${esc(l.t)}</p><p class="con-d mono">${esc(l.d)}</p></li>`).join('')}</ol>
      <p class="con-u mono">${esc(TY.unites)}</p></div>`,
    wire: (el) => {
      const figs = $$('.con-sv', el);
      const tls = new Map();
      const g = (sv, n) => $(`[data-g="${n}"]`, sv);
      const items = (grp) => (grp ? [...grp.children].filter((c) => c.hasAttribute('data-i')).sort((p, q) => p.dataset.i - q.dataset.i) : []);
      const dash = (els) => els.forEach((p) => { const L = p.getTotalLength ? p.getTotalLength() : 0; p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = `${L}`; p._L = L; });
      // Marche : la tranche du milieu glisse. La lettre est coupée en deux : le dehors reste, la tranche bouge.
      const marche = (sv) => {
        const lt = g(sv, 'lettre'), tr = g(sv, 'tranche');
        if (!lt || !tr || lt._split) return;
        const y = +tr.getAttribute('y'), h = +tr.getAttribute('height'), NS = 'http://www.w3.org/2000/svg';
        const defs = document.createElementNS(NS, 'defs');
        defs.innerHTML = `<clipPath id="mc-in"><rect x="-2000" y="${y}" width="4000" height="${h}"/></clipPath>
          <clipPath id="mc-out"><rect x="-2000" y="-3000" width="4000" height="${3000 + y}"/><rect x="-2000" y="${y + h}" width="4000" height="3000"/></clipPath>`;
        sv.prepend(defs);
        const wrap = document.createElementNS(NS, 'g'), slice = lt.cloneNode(true);
        wrap.setAttribute('data-g', 'lettre');
        lt.removeAttribute('data-g');
        lt.setAttribute('clip-path', 'url(#mc-out)');
        slice.removeAttribute('data-g');
        slice.setAttribute('clip-path', 'url(#mc-in)');
        slice.classList.add('con-slice');
        lt.replaceWith(wrap);
        wrap.append(lt, slice);
        lt._split = true;
      };
      // GSAP râle sur une cible vide : chaque appel passe par ces deux gardes
      const has = (t) => (Array.isArray(t) ? t.length > 0 : !!t);
      const set = (t, v) => has(t) && gsap.set(t, v);
      const at = (T, m, t, v, p) => has(t) && T[m](t, v, p);
      const play = (fr, anim) => {
        const sv = $('svg', fr);
        if (!sv) return;
        tls.get(fr)?.kill();
        const id = fr.dataset.id, all = ['guides', 'axe', 'plume', 'tranche', 'glisse', 'bloc', 'lettre'].map((n) => g(sv, n)).filter(Boolean);
        const axe = items(g(sv, 'axe')), plume = items(g(sv, 'plume')), lt = g(sv, 'lettre'), sl = $('.con-slice', sv);
        const glisse = g(sv, 'glisse') ? $$('path', g(sv, 'glisse')) : [];
        set(all, { clearProps: 'opacity,visibility,clipPath' });
        set([...axe, ...glisse], { clearProps: 'strokeDasharray,strokeDashoffset' });
        set(plume, { clearProps: 'opacity' });
        set(sl, { x: 0 });
        if (!anim) return;
        const T = gsap.timeline();
        tls.set(fr, T);
        set(all, { autoAlpha: 0 });
        at(T, 'to', g(sv, 'guides'), { autoAlpha: 1, duration: 0.2, ease: 'steps(2)' }, 0);
        if (id === 'onciale-a' || id === 'textura-n') {
          dash(axe);
          set(plume, { opacity: 0 });
          at(T, 'set', g(sv, 'axe'), { autoAlpha: 1 }, 0.3);
          at(T, 'to', axe, { strokeDashoffset: 0, duration: 0.9, ease: 'power1.inOut', stagger: 0.3 }, 0.3);
          at(T, 'set', g(sv, 'plume'), { autoAlpha: 1 }, 0.5);
          plume.forEach((p, j) => T.set(p, { opacity: 1 }, 0.5 + (j * 1.1) / plume.length));
          at(T, 'to', lt, { autoAlpha: 1, duration: 0.4, ease: 'steps(4)' }, 1.75);
        } else if (id === 'marche-e') {
          dash(glisse);
          at(T, 'to', g(sv, 'tranche'), { autoAlpha: 1, duration: 0.2, ease: 'steps(2)' }, 0.3);
          at(T, 'set', sl, { x: 46 }, 0);
          at(T, 'to', lt, { autoAlpha: 1, duration: 0.3, ease: 'steps(3)' }, 0.65);
          at(T, 'set', g(sv, 'axe'), { autoAlpha: 1 }, 0.65);
          at(T, 'set', g(sv, 'glisse'), { autoAlpha: 1 }, 1.2);
          at(T, 'to', glisse, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.out' }, 1.2);
          at(T, 'to', sl, { x: 0, duration: 0.55, ease: 'expo.inOut' }, 1.3);
        } else if (id === 'bloc-a') {
          at(T, 'to', g(sv, 'bloc'), { autoAlpha: 1, duration: 0.24, ease: 'steps(3)' }, 0.3);
          at(T, 'set', lt, { autoAlpha: 1, clipPath: 'inset(0% 100% 0% 0%)' }, 0.9);
          at(T, 'to', lt, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'steps(8)' }, 0.9);
        }
      };
      // les SVG arrivent à l'approche, puis chacun se construit quand il est à l'écran
      near(el, () => Promise.all(figs.map((fr) => fetch(`${SVG}/${fr.dataset.id}.svg`).then((r) => (r.ok ? r.text() : '')).catch(() => '').then((s) => {
        if (!s.startsWith('<svg')) return;
        fr.innerHTML = s;
        const sv = $('svg', fr);
        sv.setAttribute('aria-hidden', 'true');
        sv.setAttribute('focusable', 'false');
        if (fr.dataset.id === 'marche-e') marche(sv);
        play(fr, false);
      }))).then(() => {
        if (REDUCED) return;
        const io = new IntersectionObserver((es) => es.forEach((e) => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          play(e.target, true);
        }), { threshold: 0.45 });
        figs.forEach((fr) => io.observe(fr));
        later(() => io.disconnect());
      }), '60% 0px');
      el.addEventListener('click', (e) => { const fr = e.target.closest('.con-sv'); if (fr && !REDUCED) play(fr, true); });
      later(() => tls.forEach((t) => t.kill()));
    },
  };

  // ——————————————————————————————————————————————————————————————
  // NET, BRUT, LIÉE : la même phrase, trois tirages de l'Onciale
  // ——————————————————————————————————————————————————————————————
  const TIR = ['net', 'brut', 'liée'];
  const tirages = {
    html: (b, i) => `<div class="b-tir" data-b="${i}">
      <div class="tir-sw mono" role="radiogroup" aria-label="Tirage de l’Onciale">${TIR.map((t, k) => `<button type="button" role="radio" aria-checked="${k ? 'false' : 'true'}" data-k="${k}">${t}</button>`).join('')}</div>
      <p class="tir-x">${run(TY.tp[0], TY.tex)}</p>
      <p class="tir-f mono"><span class="tir-n">${esc(nom(TY.tp[0]))}</span></p>
      <p class="tir-t mono">${esc(TY.tech)}</p></div>`,
    wire: (el) => {
      const x = $('.ty', el), bs = $$('.tir-sw button', el), n = $('.tir-n', el);
      let want = 0;
      near(el, () => pose(x), '80% 0px');
      el.addEventListener('click', (e) => {
        const btn = e.target.closest('.tir-sw button');
        if (!btn) return;
        const k = +btn.dataset.k, f = TY.tp[k];
        want = k;
        bs.forEach((b) => b.setAttribute('aria-checked', b === btn ? 'true' : 'false'));
        el.classList.add('busy');
        // la police arrive, puis on coupe net d'un tirage à l'autre
        document.fonts.load(`1em '${f}'`, x.textContent).catch(() => {}).then(() => {
          if (want !== k) return;
          el.classList.remove('busy');
          x.style.fontFamily = `'${f}'`;
          x.style.fontSize = fz(f);
          setText(n, nom(f));
        });
      });
    },
  };

  // ——————————————————————————————————————————————————————————————
  // LE MOTEUR DE COULÉE : le h, du squelette au fichier, une étape par groupe du SVG
  // Desktop : il colle à l'écran et le défilement fait avancer ; ailleurs il se joue seul, et les étapes se touchent.
  // ——————————————————————————————————————————————————————————————
  const ME = TY.metapes;
  const moteur = {
    html: (b, i) => `<div class="mot" data-b="${i}" style="--h:${hv(b.vh || 340)}vh"><div class="mot-pin">
      <figure class="mot-fg"><div class="mot-sv" role="img" aria-label="${esc(TY.mlettre)} : ${ME.map((e) => e.t).join(', ')}"></div>
        <figcaption class="mono"><span>${esc(TY.mlettre)}</span><span class="mot-n">01 / ${pad2(ME.length)}</span></figcaption></figure>
      <ol class="st mot-st">${ME.map((e, k) => `
        <li data-k="${k}"><span class="mono">${pad2(k + 1)}</span><button type="button"><b>${esc(e.t)}</b><span class="mono">${esc(e.d)}</span></button></li>`).join('')}</ol>
    </div></div>`,
    wire: (el) => {
      const box = $('.mot-sv', el), st = $('.mot-st', el), num = $('.mot-n', el);
      const mq = matchMedia('(min-width: 1101px) and (min-height: 600px)');
      let sv = null, G = {}, cir = [], lines = [], cur = -1, inked = -1, T = null, scrollMode = false, auto = 0;
      const show = (k, f = 1) => {
        if (!sv) return;
        // l'étape en cours pleine, la précédente en fantôme ; les cercles s'encrent jusqu'à f
        ME.forEach((e, j) => {
          const el2 = G[e.g];
          if (!el2) return;
          el2.style.visibility = j === k || j === k - 1 ? 'visible' : 'hidden';
          el2.style.opacity = j === k ? '1' : '.16';
        });
        const c = ME[k].g === 'cercles' ? Math.round(f * cir.length) : (k > ME.findIndex((e) => e.g === 'cercles') ? cir.length : 0);
        if (c !== inked) { cir.forEach((ci, j) => { ci.style.visibility = j < c ? 'visible' : 'hidden'; }); inked = c; }
        // au défilement, le squelette et le tremblé se tracent pendant la première moitié de leur étape
        if (scrollMode) lines.forEach(([g, p, L]) => {
          const d = g === ME[k].g ? L * (1 - clamp(f * 2)) : 0;
          if (p._d !== d) { p._d = d; p.style.strokeDashoffset = `${d}`; }
        });
      };
      const step = (k, f = 1) => {
        k = clamp(k, 0, ME.length - 1);
        if (k !== cur) { cur = k; stepOn(st, k); setText(num, `${pad2(k + 1)} / ${pad2(ME.length)}`); }
        show(k, f);
      };
      // ailleurs que sur desktop : l'étape se joue (les cercles s'encrent un par un), puis la suivante
      const play = (k, chain) => {
        T?.kill();
        step(k, ME[k].g === 'cercles' && !REDUCED ? 0 : 1);
        if (REDUCED) return;
        const s = { f: 0 };
        T = gsap.timeline();
        if (ME[k].g === 'cercles') T.to(s, { f: 1, duration: 1.6, ease: 'none', onUpdate: () => show(k, s.f) });
        else if (ME[k].g === 'squelette' || ME[k].g === 'tremble') {
          const ps = $$('polyline, path', G[ME[k].g]);
          ps.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = `${L}`; });
          T.to(ps, { strokeDashoffset: 0, duration: 1.1, ease: 'power1.inOut' })
            .set(ps, { clearProps: 'strokeDasharray,strokeDashoffset' });
        } else T.fromTo(G[ME[k].g], { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'steps(5)' });
        if (chain && k < ME.length - 1) T.call(() => play(k + 1, true), null, '+=0.9');
      };
      const setMode = () => {
        scrollMode = !REDUCED && mq.matches;
        el.classList.toggle('scroll', scrollMode);
        lines.forEach(([, p, L]) => { p._d = null; p.style.strokeDasharray = scrollMode ? `${L} ${L}` : ''; p.style.strokeDashoffset = ''; });
        if (scrollMode) T?.kill();
      };
      near(el, () => fetch(`${SVG}/coulee-h.svg`).then((r) => (r.ok ? r.text() : '')).catch(() => '').then((s) => {
        if (!s.startsWith('<svg')) return;
        box.innerHTML = s;
        sv = $('svg', box);
        sv.setAttribute('aria-hidden', 'true');
        ME.forEach((e) => { G[e.g] = $(`[data-g="${e.g}"]`, sv); });
        cir = G.cercles ? [...G.cercles.children].sort((p, q) => p.dataset.i - q.dataset.i) : [];
        lines = ['squelette', 'tremble'].flatMap((g) => (G[g] ? $$('polyline, path', G[g]).map((p) => [g, p, p.getTotalLength()]) : []));
        setMode();
        mq.addEventListener('change', setMode);
        later(() => mq.removeEventListener('change', setMode));
        // sans animation : l'aboutissement, le fichier ; le reste se lit étape par étape
        if (REDUCED) return step(ME.length - 1);
        step(0, 0);
        const io = new IntersectionObserver(([e]) => {
          if (!e.isIntersecting || scrollMode || auto) return;
          auto = 1;
          io.disconnect();
          play(0, true);
        }, { threshold: 0.5 });
        io.observe(box);
        later(() => io.disconnect());
      }), '100% 0px');
      onTick((vh) => {
        if (!scrollMode || !sv) return;
        const p = clamp(prog(el, vh)) * ME.length * 0.999;
        step(Math.floor(p), p - Math.floor(p));
      });
      st.addEventListener('click', (e) => {
        const li = e.target.closest('li');
        if (!li) return;
        const k = +li.dataset.k;
        if (scrollMode) {
          const r = el.getBoundingClientRect();
          scrollTo({ top: Math.round(scrollY + r.top + ((k + 0.98) / ME.length) * (el.offsetHeight - innerHeight)), behavior: 'instant' });
        } else play(k, false);
      });
      later(() => T?.kill());
    },
  };

  // ——————————————————————————————————————————————————————————————
  // SEPT ÉCRITURES : « cigarette » dans les sept Coulée
  // ——————————————————————————————————————————————————————————————
  const ecritures = {
    html: (b, i) => `<ol class="b-ecr" data-b="${i}">${TY.ecr.map((e) => `
      <li class="ecr"><p class="ecr-w">${run(e.f, e.ex)}</p><p class="ecr-n">${esc(e.n)}</p><p class="ecr-t">${esc(e.t)}</p></li>`).join('')}</ol>`,
    wire: (el) => near(el, () => poseAll(el), '80% 0px'),
  };

  // ——————————————————————————————————————————————————————————————
  // LE TESTEUR : chaque lettre tirée au sort parmi les 26 polices, à la même hauteur de x
  // ——————————————————————————————————————————————————————————————
  const testeur = {
    html: (b, i) => `<div class="b-tes" data-b="${i}">
      <label class="tes-f"><span class="mono">Ton mot</span><input type="text" value="just one" maxlength="22" spellcheck="false" autocomplete="off" autocapitalize="off"></label>
      <p class="tes-o"></p>
      <ol class="tes-n mono" aria-live="polite"></ol>
      <button type="button" class="tes-r mono">Nouveau tirage</button>
      <a class="lt-go tes-back" href="${RETOUR}"><span class="ar">←</span> retour aux affiches</a></div>`,
    wire: (el) => {
      const inp = $('input', el), out = $('.tes-o', el), names = $('.tes-n', el);
      let n = 0, armed = false;
      const draw = () => {
        if (!armed) return;
        const id = ++n, txt = inp.value.slice(0, 22);
        let prev = '';
        const picks = [...txt].map((c) => {
          if (!c.trim()) return { c };
          const pool = TY.polices.filter((f) => f !== prev && ok(f, c));
          const f = pool[Math.floor(Math.random() * pool.length)];
          prev = f;
          return { c, f };
        });
        out.innerHTML = picks.map((p) => (p.f ? `<span class="ty" data-f="${p.f}" style="font-size:${fz(p.f)}">${esc(p.c)}</span>` : '<span class="tes-sp"> </span>')).join('');
        names.innerHTML = picks.filter((p) => p.f).map((p) => `<li><b>${esc(p.c)}</b>${esc(nom(p.f))}</li>`).join('');
        // chaque lettre se montre dès que sa police est là
        $$('.ty', out).forEach((s) => { if (id === n) pose(s); });
      };
      near(el, () => { armed = true; draw(); }, '60% 0px');
      let tm = 0;
      inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(draw, 160); });
      $('.tes-r', el).addEventListener('click', draw);
      later(() => clearTimeout(tm));
    },
  };

  return { blocks: { styles, construction, tirages, moteur, ecritures, testeur }, wireTitle };
}
