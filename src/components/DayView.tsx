/*
  DayView
  -------
  Used for both Today and Tomorrow. Reads intentions for a given date,
  renders the ring, the 3 slots, and the input.
*/
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import {
  addIntention,
  deleteIntention,
  getIntentionsForDate,
  MAX_PER_DAY,
  prettyDate,
  toggleIntention,
  todayStr,
  updateIntentionText,
  type Intention,
} from "@/lib/db";
import { CompletionRing } from "./CompletionRing";
import { IntentionInput } from "./IntentionInput";
import { Slot } from "./Slot";

type Props = {
  date: string;
  prefill?: string | null;
  onPrefillConsumed?: () => void;
  label: "today" | "tomorrow";
};

export function DayView({ date, prefill, onPrefillConsumed, label }: Props) {
  const [intentions, setIntentions] = useState<Intention[]>([]);
  const [error, setError] = useState<string | null>(null);
  const isPast = date < todayStr();

  async function refresh() {
    const items = await getIntentionsForDate(date);
    setIntentions(items);
  }

  useEffect(() => {
    refresh();
  }, [date]);

  // Consume share-target prefill once, if the day still has room
  useEffect(() => {
    (async () => {
      if (!prefill) return;
      const current = await getIntentionsForDate(date);
      if (current.length < MAX_PER_DAY) {
        try {
          await addIntention(date, prefill, "share");
          await refresh();
          onPrefillConsumed?.();
        } catch {
          onPrefillConsumed?.();
        }
      } else {
        // Day already full — silently drop the prefill; user can add it tomorrow
        onPrefillConsumed?.();
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill, date]);

  async function handleAdd(text: string) {
    setError(null);
    try {
      await addIntention(date, text);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add intention.");
    }
  }

  async function handleToggle(id: string) {
    await toggleIntention(id);
    await refresh();
  }

  async function handleEdit(id: string, text: string) {
    await updateIntentionText(id, text);
    await refresh();
  }

  async function handleDelete(id: string) {
    await deleteIntention(id);
    await refresh();
  }

  const doneCount = intentions.filter((i) => i.done).length;
  const atMax = intentions.length >= MAX_PER_DAY;
  const won = atMax && doneCount === MAX_PER_DAY;

  const slots = Array.from({ length: MAX_PER_DAY }).map(
    (_, i) => intentions[i] ?? null,
  );

  return (
    <div>
      {/* Header block */}
      <header className="mb-10 md:mb-14">
        <div className="label mb-2">
          {label === "today" ? "Today" : "Tomorrow"}
          <span style={{ color: "var(--rule)" }}> · </span>
          <span style={{ color: "var(--fg-muted)" }}>{prettyDate(date)}</span>
        </div>

        <div className="flex items-start justify-between gap-6 md:gap-10">
          <h1
            className="display text-[2.5rem] md:text-[3.75rem] max-w-[12ch]"
            style={{ color: "var(--fg)" }}
          >
            {won ? (
              <>
                Three.
                <span className="display-italic" style={{ color: "var(--color-ember)" }}>
                  {" "}
                  Done.
                </span>
              </>
            ) : intentions.length === 0 ? (
              <>
                Pick{" "}
                <span className="display-italic">three</span>{" "}
                things.
              </>
            ) : atMax ? (
              <>
                Finish the <span className="display-italic">three</span>.
              </>
            ) : (
              <>
                {intentions.length} down.{" "}
                <span className="display-italic" style={{ color: "var(--fg-muted)" }}>
                  Room for {MAX_PER_DAY - intentions.length}.
                </span>
              </>
            )}
          </h1>

          <div className="shrink-0">
            <CompletionRing
              doneCount={doneCount}
              totalCount={intentions.length}
              won={won}
            />
          </div>
        </div>
      </header>

      <hr className="rule mb-8" />

      {/* Slots */}
      <AnimatePresence mode="popLayout">
        <motion.div className="flex flex-col gap-3">
          {slots.map((intention, i) => (
            <Slot
              key={intention?.id ?? `empty-${i}`}
              index={i}
              intention={intention}
              readOnly={isPast}
              onToggle={handleToggle}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </motion.div>
      </AnimatePresence>

      {/* Input */}
      {!isPast && (
        <div className="mt-10">
          <IntentionInput atMax={atMax} onAdd={handleAdd} />
          {error && (
            <p
              className="mt-2 text-sm"
              style={{ color: "var(--color-ember)", fontFamily: "var(--font-mono)" }}
              role="alert"
            >
              {error}
            </p>
          )}
        </div>
      )}

      {won && (
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="mt-10 display-italic text-center text-lg"
          style={{ color: "var(--fg-soft)" }}
        >
          Close the app. Do something else.
        </motion.p>
      )}
    </div>
  );
}
