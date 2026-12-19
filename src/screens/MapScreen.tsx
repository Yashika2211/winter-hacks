import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { api, getVolunteerCode } from "../api";
import { Icon, WindowIcon } from "../components/Icon";
import { bedsLabel, useI18n } from "../i18n";
import { useLocation } from "../location";
import { mapEnabled } from "../mapConfig";
import { CITY_CENTER } from "../mockData";
import { distanceM, formatDistance, freshness, sortByDistance } from "../rules";
import type { Report, Shelter } from "../types";
import { directionsUrl } from "../components/ShelterCard";

const MapView = lazy(() => import("../components/MapView"));

function ListView({ shelters, now }: { shelters: Shelter[]; now: Date }) {
  const { t, lang } = useI18n();
  const { pos } = useLocation();
  const sorted = pos ? sortByDistance(shelters, pos) : shelters;
  return (
    <ul className="rows">
      {sorted.map((s) => {
        const name = lang === "hi" ? s.nameHi : s.name;
        const lit = s.bedsFree > 0 && freshness(s.updatedAt, now) !== "old";
        const d = pos ? formatDistance(distanceM(pos, s)) : null;
        return (
          <li key={s.id} className={`row-card ${lit ? "row-card--lit" : ""}`}>
            <WindowIcon lit={lit} className="row-card__icon" />
            <div className="row-card__text">
              <strong>{name}</strong>
              <span>{bedsLabel(t, s.bedsFree)}{d ? ` · ${d.value} ${d.unit === "km" ? t("common.km") : t("common.m")}` : ""}</span>
            </div>
            <a className="btn btn--primary" href={`tel:${s.phone}`} aria-label={t("shelter.callLabel", { name })}><Icon name="phone" /></a>
            <a className="btn" href={directionsUrl(s)} target="_blank" rel="noopener noreferrer" aria-label={t("shelter.directionsLabel", { name })}><Icon name="directions" /></a>
          </li>
        );
      })}
    </ul>
  );
}

export function MapScreen({ shelters, now }: { shelters: Shelter[] | null; now: Date }) {
  const { t } = useI18n();
  const { pos } = useLocation();
  const [failed, setFailed] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const signedIn = getVolunteerCode() !== "";

  // Reports are only for volunteers, so only fetch them when signed in.
  useEffect(() => {
    if (!signedIn || !pos) return;
    api.getReports(pos, 25).then(setReports).catch(() => setReports([]));
  }, [signedIn, pos]);

  const center = useMemo(() => pos ?? shelters?.[0] ?? CITY_CENTER, [pos, shelters]);
  const useMap = mapEnabled && !failed;

  return (
    <section className="stack" aria-labelledby="map-h">
      <h1 id="map-h">{t("map.title")}</h1>

      {!useMap && (
        <div className="notice" role="note">
          <p className="row"><Icon name="info" /><strong>{t("map.off")}</strong></p>
          <p>{failed ? t("map.loadError") : t("map.offNote")}</p>
        </div>
      )}

      {useMap ? (
        <>
          <Suspense fallback={<p className="muted">{t("common.loading")}</p>}>
            <MapView center={center} shelters={shelters ?? []} reports={signedIn ? reports : []} user={pos} onError={() => setFailed(true)} label={t("map.alt")} />
          </Suspense>
          <ul className="legend">
            <li><WindowIcon lit /> {t("map.legendShelter")}</li>
            <li><WindowIcon lit={false} /> {t("map.legendFull")}</li>
            <li><Icon name="pin" /> {t("map.legendReport")}</li>
          </ul>
          {!signedIn && <p className="muted">{t("map.reportsHidden")}</p>}
        </>
      ) : (
        shelters && <ListView shelters={shelters} now={now} />
      )}
    </section>
  );
}
