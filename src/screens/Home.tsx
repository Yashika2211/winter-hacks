import { useMemo } from "react";
import { ShelterCard } from "../components/ShelterCard";
import { Icon } from "../components/Icon";
import { useI18n } from "../i18n";
import { useLocation } from "../location";
import { go } from "../router";
import { distanceM, sortByDistance } from "../rules";
import { isDemo } from "../api";
import type { SheltersState } from "../useShelters";

export function Home({ data, now }: { data: SheltersState; now: Date }) {
  const { t } = useI18n();
  const loc = useLocation();
  const nearest = useMemo(() => {
    if (!data.shelters || !loc.pos) return [];
    return sortByDistance(data.shelters, loc.pos).slice(0, 3);
  }, [data.shelters, loc.pos]);

  return (
    <>
      <section className="stack" aria-labelledby="near-h">
        <h1 id="near-h">{t("home.nearest")}</h1>
        {isDemo && <p className="muted">{t("home.demoLocation")}</p>}

        {(loc.status === "denied" || loc.status === "unavailable") && (
          <div className="notice stack">
            <p>{t("home.needLocation")}</p>
            <button className="btn btn--primary" onClick={loc.request}>
              <Icon name="pin" />
              {t("home.useLocation")}
            </button>
          </div>
        )}

        {(loc.status === "loading" || (data.loading && !data.shelters)) && (
          <p role="status" className="muted">{t("home.locating")}</p>
        )}

        {data.shelters && loc.pos && nearest.length === 0 && !data.loading && (
          <p className="notice">{t("home.noShelters")}</p>
        )}

        <div className="shelter-list">
          {nearest.map((s) => (
            <ShelterCard key={s.id} shelter={s} now={now} distanceM={loc.pos ? distanceM(loc.pos, s) : undefined} />
          ))}
        </div>
      </section>

      <a
        className="btn btn--ghost"
        href="#/caretaker"
        onClick={(e) => {
          e.preventDefault();
          go("caretaker");
        }}
      >
        {t("home.caretaker")}
      </a>
    </>
  );
}

export function ReportBar() {
  const { t } = useI18n();
  return (
    <div className="reportbar">
      <div className="reportbar__inner">
        <button className="btn btn--report" onClick={() => go("report")}>
          <Icon name="alert" />
          {t("home.report")}
        </button>
      </div>
    </div>
  );
}
