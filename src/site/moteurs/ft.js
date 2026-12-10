// Porté du labo de la refonte (décembre 2026) : voir src/site/README.md.
// Le pied de page — la même ligne que le pied du header, en miroir : « Défiler ↓ » devient « Haut ↑ ».
// L'heure de Bordeaux, dont les deux points clignotent (le petit bouge en bitmap) ; les liens s'impriment au survol.
import { printText } from './liste-fx.js';

const ft = document.getElementById('ft');
if (ft) {
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t = document.getElementById('ftT');
  const fmt = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
  const tick = () => {
    const [h, m] = fmt.format(new Date()).split(':');
    const on = REDUCED || new Date().getSeconds() % 2 === 0;
    t.textContent = `${h}${on ? ':' : ' '}${m}`;
  };
  tick();
  setInterval(tick, 1000);

  // au survol, le lien se réimprime (comme le texte de la liste)
  if (!REDUCED) {
    ft.querySelectorAll('a').forEach((a) => {
      let busy = false;
      a.addEventListener('pointerenter', () => {
        if (busy) return;
        busy = true;
        printText(a, '#f2f2f0', 0.45);
        setTimeout(() => { busy = false; }, 500);
      });
    });
  }

  ft.querySelector('.ft-up').addEventListener('click', (e) => {
    e.preventDefault();
    scrollTo({ top: 0, behavior: REDUCED ? 'instant' : 'smooth' });
  });
}
