import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { bedsLabel, useI18n } from "../i18n";
import { MAP_STYLE_URL } from "../mapConfig";
import type { LatLon, Report, Shelter } from "../types";

type Props = {
  center: LatLon;
  zoom?: number;
  shelters?: Shelter[];
  reports?: Report[];
  user?: LatLon | null;
  /** When set, tapping the map drops a pin and reports its position. */
  onPick?: (p: LatLon) => void;
  onError?: () => void;
  label: string;
};

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag: string, attrs: Record<string, string>): SVGElement {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el as SVGElement;
}

/** A warm lit window (filled, with panes) or a dark empty one (frame and cross). Shape differs, not only colour. */
function windowMarker(lit: boolean, label: string): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `mk mk--window ${lit ? "mk--lit" : "mk--dark"}`;
  b.setAttribute("aria-label", label);
  const svg = svgEl("svg", { viewBox: "0 0 24 24", width: "40", height: "40", "aria-hidden": "true" });
  if (lit) {
    svg.append(svgEl("rect", { x: "3", y: "3", width: "18", height: "18", rx: "2", fill: "#F6A91B" }));
    svg.append(svgEl("path", { d: "M12 3v18M3 12h18", stroke: "#141B3A", "stroke-width": "2" }));
  } else {
    svg.append(svgEl("rect", { x: "3", y: "3", width: "18", height: "18", rx: "2", fill: "#232C57", stroke: "#AEB6D3", "stroke-width": "2" }));
    svg.append(svgEl("path", { d: "M8 8l8 8M16 8l-8 8", stroke: "#AEB6D3", "stroke-width": "2" }));
  }
  b.append(svg);
  return b;
}

function reportMarker(label: string): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "mk mk--report";
  b.setAttribute("aria-label", label);
  const svg = svgEl("svg", { viewBox: "0 0 24 32", width: "34", height: "44", "aria-hidden": "true" });
  svg.append(svgEl("path", { d: "M12 31C12 31 22 20 22 11a10 10 0 0 0-20 0c0 9 10 20 10 20z", fill: "#D1332E", stroke: "#FFF8EC", "stroke-width": "2" }));
  svg.append(svgEl("path", { d: "M12 7v6M12 16v1.5", stroke: "#FFF8EC", "stroke-width": "2.5", "stroke-linecap": "round" }));
  b.append(svg);
  return b;
}

function popupNode(title: string, line: string): HTMLElement {
  // Built with textContent so notes and names can never inject HTML.
  const box = document.createElement("div");
  box.className = "mp";
  const h = document.createElement("strong");
  h.textContent = title;
  const p = document.createElement("p");
  p.textContent = line;
  box.append(h, p);
  return box;
}

export default function MapView({ center, zoom = 14, shelters = [], reports = [], user, onPick, onError, label }: Props) {
  const { t, lang } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const pick = useRef<maplibregl.Marker | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    if (!box.current) return;
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({
        container: box.current,
        style: MAP_STYLE_URL,
        center: [center.lon, center.lat],
        zoom,
        attributionControl: { compact: true },
      });
    } catch {
      onErrorRef.current?.();
      return;
    }
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("error", () => {
      // A failed style or key means the map is unusable; fall back to the list.
      if (!m.isStyleLoaded()) onErrorRef.current?.();
    });
    m.on("click", (e) => {
      if (!onPickRef.current) return;
      const p = { lat: e.lngLat.lat, lon: e.lngLat.lng };
      pick.current?.remove();
      pick.current = new maplibregl.Marker({ element: reportMarker("Pin"), anchor: "bottom" }).setLngLat(e.lngLat).addTo(m);
      onPickRef.current(p);
    });
    return () => {
      m.remove();
      map.current = null;
    };
    // The map is created once; markers update in the effect below.
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((x) => x.remove());
    markers.current = [];
    const add = (el: HTMLElement, p: LatLon, content?: HTMLElement) => {
      const mk = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([p.lon, p.lat]);
      if (content) mk.setPopup(new maplibregl.Popup({ offset: 24, closeButton: true }).setDOMContent(content));
      mk.addTo(m);
      markers.current.push(mk);
    };
    for (const s of shelters) {
      const name = lang === "hi" ? s.nameHi : s.name;
      const lit = s.bedsFree > 0;
      add(windowMarker(lit, `${name}: ${bedsLabel(t, s.bedsFree)}`), s, popupNode(name, bedsLabel(t, s.bedsFree)));
    }
    for (const r of reports) {
      add(reportMarker(t("map.legendReport")), r, popupNode(t("map.legendReport"), r.note ?? t("vol.noNote")));
    }
    if (user) {
      const dot = document.createElement("div");
      dot.className = "mk mk--user";
      add(dot, user);
    }
  }, [shelters, reports, user, lang, t]);

  return <div ref={box} className="map" role="region" aria-label={label} />;
}
