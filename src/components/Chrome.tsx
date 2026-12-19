import { isDemo } from "../api";
import { useI18n } from "../i18n";
import { go, type Route } from "../router";
import { Icon, type IconName } from "./Icon";

export function Header({ theme, onTheme }: { theme: "dark" | "light"; onTheme: () => void }) {
  const { t, lang, setLang } = useI18n();
  return (
    <header className="topbar">
      <a href="#/" className="brand" style={{ textDecoration: "none" }}>
        <span className="brand__name">{t("app.name")}</span>
        <span className="brand__tag">{t("app.tagline")}</span>
      </a>
      <div className="topbar__tools">
        <button className="btn tool" onClick={onTheme} aria-label={t("theme.switchLabel")}>
          <Icon name={theme === "dark" ? "sun" : "moon"} />
          <span className="sr-only">{theme === "dark" ? t("theme.light") : t("theme.dark")}</span>
        </button>
        <button
          className="btn tool"
          onClick={() => setLang(lang === "en" ? "hi" : "en")}
          aria-label={t("lang.switchLabel")}
          lang={lang === "en" ? "hi" : "en"}
        >
          {t("lang.switch")}
        </button>
      </div>
    </header>
  );
}

export function Banners({ offline }: { offline: boolean }) {
  const { t } = useI18n();
  return (
    <>
      {isDemo && (
        <div className="banner" role="note">
          <Icon name="info" />
          <p>{t("demo.banner")}</p>
        </div>
      )}
      {offline && (
        <div className="banner banner--offline" role="status">
          <Icon name="alert" />
          <p>{t("offline.banner")}</p>
        </div>
      )}
    </>
  );
}

const items: { route: Route; icon: IconName; label: "nav.home" | "nav.map" | "nav.volunteer" | "nav.about" }[] = [
  { route: "home", icon: "home", label: "nav.home" },
  { route: "map", icon: "map", label: "nav.map" },
  { route: "volunteer", icon: "hand", label: "nav.volunteer" },
  { route: "about", icon: "info", label: "nav.about" },
];

export function BottomNav({ current }: { current: Route }) {
  const { t } = useI18n();
  return (
    <nav className="nav" aria-label={t("nav.label")}>
      <ul className="nav__list">
        {items.map((i) => (
          <li key={i.route}>
            <a
              className="nav__item"
              href={i.route === "home" ? "#/" : `#/${i.route}`}
              aria-current={current === i.route ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                go(i.route);
              }}
            >
              <Icon name={i.icon} />
              {t(i.label)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
