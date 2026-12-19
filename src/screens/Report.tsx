import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { api, NOTE_MAX } from "../api";
import { Emergency } from "../components/Emergency";
import { Icon } from "../components/Icon";
import { useI18n } from "../i18n";
import { useLocation } from "../location";
import { mapEnabled } from "../mapConfig";
import { CITY_CENTER } from "../mockData";
import { go } from "../router";
import { reportWaitMinutes, roundLatLon, sortByDistance } from "../rules";
import { local } from "../storage";
import type { LatLon, Shelter } from "../types";

const SENT_KEY = "rb.reports.sent";
const MapView = lazy(() => import("../components/MapView"));

function readSent(): number[] {
  try {
    const v: unknown = JSON.parse(local.get(SENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is number => typeof x === "number") : [];
  } catch {
    return [];
  }
}

export function Report({ shelters }: { shelters: Shelter[] | null }) {
  const { t, lang } = useI18n();
  const loc = useLocation();
  const [note, setNote] = useState("");
  const [areaId, setAreaId] = useState<string | null>(null);
  const [picked, setPicked] = useState<LatLon | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const [sentPos, setSentPos] = useState<LatLon | null>(null);
  const [wait, setWait] = useState(() => reportWaitMinutes(readSent(), Date.now()));

  useEffect(() => {
    const id = window.setInterval(() => setWait(reportWaitMinutes(readSent(), Date.now())), 15000);
    return () => window.clearInterval(id);
  }, []);

  const gpsOk = loc.status === "ok" || loc.status === "demo";
  const gpsFailed = loc.status === "denied" || loc.status === "unavailable";
  const area = shelters?.find((s) => s.id === areaId) ?? null;
  const usePinMap = mapEnabled && !mapFailed;
  const position: LatLon | null = gpsOk ? loc.pos : picked ?? (area ? { lat: area.lat, lon: area.lon } : null);

  const nearest = useMemo(() => {
    const at = sentPos ?? position;
    return at && shelters ? (sortByDistance(shelters, at)[0] ?? null) : null;
  }, [sentPos, position, shelters]);

  async function send() {
    if (!position || sending || wait > 0) return;
    setSending(true);
    setError(false);
    try {
      const p = roundLatLon(position); // never send more precision than needed
      await api.createReport({ lat: p.lat, lon: p.lon, note });
      local.set(SENT_KEY, JSON.stringify([...readSent(), Date.now()].slice(-10)));
      setSentPos(p);
    } catch {
      setError(true);
    } finally {
      setSending(false);
    }
  }

  if (sentPos) {
    const name = nearest ? (lang === "hi" ? nearest.nameHi : nearest.name) : "";
    return (
      <section className="stack" aria-labelledby="sent-h">
        <div className="notice notice--ok stack" role="status">
          <h1 id="sent-h">
            <Icon name="check" /> {t("report.sent")}
          </h1>
          <p>{t("report.next")}</p>
        </div>

        {nearest && (
          <div className="card stack">
            <p className="muted">{t("report.nearestShelter")}</p>
            <p><strong>{name}</strong></p>
            <a className="btn btn--primary btn--block btn--big" href={`tel:${nearest.phone}`}>
              <Icon name="phone" />
              {t("shelter.call")} {nearest.phone}
            </a>
          </div>
        )}

        <p>{t("report.danger")}</p>
        <Emergency />
        <button className="btn btn--block" onClick={() => go("home")}>{t("report.another")}</button>
      </section>
    );
  }

  const canSend = !!position && !sending && wait === 0;

  return (
    <section className="stack" aria-labelledby="rep-h">
      <h1 id="rep-h">{t("report.title")}</h1>

      <div className="card stack" aria-live="polite">
        {loc.status === "loading" && <p className="row"><Icon name="pin" />{t("report.finding")}</p>}
        {gpsOk && (
          <>
            <p className="row"><Icon name="check" /><strong>{t("report.found")}</strong></p>
            <p className="muted">{t("report.foundHint")}</p>
          </>
        )}
        {gpsFailed && (
          <>
            <p className="row"><Icon name="alert" /><strong>{t("report.noGps")}</strong></p>
            <button className="btn" onClick={loc.request}><Icon name="refresh" />{t("report.retryGps")}</button>
            {usePinMap && (
              <>
                <p>{t("report.pinDrop")}</p>
                <Suspense fallback={<p className="muted">{t("common.loading")}</p>}>
                  <MapView
                    center={shelters?.[0] ?? CITY_CENTER}
                    zoom={13}
                    shelters={shelters ?? []}
                    onPick={setPicked}
                    onError={() => setMapFailed(true)}
                    label={t("map.alt")}
                  />
                </Suspense>
              </>
            )}
            {!usePinMap && shelters && shelters.length > 0 && (
              <fieldset className="pick">
                <legend>{t("report.pickNear")}</legend>
                <p className="muted">{t("report.pickNearHint")}</p>
                {shelters.map((s) => (
                  <label key={s.id} className={`pick__row ${areaId === s.id ? "pick__row--on" : ""}`}>
                    <input type="radio" name="area" value={s.id} checked={areaId === s.id} onChange={() => setAreaId(s.id)} />
                    <span>{lang === "hi" ? s.nameHi : s.name}</span>
                  </label>
                ))}
              </fieldset>
            )}
          </>
        )}
      </div>

      <div className="field">
        <label htmlFor="note">{t("report.noteLabel")}</label>
        <input
          id="note"
          className="input"
          type="text"
          value={note}
          maxLength={NOTE_MAX}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t("report.notePlaceholder")}
          autoComplete="off"
          enterKeyHint="send"
        />
      </div>

      {wait > 0 && <p className="notice notice--error" role="status">{t("report.rateLimit", { n: wait })}</p>}
      {error && <p className="notice notice--error" role="alert">{t("report.error")}</p>}

      <button className="btn btn--primary btn--block btn--big" disabled={!canSend} onClick={send}>
        <Icon name="check" />
        {sending ? t("report.sending") : t("report.send")}
      </button>

      <p className="muted">{t("report.privacy")}</p>
      <p className="muted"><strong>{t("report.realOnly")}</strong></p>
      <Emergency />
    </section>
  );
}
