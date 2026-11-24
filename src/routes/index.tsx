import { createFileRoute, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { BlockType, BlockVignette } from "@/components/mire";
import { CalibrationBand } from "@/components/bars";
import { Bloc } from "@/components/bloc";
import { TopBar, VERS_INDEX } from "@/components/chrome";
import { mireText } from "@/lib/glyphs";
import { periode, projects, teteOf } from "@/lib/projects";
import { petitOf } from "@/lib/sources";
import { raccourcisCoupes } from "@/lib/reglages";
import {
  domainesPhrase,
  mailtoHref,
  presentation,
  siteOrigin,
  STUDIO,
  titreAccueil,
} from "@/lib/site";
import { useTeteTactile } from "@/lib/tete";
import { accueillirIndex, arriveeIndex } from "@/lib/arrivee-index";

export const Route = createFileRoute("/")({
  // origine absolue : la liste des projets en donnees structurees l'exige
  loader: () => ({ origin: siteOrigin() }),
  head: ({ loaderData }) => ({
    meta: [
      { title: titreAccueil },
      {
        name: "description",
        content: `${presentation}. ${domainesPhrase}. Un site construit comme une image de calibration : 1-bit, grille de blocs, une seule ligne rouge.`,
      },
      { property: "og:title", content: titreAccueil },
      {
        property: "og:description",
        content: `${domainesPhrase}. Rendu 1-bit par blocs, dissolution par chute de blocs.`,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      // les projets de l'index, dans son ordre, chacun a son adresse absolue
      ...(loaderData
        ? [
            {
              "script:ld+json": {
                "@context": "https://schema.org",
                "@type": "ItemList",
                name: "Projets",
                numberOfItems: projects.length,
                itemListElement: projects.map((p, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  item: {
                    "@type": "CreativeWork",
                    name: p.nom,
                    url: `${loaderData.origin}/projet/${p.slug}`,
                  },
                })),
              },
            },
          ]
        : []),
    ],
  }),
  component: Index,
});

function Index() {
  const [active, setActive] = useState<string | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  // apres une butee, l'index a rendu la main : il ne reprend les fleches qu'une fois sorti de l'ecran
  const released = useRef(false);
  const items = useRef<Array<HTMLLIElement | null>>([]);
  const index = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  const hash = useRouterState({ select: (s) => s.location.hash });

  // Arrivee par un lien INDEX (barre haute, console, ligne de l'entree) : la
  // section prend le focus, le Tab continue dans l'index au lieu de remonter
  useEffect(() => {
    if (hash === "index" && arriveeIndex.demandee) accueillirIndex();
    arriveeIndex.demandee = false;
  }, [hash]);

  // Tactile : pas de survol. La ligne rouge est la tete de lecture : le projet
  // qu'elle croise est marque. Pas de fond en negatif : chaque ligne porte deja
  // sa vignette, et le fond pleine section la recouvrait.
  useTeteTactile(items, (i) => {
    const p = i === null ? undefined : projects[i];
    setActive(p ? p.slug : null);
  });

  // Clavier : HAUT / BAS deplacent une tete de lecture sur l'index (bloc plein,
  // fond en negatif, saut sec dans l'ecran), ESC la relache, un chiffre saute
  // au projet N. Les fleches ne sont prises que si l'index est a l'ecran ou
  // porte le focus : ailleurs, la page defile.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (document.documentElement.classList.contains("mire-modal")) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;

      if (/^[1-9]$/.test(e.key) && !raccourcisCoupes()) {
        const p = projects[Number(e.key) - 1];
        if (p) void navigate({ to: "/projet/$slug", params: { slug: p.slug } });
        return;
      }

      const section = index.current;
      if (!section) return;
      const focused = section.contains(document.activeElement);
      if (e.key === "Escape") {
        if (cursor === null) return;
        if (focused) (document.activeElement as HTMLElement | null)?.blur();
        setCursor(null);
        setActive(null);
        return;
      }

      const last = projects.length - 1;
      let next: number;
      if (e.key === "ArrowDown") next = cursor === null ? 0 : cursor + 1;
      else if (e.key === "ArrowUp") next = cursor === null ? 0 : cursor - 1;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = last;
      else return;

      const r = section.getBoundingClientRect();
      const visible = r.bottom > 0 && r.top < window.innerHeight;
      if (!visible) released.current = false;
      // premiere prise : seulement si l'index est a l'ecran et n'a pas deja rendu la main
      if (cursor === null && !focused && (!visible || released.current)) return;
      // butee : la tete de lecture rend la main, la page defile normalement
      if (next < 0 || next > last) {
        if (focused) (document.activeElement as HTMLElement | null)?.blur();
        released.current = true;
        setCursor(null);
        setActive(null);
        return;
      }
      e.preventDefault();
      const p = projects[next];
      if (!p) return;
      setCursor(next);
      setActive(p.slug);
      const li = items.current[next];
      li?.querySelector("a")?.focus({ preventScroll: true });
      li?.scrollIntoView({ block: "center", behavior: "instant" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cursor, navigate]);

  return (
    <main id="contenu" tabIndex={-1} className="min-h-screen bg-white text-black">
      {/* l'entree tient tout le premier ecran (choix de Remi) : MIRE en pleine
          largeur, la copie dessous ; en mobile, la ligne du bas reste au-dessus
          de la console. Le lien « N PROJETS » mene a l'index juste dessous. */}
      <section
        data-mire="ENTREE"
        className="flex min-h-[calc(100svh-var(--cell)*4)] flex-col justify-between gap-y-cell px-cell py-cell2 md:min-h-screen"
      >
        <TopBar />

        <div>
          <BlockType ancre="titre" text="MIRE" drive="scan" reserve={0.46} />
          {/* la copie et le lien sur un meme rang : rien ne tombe a cheval sur le pli */}
          <div className="mt-cell2 flex flex-wrap items-baseline justify-between gap-x-cell2 gap-y-cell">
            <p className="u-copy max-w-[46ch]">
              {mireText(`${STUDIO.role} à ${STUDIO.city}. ${domainesPhrase}.`)}
            </p>
            {/* lien interne, pas une entree de navigation : courant seulement une fois sur #index */}
            <Link {...VERS_INDEX} activeOptions={{ includeHash: true }} className="u-mono ml-auto">
              {projects.length} PROJETS
            </Link>
          </div>
        </div>
      </section>

      {/* INDEX */}
      <section
        ref={index}
        id="index"
        data-mire="INDEX"
        className="on-black border-t-[10px] border-black bg-black text-white"
      >
        <div
          onMouseLeave={() => {
            if (cursor === null) setActive(null);
          }}
          onBlur={(e) => {
            if (e.currentTarget.contains(e.relatedTarget)) return;
            setActive(null);
            if (cursor !== null) setCursor(null);
          }}
        >
          <div className="u-mono grid grid-cols-[calc(4ch+16px)_1fr] gap-x-cell px-cell py-cell2">
            <span />
            <h2>PROJETS {periode}</h2>
          </div>
          <ul>
            {projects.map((p, i) => {
              return (
                <li
                  key={p.slug}
                  ref={(el) => {
                    items.current[i] = el;
                  }}
                >
                  <Link
                    to="/projet/$slug"
                    params={{ slug: p.slug }}
                    onMouseEnter={() => setActive(p.slug)}
                    onFocus={() => setActive(p.slug)}
                    className="u-mono grid grid-cols-[calc(4ch+16px)_minmax(0,1fr)] items-baseline gap-x-cell px-cell py-cell md:grid-cols-[calc(4ch+16px)_minmax(0,1fr)_6ch_22ch] xl:grid-cols-[calc(4ch+16px)_minmax(0,1fr)_6ch_22ch_auto]"
                  >
                    <span className="whitespace-nowrap">
                      {active === p.slug && (
                        <i
                          aria-hidden="true"
                          className="mr-[6px] inline-block size-[10px] bg-current align-middle"
                        />
                      )}
                      {p.num}
                    </span>
                    <span className="min-w-0">
                      <span className="u-display block text-[13vw] leading-[0.9] tracking-[-0.02em] md:text-[5.5vw]">
                        {p.title}
                      </span>
                      <span className="mt-[3px] block md:hidden">
                        {p.year} / {p.nature}
                      </span>
                    </span>
                    <span className="hidden md:block">{p.year}</span>
                    <span className="hidden md:block">{p.nature}</span>
                    {/* vignette toujours visible (choix de Remi) : bande sous le titre en
                        mobile, colonne a droite au bureau, calee en haut pour ne pas
                        deplacer les titres */}
                    <BlockVignette
                      src={petitOf(teteOf(p).src)}
                      threshold={teteOf(p).threshold}
                      cols={12}
                      rows={8}
                      rowsMobile={6}
                      className="col-start-2 mt-cell self-start md:col-span-3 xl:col-span-1 xl:col-start-auto xl:mt-0"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="h-cell4" />
        </div>
      </section>

      <CalibrationBand height={6} seed={2} className="border-y-[10px] border-black" />

      {/* MANIFESTE — la phrase du site, et la suite du chemin */}
      <section data-mire="MANIFESTE" className="bg-white px-cell py-cell6">
        <h2 className="u-display text-[13vw] leading-[0.95] md:text-[7vw]">
          LE SITE NE
          <br />
          DECORE PAS.
          <br />
          IL CALIBRE.
        </h2>
        <div className="mt-cell4 flex flex-wrap gap-cell2">
          <Bloc as={Link} to="/contact">
            CONTACT
          </Bloc>
          <Bloc as={Link} to="/atelier">
            ATELIER
          </Bloc>
        </div>
      </section>

      <Colophon />
    </main>
  );
}

export function Colophon() {
  return (
    <footer className="border-t-[10px] border-black bg-white px-cell py-cell2 text-black">
      <div className="u-mono flex flex-wrap items-center justify-between gap-x-cell2 gap-y-cell">
        <span>MIRE — 2026</span>
        <a href={mailtoHref}>{mireText(STUDIO.email)}</a>
        <Link to="/contact" hash="mentions">
          MENTIONS LEGALES
        </Link>
      </div>
    </footer>
  );
}
