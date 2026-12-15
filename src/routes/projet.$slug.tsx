import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { LaboFiche, NavPage, Pied } from "@/site/chrome";
import { FICHES } from "@/site/moteurs/fiches.js";
import { ogPath, siteOrigin, STUDIO } from "@/lib/site";

import projetCss from "@/site/css/projet.css?url";

declare global {
  interface Window {
    /** Pose par projet.js : remonte la fiche que dit l'adresse (avec le volet de teinte). */
    PJ?: { go: () => void };
  }
}

export const Route = createFileRoute("/projet/$slug")({
  loader: ({ params }) => {
    const fiche = FICHES.find((f) => f.slug === params.slug);
    if (!fiche) throw notFound();
    return { fiche, origin: siteOrigin() };
  },
  head: ({ loaderData }) => {
    const links: Array<Record<string, string>> = [{ rel: "stylesheet", href: projetCss }];
    // fiche inconnue (notFound) : le titre de la racine, « Page introuvable », s'applique
    if (!loaderData) return { links };
    const { fiche: f, origin } = loaderData;
    // les polices visibles dès l'ouverture (la page des typos) : chargées avec la page
    for (const p of f.pre ?? [])
      links.push({
        rel: "preload",
        href: `/fonts/chimere-coulee/titre/${p}.woff2`,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      });
    // le meme titre que celui que projet.js pose en changeant de fiche
    const t = `${f.t} — ${STUDIO.name}, ${STUDIO.legalName}`;
    const url = `${origin}/projet/${f.slug}`;
    const img = `${origin}${ogPath(f.slug)}`;
    const alt = `${f.t} : ${f.k.toLocaleLowerCase("fr")}, ${f.y}.`;
    return {
      links,
      meta: [
        { title: t },
        { name: "description", content: f.d },
        { property: "og:title", content: t },
        { property: "og:description", content: f.d },
        { property: "og:type", content: "article" },
        { property: "og:image", content: img },
        { property: "og:image:alt", content: alt },
        { name: "twitter:image", content: img },
        {
          "script:ld+json": {
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: f.t,
            description: f.d,
            image: img,
            dateCreated: f.y.match(/\d{4}/)?.[0] ?? f.y,
            genre: f.k,
            url,
            creator: { "@type": "Person", name: STUDIO.legalName, alternateName: STUDIO.name },
          },
        },
      ],
    };
  },
  component: Projet,
});

/* Une fiche : projet.js construit la page d'apres l'adresse. D'une fiche a l'autre
   (le lien « suivant » en bas de page), le routeur change l'adresse et le titre,
   puis projet.js fait monter la teinte suivante et remonte la fiche : pas de
   rechargement. Vers l'accueil, un vrai chargement. */
function Projet() {
  const { slug } = Route.useParams();
  const navigate = useNavigate();

  useEffect(() => {
    // les moteurs ne tournent que dans le navigateur : le rendu serveur ne les embarque pas
    if (!import.meta.env.SSR) void import("@/site/fiche.js");
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const a = (e.target as Element | null)?.closest?.("a[href^='/projet/']");
      const s = a?.getAttribute("href")?.match(/^\/projet\/([^/?#]+)$/)?.[1];
      if (!s || !FICHES.some((f) => f.slug === s)) return;
      e.preventDefault();
      void navigate({ to: "/projet/$slug", params: { slug: s }, resetScroll: false });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [navigate]);

  // l'adresse a change (lien suivant, ou retour arriere) : projet.js suit
  useEffect(() => {
    window.PJ?.go();
  }, [slug]);

  return (
    <>
      <NavPage />
      <main className="pj" id="pj" />
      <Pied />
      <LaboFiche />
    </>
  );
}
