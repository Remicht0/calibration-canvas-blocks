import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () =>
  createRouter({
    routeTree,
    // le defilement appartient aux moteurs (src/site) : le routeur n'y touche pas
    scrollRestoration: false,
    defaultPreloadStaleTime: 0,
  });
