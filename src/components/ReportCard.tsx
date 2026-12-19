import { formatAgo, useI18n } from "../i18n";
import { ageMinutes, formatDistance } from "../rules";
import type { Report } from "../types";
import { Icon } from "./Icon";

type Props = {
  report: Report;
  distanceM?: number;
  now: Date;
  mine: boolean;
  busy: boolean;
  onGoing: () => void;
  onResolve: (outcome: "helped" | "not_found") => void;
};

export function ReportCard({ report, distanceM, now, mine, busy, onGoing, onResolve }: Props) {
  const { t } = useI18n();
  const dist = distanceM === undefined ? null : formatDistance(distanceM);
  const minLeft = report.claimedUntil
    ? Math.max(0, Math.ceil((new Date(report.claimedUntil).getTime() - now.getTime()) / 60000))
    : 0;

  return (
    <li className={`report ${mine ? "report--mine" : ""}`}>
      <div className="report__top">
        <Icon name="pin" />
        <strong>{dist ? `${dist.value} ${dist.unit === "km" ? t("common.km") : t("common.m")}` : "—"}</strong>
        <span className="muted report__ago">{t("vol.reported", { ago: formatAgo(t, ageMinutes(report.createdAt, now)) })}</span>
      </div>
      {/* Notes are plain text. React escapes them; never use innerHTML for user text. */}
      <p className="report__note">{report.note ?? <span className="muted">{t("vol.noNote")}</span>}</p>

      {mine && (
        <p className="report__mine">
          <Icon name="check" />
          <strong>{t("vol.mine")}</strong> · {t("vol.minLeft", { n: minLeft })}
        </p>
      )}

      <a
        className="report__map"
        href={`https://www.google.com/maps/dir/?api=1&destination=${report.lat},${report.lon}&travelmode=walking`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Icon name="directions" />
        {t("vol.openMap")}
      </a>

      {mine ? (
        <div className="report__actions">
          <button className="btn btn--primary" disabled={busy} onClick={() => onResolve("helped")}>
            <Icon name="check" />
            {t("vol.done")}
          </button>
          <button className="btn" disabled={busy} onClick={() => onResolve("not_found")}>
            <Icon name="x" />
            {t("vol.notFound")}
          </button>
        </div>
      ) : (
        <button className="btn btn--primary btn--block" disabled={busy} onClick={onGoing}>
          <Icon name="hand" />
          {t("vol.going")}
        </button>
      )}
    </li>
  );
}
