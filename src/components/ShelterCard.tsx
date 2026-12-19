import { bedsLabel, formatAgo, useI18n } from "../i18n";
import { ageMinutes, formatDistance, freshness } from "../rules";
import type { Shelter } from "../types";
import { Icon, WindowIcon, type IconName } from "./Icon";

type Props = { shelter: Shelter; distanceM?: number; now: Date; isSample?: boolean };

const freshIcon: Record<ReturnType<typeof freshness>, IconName> = { fresh: "clock", stale: "alert", old: "help" };

export function directionsUrl(s: Pick<Shelter, "lat" | "lon">): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}&travelmode=walking`;
}

export function ShelterCard({ shelter, distanceM, now, isSample = true }: Props) {
  const { t, lang } = useI18n();
  const name = lang === "hi" ? shelter.nameHi : shelter.name;
  const fresh = freshness(shelter.updatedAt, now);
  const hasBeds = shelter.bedsFree > 0;
  // Only glow when we believe the number. Data over 12 h old never glows.
  const lit = hasBeds && fresh !== "old";
  const dist = distanceM === undefined ? null : formatDistance(distanceM);
  const unit = dist ? (dist.unit === "km" ? t("common.km") : t("common.m")) : "";

  return (
    <article className={`shelter ${lit ? "shelter--lit" : ""} shelter--${fresh}`} aria-label={name}>
      <header className="shelter__head">
        <h2 className="shelter__name">{name}</h2>
        <span className="badges">
          {shelter.verified ? (
            <span className="badge badge--verified">
              <Icon name="shield" />
              {t("shelter.verified")}
            </span>
          ) : isSample ? (
            <span className="badge">{t("shelter.sample")}</span>
          ) : (
            <span className="badge">{t("shelter.unverified")}</span>
          )}
        </span>
      </header>

      <div className="shelter__beds">
        <WindowIcon lit={lit} className="shelter__window" />
        <div>
          <p className={`shelter__count ${hasBeds ? "" : "shelter__count--full"}`}>{bedsLabel(t, shelter.bedsFree)}</p>
          <p className="muted shelter__of">{t("shelter.of", { n: shelter.capacity })}</p>
        </div>
        {dist && (
          <p className="shelter__dist" aria-label={t("shelter.away", { d: `${dist.value} ${unit}` })}>
            <Icon name="pin" />
            {dist.value} {unit}
          </p>
        )}
      </div>

      <p className={`shelter__fresh shelter__fresh--${fresh}`}>
        <Icon name={freshIcon[fresh]} />
        <span>
          {t("shelter.updated", { ago: formatAgo(t, ageMinutes(shelter.updatedAt, now)) })}
          <strong> · {t(`shelter.${fresh}`)}</strong>
        </span>
      </p>

      <div className="shelter__actions">
        <a className="btn btn--primary" href={`tel:${shelter.phone}`} aria-label={t("shelter.callLabel", { name })}>
          <Icon name="phone" />
          {t("shelter.call")}
        </a>
        <a
          className="btn"
          href={directionsUrl(shelter)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("shelter.directionsLabel", { name })}
        >
          <Icon name="directions" />
          {t("shelter.directions")}
        </a>
      </div>
    </article>
  );
}
