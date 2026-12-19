import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { isDemo } from "./api";
import { CITY_CENTER } from "./mockData";
import type { LatLon } from "./types";

export type LocStatus = "loading" | "ok" | "denied" | "unavailable" | "demo";

type Ctx = { status: LocStatus; pos: LatLon | null; accuracy?: number; request: () => void };

const LocationContext = createContext<Ctx>({ status: "loading", pos: null, request: () => {} });
export const useLocation = () => useContext(LocationContext);

/**
 * The device location stays on the device. It is only used to sort things by distance,
 * and is only sent to the server when the user taps Send on a report.
 * In demo mode the position is fixed in the made-up city so the demo works anywhere.
 */
export function LocationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ status: LocStatus; pos: LatLon | null; accuracy?: number }>(
    isDemo ? { status: "demo", pos: CITY_CENTER } : { status: "loading", pos: null },
  );
  const watching = useRef(false);

  const request = useCallback(() => {
    if (isDemo) return;
    if (!("geolocation" in navigator)) {
      setState({ status: "unavailable", pos: null });
      return;
    }
    watching.current = true;
    setState((s) => ({ ...s, status: s.pos ? s.status : "loading" }));
    navigator.geolocation.getCurrentPosition(
      (p) => setState({ status: "ok", pos: { lat: p.coords.latitude, lon: p.coords.longitude }, accuracy: p.coords.accuracy }),
      (err) => setState({ status: err.code === err.PERMISSION_DENIED ? "denied" : "unavailable", pos: null }),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }, []);

  useEffect(() => {
    if (!watching.current) request();
  }, [request]);

  const value = useMemo(() => ({ ...state, request }), [state, request]);
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}
