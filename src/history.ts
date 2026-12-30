import type { PlayerColorId } from "./game";

export interface SavedCardResult {
  playerName: string;
  playerColor: PlayerColorId;
  clue: string;
  number: number;
  outOfOrder: boolean;
}

export interface SavedRoundRecord {
  id: string;
  savedAt: string; // ISO timestamp
  roomCode: string;
  promptText: string;
  lowLabel?: string;
  highLabel?: string;
  isPerfect: boolean;
  cards: SavedCardResult[];
}

const HISTORY_KEY = "ito_past_games_v1";
const MAX_SAVED_ROUNDS = 100;

export function loadSavedRounds(): SavedRoundRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRoundRecord(record: SavedRoundRecord): void {
  const existing = loadSavedRounds();
  if (existing.some((r) => r.id === record.id)) {
    return;
  }
  const updated = [record, ...existing].slice(0, MAX_SAVED_ROUNDS);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn("[History] Failed to save round to localStorage", e);
  }
}

export function deleteSavedRound(id: string): void {
  const updated = loadSavedRounds().filter((r) => r.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
}

export function clearSavedRounds(): void {
  localStorage.removeItem(HISTORY_KEY);
}

export function formatRoundSummaryText(record: SavedRoundRecord): string {
  const dateStr = new Date(record.savedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const header = `ito — "${record.promptText}" (${dateStr})`;
  const outcome = record.isPerfect ? "Result: Perfect Order!" : "Result: Out of Order";
  const lines = record.cards.map((c, idx) => {
    const cluePart = c.clue.trim() ? ` — "${c.clue.trim()}"` : "";
    const mark = c.outOfOrder ? " [OUT OF ORDER]" : "";
    return `${idx + 1}. #${c.number} (${c.playerName})${cluePart}${mark}`;
  });
  return [header, outcome, "", ...lines].join("\n");
}
