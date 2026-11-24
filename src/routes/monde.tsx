import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { projects } from "@/lib/projects";
import { petitOf } from "@/lib/sources";
import { metier, STUDIO } from "@/lib/site";
import { ENCRES, type Station } from "@/components/monde/scene";

/**
 * LE DEPLIANT — prototype d'un portfolio a explorer en 3D (voir scene.ts).
 * Il vit a cote du site MIRE, sans toucher a sa direction artistique : la
 * racine (__root.tsx) n'y monte ni la ScanLine, ni la console, ni le boot.
 */

const TITRE = `Le Dépliant — ${STUDIO.name}, ${metier} à ${STUDIO.city} (prototype 3D)`;

export const Route = createFileRoute("/monde")({
  head: () => ({
    meta: [
      { title: TITRE },
      {
        name: "description",
        content: `Le portfolio de ${STUDIO.name} en volume : un dépliant imprimé en risographie où l'on se promène, et où chaque œuvre se déplie à l'approche.`,
      },
      // prototype : hors des moteurs tant qu'il n'est pas valide
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Monde,
});

const TEINTES: string[] = [
  ENCRES.rouge,
  ENCRES.noir,
  ENCRES.vert,
  ENCRES.rose,
  ENCRES.jaune,
  ENCRES.orange,
  ENCRES.bleu,
];

const minuscules = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

function useStations(): Station[] {
  return useMemo(
    () => [
      ...projects.map((p, i) => ({
        id: p.slug,
        num: p.num,
        titre: p.nom,
        sousTitre: `${minuscules(p.nature)} · ${p.year}`.toUpperCase(),
        encre: TEINTES[i % TEINTES.length] ?? ENCRES.noir,
        image: petitOf(p.image),
        href: `/projet/${p.slug}`,
      })),
      {
        id: "a-propos",
        num: "08",
        titre: "À propos",
        sousTitre: "QUI SIGNE MIRE",
        encre: ENCRES.bleu,
        texte: [
          "MIRE = MI-RÉ, RÉ-MI À L'ENVERS.",
          "GRAPHISTE, DN MADE À BORDEAUX.",
          "L'IMAGE, LA COULEUR, LE BITMAP.",
        ],
        href: "/a-propos",
      },
      {
        id: "contact",
        num: "09",
        titre: "Contact",
        sousTitre: "ÉCRIRE, APPELER",
        encre: ENCRES.jaune,
        texte: [STUDIO.email.toUpperCase(), STUDIO.city.toUpperCase(), "RÉPONSE SOUS 48 H"],
        href: "/contact",
      },
    ],
    [],
  );
}

function Monde() {
  const stations = useStations();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mondeRef = useRef<import("@/components/monde/scene").Monde | null>(null);
  const [proche, setProche] = useState<number | null>(null);
  const [sansWebgl, setSansWebgl] = useState(false);
  const [sommaire, setSommaire] = useState(false);
  const [tactile, setTactile] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let annule = false;
    const html = document.documentElement;
    const ancien = html.style.overflow;
    html.style.overflow = "hidden";
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTactile(window.matchMedia("(pointer: coarse)").matches);

    // three.js charge a la demande : le reste du site n'en paie jamais le poids
    (async () => {
      const [{ Monde }] = await Promise.all([
        import("@/components/monde/scene"),
        // les cartes impriment en Anton et en JetBrains Mono : on attend les fontes
        document.fonts?.load("100px Anton").catch(() => null),
        document.fonts?.load("40px 'JetBrains Mono'").catch(() => null),
      ]);
      if (annule) return;
      try {
        mondeRef.current = new Monde(
          canvas,
          stations,
          {
            onNear: setProche,
            onOpen: (i) => {
              const s = stations[i];
              if (s) void navigate({ to: s.href });
            },
          },
          calme,
        );
      } catch {
        setSansWebgl(true);
      }
    })();

    return () => {
      annule = true;
      html.style.overflow = ancien;
      mondeRef.current?.dispose();
      mondeRef.current = null;
    };
  }, [stations, navigate]);

  const ici = proche !== null ? stations[proche] : null;
  const aller = (i: number) => {
    mondeRef.current?.goTo(i);
    setSommaire(false);
    canvasRef.current?.focus({ preventScroll: true });
  };

  return (
    <main
      className="monde fixed inset-0 z-0 overflow-hidden"
      style={{ background: ENCRES.tapis, color: ENCRES.noir }}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        aria-label="Le dépliant en 3D. Flèches ou ZQSD pour marcher, chiffres 1 à 9 pour rejoindre une œuvre, Entrée pour l'ouvrir."
        className="absolute inset-0 block h-full w-full outline-none"
        style={{ cursor: "crosshair", touchAction: "none" }}
      />

      {/* en-tete : la signature et la sortie vers le site classique */}
      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4 md:p-6">
        <h1
          id="titre"
          tabIndex={-1}
          className="monde-papier pointer-events-auto px-3 py-2 outline-none"
        >
          <span className="block font-[Anton] text-2xl leading-none tracking-tight md:text-4xl">
            LE DÉPLIANT
          </span>
          <span className="monde-mono mt-1 hidden md:block">
            {STUDIO.name} · {metier} · prototype 3D
          </span>
        </h1>
        <nav aria-label="Pages" className="pointer-events-auto flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className="monde-papier monde-mono px-3 py-2 md:hidden"
            aria-expanded={sommaire}
            aria-controls="sommaire"
            onClick={() => setSommaire((v) => !v)}
          >
            Sommaire
          </button>
          <Link
            to="/"
            aria-label="Site classique MIRE"
            className="monde-papier monde-mono px-3 py-2"
          >
            <span className="md:hidden">MIRE</span>
            <span className="hidden md:inline">Site classique</span>
          </Link>
        </nav>
      </header>

      {/* sommaire : chaque entree fait marcher le bonhomme jusqu'a l'oeuvre */}
      <nav
        id="sommaire"
        aria-label="Sommaire du dépliant"
        className={`monde-papier absolute left-4 top-28 w-64 max-w-[calc(100vw-2rem)] p-3 md:left-6 md:top-32 md:block ${
          sommaire || sansWebgl ? "block" : "hidden"
        }`}
      >
        <p className="monde-mono mb-2 opacity-70">Sommaire — aller à</p>
        <ol className="space-y-1">
          {stations.map((s, i) => (
            <li key={s.id}>
              {sansWebgl ? (
                <Link
                  to={s.href}
                  className="monde-mono flex items-center gap-2 px-1 py-1 hover:underline"
                >
                  <span
                    aria-hidden
                    className="inline-block h-3 w-3 shrink-0"
                    style={{ background: s.encre }}
                  />
                  <span className="opacity-60">{s.num}</span>
                  <span className="truncate">{s.titre}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => aller(i)}
                  className={`monde-mono flex w-full items-center gap-2 px-1 py-1 text-left hover:underline ${
                    proche === i ? "font-bold" : ""
                  }`}
                  aria-current={proche === i ? "location" : undefined}
                >
                  <span
                    aria-hidden
                    className="inline-block h-3 w-3 shrink-0"
                    style={{ background: s.encre }}
                  />
                  <span className="opacity-60">{s.num}</span>
                  <span className="truncate">{s.titre}</span>
                </button>
              )}
            </li>
          ))}
        </ol>
      </nav>

      {/* cartel : l'oeuvre devant laquelle on se tient */}
      <div
        aria-live="polite"
        className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4 md:p-6"
      >
        {ici ? (
          <div className="monde-papier pointer-events-auto flex max-w-xl items-stretch gap-0">
            <span aria-hidden className="w-2 shrink-0" style={{ background: ici.encre }} />
            <div className="px-4 py-3">
              <p className="monde-mono opacity-70">
                {ici.num} — {ici.sousTitre}
              </p>
              <p className="font-[Anton] text-3xl leading-tight md:text-4xl">{ici.titre}</p>
            </div>
            <Link
              to={ici.href}
              className="monde-mono flex items-center px-4"
              style={{ background: ENCRES.noir, color: ENCRES.papier }}
            >
              Ouvrir ↵
            </Link>
          </div>
        ) : (
          <p className="monde-papier monde-mono px-3 py-2 text-center">
            {sansWebgl
              ? "Ton navigateur n'affiche pas la 3D : passe par le sommaire."
              : tactile
                ? "Touche le sol pour marcher · touche une œuvre pour y aller"
                : "ZQSD / flèches pour marcher · clic pour aller · 1–9 pour sauter"}
          </p>
        )}
      </div>
    </main>
  );
}
