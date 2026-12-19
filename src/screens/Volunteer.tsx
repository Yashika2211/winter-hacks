import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api, ApiError, DEMO_VOLUNTEER_CODE, getVolunteerCode, isDemo, setVolunteerCode } from "../api";
import { Emergency } from "../components/Emergency";
import { Icon } from "../components/Icon";
import { ReportCard } from "../components/ReportCard";
import { useI18n } from "../i18n";
import { useLocation } from "../location";
import { claimable, distanceM, sortByDistance, visibleToVolunteers } from "../rules";
import { session } from "../storage";
import type { Outcome, Report } from "../types";

const NAME_KEY = "rb.vol.name";
const CODE_KEY = "rb.vol.code";
const MINE_KEY = "rb.vol.mine";

function readMine(): string[] {
  try {
    const v: unknown = JSON.parse(session.get(MINE_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function SignIn({ onDone }: { onDone: (name: string) => void }) {
  const { t } = useI18n();
  const loc = useLocation();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setWrong(false);
    setFailed(false);
    setVolunteerCode(code.trim());
    try {
      await api.getReports(loc.pos ?? { lat: 0, lon: 0 }, 1); // cheap check that the code works
      session.set(NAME_KEY, name.trim());
      session.set(CODE_KEY, code.trim());
      onDone(name.trim());
    } catch (err) {
      setVolunteerCode("");
      if (err instanceof ApiError && err.code === "unauthorized") setWrong(true);
      else setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit} aria-labelledby="vs-h">
      <h1 id="vs-h">{t("vol.signIn")}</h1>
      <div className="field">
        <label htmlFor="vname">{t("vol.name")}</label>
        <input id="vname" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" required maxLength={40} />
      </div>
      <div className="field">
        <label htmlFor="vcode">{t("vol.code")}</label>
        <input id="vcode" className="input" type="password" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" required />
        {isDemo && <p className="muted">{t("vol.demoHint", { code: DEMO_VOLUNTEER_CODE })}</p>}
      </div>
      {wrong && <p className="notice notice--error" role="alert">{t("vol.wrong")}</p>}
      {failed && <p className="notice notice--error" role="alert">{t("common.error")}</p>}
      <button className="btn btn--primary btn--block btn--big" disabled={busy}>{t("vol.enter")}</button>
      <Emergency />
    </form>
  );
}

function Dashboard({ name, onSignOut }: { name: string; onSignOut: () => void }) {
  const { t } = useI18n();
  const loc = useLocation();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [mine, setMine] = useState<string[]>(readMine);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(async () => {
    if (!loc.pos) return;
    try {
      setReports(await api.getReports(loc.pos, 25));
      setNow(new Date());
    } catch (err) {
      if (err instanceof ApiError && err.code === "unauthorized") onSignOut();
    }
  }, [loc.pos, onSignOut]);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 20000);
    return () => window.clearInterval(id);
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const saveMine = (ids: string[]) => {
    setMine(ids);
    session.set(MINE_KEY, JSON.stringify(ids));
  };

  /** My claim only counts while it has not run out. After that the report is open to everyone again. */
  const isMine = useCallback(
    (r: Report) => mine.includes(r.id) && r.status === "claimed" && !claimable(r, now),
    [mine, now],
  );

  const shown = useMemo(() => {
    if (!reports || !loc.pos) return [];
    return sortByDistance(reports.filter((r) => isMine(r) || visibleToVolunteers(r, now)), loc.pos);
  }, [reports, loc.pos, isMine, now]);

  async function claim(id: string) {
    setBusyId(id);
    setMsg(null);
    try {
      await api.claimReport(id);
      saveMine([...mine, id]);
    } catch (err) {
      setMsg({ kind: "error", text: err instanceof ApiError && err.code === "conflict" ? t("vol.taken") : t("common.error") });
    } finally {
      setBusyId(null);
      void load();
    }
  }

  async function resolve(id: string, outcome: Outcome) {
    setBusyId(id);
    setMsg(null);
    try {
      await api.resolveReport(id, outcome);
      saveMine(mine.filter((m) => m !== id));
      setMsg({ kind: "ok", text: outcome === "helped" ? t("vol.thanks") : t("vol.thanksNotFound") });
    } catch {
      setMsg({ kind: "error", text: t("common.error") });
    } finally {
      setBusyId(null);
      void load();
    }
  }

  return (
    <section className="stack" aria-labelledby="vd-h">
      <div className="row row--between">
        <h1 id="vd-h">{t("vol.hello", { name })}</h1>
        <button className="btn btn--ghost" onClick={onSignOut}>
          <Icon name="logout" />
          {t("vol.signOut")}
        </button>
      </div>

      <p className="notice"><Icon name="shield" /> {t("vol.safety")}</p>
      <Emergency />

      <div className="row row--between">
        <h2>{t("vol.open")}</h2>
        <button className="btn" onClick={() => void load()} aria-label={t("vol.refresh")}>
          <Icon name="refresh" />
        </button>
      </div>

      {msg && <p className={`notice ${msg.kind === "ok" ? "notice--ok" : "notice--error"}`} role="status">{msg.text}</p>}
      {!loc.pos && <p className="notice">{t("vol.locate")}</p>}
      {reports && loc.pos && shown.length === 0 && <p className="notice">{t("vol.empty")}</p>}

      <ul className="reports" aria-live="polite">
        {shown.map((r) => (
          <ReportCard
            key={r.id}
            report={r}
            now={now}
            distanceM={loc.pos ? distanceM(loc.pos, r) : undefined}
            mine={isMine(r)}
            busy={busyId === r.id}
            onGoing={() => void claim(r.id)}
            onResolve={(o) => void resolve(r.id, o)}
          />
        ))}
      </ul>
    </section>
  );
}

export function Volunteer() {
  const [name, setName] = useState<string | null>(() => {
    const code = session.get(CODE_KEY);
    const n = session.get(NAME_KEY);
    if (code && n) {
      setVolunteerCode(code);
      return n;
    }
    return null;
  });

  const signOut = useCallback(() => {
    setVolunteerCode("");
    session.remove(CODE_KEY);
    session.remove(NAME_KEY);
    session.remove(MINE_KEY);
    setName(null);
  }, []);

  if (!name || !getVolunteerCode()) return <SignIn onDone={setName} />;
  return <Dashboard name={name} onSignOut={signOut} />;
}
