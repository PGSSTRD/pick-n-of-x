import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ContentValidationError, parseContent } from "./parser";
import { validRawContent } from "../test/fixtures";

function diagnosticsFor(mutator: (content: ReturnType<typeof validRawContent>) => void) {
  const fixture = validRawContent();
  mutator(fixture);
  try {
    parseContent(fixture, 1);
  } catch (error) {
    if (error instanceof ContentValidationError) return error.diagnostics;
    throw error;
  }
  return [];
}

describe("content parser", () => {
  it("normalizes the valid MVP shape", () => {
    const content = parseContent(validRawContent(), 1);
    expect(content.trialsByLevel.get("001")).toHaveLength(1);
    expect(content.trialsByLevel.get("002")).toHaveLength(1);
    expect(content.trialsByLevel.get("003")).toHaveLength(1);
    expect(content.trialsByLevel.get("001")?.[0]?.targetCount).toBe(2);
    expect(content.fingerprint).toMatch(/^[a-f0-9]{8}$/);
  });

  it("rejects duplicate object IDs", () => {
    const errors = diagnosticsFor((fixture) => fixture.object_list.push({
      object_id: "A",
      stimulus: "A",
    }));
    expect(errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: "DEV-DATA-02" }),
    ]));
  });

  it("rejects a non-array target_array", () => {
    const fixture = validRawContent();
    Object.assign(fixture.trial_list[2] as object, { target_array: "cat" });
    expect(() => parseContent(fixture, 1)).toThrow(ContentValidationError);
  });

  it("rejects incomplete position coverage", () => {
    const errors = diagnosticsFor((fixture) => {
      const first = fixture.trial_list[0];
      if (first === undefined) throw new Error("Fixture missing trial.");
      first.obj_array[0] = { pos: ["1", "1"], obj_id: "A" };
    });
    expect(errors.some((entry) => entry.code === "DEV-DATA-11")).toBe(true);
  });

  it("rejects non-unique foils", () => {
    const errors = diagnosticsFor((fixture) => {
      const first = fixture.trial_list[0];
      if (first === undefined) throw new Error("Fixture missing trial.");
      const foil = first.obj_array[1];
      const other = first.obj_array[2];
      if (foil && other) other.obj_id = foil.obj_id;
    });
    expect(errors.some((entry) => entry.code === "DEV-DATA-14")).toBe(true);
  });

  it("requires one valid configured trial per level", () => {
    expect(() => parseContent(validRawContent(), 2)).toThrowError(ContentValidationError);
  });

  it("rejects invalid target counts", () => {
    for (const value of ["1", "8", "2.5", "x"]) {
      const errors = diagnosticsFor((fixture) => {
        const first = fixture.trial_list[0];
        if (first) first.target_array_size = value;
      });
      expect(errors.some((entry) => entry.code === "DEV-DATA-07")).toBe(true);
    }
  });

  it("validates the supplied production JSON", async () => {
    const text = await readFile(
      resolve(process.cwd(), "content/lang/english/pick_n_x.json"),
      "utf8",
    );
    const source: unknown = JSON.parse(text);
    const content = parseContent(source, 1);
    expect(content.trialsByLevel.get("001")).toHaveLength(1);
    expect(content.trialsByLevel.get("002")).toHaveLength(1);
    expect(content.trialsByLevel.get("003")).toHaveLength(1);
  });
});
