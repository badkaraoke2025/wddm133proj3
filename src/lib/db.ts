/*
  Three — Data layer
  ------------------
  Stores:
    intentions: { id, date, text, done, createdAt, completedAt }
      - date is ISO local date string "YYYY-MM-DD"
      - indexed by date
    meta: { key, value } — simple KV for settings (theme, streak cache, etc.)
  Invariants enforced at this layer:
    - Max 3 intentions per date
    - A date is "won" when all 3 intentions on that date are done
*/

import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export const MAX_PER_DAY = 3;

export type Intention = {
  id: string;
  date: string;            // "YYYY-MM-DD" local
  text: string;
  done: boolean;
  createdAt: number;       // epoch ms
  completedAt: number | null;
  source?: "manual" | "share";
};

export type DayStatus = "empty" | "partial" | "full-unfinished" | "won" | "missed";

interface ThreeDB extends DBSchema {
  intentions: {
    key: string;
    value: Intention;
    indexes: { "by-date": string };
  };
  meta: {
    key: string;
    value: { key: string; value: unknown };
  };
}

const DB_NAME = "three-db";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<ThreeDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<ThreeDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("intentions")) {
          const store = db.createObjectStore("intentions", { keyPath: "id" });
          store.createIndex("by-date", "date");
        }
        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta", { keyPath: "key" });
        }
      },
    });
  }
  return dbPromise;
}

// ---------- date helpers ----------

export function toLocalDate(d: Date = new Date()): string {
  // Avoid UTC drift — we want the user's local calendar day
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayStr(): string {
  return toLocalDate(new Date());
}

export function tomorrowStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toLocalDate(d);
}

export function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toLocalDate(dt);
}

export function prettyDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

// ---------- intentions ----------

export async function getIntentionsForDate(date: string): Promise<Intention[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex("intentions", "by-date", date);
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

export async function addIntention(
  date: string,
  text: string,
  source: "manual" | "share" = "manual",
): Promise<Intention> {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("Empty intention");

  const existing = await getIntentionsForDate(date);
  if (existing.length >= MAX_PER_DAY) {
    throw new Error(`You already have ${MAX_PER_DAY} intentions for this day.`);
  }

  const intention: Intention = {
    id: crypto.randomUUID(),
    date,
    text: trimmed,
    done: false,
    createdAt: Date.now(),
    completedAt: null,
    source,
  };
  const db = await getDB();
  await db.put("intentions", intention);
  return intention;
}

export async function toggleIntention(id: string): Promise<Intention | null> {
  const db = await getDB();
  const existing = await db.get("intentions", id);
  if (!existing) return null;
  const updated: Intention = {
    ...existing,
    done: !existing.done,
    completedAt: !existing.done ? Date.now() : null,
  };
  await db.put("intentions", updated);
  return updated;
}

export async function updateIntentionText(id: string, text: string): Promise<Intention | null> {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const db = await getDB();
  const existing = await db.get("intentions", id);
  if (!existing) return null;
  const updated: Intention = { ...existing, text: trimmed };
  await db.put("intentions", updated);
  return updated;
}

export async function deleteIntention(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("intentions", id);
}

export async function getDayStatus(date: string): Promise<DayStatus> {
  const items = await getIntentionsForDate(date);
  if (items.length === 0) return "empty";
  if (items.length < MAX_PER_DAY) {
    // Partial plan — only "missed" if the day is over
    return date < todayStr() ? "missed" : "partial";
  }
  const allDone = items.every((i) => i.done);
  if (allDone) return "won";
  return date < todayStr() ? "missed" : "full-unfinished";
}

export async function getHistory(days: number): Promise<{ date: string; status: DayStatus; count: number; doneCount: number }[]> {
  const out: { date: string; status: DayStatus; count: number; doneCount: number }[] = [];
  const today = todayStr();
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const items = await getIntentionsForDate(date);
    const status = await getDayStatus(date);
    out.push({
      date,
      status,
      count: items.length,
      doneCount: items.filter((x) => x.done).length,
    });
  }
  return out;
}

export async function getAllIntentions(): Promise<Intention[]> {
  const db = await getDB();
  return db.getAll("intentions");
}

export async function clearAll(): Promise<void> {
  const db = await getDB();
  await db.clear("intentions");
  await db.clear("meta");
}

// ---------- meta (simple KV) ----------

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const db = await getDB();
  const row = await db.get("meta", key);
  return (row?.value as T) ?? fallback;
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  const db = await getDB();
  await db.put("meta", { key, value });
}

// ---------- streak (derived, but cached for speed) ----------

export async function getCurrentStreak(): Promise<number> {
  const today = todayStr();
  let streak = 0;
  // walk back day by day — a streak is "won" days ending today or yesterday
  // (today counts as streak-preserving even if not yet won)
  let cursor = today;
  const todayStatus = await getDayStatus(today);
  if (todayStatus !== "won") {
    // streak hasn't broken today if today just hasn't finished — look at yesterday
    cursor = addDays(today, -1);
  }
  while (true) {
    const s = await getDayStatus(cursor);
    if (s === "won") {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}
