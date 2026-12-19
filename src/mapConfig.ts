/**
 * The map is optional. Set VITE_MAP_STYLE_URL to a MapLibre style URL that already contains its key,
 * for example an Amazon Location Service style:
 *   https://maps.geo.<region>.amazonaws.com/v2/styles/Dark/descriptor?key=<api-key>
 * With nothing set, the app shows a distance-ordered list and a "Map off" note.
 */
export const MAP_STYLE_URL: string = (import.meta.env.VITE_MAP_STYLE_URL ?? "").trim();
export const mapEnabled = MAP_STYLE_URL !== "";
