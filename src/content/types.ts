export const LEVEL_IDS = ["001", "002", "003"] as const;

export type LevelId = (typeof LEVEL_IDS)[number];
export type EquivalenceRule =
  | "same-uppercase-letter"
  | "same-letter-any-case"
  | "same-three-letter-word";

export interface ContentObject {
  readonly id: string;
  readonly stimulus: string;
}

export interface GridCell {
  readonly row: number;
  readonly column: number;
  readonly objectId: string;
}

export interface TrialDefinition {
  readonly id: string;
  readonly levelId: LevelId;
  readonly targetCount: number;
  readonly targetObjectIds: readonly string[];
  readonly cells: readonly GridCell[];
}

export interface PickNContent {
  readonly objectsById: ReadonlyMap<string, ContentObject>;
  readonly trialsByLevel: ReadonlyMap<LevelId, readonly TrialDefinition[]>;
  readonly fingerprint: string;
}

export interface ContentDiagnostic {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}
