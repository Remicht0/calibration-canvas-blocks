import { createFileRoute, redirect } from "@tanstack/react-router";

/* Ancienne adresse du premier site : elle renvoie a l'accueil, pour ne pas casser les liens deja partages. */
export const Route = createFileRoute("/contact")({
  beforeLoad: () => {
    throw redirect({ to: "/", hash: "rv", statusCode: 301 });
  },
});
