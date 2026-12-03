import type {
  ContentObject,
  GridCell,
  LevelId,
  PickNContent,
  TrialDefinition,
} from "../content/types";
import { LEVEL_IDS } from "../content/types";
import { getTargetStimuli, stimulusIsTarget } from "./equivalence";
import { shuffle, type RandomSource } from "./random";

export type GameStatus =
  | "awaiting-selection"
  | "positive-feedback"
  | "negative-feedback"
  | "celebrating"
  | "complete";

export interface DisplayCell extends GridCell {
  readonly position: string;
  readonly stimulus: string;
  readonly isTarget: boolean;
}

export interface GameState {
  readonly status: GameStatus;
  readonly contentFingerprint: string;
  readonly levelIndex: number;
  readonly trialIndex: number;
  readonly trials: readonly TrialDefinition[];
  readonly displayedCells: readonly DisplayCell[];
  readonly foundPositions: readonly string[];
  readonly feedbackPosition: string | null;
}

export type GameAction =
  | { type: "select"; position: string }
  | { type: "feedback-ended" }
  | { type: "celebration-ended" }
  | { type: "restart"; random: RandomSource };

function currentLevel(index: number): LevelId {
  const level = LEVEL_IDS[index];
  if (level === undefined) throw new Error("Invalid level index.");
  return level;
}

export function buildCells(
  trial: TrialDefinition,
  objectsById: ReadonlyMap<string, ContentObject>,
  random: RandomSource,
): DisplayCell[] {
  const sorted = [...trial.cells].sort(
    (left, right) => left.row - right.row || left.column - right.column,
  );
  const shuffledObjects = shuffle(sorted, random).map((cell) => cell.objectId);
  const targets = getTargetStimuli(trial, objectsById);
  const cells = sorted.map((position, index) => {
    const objectId = shuffledObjects[index];
    if (objectId === undefined) throw new Error("Missing shuffled cell.");
    const object = objectsById.get(objectId);
    if (object === undefined) throw new Error(`Unknown object: ${objectId}`);
    return {
      row: position.row,
      column: position.column,
      position: `${position.row},${position.column}`,
      objectId,
      stimulus: object.stimulus,
      isTarget: stimulusIsTarget(trial.levelId, object.stimulus, targets),
    };
  });
  if (cells.filter((cell) => cell.isTarget).length !== trial.targetCount) {
    throw new Error("Constructed trial has an invalid target count.");
  }
  return cells;
}

export function createGame(
  content: PickNContent,
  random: RandomSource,
): GameState {
  const trials = content.trialsByLevel.get("001") ?? [];
  const first = trials[0];
  if (first === undefined) throw new Error("No trial is available for level 001.");
  return {
    status: "awaiting-selection",
    contentFingerprint: content.fingerprint,
    levelIndex: 0,
    trialIndex: 0,
    trials,
    displayedCells: buildCells(first, content.objectsById, random),
    foundPositions: [],
    feedbackPosition: null,
  };
}

export interface GameReducerContext {
  readonly content: PickNContent;
  readonly random: RandomSource;
}

function startTrial(
  state: GameState,
  levelIndex: number,
  trialIndex: number,
  context: GameReducerContext,
): GameState {
  const levelId = currentLevel(levelIndex);
  const trials = context.content.trialsByLevel.get(levelId) ?? [];
  const trial = trials[trialIndex];
  if (trial === undefined) throw new Error(`Trial ${levelId}/${trialIndex} is unavailable.`);
  return {
    status: "awaiting-selection",
    contentFingerprint: state.contentFingerprint,
    levelIndex,
    trialIndex,
    trials,
    displayedCells: buildCells(trial, context.content.objectsById, context.random),
    foundPositions: [],
    feedbackPosition: null,
  };
}

export function gameReducer(
  state: GameState,
  action: GameAction,
  context: GameReducerContext,
): GameState {
  if (action.type === "restart") {
    const restartedContext = { ...context, random: action.random };
    return startTrial(state, 0, 0, restartedContext);
  }
  if (action.type === "select") {
    if (state.status !== "awaiting-selection") return state;
    if (state.foundPositions.includes(action.position)) return state;
    const cell = state.displayedCells.find((entry) => entry.position === action.position);
    if (cell === undefined) return state;
    const trial = state.trials[state.trialIndex];
    if (trial === undefined) throw new Error("Current trial is unavailable.");
    if (cell.isTarget) {
      const foundPositions = [...state.foundPositions, action.position];
      return {
        ...state,
        status: foundPositions.length === trial.targetCount ? "celebrating" : "positive-feedback",
        foundPositions,
        feedbackPosition: action.position,
      };
    }
    return {
      ...state,
      status: "negative-feedback",
      feedbackPosition: action.position,
    };
  }
  if (action.type === "feedback-ended") {
    if (state.status !== "positive-feedback" && state.status !== "negative-feedback") {
      return state;
    }
    return {
      ...state,
      status: "awaiting-selection",
      feedbackPosition: null,
    };
  }
  if (action.type === "celebration-ended") {
    if (state.status !== "celebrating") return state;
    const nextTrialIndex = state.trialIndex + 1;
    if (nextTrialIndex < state.trials.length) {
      return startTrial(state, state.levelIndex, nextTrialIndex, context);
    }
    const nextLevelIndex = state.levelIndex + 1;
    if (nextLevelIndex < LEVEL_IDS.length) {
      return startTrial(state, nextLevelIndex, 0, context);
    }
    return {
      ...state,
      status: "complete",
      feedbackPosition: null,
    };
  }
  return state;
}
