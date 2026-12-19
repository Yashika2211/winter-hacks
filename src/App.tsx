import { useCallback, useEffect, useMemo, useState } from "react";
import { Banners, BottomNav, Header } from "./components/Chrome";
import { LangContext, translate, type Key, type Lang } from "./i18n";
import { LocationProvider, useLocation } from "./location";
import { useRoute } from "./router";
import { About } from "./screens/About";
import { MapScreen } from "./screens/MapScreen";
import { Caretaker } from "./screens/Caretaker";
import { Home, ReportBar } from "./screens/Home";
import { Report } from "./screens/Report";
import { Volunteer } from "./screens/Volunteer";
import { local } from "./storage";
import { useNow } from "./useNow";
import { useShelters } from "./useShelters";

type Theme = "dark" | "light";

function loadLang(): Lang {
  const saved = local.get("rb.lang");
  if (saved === "hi" || saved === "en") return saved;
  return navigator.language?.toLowerCase().startsWith("hi") ? "hi" : "en";
}

function Shell({ theme, onTheme }: { theme: Theme; onTheme: () => void }) {
  const route = useRoute();
  const now = useNow();
  const { pos } = useLocation();
  const shelters = useShelters(pos);

  return (
    <div className="app">
      <Header theme={theme} onTheme={onTheme} />
      <main className={`main ${route === "home" ? "main--has-report" : ""}`} id="main">
        <Banners offline={shelters.offline} />
        {route === "home" && <Home data={shelters} now={now} />}
        {route === "report" && <Report shelters={shelters.shelters} />}
        {route === "map" && <MapScreen shelters={shelters.shelters} now={now} />}
        {route === "volunteer" && <Volunteer />}
        {route === "about" && <About />}
        {route === "caretaker" && <Caretaker shelters={shelters.shelters} onUpdated={shelters.reload} />}
      </main>
      {route === "home" && <ReportBar />}
      <BottomNav current={route} />
    </div>
  );
}

export function App() {
  const [lang, setLangState] = useState<Lang>(loadLang);
  const [theme, setTheme] = useState<Theme>(() => (local.get("rb.theme") === "light" ? "light" : "dark"));

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    local.set("rb.lang", l);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
  }, [lang, theme]);

  const i18n = useMemo(
    () => ({ lang, setLang, t: (k: Key, v?: Record<string, string | number>) => translate(lang, k, v) }),
    [lang, setLang],
  );

  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    local.set("rb.theme", next);
  };

  return (
    <LangContext.Provider value={i18n}>
      <LocationProvider>
        <Shell theme={theme} onTheme={toggleTheme} />
      </LocationProvider>
    </LangContext.Provider>
  );
}
