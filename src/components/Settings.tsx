/*
  Settings
  --------
  Theme toggle, data export (download a JSON of everything), clear all.
  Keep it boring; this is an opinionated app and these are escape hatches.
*/
import { useEffect, useState } from "react";
import { clearAll, getAllIntentions, getMeta, setMeta } from "@/lib/db";
import { InstallPrompt } from "./InstallPrompt";

type Theme = "light" | "dark" | "system";

export function Settings() {
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    getMeta<Theme>("theme", "system").then(setTheme);
  }, []);

  function applyTheme(next: Theme) {
    setTheme(next);
    setMeta("theme", next);
    const root = document.documentElement;
    if (next === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", next);
  }

  async function exportJson() {
    const items = await getAllIntentions();
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), intentions: items }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `three-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleClearAll() {
    const sure = window.confirm(
      "Delete all intentions and history? This cannot be undone.",
    );
    if (!sure) return;
    await clearAll();
    window.location.reload();
  }

  return (
    <div>
      <header className="mb-10 md:mb-14">
        <div className="label mb-2">Settings</div>
        <h1
          className="display text-[2.5rem] md:text-[3.75rem]"
          style={{ color: "var(--fg)" }}
        >
          The <span className="display-italic">levers</span>.
        </h1>
      </header>

      <hr className="rule mb-8" />

      <section className="mb-10">
        <h2 className="label mb-3">Appearance</h2>
        <div className="flex gap-2">
          {(["light", "dark", "system"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => applyTheme(t)}
              className={theme === t ? "btn-ink" : "btn-ghost"}
              style={{
                textTransform: "capitalize",
                border: theme === t ? "none" : "1px solid var(--rule)",
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      <hr className="rule mb-8" />

      <section className="mb-10">
        <h2 className="label mb-3">Install</h2>
        <InstallPrompt variant="settings" />
      </section>

      <hr className="rule mb-8" />

      <section className="mb-10">
        <h2 className="label mb-3">Data</h2>
        <p
          className="mb-4"
          style={{ color: "var(--fg-soft)", fontFamily: "var(--font-display)", fontStyle: "italic" }}
        >
          Everything lives on this device. Nothing is synced.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportJson} className="btn-ghost" style={{ border: "1px solid var(--rule)" }}>
            Export as JSON
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className="btn-ghost"
            style={{ color: "var(--color-ember)", border: "1px solid var(--color-ember)" }}
          >
            Clear all data
          </button>
        </div>
      </section>

      <hr className="rule mb-8" />

      <section>
        <h2 className="label mb-3">About</h2>
        <p
          style={{ color: "var(--fg-soft)", fontFamily: "var(--font-display)", fontStyle: "italic", fontSize: "1.125rem", maxWidth: "40ch" }}
        >
          Three things a day. No tags, no priorities, no projects. If it doesn't fit in three, it isn't today's work.
        </p>
      </section>
    </div>
  );
}
