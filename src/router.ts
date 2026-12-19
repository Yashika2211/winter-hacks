import { useEffect, useState } from "react";

export type Route = "home" | "map" | "report" | "volunteer" | "caretaker" | "about";
const routes: Route[] = ["home", "map", "report", "volunteer", "caretaker", "about"];

function parse(): Route {
  const h = window.location.hash.replace(/^#\/?/, "").split("?")[0] ?? "";
  return (routes as string[]).includes(h) ? (h as Route) : "home";
}

export function go(route: Route): void {
  window.location.hash = route === "home" ? "#/" : `#/${route}`;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const on = () => {
      setRoute(parse());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}
