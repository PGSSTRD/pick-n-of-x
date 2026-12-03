import { useEffect, useMemo, useRef, useState } from "react";
import type { RuntimeConfig } from "../config/runtime";
import type { PickNContent } from "../content/types";
import { LEVEL_IDS } from "../content/types";
import { gameReducer, createGame, type GameAction, type GameState } from "../game/state";
import { playFeedback, stopFeedback } from "../media/feedbackAudio";
import {
  clearProgress,
  loadProgress,
  restoreProgress,
  saveProgress,
} from "../persistence/progress";
import { emitEvent } from "../reporting/events";

interface GameProps {
  readonly content: PickNContent;
  readonly config: RuntimeConfig;
}

const POSITIVE_FEEDBACK_MS = 360;
const NEGATIVE_FEEDBACK_MS = 360;
const CELEBRATION_MS = 1200;
const REDUCED_CELEBRATION_MS = 300;

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function eventData(
  type: string,
  language: string,
  fields: Record<string, string | number | boolean> = {},
) {
  return { type, lang: language, ...fields };
}

export function Game({ content, config }: GameProps) {
  const reducedMotion = useReducedMotion();
  const feedbackTimer = useRef<number | null>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const randomRef = useRef<() => number>(Math.random);
  const emittedTrials = useRef(new Set<string>());
  const sessionEventEmitted = useRef(false);
  const initialState = useMemo(
    () =>
      restoreProgress(
        content,
        loadProgress(config.language, content),
      ) ?? createGame(content, randomRef.current),
    [config.language, content],
  );
  const [state, setState] = useState<GameState>(initialState);
  const [statusMessage, setStatusMessage] = useState("");
  const trial = state.trials[state.trialIndex];

  const dispatch = (action: GameAction) => {
    setState((previous) =>
      gameReducer(previous, action, {
        content,
        random: randomRef.current,
      }),
    );
  };

  useEffect(() => {
    if (!sessionEventEmitted.current) {
      sessionEventEmitted.current = true;
      emitEvent(config, eventData("session_started", config.language));
    }
    return () => stopFeedback();
  }, [config]);

  useEffect(() => {
    if (trial === undefined) return;
    const eventKey = `${trial.levelId}/${trial.id}`;
    if (emittedTrials.current.has(eventKey)) return;
    emittedTrials.current.add(eventKey);
    emitEvent(
      config,
      eventData("trial_started", config.language, {
        level_id: trial.levelId,
        trial_id: trial.id,
        target_count: trial.targetCount,
      }),
    );
  }, [config, trial]);

  useEffect(() => {
    saveProgress(config.language, state);
  }, [config.language, state]);

  useEffect(() => {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current);
    if (state.status === "positive-feedback" || state.status === "negative-feedback") {
      const kind = state.status === "positive-feedback" ? "positive" : "negative";
      void playFeedback(kind).catch(() => undefined).finally(() => {
        feedbackTimer.current = window.setTimeout(() => dispatch({ type: "feedback-ended" }), 0);
      });
      const fallbackDuration = kind === "positive"
        ? Math.max(POSITIVE_FEEDBACK_MS, 3000)
        : Math.max(NEGATIVE_FEEDBACK_MS, 3000);
      const fallback = window.setTimeout(
        () => dispatch({ type: "feedback-ended" }),
        fallbackDuration,
      );
      feedbackTimer.current = fallback;
      return () => {
        window.clearTimeout(fallback);
      };
    }
    if (state.status === "celebrating") {
      const timer = window.setTimeout(
        () => dispatch({ type: "celebration-ended" }),
        reducedMotion ? REDUCED_CELEBRATION_MS : CELEBRATION_MS,
      );
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [reducedMotion, state.status, state.feedbackPosition]);

  useEffect(() => {
    if (state.status === "complete" && trial) {
      emitEvent(
        config,
        eventData("session_completed", config.language, {
          score: 1,
          max_score: 1,
        }),
      );
    }
  }, [config, state.status, trial]);

  if (state.status === "complete") {
    return (
      <main className="state-panel" aria-labelledby="completion-title">
        <section className="state-card celebration-card">
          <div className="celebration-mark" aria-hidden="true">✓</div>
          <h1 id="completion-title" tabIndex={-1}>Activity complete</h1>
          <p>You found all the matching items.</p>
          <button
            className="primary-button"
            onClick={() => {
              clearProgress(config.language);
              dispatch({ type: "restart", random: Math.random });
            }}
          >
            Start again
          </button>
        </section>
      </main>
    );
  }

  if (trial === undefined) return null;

  const handleSelect = (position: string) => {
    if (state.status !== "awaiting-selection") return;
    const selected = state.displayedCells.find((cell) => cell.position === position);
    if (!selected || state.foundPositions.includes(position)) return;
    const completing = selected.isTarget &&
      state.foundPositions.length + 1 === trial.targetCount;

    setStatusMessage(selected.isTarget ? "Found" : "Try another");
    statusRef.current?.focus();
    emitEvent(
      config,
      eventData(selected.isTarget ? "target_selected" : "foil_selected", config.language, {
        level_id: trial.levelId,
        trial_id: trial.id,
        position: selected.position,
        target_count: trial.targetCount,
        selected_target: selected.isTarget,
      }),
    );
    if (completing) {
      emitEvent(
        config,
        eventData("trial_completed", config.language, {
          level_id: trial.levelId,
          trial_id: trial.id,
          score: trial.targetCount,
          max_score: trial.targetCount,
        }),
      );
      if (state.trialIndex + 1 === state.trials.length) {
        emitEvent(
          config,
          eventData("level_completed", config.language, {
            level_id: trial.levelId,
            score: state.trials.length,
            max_score: state.trials.length,
          }),
        );
      }
    }
    dispatch({ type: "select", position });
  };

  const levelNumber = LEVEL_IDS[state.levelIndex] ?? "001";
  const locked = state.status !== "awaiting-selection";

  return (
    <main className={`game-shell game-${state.status}`} aria-label="Pick N of X game">
      <h1 className="sr-only">Pick N of X</h1>
      <div className="machine" aria-label={`Level ${levelNumber}`}>
        <div className="machine-top" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <section className="game-grid" aria-label="Nine choice game board">
          {state.displayedCells.map((cell) => {
            const found = state.foundPositions.includes(cell.position);
            const feedback = state.feedbackPosition === cell.position;
            const foil = feedback && state.status === "negative-feedback";
            const positive = found && feedback;
            const disabled = locked || found;
            const classes = [
              "game-cell",
              found ? "is-found" : "",
              foil ? "is-foil" : "",
              positive ? "is-positive" : "",
            ].filter(Boolean).join(" ");
            return (
              <button
                key={cell.position}
                className={classes}
                type="button"
                disabled={disabled}
                onClick={() => handleSelect(cell.position)}
                aria-label={`${cell.stimulus}, row ${cell.row + 1}, column ${cell.column + 1}${found ? ", found" : foil ? ", try another" : ""}`}
                data-position={cell.position}
              >
                <span className="cell-stimulus">{cell.stimulus}</span>
                {found && <span className="state-icon" aria-hidden="true">✓</span>}
                {foil && <span className="state-icon" aria-hidden="true">×</span>}
              </button>
            );
          })}
        </section>
        <p
          ref={statusRef}
          className="feedback-status"
          aria-live="polite"
          aria-atomic="true"
          tabIndex={-1}
        >
          {statusMessage}
          {state.status === "celebrating" && <span className="celebration-text"> All found!</span>}
        </p>
        {state.status === "celebrating" && (
          <div className="celebration-burst" aria-hidden="true">
            <span>★</span><span>●</span><span>★</span><span>●</span><span>★</span>
          </div>
        )}
      </div>
    </main>
  );
}
