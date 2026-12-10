// Le passage de l'accueil à la fiche (décembre 2026) : voir src/site/README.md.
// La vue agrandie d'un projet (liste.js) part, puis la fiche (projet.js) reprend là où elle s'est arrêtée.
// Entre les deux, un vrai chargement : ce qu'il faut pour enchaîner passe par sessionStorage, et le script
// du <head> de la fiche (PJ_PRE, __root.tsx) peint la teinte, et le titre s'il reste, dès la première image.
const KEY = 'pj-passage';
const FRESH = 6000;

// a : le titre se recompose · b : la teinte monte · c : en pavés
export const passMode = () => {
  try { return /^[abc]$/.test(localStorage.getItem('pj-tr') || '') ? localStorage.getItem('pj-tr') : 'a'; } catch (e) { return 'a'; }
};

export const leave = (o) => {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...o, at: Date.now() })); } catch (e) { /* stockage indisponible : la fiche arrive comme avant */ }
};

// la fiche le lit une fois, et l'efface
export const take = (slug) => {
  let o = null;
  try { o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (e) { return null; }
  return o && o.s === slug && Date.now() - o.at < FRESH ? o : null;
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

// la fiche suivante se charge pendant que la vue agrandie est ouverte (Chrome, Edge ; ailleurs rien ne change)
const asked = new Set();
export const prefetch = (url) => {
  if (asked.has(url) || !HTMLScriptElement.supports || !HTMLScriptElement.supports('speculationrules')) return;
  asked.add(url);
  const s = document.createElement('script');
  s.type = 'speculationrules';
  s.textContent = JSON.stringify({ prefetch: [{ source: 'list', urls: [url] }] });
  document.head.appendChild(s);
};
