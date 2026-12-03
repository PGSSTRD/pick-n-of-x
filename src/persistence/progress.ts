import { LEVEL_IDS } from "../content/types";
import { createGame, type GameState } from "../game/state";
import type { PickNContent } from "../content/types";

export interface SavedProgress {
  readonly schemaVersion: 1;
  readonly contentFingerprint: string;
  readonly levelIndex: number;
  readonly trialIndex: number;
  readonly foundPositions: readonly string[];
  readonly cellObjectIds: readonly string[];
  readonly completed: boolean;
}

const STORAGE_PREFIX = "pick-n-of-x:v1:";

function storageKey(language: string): string {
  return `${STORAGE_PREFIX}${language}`;
}

export function saveProgress(
  language: string,
  state: GameState,
): void {
  try {
    const saved: SavedProgress = {
      schemaVersion: 1,
      contentFingerprint: state.contentFingerprint,
      levelIndex: state.levelIndex,
      trialIndex: state.trialIndex,
      foundPositions: state.foundPositions,
      cellObjectIds: state.displayedCells.map((cell) => cell.objectId),
      completed: state.status === "complete",
    };
    localStorage.setItem(storageKey(language), JSON.stringify(saved));
  } catch {
    // localStorage is optional; the game remains playable in memory.
  }
}

export function loadProgress(
  language: string,
  content: PickNContent,
): SavedProgress | null {
  try {
    const raw = localStorage.getItem(storageKey(language));
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("schemaVersion" in parsed) ||
      parsed.schemaVersion !== 1 ||
      !("contentFingerprint" in parsed) ||
      parsed.contentFingerprint !== content.fingerprint ||
      !("levelIndex" in parsed) ||
      typeof parsed.levelIndex !== "number" ||
      !Number.isInteger(parsed.levelIndex) ||
      parsed.levelIndex < 0 ||
      parsed.levelIndex > 2 ||
      !("trialIndex" in parsed) ||
      typeof parsed.trialIndex !== "number" ||
      !Number.isInteger(parsed.trialIndex) ||
      !("foundPositions" in parsed) ||
      !Array.isArray(parsed.foundPositions) ||
      !parsed.foundPositions.every((position) => typeof position === "string") ||
      !("cellObjectIds" in parsed) ||
      !Array.isArray(parsed.cellObjectIds) ||
      parsed.cellObjectIds.length !== 9 ||
      !parsed.cellObjectIds.every((id) => typeof id === "string") ||
      !("completed" in parsed) ||
      typeof parsed.completed !== "boolean"
    ) {
      return null;
    }
    return parsed as SavedProgress;
  } catch {
    return null;
  }
}

export function clearProgress(language: string): void {
  try {
    localStorage.removeItem(storageKey(language));
  } catch {
    // Storage failure is non-fatal.
  }
}

export function restoreProgress(
  content: PickNContent,
  saved: SavedProgress | null,
): GameState | null {
  if (saved === null) return null;
  const levelId = LEVEL_IDS[saved.levelIndex];
  if (levelId === undefined) return null;
  const trial = content.trialsByLevel.get(levelId)?.[saved.trialIndex];
  if (trial === undefined) return null;
  const shuffled = createGame(content, () => 0);
  const actualTrials = content.trialsByLevel.get(levelId) ?? [];
  if (actualTrials[0] === undefined) return null;
  const objectIds = new Set(saved.cellObjectIds);
  const authoredIds = new Set(trial.cells.map((cell) => cell.objectId));
  if (
    objectIds.size !== authoredIds.size ||
    [...objectIds].some((id) => !authoredIds.has(id))
  ) {
    return null;
  }
  const positions = [...trial.cells].sort(
    (left, right) => left.row - right.row || left.column - right.column,
  );
  const displayedCells = positions.map((position, index) => {
    const objectId = saved.cellObjectIds[index];
    const object = objectId === undefined ? undefined : content.objectsById.get(objectId);
    if (objectId === undefined || object === undefined) return null;
    const targetStimuli = trial.targetObjectIds.map(
      (id) => content.objectsById.get(id)?.stimulus ?? "",
    );
    const firstTarget = targetStimuli[0];
    const isTarget =
      firstTarget !== undefined &&
      (levelId === "001"
        ? object.stimulus === firstTarget
        : object.stimulus.toLowerCase() === firstTarget.toLowerCase());
    return {
      ...position,
      objectId,
      position: `${position.row},${position.column}`,
      stimulus: object.stimulus,
      isTarget,
    };
  });
  if (displayedCells.some((cell) => cell === null)) return null;
  const validPositions = new Set(displayedCells.map((cell) => cell?.position));
  if (saved.foundPositions.some((position) => !validPositions.has(position))) return null;
  if (saved.completed) {
    return {
      ...shuffled,
      status: "complete",
      levelIndex: saved.levelIndex,
      trialIndex: saved.trialIndex,
      trials: actualTrials,
      foundPositions: saved.foundPositions,
    };
  }
  if (saved.foundPositions.length === trial.targetCount) {
    return {
      ...shuffled,
      status: "celebrating",
      levelIndex: saved.levelIndex,
      trialIndex: saved.trialIndex,
      trials: actualTrials,
      displayedCells: displayedCells.filter(
        (cell): cell is NonNullable<typeof cell> => cell !== null,
      ),
      foundPositions: saved.foundPositions,
      feedbackPosition: null,
    };
  }
  return {
    ...shuffled,
    status: "awaiting-selection",
    levelIndex: saved.levelIndex,
    trialIndex: saved.trialIndex,
    trials: actualTrials,
    displayedCells: displayedCells.filter(
      (cell): cell is NonNullable<typeof cell> => cell !== null,
    ),
    foundPositions: saved.foundPositions,
    feedbackPosition: null,
  };
}
