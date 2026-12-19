import { useEffect, useState } from "react";
import { api, ApiError, DEMO_CARETAKER_PIN, isDemo } from "../api";
import { Icon } from "../components/Icon";
import { bedsLabel, useI18n } from "../i18n";
import { clampBeds } from "../rules";
import { session } from "../storage";
import type { Shelter } from "../types";

const PIN_KEY = "rb.care.pin";

export function Caretaker({ shelters, onUpdated }: { shelters: Shelter[] | null; onUpdated: () => void }) {
  const { t, lang } = useI18n();
  const [id, setId] = useState<string>("");
  const [pin, setPin] = useState(() => session.get(PIN_KEY) ?? "");
  const [beds, setBeds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const shelter = shelters?.find((s) => s.id === id) ?? null;

  // When the caretaker picks a shelter, start from its current number.
  useEffect(() => {
    if (shelter) setBeds(shelter.bedsFree);
    setMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function update() {
    if (!shelter) return;
    if (!pin.trim()) {
      setMsg({ kind: "error", text: t("care.needPin") });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const s = await api.setBeds(shelter.id, clampBeds(beds, shelter.capacity), pin.trim());
      session.set(PIN_KEY, pin.trim());
      setBeds(s.bedsFree);
      setMsg({ kind: "ok", text: t("care.ok") });
      onUpdated();
    } catch (err) {
      setMsg({ kind: "error", text: err instanceof ApiError && err.code === "unauthorized" ? t("care.wrongPin") : t("common.error") });
    } finally {
      setBusy(false);
    }
  }

  const max = shelter?.capacity ?? 0;

  return (
    <section className="stack" aria-labelledby="ct-h">
      <h1 id="ct-h">{t("care.title")}</h1>

      <div className="field">
        <label htmlFor="shelter">{t("care.shelter")}</label>
        <select id="shelter" className="input" value={id} onChange={(e) => setId(e.target.value)}>
          <option value="" disabled></option>
          {(shelters ?? []).map((s) => (
            <option key={s.id} value={s.id}>{lang === "hi" ? s.nameHi : s.name}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="pin">{t("care.pin")}</label>
        <input
          id="pin" className="input" type="password" inputMode="numeric" autoComplete="off"
          value={pin} onChange={(e) => setPin(e.target.value)} maxLength={12}
        />
        {isDemo && <p className="muted">{t("care.demoHint", { pin: DEMO_CARETAKER_PIN })}</p>}
      </div>

      {shelter && (
        <div className="card stack">
          <p className="label"><strong>{t("care.beds")}</strong></p>
          <div className="stepper">
            <button className="btn stepper__btn" onClick={() => setBeds((b) => clampBeds(b - 1, max))} disabled={beds <= 0} aria-label={t("care.less")}>
              <Icon name="minus" />
            </button>
            <output className="stepper__value" aria-live="polite">{beds}</output>
            <button className="btn stepper__btn" onClick={() => setBeds((b) => clampBeds(b + 1, max))} disabled={beds >= max} aria-label={t("care.more")}>
              <Icon name="plus" />
            </button>
          </div>
          <p className="muted stepper__sub">{bedsLabel(t, beds)} · {t("shelter.of", { n: max })}</p>
          <button className="btn btn--block" onClick={() => setBeds(0)} disabled={beds === 0}>{t("care.setFull")}</button>
        </div>
      )}

      {msg && <p className={`notice ${msg.kind === "ok" ? "notice--ok" : "notice--error"}`} role="status">{msg.text}</p>}

      <button className="btn btn--primary btn--block btn--big" disabled={!shelter || busy} onClick={() => void update()}>
        {busy ? t("care.updating") : t("care.update")}
      </button>
    </section>
  );
}
