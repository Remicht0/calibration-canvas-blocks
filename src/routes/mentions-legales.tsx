import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import { NavPage, Pied } from "@/site/chrome";
import { adresse, mailtoHref, STUDIO, telHref } from "@/lib/site";

export const Route = createFileRoute("/mentions-legales")({
  head: () => ({
    meta: [
      { title: `Mentions légales — ${STUDIO.name}` },
      {
        name: "description",
        content: `Éditeur, contact et hébergeur du site de ${STUDIO.legalName}.`,
      },
    ],
  }),
  component: Mentions,
});

/* Les memes informations que l'ancienne fiche de contact, et rien de plus. */
function Mentions() {
  useEffect(() => {
    // les moteurs ne tournent que dans le navigateur : le rendu serveur ne les embarque pas
    if (!import.meta.env.SSR) void import("@/site/pied.js");
  }, []);
  const h = STUDIO.hebergeur;
  return (
    <>
      <NavPage />
      <main className="pg" id="top">
        <h1 className="pg-t">
          Mentions
          <br />
          légales
        </h1>
        <dl className="pg-dl">
          <div>
            <dt className="mono">Éditeur</dt>
            <dd>{`${STUDIO.legalName}, qui signe ${STUDIO.name}. ${adresse}.`}</dd>
          </div>
          <div>
            <dt className="mono">Contact</dt>
            <dd>
              <a href={mailtoHref}>{STUDIO.email}</a>
              <br />
              <a href={telHref}>{STUDIO.phone}</a>
            </dd>
          </div>
          {STUDIO.siret && (
            <div>
              <dt className="mono">Siret</dt>
              <dd>{STUDIO.siret}</dd>
            </div>
          )}
          {h && (
            <div>
              <dt className="mono">Hébergeur</dt>
              <dd>{`${h.nom}, ${h.adresse}, ${h.telephone}.`}</dd>
            </div>
          )}
          <div>
            <dt className="mono">Données</dt>
            <dd>
              Le site n’écrit aucun cookie. Le navigateur garde seulement, sur l’appareil, la date
              de la dernière visite et les dernières images vues, pour varier l’entrée et le sol.
            </dd>
          </div>
        </dl>
      </main>
      <Pied />
    </>
  );
}
