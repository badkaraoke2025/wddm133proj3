/*
  Slot
  ----
  One intention row, or an empty slot.
  Click the circle to toggle done. Click the text to edit.
  Long-press or hover reveals delete.
*/
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import type { Intention } from "@/lib/db";

type Props = {
  index: number;
  intention: Intention | null;
  readOnly?: boolean;
  onToggle?: (id: string) => void;
  onEdit?: (id: string, text: string) => void;
  onDelete?: (id: string) => void;
};

export function Slot({ index, intention, readOnly, onToggle, onEdit, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(intention?.text ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  useEffect(() => {
    setDraft(intention?.text ?? "");
  }, [intention?.text]);

  function commitEdit() {
    if (!intention || !onEdit) return;
    const next = draft.trim();
    if (next && next !== intention.text) onEdit(intention.id, next);
    setEditing(false);
  }

  const label = ["First", "Second", "Third"][index];
  const numeral = ["I", "II", "III"][index];

  return (
    <motion.div
      className="slot p-4 md:p-5"
      data-done={intention?.done ? "true" : "false"}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
    >
      <div className="flex items-start gap-4">
        {/* Roman numeral — always visible */}
        <div
          className="display text-2xl leading-none pt-0.5 select-none"
          style={{ color: "var(--fg-muted)", minWidth: "2ch" }}
          aria-hidden="true"
        >
          {numeral}
        </div>

        {/* Toggle circle */}
        <button
          type="button"
          onClick={() => intention && onToggle?.(intention.id)}
          disabled={!intention || readOnly}
          aria-label={
            intention
              ? intention.done
                ? `Mark "${intention.text}" as not done`
                : `Mark "${intention.text}" as done`
              : `Empty slot — ${label.toLowerCase()} intention`
          }
          className="mt-0.5 shrink-0"
          style={{ width: 22, height: 22 }}
        >
          <svg viewBox="0 0 24 24" width="22" height="22">
            <circle
              cx="12"
              cy="12"
              r="10"
              fill="none"
              stroke={intention ? "var(--fg)" : "var(--rule)"}
              strokeWidth="1.5"
              strokeDasharray={intention ? undefined : "3 3"}
            />
            {intention?.done && (
              <motion.polyline
                className="check-mark"
                points="7,12.5 10.5,16 17,8.5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
              />
            )}
          </svg>
        </button>

        {/* Text */}
        <div className="flex-1 min-w-0">
          {!intention ? (
            <div
              className="label"
              style={{ color: "var(--fg-muted)" }}
            >
              {label} intention
            </div>
          ) : editing ? (
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitEdit();
                if (e.key === "Escape") {
                  setDraft(intention.text);
                  setEditing(false);
                }
              }}
              className="ink-input"
              style={{ padding: 0, borderBottom: "none" }}
            />
          ) : (
            <button
              type="button"
              onClick={() => !readOnly && setEditing(true)}
              className="text-left w-full"
              style={{
                color: intention.done ? "var(--fg-muted)" : "var(--fg)",
                textDecoration: intention.done ? "line-through" : "none",
                textDecorationColor: "var(--fg-muted)",
                textDecorationThickness: "1px",
                fontSize: "1.0625rem",
                lineHeight: 1.4,
              }}
            >
              {intention.text}
            </button>
          )}
        </div>

        {/* Delete */}
        {intention && !readOnly && (
          <button
            type="button"
            onClick={() => onDelete?.(intention.id)}
            aria-label={`Remove "${intention.text}"`}
            className="opacity-0 group-hover:opacity-100 hover:!opacity-100 transition-opacity"
            style={{
              color: "var(--fg-muted)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              letterSpacing: "0.15em",
              padding: "0.25rem 0.5rem",
            }}
          >
            ×
          </button>
        )}
      </div>
    </motion.div>
  );
}
