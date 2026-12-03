import type {
  ContentObject,
  EquivalenceRule,
  LevelId,
  TrialDefinition,
} from "../content/types";

const RULES: Readonly<Record<LevelId, EquivalenceRule>> = {
  "001": "same-uppercase-letter",
  "002": "same-letter-any-case",
  "003": "same-three-letter-word",
};

export function getEquivalenceRule(levelId: LevelId): EquivalenceRule {
  return RULES[levelId];
}

export function stimulusIsTarget(
  levelId: LevelId,
  stimulus: string,
  targetStimuli: readonly string[],
): boolean {
  const target = targetStimuli[0];
  if (target === undefined) return false;

  switch (getEquivalenceRule(levelId)) {
    case "same-uppercase-letter":
      return stimulus === target;
    case "same-letter-any-case":
      return stimulus.toUpperCase() === target.toUpperCase();
    case "same-three-letter-word":
      return stimulus.toLowerCase() === target.toLowerCase();
  }
}

export function getTargetStimuli(
  trial: TrialDefinition,
  objectsById: ReadonlyMap<string, ContentObject>,
): string[] {
  return trial.targetObjectIds.map((id) => objectsById.get(id)?.stimulus ?? "");
}

export function validateRuleTargets(
  levelId: LevelId,
  trial: TrialDefinition,
  objectsById: ReadonlyMap<string, ContentObject>,
): string | null {
  const stimuli = getTargetStimuli(trial, objectsById);
  if (stimuli.some((stimulus) => !stimulus)) return "A target object is undefined.";
  const first = stimuli[0];
  if (first === undefined) return "The target array is empty.";

  if (levelId === "001") {
    if (!/^[A-Z]$/.test(first) || stimuli.some((value) => value !== first)) {
      return "Level 001 targets must be identical uppercase ASCII letters.";
    }
  }

  if (levelId === "002") {
    const semanticLetter = first.toUpperCase();
    if (
      !/^[A-Z]$/.test(semanticLetter) ||
      stimuli.some((value) => value.toUpperCase() !== semanticLetter)
    ) {
      return "Level 002 targets must represent one letter case-insensitively.";
    }
    if (!stimuli.some((value) => /[A-Z]/.test(value)) || !stimuli.some((value) => /[a-z]/.test(value))) {
      return "Level 002 must include uppercase and lowercase targets.";
    }
  }

  if (levelId === "003") {
    const semanticWord = first.toLowerCase();
    if (
      !/^[a-z]{3}$/.test(semanticWord) ||
      stimuli.some((value) => value.toLowerCase() !== semanticWord)
    ) {
      return "Level 003 targets must be the same three-letter word.";
    }
  }

  return null;
}
