/*
  App
  ---
  Top-level shell. Handles:
    - view routing via ?view= query param (today | tomorrow | history | settings)
    - share_target intercept at /share → redirects to today with prefill
    - theme bootstrap from IndexedDB meta store
    - offline indicator placement
    - install banner on Today when installable

  No router library — wouter and friends are overkill for 4 views.
*/
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DayView } from "@/components/DayView";
import { History } from "@/components/History";
import { Settings } from "@/components/Settings";
import { InstallPrompt } from "@/components/InstallPrompt";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { getMeta, todayStr, tomorrowStr } from "@/lib/db";

type View = "today" | "tomorrow" | "history" | "settings";

function getInitialView(): { view: View; prefill: string | null } {
  if (typeof window === "undefined") return { view: "today", prefill: null };
  const url = new URL(window.location.href);

  // Share target lands at /share with ?title/text/url
  if (url.pathname === "/share") {
    const parts = [url.searchParams.get("title"), url.searchParams.get("text"), url.searchParams.get("url")]
      .filter(Boolean)
      .map((s) => String(s).trim())
      .filter(Boolean);
    const prefill = parts.length ? parts.join(" — ").slice(0, 140) : null;
    // Clean up the URL so a refresh doesn't re-prefill
    window.history.replaceState({}, "", "/?view=today");
    return { view: "today", prefill };
  }

  const raw = url.searchParams.get("view");
  const view: View =
    raw === "tomorrow" || raw === "history" || raw === "settings" ? raw : "today";
  return { view, prefill: null };
}

export default function App() {
  const initial = typeof window !== "undefined" ? getInitialView() : { view: "today" as View, prefill: null };
  const [view, setView] = useState<View>(initial.view);
  const [prefill, setPrefill] = useState<string | null>(initial.prefill);

  // Theme bootstrap — apply saved preference before paint if possible
  useEffect(() => {
    (async () => {
      const theme = await getMeta<"light" | "dark" | "system">("theme", "system");
      if (theme === "system") {
        document.documentElement.removeAttribute("data-theme");
      } else {
        document.documentElement.setAttribute("data-theme", theme);
      }
    })();
  }, []);

  // Keep URL in sync with view (shallow — no history spam)
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("view") !== view) {
      url.searchParams.set("view", view);
      window.history.replaceState({}, "", url.toString());
    }
  }, [view]);

  // Browser back/forward support for nav
  useEffect(() => {
    const onPop = () => {
      const next = getInitialView();
      setView(next.view);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  return (
    <div className="app-shell">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-8 md:mb-12">
        <button
          type="button"
          onClick={() => setView("today")}
          className="display text-lg tracking-tight"
          style={{ color: "var(--fg)" }}
          aria-label="Three — home"
        >
          <span>Three</span>
          <span className="display-italic" style={{ color: "var(--color-ember)" }}>
            .
          </span>
        </button>
        <OfflineIndicator />
      </div>

      {/* Primary nav */}
      <nav className="flex gap-6 md:gap-8 mb-10" aria-label="Primary">
        {(
          [
            ["today", "Today"],
            ["tomorrow", "Tomorrow"],
            ["history", "History"],
            ["settings", "Settings"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setView(key)}
            className="nav-tab"
            data-active={view === key ? "true" : "false"}
          >
            {label}
          </button>
        ))}
      </nav>

      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          {view === "today" && (
            <>
              <DayView
                date={todayStr()}
                label="today"
                prefill={prefill}
                onPrefillConsumed={() => setPrefill(null)}
              />
              <div className="mt-12">
                <InstallPrompt variant="banner" />
              </div>
            </>
          )}

          {view === "tomorrow" && <DayView date={tomorrowStr()} label="tomorrow" />}

          {view === "history" && <History />}

          {view === "settings" && <Settings />}
        </motion.div>
      </AnimatePresence>

      {/* Footer — intentionally quiet */}
      <footer
        className="mt-24 pt-6 label text-center"
        style={{ borderTop: "1px solid var(--rule)" }}
      >
        Three. Nothing else.
      </footer>
    </div>
  );
}
