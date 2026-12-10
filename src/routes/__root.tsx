import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { NavPage, Pied } from "@/site/chrome";
import { STUDIO, presentation, siteOrigin, titreAccueil, ogPath, domainesPhrase } from "@/lib/site";
import { reportLovableError } from "../lib/lovable-error-reporting";

// les styles du labo, dans son ordre ; site.css ajoute ce que le site demande en plus
import esq2Css from "@/site/css/esq2.css?url";
import ldCss from "@/site/css/ld.css?url";
import rvCss from "@/site/css/rv.css?url";
import siteCss from "@/site/css/site.css?url";
// les polices passent par le hachage de Vite : preload et @font-face visent la meme URL
import geistUrl from "@/site/fonts/geist.woff2?url";
import geistMonoUrl from "@/site/fonts/geist-mono.woff2?url";

/* Accueil : un fond uni couvre la page avant la premiere peinture, le temps que
   le chargement (ld.js) prenne la main ; il saute si on arrive sur une ancre.
   Filet de securite : sans script au bout de 8 s, la page se montre. */
const LD_PRE = `(function(){var d=document.documentElement;if(/^#(murA|ls|rv|ft)$/.test(location.hash))return;d.classList.add('ld-pre');setTimeout(function(){d.classList.remove('ld-pre')},8000)})();`;

/* Fiche venue de la vue agrandie de l'accueil (moteurs/passage.js) : des la premiere
   peinture, la teinte du projet, et son titre a la place exacte ou l'accueil l'a laisse ;
   projet.js les retire en posant la vraie fiche. Filet de securite : 6 s. */
const PJ_PRE = String.raw`(function(){try{var m=location.pathname.match(/^\/projet\/([^\/?#]+)/);if(!m||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var o=JSON.parse(sessionStorage.getItem('pj-passage')||'null'),h=/^#[0-9a-f]{3,8}$/i;if(!o||o.s!==decodeURIComponent(m[1])||Date.now()-o.at>6000||!h.test(o.bg)||!h.test(o.fg))return;var d=document.documentElement,g=o.g,c='html.pj-pre{background:'+o.bg+'}html.pj-pre body{visibility:hidden}';if(g)c+='html.pj-pre::after{content:"'+g.lines.map(function(l){return String(l).replace(/["\\]/g,'')}).join('\\A ')+'";position:fixed;z-index:9;left:'+(+g.x)+'px;top:'+(+g.y)+'px;white-space:pre;font:'+(+g.fw)+' '+(+g.fs)+'px/'+(+g.lh)+'px Geist,system-ui,sans-serif;letter-spacing:'+(+g.ls)+'px;color:'+o.fg+';-webkit-font-smoothing:antialiased}';var s=document.createElement('style');s.id='pj-pre';s.textContent=c;document.head.appendChild(s);d.classList.add('pj-pre');setTimeout(function(){d.classList.remove('pj-pre')},6000)}catch(e){}})();`;

function SimplePage({ titre, texte, lien }: { titre: ReactNode; texte: string; lien: ReactNode }) {
  useEffect(() => {
    // les moteurs ne tournent que dans le navigateur : le rendu serveur ne les embarque pas
    if (!import.meta.env.SSR) void import("@/site/pied.js");
  }, []);
  return (
    <>
      <NavPage />
      <main className="pg" id="top">
        <h1 className="pg-t">{titre}</h1>
        <div>
          <p className="pg-p">{texte}</p>
          <div className="pg-a mono">{lien}</div>
        </div>
      </main>
      <Pied />
    </>
  );
}

function NotFoundComponent() {
  return (
    <SimplePage
      titre={
        <>
          Page
          <br />
          introuvable
        </>
      }
      texte="Cette adresse ne mène à rien : la page a changé de place, ou n’a jamais existé."
      lien={<a href="/">← Accueil</a>}
    />
  );
}

function ErrorComponent({ error }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <SimplePage
      titre={
        <>
          Une
          <br />
          erreur
        </>
      }
      texte="La page n’a pas pu s’afficher. Recharger suffit souvent."
      lien={
        <>
          {/* rechargement complet : les moteurs de la page repartent de zero */}
          <a href={router.state.location.href}>↻ Recharger</a>
          {"  ·  "}
          <a href="/">← Accueil</a>
        </>
      }
    />
  );
}

export const Route = createRootRoute({
  // origine absolue du site : les cartes de partage et le canonical l'exigent
  loader: () => ({ origin: siteOrigin() }),
  head: ({ loaderData, matches, match }) => {
    const origin = loaderData?.origin ?? "";
    const perdu = !!match.globalNotFound || matches.some((m) => m.status === "notFound");
    const path = matches[matches.length - 1]?.pathname ?? "/";
    const description = `${presentation} : ${domainesPhrase.toLocaleLowerCase("fr")}. Il signe MIRE.`;
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: perdu ? `Page introuvable — ${STUDIO.name}` : titreAccueil },
        { name: "description", content: description },
        { name: "author", content: STUDIO.legalName },
        { name: "theme-color", content: "#f2f2f0" },
        { property: "og:site_name", content: STUDIO.name },
        { property: "og:locale", content: "fr_FR" },
        { property: "og:title", content: titreAccueil },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: `${origin}${path}` },
        { property: "og:image", content: `${origin}${ogPath()}` },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:type", content: "image/jpeg" },
        { property: "og:image:alt", content: "MIRE, le logo en ligne noire sur fond clair." },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: `${origin}${ogPath()}` },
        {
          "script:ld+json": {
            "@context": "https://schema.org",
            "@type": "Person",
            name: STUDIO.legalName,
            alternateName: STUDIO.name,
            jobTitle: STUDIO.role,
            knowsAbout: STUDIO.domaines,
            email: STUDIO.email,
            url: origin || undefined,
            address: {
              "@type": "PostalAddress",
              addressLocality: STUDIO.city,
              addressCountry: STUDIO.country,
            },
          },
        },
      ],
      links: [
        { rel: "stylesheet", href: esq2Css },
        { rel: "stylesheet", href: ldCss },
        { rel: "stylesheet", href: rvCss },
        { rel: "stylesheet", href: siteCss },
        {
          rel: "preload",
          href: geistUrl,
          as: "font",
          type: "font/woff2",
          crossOrigin: "anonymous",
        },
        {
          rel: "preload",
          href: geistMonoUrl,
          as: "font",
          type: "font/woff2",
          crossOrigin: "anonymous",
        },
        { rel: "canonical", href: `${origin}${path}` },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48" },
        { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
        { rel: "manifest", href: "/manifest.webmanifest" },
      ],
    };
  },
  shellComponent: RootShell,
  component: () => <Outlet />,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  // l'accueil a sa barre animee (hd.js) ; les autres pages, le logo fixe (.pj-page)
  const accueil = useRouterState({ select: (s) => s.location.pathname === "/" });
  return (
    <html lang="fr">
      <head>
        <HeadContent />
        {accueil && <script dangerouslySetInnerHTML={{ __html: LD_PRE }} />}
        {!accueil && <script dangerouslySetInnerHTML={{ __html: PJ_PRE }} />}
      </head>
      <body className={accueil ? undefined : "pj-page"}>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
