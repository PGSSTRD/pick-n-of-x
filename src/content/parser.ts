import { stimulusIsTarget, validateRuleTargets } from "../game/equivalence";
import { diagnostic } from "./binaryLoader";
import {
  LEVEL_IDS,
  type ContentDiagnostic,
  type ContentObject,
  type GridCell,
  type LevelId,
  type PickNContent,
  type TrialDefinition,
} from "./types";

export class ContentValidationError extends Error {
  constructor(public readonly diagnostics: readonly ContentDiagnostic[]) {
    super(`Content validation failed with ${diagnostics.length} error(s).`);
    this.name = "ContentValidationError";
  }
}

interface UnknownRecord {
  [key: string]: unknown;
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseInteger(value: unknown): number | null {
  if (typeof value === "number") return Number.isInteger(value) ? value : null;
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function parseId(value: unknown, width: number): string | null {
  const number = parseInteger(value);
  return number === null ? null : number.toString().padStart(width, "0");
}

function fingerprint(value: unknown): string {
  const text = JSON.stringify(value);
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function parseContent(
  source: unknown,
  trialsPerLevel: number,
): PickNContent {
  const diagnostics: ContentDiagnostic[] = [];
  if (!isRecord(source)) {
    throw new ContentValidationError([
      diagnostic("DEV-DATA-01", "$", "The root must be an object."),
    ]);
  }

  const objectList = source.object_list;
  const trialList = source.trial_list;
  if (!Array.isArray(objectList) || !Array.isArray(trialList)) {
    throw new ContentValidationError([
      diagnostic(
        "DEV-DATA-01",
        "$",
        "The root must contain object_list and trial_list arrays.",
      ),
    ]);
  }

  const objectsById = new Map<string, ContentObject>();
  objectList.forEach((raw, index) => {
    const path = `$.object_list[${index}]`;
    if (!isRecord(raw)) {
      diagnostics.push(diagnostic("DEV-DATA-02", path, "Object definition must be an object."));
      return;
    }
    const id = typeof raw.object_id === "string" ? raw.object_id.trim() : "";
    const stimulus = typeof raw.stimulus === "string" ? raw.stimulus.trim() : "";
    if (!id) {
      diagnostics.push(diagnostic("DEV-DATA-02", `${path}.object_id`, "object_id must be a non-empty string."));
    } else if (objectsById.has(id)) {
      diagnostics.push(diagnostic("DEV-DATA-02", `${path}.object_id`, `Duplicate object_id: ${id}.`));
    }
    if (!stimulus) {
      diagnostics.push(diagnostic("DEV-DATA-03", `${path}.stimulus`, "stimulus must be a non-empty string."));
    }
    if (id && stimulus && !objectsById.has(id)) {
      objectsById.set(id, { id, stimulus });
    }
  });

  const trialKeys = new Set<string>();
  const trialsByLevel = new Map<LevelId, TrialDefinition[]>(
    LEVEL_IDS.map((levelId) => [levelId, []]),
  );

  trialList.forEach((raw, index) => {
    const path = `$.trial_list[${index}]`;
    if (!isRecord(raw)) {
      diagnostics.push(diagnostic("DEV-DATA-04", path, "Trial definition must be an object."));
      return;
    }

    const levelId = parseId(raw.level_id, 3);
    const trialId = parseId(raw.trial_id, 3);
    const targetCount = parseInteger(raw.target_array_size);
    if (levelId === null || !LEVEL_IDS.includes(levelId as LevelId)) {
      diagnostics.push(diagnostic("DEV-DATA-06", `${path}.level_id`, "level_id must identify level 001, 002, or 003."));
    }
    if (trialId === null) {
      diagnostics.push(diagnostic("DEV-DATA-04", `${path}.trial_id`, "trial_id must be an integer token."));
    }
    if (targetCount === null || targetCount < 2 || targetCount > 7) {
      diagnostics.push(diagnostic("DEV-DATA-07", `${path}.target_array_size`, "target_array_size must be from 2 through 7."));
    }

    const trialKey = `${levelId ?? "?"}/${trialId ?? "?"}`;
    if (trialKeys.has(trialKey)) {
      diagnostics.push(diagnostic("DEV-DATA-05", path, `Duplicate level/trial identity: ${trialKey}.`));
    }
    trialKeys.add(trialKey);

    const targetObjectIds = Array.isArray(raw.target_array)
      ? raw.target_array.filter((entry): entry is string => typeof entry === "string" && entry.length > 0)
      : [];
    if (!Array.isArray(raw.target_array)) {
      diagnostics.push(diagnostic("DEV-DATA-08", `${path}.target_array`, "target_array must be an array of object IDs."));
    } else if (targetObjectIds.length !== raw.target_array.length || targetObjectIds.length === 0) {
      diagnostics.push(diagnostic("DEV-DATA-08", `${path}.target_array`, "target_array must contain only non-empty object IDs."));
    }
    if (targetCount !== null && targetObjectIds.length !== targetCount) {
      diagnostics.push(diagnostic("DEV-DATA-09", `${path}.target_array`, "target_array length must equal target_array_size."));
    }
    targetObjectIds.forEach((id, targetIndex) => {
      if (!objectsById.has(id)) {
        diagnostics.push(diagnostic("DEV-DATA-12", `${path}.target_array[${targetIndex}]`, `Unknown target object_id: ${id}.`));
      }
    });

    const cells: GridCell[] = [];
    const positions = new Set<string>();
    if (!Array.isArray(raw.obj_array) || raw.obj_array.length !== 9) {
      diagnostics.push(diagnostic("DEV-DATA-10", `${path}.obj_array`, "obj_array must contain exactly nine entries."));
    }
    if (Array.isArray(raw.obj_array)) {
      raw.obj_array.forEach((rawCell, cellIndex) => {
        const cellPath = `${path}.obj_array[${cellIndex}]`;
        if (!isRecord(rawCell) || !Array.isArray(rawCell.pos) || rawCell.pos.length !== 2) {
          diagnostics.push(diagnostic("DEV-DATA-11", cellPath, "Each grid entry must have a two-value pos array."));
          return;
        }
        const row = parseInteger(rawCell.pos[0]);
        const column = parseInteger(rawCell.pos[1]);
        const objectId = typeof rawCell.obj_id === "string" ? rawCell.obj_id : "";
        if (row === null || column === null || row < 0 || row > 2 || column < 0 || column > 2) {
          diagnostics.push(diagnostic("DEV-DATA-11", `${cellPath}.pos`, "Position must be an integer row/column in 0..2."));
          return;
        }
        const position = `${row},${column}`;
        if (positions.has(position)) {
          diagnostics.push(diagnostic("DEV-DATA-11", `${cellPath}.pos`, `Duplicate position: ${position}.`));
        }
        positions.add(position);
        if (!objectsById.has(objectId)) {
          diagnostics.push(diagnostic("DEV-DATA-12", `${cellPath}.obj_id`, `Unknown grid object_id: ${objectId || "<empty>"}.`));
        }
        cells.push({ row, column, objectId });
      });
    }

    const targetObjectIdSet = new Set(targetObjectIds);
    const foilStimuli = cells
      .filter((cell) => !targetObjectIdSet.has(cell.objectId))
      .map((cell) => objectsById.get(cell.objectId)?.stimulus)
      .filter((stimulus): stimulus is string => stimulus !== undefined);
    if (foilStimuli.length !== new Set(foilStimuli).size) {
      diagnostics.push(
        diagnostic(
          "DEV-DATA-14",
          `${path}.obj_array`,
          "Foil stimuli must be unique within a trial.",
        ),
      );
    }

    if (
      levelId !== null &&
      LEVEL_IDS.includes(levelId as LevelId) &&
      trialId !== null &&
      targetCount !== null &&
      targetObjectIds.length === targetCount &&
      cells.length === 9 &&
      targetObjectIds.every((id) => objectsById.has(id))
    ) {
      const trial: TrialDefinition = {
        id: trialId,
        levelId: levelId as LevelId,
        targetCount,
        targetObjectIds,
        cells,
      };
      const ruleError = validateRuleTargets(trial.levelId, trial, objectsById);
      if (ruleError) {
        diagnostics.push(diagnostic("DEV-DATA-16", `${path}.target_array`, ruleError));
      }

      const targetStimuli = targetObjectIds.map((id) => objectsById.get(id)?.stimulus ?? "");
      const matchingCells = cells.filter((cell) => {
        const stimulus = objectsById.get(cell.objectId)?.stimulus;
        return stimulus !== undefined && stimulusIsTarget(trial.levelId, stimulus, targetStimuli);
      });
      if (matchingCells.length !== targetCount) {
        diagnostics.push(
          diagnostic(
            "DEV-DATA-13",
            `${path}.obj_array`,
            `Expected ${targetCount} matching cells but found ${matchingCells.length}.`,
          ),
        );
      }
      trialsByLevel.get(trial.levelId)?.push(trial);
    }
  });

  for (const levelId of LEVEL_IDS) {
    const trialCount = trialsByLevel.get(levelId)?.length ?? 0;
    if (trialCount !== trialsPerLevel) {
      diagnostics.push(
        diagnostic(
          "DEV-DATA-15",
          `$.trial_list[level=${levelId}]`,
          `Level ${levelId} requires ${trialsPerLevel} valid trial(s), but has ${trialCount}.`,
        ),
      );
    }
  }

  const expectedPositions = new Set(
    [0, 1, 2].flatMap((row) => [0, 1, 2].map((column) => `${row},${column}`)),
  );
  if (trialsPerLevel < 1) {
    diagnostics.push(diagnostic("DEV-DATA-15", "$", "trialsPerLevel must be positive."));
  }
  trialList.forEach((raw, index) => {
    if (!isRecord(raw) || !Array.isArray(raw.obj_array) || raw.obj_array.length !== 9) return;
    const actual = new Set<string>();
    raw.obj_array.forEach((cell) => {
      if (!isRecord(cell) || !Array.isArray(cell.pos)) return;
      const row = parseInteger(cell.pos[0]);
      const column = parseInteger(cell.pos[1]);
      if (row !== null && column !== null) actual.add(`${row},${column}`);
    });
    if (![...expectedPositions].every((position) => actual.has(position))) {
      diagnostics.push(diagnostic("DEV-DATA-11", `$.trial_list[${index}].obj_array`, "Trial must include all nine grid positions."));
    }
  });

  if (diagnostics.length > 0) throw new ContentValidationError(diagnostics);

  const canonical = {
    objects: [...objectsById.values()],
    trials: LEVEL_IDS.flatMap((levelId) => trialsByLevel.get(levelId) ?? []),
  };
  return { objectsById, trialsByLevel, fingerprint: fingerprint(canonical) };
}

export function parseContentText(text: string, trialsPerLevel: number): PickNContent {
  let source: unknown;
  try {
    source = JSON.parse(text);
  } catch (error) {
    throw new ContentValidationError([
      diagnostic(
        "DEV-DATA-01",
        "$",
        `Invalid JSON: ${error instanceof Error ? error.message : "parse error"}.`,
      ),
    ]);
  }
  return parseContent(source, trialsPerLevel);
}
