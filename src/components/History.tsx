/*
  History
  -------
  GitHub-style heat map of the last N weeks. Tap a cell to see that day.
  Cells are either: empty, partial (in past = missed), won, missed.
*/
import { useEffect, useMemo, useState } from "react";
import {
  getCurrentStreak,
  getHistory,
  getIntentionsForDate,
  prettyDate,
  type DayStatus,
  type Intention,
} from "@/lib/db";

const WEEKS = 12;
const DAYS = WEEKS * 7;

type Cell = {
  date: string;
  status: DayStatus;
  count: number;
  doneCount: number;
};

export function History() {
  const [cells, setCells] = useState<Cell[]>([]);
  const [selected, setSelected] = useState<Cell | null>(null);
  const [selectedItems, setSelectedItems] = useState<Intention[]>([]);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    (async () => {
      const hist = await getHistory(DAYS);
      setCells(hist);
      setStreak(await getCurrentStreak());
    })();
  }, []);

  useEffect(() => {
    if (!selected) {
      setSelectedItems([]);
      return;
    }
    getIntentionsForDate(selected.date).then(setSelectedItems);
  }, [selected]);

  const stats = useMemo(() => {
    const wonCount = cells.filter((c) => c.status === "won").length;
    const plannedDays = cells.filter((c) => c.count > 0).length;
    const hitRate = plannedDays > 0 ? Math.round((wonCount / plannedDays) * 100) : 0;
    return { wonCount, plannedDays, hitRate };
  }, [cells]);

  // Arrange into columns (weeks), each column = 7 days, top = oldest of that week
  const columns: Cell[][] = [];
  for (let w = 0; w < WEEKS; w++) {
    columns.push(cells.slice(w * 7, w * 7 + 7));
  }

  return (
    <div>
      <header className="mb-10 md:mb-14">
        <div className="label mb-2">History</div>
        <h1
          className="display text-[2.5rem] md:text-[3.75rem]"
          style={{ color: "var(--fg)" }}
        >
          The last <span className="display-italic">{WEEKS}</span> weeks.
        </h1>
      </header>

      <hr className="rule mb-8" />

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        <Stat label="Streak" value={streak} suffix={streak === 1 ? "day" : "days"} />
        <Stat label="Won" value={stats.wonCount} suffix="days" />
        <Stat label="Hit rate" value={stats.hitRate} suffix="%" />
      </div>

      {/* Heat grid */}
      <div className="mb-8 overflow-x-auto -mx-1 px-1 pb-2">
        <div className="flex gap-1.5" style={{ minWidth: "fit-content" }}>
          {columns.map((col, ci) => (
            <div key={ci} className="flex flex-col gap-1.5" style={{ width: 28 }}>
              {col.map((cell) => (
                <button
                  key={cell.date}
                  type="button"
                  className="heat-cell"
                  data-status={cell.status}
                  aria-label={`${prettyDate(cell.date)}: ${describeStatus(cell.status, cell.doneCount, cell.count)}`}
                  onClick={() => setSelected(cell)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 mb-10 label">
        <LegendSwatch status="empty" label="No plan" />
        <LegendSwatch status="partial" label="In progress" />
        <LegendSwatch status="won" label="Three. Done." />
        <LegendSwatch status="missed" label="Missed" />
      </div>

      {/* Selected day detail */}
      {selected && (
        <div
          className="mt-8 p-5 md:p-6"
          style={{
            border: "1px solid var(--rule)",
            background: "var(--bg-deep)",
            borderRadius: 2,
          }}
        >
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="label mb-1">{prettyDate(selected.date)}</div>
              <div
                className="display text-xl"
                style={{ color: "var(--fg)" }}
              >
                {describeStatus(selected.status, selected.doneCount, selected.count)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close day detail"
              className="btn-ghost"
            >
              Close
            </button>
          </div>
          {selectedItems.length === 0 ? (
            <p style={{ color: "var(--fg-muted)" }}>Nothing was planned.</p>
          ) : (
            <ul className="space-y-2">
              {selectedItems.map((it, idx) => (
                <li
                  key={it.id}
                  className="flex gap-3 items-baseline"
                  style={{
                    color: it.done ? "var(--fg-muted)" : "var(--fg)",
                    textDecoration: it.done ? "line-through" : "none",
                    textDecorationColor: "var(--fg-muted)",
                  }}
                >
                  <span
                    className="label shrink-0"
                    aria-hidden="true"
                    style={{ minWidth: "1.5ch" }}
                  >
                    {["I", "II", "III"][idx]}
                  </span>
                  <span>{it.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, suffix }: { label: string; value: number; suffix: string }) {
  return (
    <div>
      <div className="label mb-1">{label}</div>
      <div className="flex items-baseline gap-1.5">
        <span className="display text-3xl md:text-4xl" style={{ color: "var(--fg)" }}>
          {value}
        </span>
        <span
          className="text-sm"
          style={{ color: "var(--fg-muted)", fontFamily: "var(--font-mono)" }}
        >
          {suffix}
        </span>
      </div>
    </div>
  );
}

function LegendSwatch({ status, label }: { status: DayStatus; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="heat-cell inline-block"
        data-status={status}
        style={{ width: 12, height: 12, pointerEvents: "none" }}
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}

function describeStatus(status: DayStatus, done: number, total: number): string {
  switch (status) {
    case "empty":
      return "No plan";
    case "partial":
      return `${total} planned, ${done} done`;
    case "full-unfinished":
      return `3 planned, ${done} done`;
    case "won":
      return "Three. Done.";
    case "missed":
      return total === 0 ? "No plan" : `${done} of ${total} done`;
  }
}
