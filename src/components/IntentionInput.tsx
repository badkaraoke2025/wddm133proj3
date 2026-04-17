/*
  IntentionInput
  --------------
  The one input field. Disabled when the day has its three.
  This is the opinion — you can't add a fourth.
*/
import { useState, type FormEvent, type KeyboardEvent } from "react";

type Props = {
  atMax: boolean;
  onAdd: (text: string) => Promise<void> | void;
  placeholder?: string;
};

export function IntentionInput({ atMax, onAdd, placeholder }: Props) {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || atMax || submitting) return;
    setSubmitting(true);
    try {
      await onAdd(trimmed);
      setText("");
    } finally {
      setSubmitting(false);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      submit();
    }
  }

  if (atMax) {
    return (
      <div
        className="py-4 text-center"
        style={{
          color: "var(--fg-muted)",
          fontFamily: "var(--font-display)",
          fontStyle: "italic",
          fontSize: "1.0625rem",
        }}
      >
        Three is enough.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex items-baseline gap-3">
      <span className="label shrink-0" aria-hidden="true">
        Add
      </span>
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder ?? "What's one thing that matters?"}
        maxLength={140}
        className="ink-input"
        aria-label="New intention"
        disabled={submitting}
      />
      {text.trim() && (
        <button
          type="submit"
          className="btn-ghost shrink-0"
          aria-label="Add this intention"
          disabled={submitting}
        >
          Add →
        </button>
      )}
    </form>
  );
}
