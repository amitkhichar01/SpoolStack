import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PegColumn } from "./components/PegColumn";
import type { BoardColumns, GameStatus, MoveRecord, RingColor } from "./types/game";
import {
  COLOR_ORDER,
  COLUMN_CAPACITY,
  DEFAULT_DURATION_MINUTES,
  MAX_DURATION_MINUTES,
  MIN_DURATION_MINUTES,
  canMoveRing,
  cloneBoard,
  createBalancedRandomBoard,
  formatTime,
  getSortedColors,
  isBoardSolved,
  isColumnUniformFull,
} from "./utils/gameLogic";
import { sfx } from "./utils/sound";

const DURATION_OPTIONS = Array.from(
  { length: MAX_DURATION_MINUTES - MIN_DURATION_MINUTES + 1 },
  (_, i) => MIN_DURATION_MINUTES + i,
);

const HUD_DOT_CLASSES: Record<RingColor, string> = {
  red: "bg-ring-red",
  blue: "bg-ring-blue",
  yellow: "bg-ring-amber",
  silver: "bg-ring-silver",
};

export function App() {
  const [board, setBoard] = useState<{ initial: BoardColumns; current: BoardColumns }>(() => {
    const initial = createBalancedRandomBoard();
    return { initial, current: cloneBoard(initial) };
  });
  const columns = board.current;
  const [history, setHistory] = useState<MoveRecord[]>([]);
  const [selectedCol, setSelectedCol] = useState<number | null>(null);
  const [status, setStatus] = useState<GameStatus>("idle");
  const [durationMinutes, setDurationMinutes] = useState<number>(DEFAULT_DURATION_MINUTES);
  const [timeLeft, setTimeLeft] = useState<number>(DEFAULT_DURATION_MINUTES * 60);
  const [muted, setMuted] = useState<boolean>(false);
  const [shakeCol, setShakeCol] = useState<number | null>(null);
  const [lastMovedTarget, setLastMovedTarget] = useState<number | null>(null);

  const endTimeRef = useRef<number>(0);
  const lastSecondRef = useRef<number>(DEFAULT_DURATION_MINUTES * 60);
  const shakeTimerRef = useRef<number | null>(null);

  const totalDurationSeconds = durationMinutes * 60;
  const sortedColors = useMemo(() => getSortedColors(columns), [columns]);
  const sortedSet = useMemo(() => new Set(sortedColors), [sortedColors]);
  const moveCount = history.length;

  const triggerShake = useCallback((colIdx: number) => {
    setShakeCol(colIdx);
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    shakeTimerRef.current = window.setTimeout(() => {
      setShakeCol(null);
    }, 300);
  }, []);

  const resetBoardState = useCallback(
    (nextInitial: BoardColumns, seconds = totalDurationSeconds) => {
      setBoard({ initial: nextInitial, current: cloneBoard(nextInitial) });
      setHistory([]);
      setSelectedCol(null);
      setStatus("idle");
      setTimeLeft(seconds);
      setLastMovedTarget(null);
      lastSecondRef.current = seconds;
    },
    [totalDurationSeconds],
  );

  const handleNewRandomGame = useCallback(() => {
    sfx.playPick();
    resetBoardState(createBalancedRandomBoard());
  }, [resetBoardState]);

  const handleRestartSameBoard = useCallback(() => {
    sfx.playPick();
    resetBoardState(cloneBoard(board.initial));
  }, [board.initial, resetBoardState]);

  const handleDurationChange = useCallback(
    (nextMinutes: number) => {
      const clamped = Math.min(MAX_DURATION_MINUTES, Math.max(MIN_DURATION_MINUTES, nextMinutes));
      const nextSeconds = clamped * 60;
      setDurationMinutes(clamped);

      if (status === "idle") {
        setTimeLeft(nextSeconds);
        lastSecondRef.current = nextSeconds;
      } else {
        resetBoardState(cloneBoard(board.initial), nextSeconds);
      }
      sfx.playPick();
    },
    [board.initial, resetBoardState, status],
  );

  const startTimerIfNeeded = useCallback(() => {
    if (status === "idle") {
      endTimeRef.current = Date.now() + totalDurationSeconds * 1000;
      lastSecondRef.current = totalDurationSeconds;
      setStatus("playing");
    }
  }, [status, totalDurationSeconds]);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (status !== "playing") return;

    const interval = window.setInterval(() => {
      const remainingMs = Math.max(0, endTimeRef.current - Date.now());
      const remainingSec = Math.ceil(remainingMs / 1000);

      if (remainingSec !== lastSecondRef.current) {
        lastSecondRef.current = remainingSec;
        setTimeLeft(remainingSec);
        if (remainingSec > 0 && remainingSec <= 10) {
          sfx.playTick();
        }
      }

      if (remainingMs <= 0) {
        window.clearInterval(interval);
        setSelectedCol(null);
        setStatus("lost");
        sfx.playLose();
      }
    }, 200);

    return () => window.clearInterval(interval);
  }, [status]);

  const handleColumnClick = useCallback(
    (colIdx: number) => {
      if (status === "won" || status === "lost") return;

      if (selectedCol === null) {
        if (columns[colIdx].length === 0) {
          sfx.playError();
          triggerShake(colIdx);
          return;
        }
        startTimerIfNeeded();
        setSelectedCol(colIdx);
        sfx.playPick();
        return;
      }

      if (selectedCol === colIdx) {
        setSelectedCol(null);
        sfx.playPick();
        return;
      }

      if (!canMoveRing(columns, selectedCol, colIdx)) {
        sfx.playError();
        triggerShake(colIdx);
        return;
      }

      const nextBoard = cloneBoard(columns);
      const movedColor = nextBoard[selectedCol].pop()!;
      nextBoard[colIdx].push(movedColor);

      setBoard((prev) => ({ ...prev, current: nextBoard }));
      setHistory((prev) => [...prev, { from: selectedCol, to: colIdx, color: movedColor }]);
      setSelectedCol(null);
      setLastMovedTarget(colIdx);

      if (isBoardSolved(nextBoard)) {
        const remainingMs = Math.max(0, endTimeRef.current - Date.now());
        const remainingSec = Math.ceil(remainingMs / 1000);
        setTimeLeft(remainingSec);
        setStatus("won");
        sfx.playWin();
      } else if (isColumnUniformFull(nextBoard[colIdx]) !== null) {
        sfx.playColumnComplete();
      } else {
        sfx.playDrop();
      }
    },
    [columns, selectedCol, startTimerIfNeeded, status, triggerShake],
  );

  const handleUndo = useCallback(() => {
    if (status === "won" || status === "lost" || history.length === 0) return;

    const lastMove = history[history.length - 1];
    const nextBoard = cloneBoard(columns);
    const popped = nextBoard[lastMove.to].pop();
    if (!popped) return;
    nextBoard[lastMove.from].push(popped);

    setBoard((prev) => ({ ...prev, current: nextBoard }));
    setHistory((prev) => prev.slice(0, -1));
    setSelectedCol(null);
    setLastMovedTarget(lastMove.from);
    sfx.playPick();
  }, [columns, history, status]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sfx.muted = next;
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (e.key >= "1" && e.key <= "5") {
        e.preventDefault();
        handleColumnClick(Number(e.key) - 1);
      } else if (e.key === "Escape") {
        setSelectedCol(null);
      } else if (e.key.toLowerCase() === "z" || e.key === "Backspace") {
        e.preventDefault();
        handleUndo();
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        handleRestartSameBoard();
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        handleNewRandomGame();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleColumnClick, handleNewRandomGame, handleRestartSameBoard, handleUndo]);

  const previewColor =
    selectedCol !== null && columns[selectedCol].length > 0
      ? columns[selectedCol][columns[selectedCol].length - 1]
      : null;

  const isLowTime = status === "playing" && timeLeft <= 10;
  const timeUsed = totalDurationSeconds - timeLeft;

  return (
    <div className="h-dvh overflow-hidden flex flex-col px-2 sm:px-page-margin py-gutter-md sm:py-gutter-lg max-w-6xl mx-auto">
      {/* Ultra-thin Top HUD */}
      <header className="shrink-0 mb-gutter-md sm:mb-gutter-lg flex flex-wrap lg:grid lg:grid-cols-3 items-center justify-between gap-gutter-md">
        {/* Left: Compact Title */}
        <h1 className="font-headline text-headline-md font-bold text-dark-on-surface">
          SpoolStack
        </h1>

        {/* Center: Minimal Live HUD Pill (Timer + Moves + 4 Color Dots) */}
        <div className="order-3 md:order-2 w-max justify-self-center flex flex-wrap items-center justify-center gap-gutter-md sm:gap-gutter-lg px-gutter-md sm:px-gutter-lg py-gutter-sm rounded-full bg-dark-surface-container-low">
          {/* Timer */}
          <div className="flex items-center gap-gutter-sm">
            <span
              className={[
                "font-mono text-mono-lg font-bold tabular-nums transition-colors duration-100",
                isLowTime ? "text-dark-error animate-pulse" : "text-dark-primary",
              ].join(" ")}
            >
              {formatTime(timeLeft)}
            </span>
          </div>

          <div className="w-px h-6 bg-dark-outline-variant" aria-hidden="true" />

          {/* Moves */}
          <div className="flex items-baseline gap-gutter-xs">
            <span className="font-mono text-mono-md font-bold text-dark-on-surface tabular-nums">
              {moveCount}
            </span>
            <span className="font-label text-label-sm font-medium text-dark-on-surface-variant uppercase tracking-wider">
              Moves
            </span>
          </div>

          <div className="w-px h-6 bg-dark-outline-variant" aria-hidden="true" />

          {/* 4 Color Dots + Numeric Badge */}
          <div className="flex items-center gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs" aria-label="Sorted colors">
              {COLOR_ORDER.map((color) => {
                const isSorted = sortedSet.has(color);
                return (
                  <span
                    key={color}
                    role="status"
                    aria-label={`${color} ${isSorted ? "sorted" : "unsorted"}`}
                    className={[
                      "inline-block w-2.5 h-2.5 rounded-full transition-opacity duration-100 ease-state-change",
                      HUD_DOT_CLASSES[color],
                      isSorted ? "opacity-100" : "opacity-30",
                    ].join(" ")}
                  />
                );
              })}
            </div>
            <span
              role="status"
              className="inline-flex items-center justify-center px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container-high text-dark-on-surface tabular-nums"
            >
              <span className="font-mono text-mono-md font-bold">
                {sortedColors.length}/{COLOR_ORDER.length}
              </span>
            </span>
          </div>
        </div>

        {/* Right: Timer Selector + Sound Toggle */}
        <div className="order-2 md:order-3 justify-self-end flex items-center gap-gutter-sm">
          <label className="relative inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-dark-surface-container-low hover:bg-dark-surface-container text-dark-on-surface-variant transition-colors duration-100 cursor-pointer focus-within:ring-2 focus-within:ring-dark-primary">
            <span className="sr-only">Select timer duration in minutes</span>
            <span
              className="material-symbols-outlined text-title-md text-dark-primary pointer-events-none"
              aria-hidden="true"
            >
              timer
            </span>
            <select
              value={durationMinutes}
              onChange={(e) => handleDurationChange(Number(e.target.value))}
              aria-label="Timer duration"
              title="Select timer duration (1 to 10 minutes)"
              className="appearance-none bg-transparent pr-5 font-mono text-mono-md font-bold text-dark-on-surface cursor-pointer focus:outline-none"
            >
              {DURATION_OPTIONS.map((mins) => (
                <option
                  key={mins}
                  value={mins}
                  className="bg-dark-surface-container text-dark-on-surface"
                >
                  {mins}m
                </option>
              ))}
            </select>
            <span
              className="material-symbols-outlined text-label-md text-dark-on-surface-variant pointer-events-none absolute right-2.5"
              aria-hidden="true"
            >
              expand_more
            </span>
          </label>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            aria-pressed={!muted}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-dark-surface-container text-dark-on-surface-variant hover:bg-dark-surface-container-high hover:text-dark-on-surface transition-colors duration-100 ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {muted ? "volume_off" : "volume_up"}
            </span>
          </button>
        </div>
      </header>

      {/* Main Focus: Oversized 5-Rod Game Stage */}
      <main className="flex-1 flex flex-col items-center">
        <div className="w-full max-w-4xl flex-1 rounded-4xl bg-dark-surface-container-low px-2 sm:px-gutter-xl py-2 sm:py-gutter-xl flex flex-col items-center justify-between">

          <div></div>
          {/* Win / Timeout Status Banner */}
          {status === "won" && (
            <div className="mb-gutter-sm inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full bg-dark-primary text-dark-on-primary animate-[spoolDrop_220ms_ease-out]">
              <span
                className="material-symbols-outlined text-title-md"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                check_circle
              </span>
              <span className="font-label text-label-lg font-medium">
                Cleared in {formatTime(timeUsed)} • {moveCount} moves
              </span>
            </div>
          )}

          {status === "lost" && (
            <div className="mb-gutter-sm inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full bg-dark-error text-dark-on-error animate-[spoolDrop_220ms_ease-out]">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                timer_off
              </span>
              <span className="font-label text-label-lg font-medium">
                Time&apos;s Up • {sortedColors.length}/4 Sorted
              </span>
            </div>
          )}

          <div>
            {/* 5 Rods Container */}
            <div
              className="w-full grid grid-cols-5 gap-0 sm:gap-gutter-lg items-end justify-items-center pt-gutter-sm"
              role="group"
              aria-label="5 sorting rods"
            >
              {columns.map((colRings, idx) => {
                const isSelected = selectedCol === idx;
                const canDropHere =
                  selectedCol !== null && selectedCol !== idx && colRings.length < COLUMN_CAPACITY;

                return (
                  <PegColumn
                    key={idx}
                    index={idx}
                    rings={colRings}
                    isSelected={isSelected}
                    canDropHere={canDropHere}
                    previewColor={canDropHere ? previewColor : null}
                    isErrorShake={shakeCol === idx}
                    lastMovedTarget={lastMovedTarget}
                    disabled={status === "won" || status === "lost"}
                    onSelect={handleColumnClick}
                  />
                );
              })}
            </div>

            {/* Matte Anodized Base */}
            <div className="w-full mt-0 rounded-xl bg-dark-surface-container-high rod-base py-gutter-sm grid grid-cols-5 gap-1.5 sm:gap-gutter-lg items-center justify-items-center">
              {columns.map((colRings, idx) => {
                const isSelected = selectedCol === idx;
                const isSolved = isColumnUniformFull(colRings) !== null;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={status === "won" || status === "lost"}
                    onClick={() => handleColumnClick(idx)}
                    aria-label={`Select rod ${idx + 1}`}
                    className={[
                      "w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-100 ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary cursor-pointer disabled:cursor-default",
                      isSelected
                        ? "bg-dark-primary text-dark-on-primary"
                        : isSolved
                          ? "bg-dark-secondary-container text-dark-on-secondary-container"
                          : "bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface",
                    ].join(" ")}
                  >
                    <span className="font-mono text-mono-md font-bold">{idx + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Floating Bottom Pill Dock */}
      <footer className="shrink-0 mt-gutter-md sm:mt-gutter-lg flex justify-center gap-1.5">
        <nav
          aria-label="Game controls"
          className="inline-flex flex-wrap items-center justify-center gap-gutter-xs p-gutter-sm rounded-full bg-dark-surface-container"
        >
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0 || status === "won" || status === "lost"}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-dark-surface-container-high text-dark-on-surface hover:bg-dark-surface-container-highest transition-colors duration-100 ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              undo
            </span>
            <span className="font-label text-label-lg font-medium">Undo</span>
          </button>

          <button
            type="button"
            onClick={handleRestartSameBoard}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-dark-surface-container-high text-dark-on-surface hover:bg-dark-surface-container-highest transition-colors duration-100 ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              refresh
            </span>
            <span className="font-label text-label-lg font-medium">Reset</span>
          </button>

          <button
            type="button"
            onClick={handleNewRandomGame}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-dark-primary text-dark-on-primary hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors duration-100 ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              shuffle
            </span>
            <span className="font-label text-label-lg font-medium">Shuffle</span>
          </button>
        </nav>
      </footer>
    </div>
  );
}

export default App;
