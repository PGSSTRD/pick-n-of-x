import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RuntimeConfig } from "../config/runtime";
import { parseContent } from "../content/parser";
import { validRawContent } from "../test/fixtures";
import { Game } from "./Game";

const config: RuntimeConfig = {
  language: "english",
  crUserId: "",
  subAppId: "pick-n-of-x",
  isFileOrigin: false,
  trialsPerLevel: 1,
};

describe("Game UI", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0.3);
    vi.stubGlobal("AudioContext", class {
      currentTime = 0;
      destination = {};
      resume = vi.fn().mockResolvedValue(undefined);
      createOscillator = vi.fn(() => ({
        type: "sine",
        frequency: { value: 0 },
        connect: vi.fn().mockReturnThis(),
        start: vi.fn(),
        stop: vi.fn(),
      }));
      createGain = vi.fn(() => ({
        gain: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn().mockReturnThis(),
      }));
    });
  });

  it("renders exactly nine cells without written instructions", () => {
    render(<Game content={parseContent(validRawContent(), 1)} config={config} />);
    expect(screen.getAllByRole("button")).toHaveLength(9);
    expect(screen.queryByText(/choose the matching|pick every matching/i)).not.toBeInTheDocument();
  });

  it("retains a found target and prevents repeat activation", async () => {
    vi.useFakeTimers();
    render(<Game content={parseContent(validRawContent(), 1)} config={config} />);
    const target = screen.getAllByRole("button", { name: /^A, row/ })[0];
    expect(target).toBeDefined();
    if (!target) throw new Error("Target button not found.");
    fireEvent.click(target);
    expect(target).toHaveClass("is-found");
    expect(target).toBeDisabled();
    expect(target.querySelector(".cell-face")).toHaveClass("cell-face");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(target).toHaveClass("is-found");
    vi.useRealTimers();
  });

  it("clears temporary foil feedback", async () => {
    vi.useFakeTimers();
    render(<Game content={parseContent(validRawContent(), 1)} config={config} />);
    const foil = screen.getByRole("button", { name: /^B, row/ });
    fireEvent.click(foil);
    expect(foil).toHaveClass("is-foil");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(foil).not.toHaveClass("is-foil");
    expect(foil).toBeEnabled();
    vi.useRealTimers();
  });
});
