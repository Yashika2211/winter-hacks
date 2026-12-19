import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { local } from "./storage";
import type { LatLon, Shelter } from "./types";

const CACHE_KEY = "rb.shelters.v1";
const r2 = (n: number) => Math.round(n * 100) / 100;

function readCache(): Shelter[] | null {
  const raw = local.get(CACHE_KEY);
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? (v as Shelter[]) : null;
  } catch {
    return null;
  }
}

export type SheltersState = {
  shelters: Shelter[] | null;
  loading: boolean;
  /** true when the last fetch failed and we are showing saved data */
  offline: boolean;
  reload: () => void;
};

/**
 * Shelters near a point. The search area sent to the server is rounded to ~1 km,
 * distances are worked out on the device with the exact position.
 */
export function useShelters(pos: LatLon | null): SheltersState {
  const [shelters, setShelters] = useState<Shelter[] | null>(() => readCache());
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);
  const [tick, setTick] = useState(0);

  const lat = pos ? r2(pos.lat) : null;
  const lon = pos ? r2(pos.lon) : null;

  useEffect(() => {
    if (lat === null || lon === null) return;
    let alive = true;
    setLoading(true);
    api
      .getShelters({ lat, lon }, 25)
      .then((list) => {
        if (!alive) return;
        setShelters(list);
        setOffline(false);
        local.set(CACHE_KEY, JSON.stringify(list));
      })
      .catch(() => alive && setOffline(true))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [lat, lon, tick]);

  useEffect(() => {
    const again = () => setTick((n) => n + 1);
    const id = window.setInterval(again, 60000);
    window.addEventListener("online", again);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("online", again);
    };
  }, []);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { shelters, loading, offline, reload };
}
