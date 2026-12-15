// « Chimère & Coulée » : le geste de la main, pour construire.js. Aucune page ici, que des calculs.
// Une main qui dessine ne va pas à vitesse constante : elle part doucement, file dans les droites, ralentit dans les courbes
// (la loi de puissance des deux tiers : la vitesse suit la courbure à la puissance −1/3), freine avant de lever le crayon.
// Main levée, elle va d'un point à l'autre par un arc, au profil « à secousse minimale », dépasse un peu la cible et corrige.
// Le hasard est réglé (une graine par lettre) : la même lettre se dessine toujours de la même façon.

// ——— le hasard réglé ———
export const graine = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
export const hasard = (seed) => {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s % 100000) / 100000; };
};

// ——— les chemins : une suite de points, ses longueurs cumulées ———
export const cumul = (P) => {
  const S = new Float64Array(P.length);
  for (let i = 1; i < P.length; i++) S[i] = S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  return S;
};
// l'indice du segment qui contient la distance d
const seg = (S, d) => {
  let lo = 0, hi = S.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= d) lo = m; else hi = m; }
  return lo;
};
// le point à la distance d
export const sur = (P, S, d) => {
  if (P.length < 2 || d <= 0) return P[0];
  const L = S[S.length - 1];
  if (d >= L) return P[P.length - 1];
  const i = seg(S, d), s = S[i + 1] - S[i], t = s ? (d - S[i]) / s : 0;
  return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t];
};
// le début du chemin, jusqu'à d (au moins deux points)
export const debut = (P, S, d) => {
  const L = S[S.length - 1];
  if (d >= L) return P.slice();
  if (d <= 0) return [P[0], P[0]];
  const i = seg(S, d), out = P.slice(0, i + 1);
  out.push(sur(P, S, d));
  return out;
};
// la fin du chemin, depuis d
export const fin = (P, S, d) => {
  if (d <= 0) return P.slice();
  const i = seg(S, d);
  return [sur(P, S, d), ...P.slice(i + 1)];
};
// la direction du chemin à la distance d (degrés, y vers le bas : l'angle monte vers la droite)
export const cap = (P, S, d, h = 6) => {
  const L = S[S.length - 1], a = sur(P, S, Math.max(0, Math.min(L, d - h))), b = sur(P, S, Math.max(0, Math.min(L, d + h)));
  return (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI;
};
export const txt = (P) => P.map((v) => `${v[0].toFixed(1)},${v[1].toFixed(1)}`).join(' ');
export const chemin = (P, ferme = false) => (P.length ? `M${P.map((v) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`).join('L')}${ferme ? 'Z' : ''}` : '');

// ——— le profil d'un trait, crayon posé ———
// Rend la durée et s(t) : la distance parcourue au temps t. V : la vitesse dans les droites (unités par seconde).
// arrets : des distances où la main s'arrête net (un angle vif) ; elle freine avant, repart après.
export function profil(P, S, { V = 1100, k0 = 1 / 320, depart = 70, arrivee = 80, souffle = 0.07, seed = 1, arrets = [] } = {}) {
  const L = S[S.length - 1];
  if (!(L > 0.5)) return { dur: 0.05, s: () => L || 0 };
  // des échantillons tous les 4, posés sur le chemin
  const h = 4, n = Math.max(3, Math.ceil(L / h) + 1), D = new Float64Array(n), Q = [];
  for (let i = 0; i < n; i++) { D[i] = (L * i) / (n - 1); Q.push(sur(P, S, D[i])); }
  // la courbure : l'angle tourné, par unité de longueur
  const K = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) {
    const a1 = Math.atan2(Q[i][1] - Q[i - 1][1], Q[i][0] - Q[i - 1][0]), a2 = Math.atan2(Q[i + 1][1] - Q[i][1], Q[i + 1][0] - Q[i][0]);
    const da = Math.abs(((a2 - a1 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
    K[i] = da / ((D[i + 1] - D[i - 1]) / 2 || 1);
  }
  // lissée sur une vingtaine d'unités : la main anticipe la courbe
  const KS = new Float64Array(n), w = Math.max(1, Math.round(18 / (L / (n - 1))));
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0;
    for (let j = Math.max(0, i - 2 * w); j <= Math.min(n - 1, i + 2 * w); j++) { const g = Math.exp(-((j - i) ** 2) / (2 * w * w)); s += K[j] * g; c += g; }
    KS[i] = s / c;
  }
  const r = hasard(seed), ph = r() * 6.28, lam = 220 + r() * 140;
  const v = new Float64Array(n);
  const E = (x, e) => Math.min(1, Math.sqrt((x + 3) / Math.max(8, e)));
  const de = Math.min(depart, L / 3), ar = Math.min(arrivee, L / 3);
  for (let i = 0; i < n; i++) {
    let u = V * Math.cbrt(k0 / (KS[i] + k0));
    u *= 1 + souffle * Math.sin((6.2832 * D[i]) / lam + ph);
    u *= E(D[i], de) * E(L - D[i], ar);
    for (const a of arrets) { const x = Math.abs(D[i] - a); if (x < 70) u *= Math.max(0.12, Math.sqrt(x / 70)); }
    v[i] = Math.max(V * 0.06, u);
  }
  const T = new Float64Array(n);
  for (let i = 1; i < n; i++) T[i] = T[i - 1] + (2 * (D[i] - D[i - 1])) / (v[i] + v[i - 1]);
  const dur = T[n - 1];
  const s = (t) => {
    if (t <= 0) return 0;
    if (t >= dur) return L;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= t) lo = m; else hi = m; }
    return D[lo] + ((D[hi] - D[lo]) * (t - T[lo])) / (T[hi] - T[lo] || 1);
  };
  return { dur, s };
}

// ——— un trajet, crayon levé : un arc, à secousse minimale, un léger dépassement puis la correction ———
export const mj = (u) => u * u * u * (10 - 15 * u + 6 * u * u);
export function trajet(A, B, r, { vite = 1 } = {}) {
  const D = Math.hypot(B[0] - A[0], B[1] - A[1]);
  if (D < 1.5) return null;
  const ux = (B[0] - A[0]) / D, uy = (B[1] - A[1]) / D, nx = -uy, ny = ux;
  const bend = (r() - 0.5) * 0.3 * D;
  const over = Math.min(16, D * 0.028) * (0.4 + r() * 0.6), side = (r() - 0.5) * over;
  const B2 = [B[0] + ux * over + nx * side, B[1] + uy * over + ny * side];
  const C = [(A[0] + B2[0]) / 2 + nx * bend, (A[1] + B2[1]) / 2 + ny * bend];
  const dur = (0.15 + 0.085 * Math.log2(1 + D / 45)) / vite, dur2 = over > 3 ? 0.1 + over / 450 : 0;
  // la main ralentit avant la cible : secousse minimale le long de l'arc
  const p1 = (u) => { const t = mj(u), a = 1 - t; return [a * a * A[0] + 2 * a * t * C[0] + t * t * B2[0], a * a * A[1] + 2 * a * t * C[1] + t * t * B2[1]]; };
  const p2 = (u) => { const t = mj(u); return [B2[0] + (B[0] - B2[0]) * t, B2[1] + (B[1] - B2[1]) * t]; };
  return { dur, dur2, p1, p2 };
}
