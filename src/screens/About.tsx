import { Emergency } from "../components/Emergency";
import { Icon } from "../components/Icon";
import { useI18n, type Key } from "../i18n";
import { go } from "../router";

const tips: Key[] = ["about.tip1", "about.tip2", "about.tip3", "about.tip4", "about.tip5", "about.tip6"];

export function About() {
  const { t } = useI18n();
  return (
    <section className="stack" aria-labelledby="ab-h">
      <h1 id="ab-h">{t("about.title")}</h1>
      <p>{t("about.what")}</p>

      <div className="card stack">
        <h2>{t("about.tipsTitle")}</h2>
        <ul className="tips">
          {tips.map((k) => (
            <li key={k}>
              <Icon name="shield" />
              <span>{t(k)}</span>
            </li>
          ))}
        </ul>
        <Emergency />
      </div>

      <div className="card stack">
        <h2>{t("about.limitsTitle")}</h2>
        <p>{t("about.limits")}</p>
      </div>
      <div className="card stack">
        <h2>{t("about.privacyTitle")}</h2>
        <p>{t("about.privacy")}</p>
      </div>

      <a className="btn btn--ghost" href="#/caretaker" onClick={(e) => { e.preventDefault(); go("caretaker"); }}>
        {t("about.caretaker")}
      </a>
    </section>
  );
}
