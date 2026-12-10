/* Page de secours servie quand le rendu serveur echoue : sans aucune
   dependance (ni police, ni script), dans les couleurs du site. */
export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <title>Une erreur — MIRE</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#f2f2f0" />
    <style>
      html, body { margin: 0; background: #f2f2f0; color: #121212; }
      body { min-height: 100vh; display: grid; grid-template-rows: auto 1fr auto; padding: clamp(16px, 2.2vw, 32px); box-sizing: border-box; font-family: system-ui, sans-serif; font-size: 15px; line-height: 1.35; }
      .top { font-weight: 800; letter-spacing: -0.02em; }
      h1 { align-self: end; font-weight: 500; font-size: clamp(56px, 11vw, 200px); line-height: 0.86; letter-spacing: -0.05em; margin: 0 0 6vh; }
      .actions { display: flex; gap: 22px; flex-wrap: wrap; }
      a, button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
    </style>
  </head>
  <body>
    <div class="top">MIRE</div>
    <h1>La page n’a pas pu<br />s’afficher.</h1>
    <div class="actions">
      <button type="button" onclick="location.reload()">Recharger</button>
      <a href="/">Accueil</a>
    </div>
  </body>
</html>`;
}
