import { describe, expect, it } from "vitest";
import { parseContent } from "../content/parser";
import { validRawContent } from "../test/fixtures";
import { buildCells, createGame, gameReducer } from "./state";
import { randomIndex, shuffle } from "./random";

const content = parseContent(validRawContent(), 1);

function sequenceRandom(values: number[]) {
  let index = 0;
  return () => values[index++ % values.length] ?? 0;
}

describe("game state", () => {
  it("constructs exactly nine cells and the configured targets", () => {
    const state = createGame(content, () => 0.5);
    expect(state.displayedCells).toHaveLength(9);
    expect(state.displayedCells.filter((cell) => cell.isTarget)).toHaveLength(2);
    expect(new Set(state.displayedCells.map((cell) => cell.position))).toHaveLength(9);
  });

  it("locks rapid duplicate selections during feedback", () => {
    const state = createGame(content, () => 0.2);
    const target = state.displayedCells.find((cell) => cell.isTarget);
    expect(target).toBeDefined();
    const context = { content, random: () => 0.2 };
    const selected = gameReducer(state, { type: "select", position: target!.position }, context);
    const repeated = gameReducer(selected, { type: "select", position: target!.position }, context);
    expect(selected.status).toBe("positive-feedback");
    expect(repeated).toBe(selected);
  });

  it("keeps a found cell after feedback ends", () => {
    const state = createGame(content, () => 0.4);
    const target = state.displayedCells.find((cell) => cell.isTarget)!;
    const context = { content, random: () => 0.4 };
    const selected = gameReducer(state, { type: "select", position: target.position }, context);
    const after = gameReducer(selected, { type: "feedback-ended" }, context);
    expect(after.foundPositions).toContain(target.position);
    expect(after.status).toBe("awaiting-selection");
  });

  it("clears a foil after feedback ends", () => {
    const state = createGame(content, () => 0.3);
    const foil = state.displayedCells.find((cell) => !cell.isTarget)!;
    const context = { content, random: () => 0.3 };
    const selected = gameReducer(state, { type: "select", position: foil.position }, context);
    expect(selected.status).toBe("negative-feedback");
    const after = gameReducer(selected, { type: "feedback-ended" }, context);
    expect(after.foundPositions).toHaveLength(0);
    expect(after.feedbackPosition).toBeNull();
  });

  it("celebrates then progresses through all three levels", () => {
    let state = createGame(content, () => 0.1);
    const context = { content, random: () => 0.1 };
    for (let levelIndex = 0; levelIndex < 3; levelIndex += 1) {
      for (const target of state.displayedCells.filter((cell) => cell.isTarget)) {
        state = gameReducer(state, { type: "select", position: target.position }, context);
        if (state.status === "positive-feedback") {
          state = gameReducer(state, { type: "feedback-ended" }, context);
        }
      }
      expect(state.status).toBe("celebrating");
      state = gameReducer(state, { type: "celebration-ended" }, context);
    }
    expect(state.status).toBe("complete");
  });

  it("randomizes arrangement without changing cell membership", () => {
    const trial = content.trialsByLevel.get("001")?.[0];
    expect(trial).toBeDefined();
    const first = buildCells(trial!, content.objectsById, sequenceRandom([0.1, 0.7, 0.3]));
    const second = buildCells(trial!, content.objectsById, sequenceRandom([0.8, 0.2, 0.6]));
    expect(first.map((cell) => cell.objectId)).not.toEqual(second.map((cell) => cell.objectId));
    expect(first.map((cell) => cell.objectId).sort()).toEqual(
      second.map((cell) => cell.objectId).sort(),
    );
  });

  it("validates injected randomness", () => {
    expect(() => randomIndex(3, () => 1)).toThrow();
    expect(shuffle(["a", "b"], () => 0)).toEqual(["b", "a"]);
  });
});
