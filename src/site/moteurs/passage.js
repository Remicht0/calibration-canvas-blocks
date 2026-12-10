// Le passage de l'accueil à la fiche (décembre 2026) : voir src/site/README.md.
// La vue agrandie d'un projet (liste.js) part, puis la fiche (projet.js) reprend là où elle s'est arrêtée :
// le titre reste à sa place, et ses lettres rejoignent le grand titre de la fiche.
// Entre les deux, un vrai chargement : ce qu'il faut pour enchaîner passe par sessionStorage, et le script
// du <head> de la fiche (PJ_PRE, __root.tsx) peint la teinte, et le titre s'il reste, dès la première image.
const KEY = 'pj-passage';
const FRESH = 6000;

export const leave = (o) => {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...o, at: Date.now() })); } catch (e) { /* stockage indisponible : la fiche arrive comme avant */ }
};

// la fiche le lit une fois, et l'efface
export const take = (slug) => {
  let o = null;
  try { o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (e) { return null; }
  return o && o.s === slug && Date.now() - o.at < FRESH ? o : null;
};

// Le retour à l'index : la fiche note le projet qu'elle montre, et la liste de l'accueil, si l'on y arrive
// par « ← Index » (ou un retour arrière qui recharge la page), se pose sur ce projet plutôt qu'en haut.
const AT = 'ls-at';
export const shown = (slug) => { try { sessionStorage.setItem(AT, slug); } catch (e) { /* la liste se posera sur le premier */ } };
export const lastShown = () => {
  let s = null;
  try { s = sessionStorage.getItem(AT); sessionStorage.removeItem(AT); } catch (e) { /* idem */ }
  return s;
};

// le titre tel qu'il est à l'écran : ses lignes (pour le fantôme du <head>) et la place de chaque lettre
export const measureTitle = (el) => {
  const cs = getComputedStyle(el), r = el.getBoundingClientRect(), rg = document.createRange();
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), c = [], lines = [];
  let line = '', ly = null;
  while (tw.nextNode()) {
    const n = tw.currentNode;
    for (let i = 0; i < n.length; i++) {
      const ch = n.data[i];
      if (!ch.trim()) { if (line) line += ' '; continue; }
      rg.setStart(n, i);
      rg.setEnd(n, i + 1);
      const b = rg.getBoundingClientRect();
      if (ly !== null && b.top > ly + b.height * 0.5) { lines.push(line.trimEnd()); line = ''; }
      if (ly === null || b.top > ly + b.height * 0.5) ly = b.top;
      line += ch;
      c.push([b.left, b.top, b.width, b.height].map((v) => Math.round(v * 100) / 100));
    }
  }
  if (line) lines.push(line.trimEnd());
  const fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 0.92;
  const ls = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing);
  return { x: r.left + parseFloat(cs.paddingLeft), y: r.top + parseFloat(cs.paddingTop), fs, lh, ls, fw: cs.fontWeight, lines, c };
};

// Ce que la fiche charge après sa page : sa feuille de style, son composant, puis son moteur (fiche.js),
// l'un après l'autre (~20 Ko, ~0,3 s en ligne). Ces fichiers ont un nom haché et sont gardés un an :
// pris d'avance, la fiche les trouve dans le cache. On les suit depuis le module de la route, que l'accueil a déjà.
const ASSET = /\b(?:projet-[\w-]+\.css|projet\._slug-[\w-]+\.js|fiche-[\w-]+\.js)/g;
const got = new Set();
const get = (u, deep) => {
  if (got.has(u)) return;
  got.add(u);
  fetch(u)
    .then((r) => (r.ok ? r.text() : ''))
    .then((t) => deep && (t.match(ASSET) || []).forEach((n) => get(new URL(n, u).href, n.endsWith('.js') ? deep - 1 : 0)))
    .catch(() => { /* rien de pris d'avance : la fiche les charge elle-même, comme avant */ });
};
let warm = false;
const warmUp = () => {
  if (warm || (navigator.connection && navigator.connection.saveData)) return;
  warm = true;
  const l = document.querySelector('link[rel="modulepreload"][href*="/projet._slug-"]');
  if (l) get(l.href, 2);
};

// la fiche se charge pendant que la vue agrandie est ouverte : la page (Chrome, Edge), et partout ce qu'elle charge ensuite
const asked = new Set();
export const prefetch = (url) => {
  if (asked.has(url)) return;
  asked.add(url);
  warmUp();
  if (!HTMLScriptElement.supports || !HTMLScriptElement.supports('speculationrules')) return;
  const s = document.createElement('script');
  s.type = 'speculationrules';
  s.textContent = JSON.stringify({ prefetch: [{ source: 'list', urls: [url] }] });
  document.head.appendChild(s);
};
