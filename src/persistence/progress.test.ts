import { describe, expect, it, vi } from "vitest";
import { parseContent } from "../content/parser";
import { createGame } from "../game/state";
import { validRawContent } from "../test/fixtures";
import {
  clearProgress,
  loadProgress,
  restoreProgress,
  saveProgress,
} from "./progress";

describe("progress persistence", () => {
  const content = parseContent(validRawContent(), 1);

  it("round-trips and restores a logical game state", () => {
    const state = createGame(content, () => 0.2);
    const target = state.displayedCells.find((cell) => cell.isTarget);
    const found = target ? [target.position] : [];
    const partial = { ...state, foundPositions: found };
    saveProgress("english", partial);
    const restored = restoreProgress(content, loadProgress("english", content));
    expect(restored?.foundPositions).toEqual(found);
    expect(restored?.displayedCells.map((cell) => cell.objectId)).toEqual(
      state.displayedCells.map((cell) => cell.objectId),
    );
  });

  it("rejects a fingerprint mismatch", () => {
    localStorage.setItem(
      "pick-n-of-x:v1:english",
      JSON.stringify({
        schemaVersion: 1,
        contentFingerprint: "wrong",
        levelIndex: 0,
        trialIndex: 0,
        foundPositions: [],
        cellObjectIds: Array(9).fill("A"),
        completed: false,
      }),
    );
    expect(loadProgress("english", content)).toBeNull();
  });

  it("restores a completed target set as celebrating instead of awaiting foils", () => {
    const state = createGame(content, () => 0.2);
    const targetPositions = state.displayedCells
      .filter((cell) => cell.isTarget)
      .map((cell) => cell.position);
    saveProgress("english", { ...state, status: "celebrating", foundPositions: targetPositions });
    const restored = restoreProgress(content, loadProgress("english", content));
    expect(restored?.status).toBe("celebrating");
  });

  it("keeps storage failures non-fatal", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const state = createGame(content, () => 0.2);
    expect(() => saveProgress("english", state)).not.toThrow();
    expect(() => clearProgress("english")).not.toThrow();
  });
});
