import { createFileRoute } from "@tanstack/react-router";
import { FICHES } from "@/site/moteurs/fiches.js";
import { originOf } from "@/lib/site";

/* Plan du site : l'accueil, les mentions et une entree par fiche. */
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const o = originOf(request);
        const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
        const urls = ["/", ...FICHES.map((f) => `/projet/${f.slug}`), "/mentions-legales"];
        const body = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls.map((u) => `  <url><loc>${xml(o + u)}</loc></url>`),
          "</urlset>",
          "",
        ].join("\n");
        return new Response(body, {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
