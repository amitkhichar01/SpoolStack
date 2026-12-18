import type { BoardColumns, ColorMeta, RingColor } from "../types/game";

export const COLUMN_COUNT = 5;
export const COLUMN_CAPACITY = 8;
export const EMPTY_COLUMN_INDEX = 2; // Middle rod starts empty
export const DEFAULT_DURATION_MINUTES = 2; // 2 minutes default
export const MIN_DURATION_MINUTES = 1;
export const MAX_DURATION_MINUTES = 10;
export const GAME_DURATION_SECONDS = DEFAULT_DURATION_MINUTES * 60;

export const RING_COLORS: Record<RingColor, ColorMeta> = {
  red: {
    id: "red",
    label: "Red",
    primary: "var(--color-ring-red)",
    light: "#fca5a5",
    dark: "#991b1b",
    rim: "#dc2626",
    badgeBg: "bg-red-500/15 border-red-500/40",
    badgeText: "text-red-300",
  },
  blue: {
    id: "blue",
    label: "Blue",
    primary: "var(--color-ring-blue)",
    light: "#93c5fd",
    dark: "#1e40af",
    rim: "#2563eb",
    badgeBg: "bg-blue-500/15 border-blue-500/40",
    badgeText: "text-blue-300",
  },
  yellow: {
    id: "yellow",
    label: "Amber",
    primary: "var(--color-ring-amber)",
    light: "#fcd34d",
    dark: "#92400e",
    rim: "#d97706",
    badgeBg: "bg-amber-500/15 border-amber-500/40",
    badgeText: "text-amber-300",
  },
  silver: {
    id: "silver",
    label: "Silver",
    primary: "var(--color-ring-silver)",
    light: "#ffffff",
    dark: "#64748b",
    rim: "#cbd5e1",
    badgeBg: "bg-slate-300/15 border-slate-300/40",
    badgeText: "text-slate-200",
  },
};

export const COLOR_ORDER: RingColor[] = ["red", "blue", "yellow", "silver"];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a fresh 5-column board where column 3 (middle) is empty and
 * each of the other 4 columns holds 8 rings (exactly 2 of each of the 4 colors).
 */
export function createBalancedRandomBoard(): BoardColumns {
  const pairSet: RingColor[] = [
    "red",
    "red",
    "blue",
    "blue",
    "yellow",
    "yellow",
    "silver",
    "silver",
  ];

  const columns: BoardColumns = [];
  for (let col = 0; col < COLUMN_COUNT; col++) {
    if (col === EMPTY_COLUMN_INDEX) {
      columns.push([]);
    } else {
      columns.push(shuffleArray(pairSet));
    }
  }
  return columns;
}

export function cloneBoard(board: BoardColumns): BoardColumns {
  return board.map((col) => [...col]);
}

export function canMoveRing(board: BoardColumns, from: number, to: number): boolean {
  if (from === to) return false;
  if (from < 0 || from >= COLUMN_COUNT || to < 0 || to >= COLUMN_COUNT) return false;
  if (board[from].length === 0) return false;
  if (board[to].length >= COLUMN_CAPACITY) return false;
  return true;
}

export function isColumnUniformFull(column: RingColor[]): RingColor | null {
  if (column.length !== COLUMN_CAPACITY) return null;
  const first = column[0];
  for (let i = 1; i < column.length; i++) {
    if (column[i] !== first) return null;
  }
  return first;
}

export function getSortedColors(board: BoardColumns): RingColor[] {
  const sorted: RingColor[] = [];
  for (const col of board) {
    const color = isColumnUniformFull(col);
    if (color) sorted.push(color);
  }
  return sorted;
}

export function isBoardSolved(board: BoardColumns): boolean {
  let completedColumns = 0;
  let emptyColumns = 0;

  for (const col of board) {
    if (col.length === 0) {
      emptyColumns++;
    } else if (isColumnUniformFull(col) !== null) {
      completedColumns++;
    } else {
      return false;
    }
  }

  return completedColumns === COLOR_ORDER.length && emptyColumns === 1;
}

export function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
