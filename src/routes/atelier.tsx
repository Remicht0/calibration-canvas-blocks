import { createFileRoute } from "@tanstack/react-router";
import { BitmapBoard, BitmapClock, NoiseField } from "@/components/bitmap-extras";
import { InstrumentSeuil } from "@/components/instruments";
import { Miroir } from "@/components/miroir";
import { CalibrationBand } from "@/components/bars";
import { BlockType } from "@/components/mire";
import { TopBar } from "@/components/chrome";
import { Colophon } from "./index";

export const Route = createFileRoute("/atelier")({
  head: () => ({
    meta: [
      { title: "Atelier — MIRE, banc de calibration" },
      {
        name: "description",
        content:
          "L'atelier de MIRE : horloge 1-bit, table de composition en blocs, planche de bruit, histogramme et seuil, miroir de votre caméra ou de votre image. Le protocole de calibration de MIRE, manipulable directement.",
      },
      { property: "og:title", content: "Atelier — MIRE, banc de calibration" },
      {
        property: "og:description",
        content:
          "Horloge en blocs, automate cellulaire, planche de bruit, histogramme et seuil, miroir local : les outils de MIRE en libre manipulation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Atelier,
});

function Atelier() {
  return (
    <main id="contenu" tabIndex={-1} className="min-h-screen bg-white text-black">
      <TopBar className="px-cell py-cell2" />

      <section data-mire="EN-TETE" className="px-cell pb-cell4">
        <BlockType ancre="titre" text="ATELIER" loop={false} drive="scan" />
        <p className="u-copy mt-cell2 max-w-[56ch]">CINQ INSTRUMENTS. UN BLOC, OU RIEN.</p>
      </section>

      <CalibrationBand height={5} seed={11} className="border-y-[10px] border-black" />

      {/* INSTRUMENT 01 — table de composition */}
      <section data-mire="AUTOMATE" className="bg-white px-cell py-cell4">
        <h2 className="u-mono mb-cell2">01 — TABLE DE COMPOSITION</h2>
        <BitmapBoard rows={14} />
        <p className="u-copy mt-cell2 max-w-[56ch]">
          DESSINEZ, PUIS PROPAGEZ : UN BLOC SURVIT AVEC DEUX OU TROIS VOISINS, IL NAIT AVEC TROIS.
        </p>
      </section>

      {/* INSTRUMENT 02 — planche de bruit */}
      <section
        data-mire="BRUIT"
        className="on-black border-t-[10px] border-black bg-black px-cell py-cell4 text-white"
      >
        <h2 className="u-mono mb-cell2">02 — PLANCHE DE BRUIT</h2>
        <div className="border-[3px] border-white">
          <NoiseField rows={10} seed={3} />
        </div>
        <p className="u-copy mt-cell2 max-w-[56ch]">
          LE BRUIT SE RESORBE QUAND LA PLANCHE ATTEINT LE CENTRE DE L&apos;ECRAN.
        </p>
      </section>

      {/* INSTRUMENT 03 — horloge */}
      <section
        data-mire="HORLOGE"
        className="border-t-[10px] border-black bg-white px-cell py-cell4"
      >
        <h2 className="u-mono mb-cell2">03 — HORLOGE</h2>
        <div className="border-[3px] border-black p-cell2">
          <BitmapClock label="HEURE ATELIER" size="display" />
        </div>
      </section>

      {/* INSTRUMENT 04 — histogramme et seuil */}
      <section data-mire="SEUIL" className="border-t-[10px] border-black bg-white px-cell py-cell4">
        <h2 className="u-mono mb-cell2">04 — SEUIL</h2>
        <InstrumentSeuil />
        <p className="u-copy mt-cell2 max-w-[56ch]">
          A GAUCHE DE LA COUPURE, L&apos;ENCRE. A DROITE, LE PAPIER.
        </p>
      </section>

      {/* INSTRUMENT 05 — miroir : la source, c'est le visiteur */}
      <section
        data-mire="MIROIR"
        className="border-t-[10px] border-black bg-white px-cell py-cell4"
      >
        <h2 className="u-mono mb-cell2">05 — MIROIR</h2>
        <Miroir />
      </section>

      <Colophon />
    </main>
  );
}
