# Pick N of X - Development Specification

**Document:** DEVSPEC  
**Version:** 1.0  
**Status:** Baseline  
**Date:** 2026-12-03

This document is the source of truth for system behavior and implementation. It satisfies `PRD.md`; presentation is in `UISPEC.md`, and verification is in `TESTSPEC.md`.

## Part I - Functional Requirements

## 1. System overview

Pick N of X is a client-only TypeScript/React game built with Vite. It:

1. reads launch parameters;
2. loads `./lang/<cr_lang>/pick_n_x.json` from the local build;
3. validates and normalizes the full release content;
4. maps `level_id` to an equivalence rule;
5. creates trials with a 3 by 3 grid;
6. accepts one in-flight selection at a time;
7. retains correct marks, expires foil marks, and completes a trial;
8. progresses through configured trials and levels `001`, `002`, and `003`;
9. persists safe interrupted progress;
10. reports milestones through the Curious Reader bridge.

There is no backend, account system, online content service, or game-side network telemetry.

## 2. Normative rule model

```ts
type LevelId = "001" | "002" | "003";

type EquivalenceRule =
  | "same-uppercase-letter"
  | "same-letter-any-case"
  | "same-three-letter-word";
```

The mapping is fixed:

| `level_id` | Rule | Acceptance example |
| --- | --- | --- |
| `001` | `same-uppercase-letter` | `A`, `A` match; `a` is not selected |
| `002` | `same-letter-any-case` | `A`, `a` both match an equivalence target whose semantic letter is A |
| `003` | `same-three-letter-word` | each cell whose normalized word equals the configured target word matches |

The runtime shall expose one pure function:

```ts
function getEquivalenceRule(levelId: LevelId): EquivalenceRule;
```

Components shall not infer a rule from the shape, length, or case of a stimulus.

## 3. Authoritative content shape

### 3.1 Raw file contract

```ts
interface RawObjectDefinition {
  object_id: string;
  stimulus: string;
}

interface RawGridObject {
  pos: [string | number, string | number];
  obj_id: string;
}

interface RawTrial {
  trial_id: string | number;
  level_id: string | number;
  target_array_size: string | number;
  target_array: string[];
  obj_array: RawGridObject[];
}

interface RawPickNContent {
  object_list: RawObjectDefinition[];
  trial_list: RawTrial[];
}
```

The existing file uses string numeric fields. Integer strings shall be normalized only if they contain a complete base-10 integer token. Trimming leading/trailing whitespace for validation is allowed, but leading `+`, decimals, scientific notation, empty strings, and partial values are invalid.

### 3.2 Normalized model

```ts
interface ContentObject {
  readonly id: string;
  readonly stimulus: string;
}

interface GridCell {
  readonly row: number;
  readonly column: number;
  readonly objectId: string;
}

interface TrialDefinition {
  readonly id: string;
  readonly levelId: LevelId;
  readonly targetCount: number;
  readonly targetObjectIds: readonly string[];
  readonly cells: readonly GridCell[];
}

interface PickNContent {
  readonly objectsById: ReadonlyMap<string, ContentObject>;
  readonly trialsByLevel: ReadonlyMap<LevelId, readonly TrialDefinition[]>;
  readonly fingerprint: string;
}
```

`target_array` identifies each target occurrence or unique target identities. Because the source brief permits duplicates for repeated displayed instances but the same `object_id` may appear more than once in a grid, validation shall use the normalized equivalent category:

- an entry is an actual matching grid occurrence when its resolved object stimulus satisfies the active rule against the configured target;
- `target_array.length` shall equal `target_array_size`;
- for exact repeated targets, repeated IDs are allowed in `target_array`;
- the active rule determines matching behavior; object identity alone shall not determine correctness for mixed-case level `002`;
- the actual target count in `obj_array` shall equal `target_array_size`.

For level `003`, target IDs may differ from the repeated displayed word? The normative MVP expects each matching target to have the same normalized word. If target arrays list distinct words, the trial is invalid for this release.

### 3.3 Coordinates

Coordinates are zero-based `[row, column]`.

The required normalized position set is exactly:

```text
00 01 02
10 11 12
20 21 22
```

Validation shall not accept positions outside `0..2` or a missing/repeated coordinate.

### 3.4 Blocking content validation

Validation shall finish before gameplay and shall return all diagnostics rather than stop at the first error.

| ID | Rule |
| --- | --- |
| DEV-DATA-01 | JSON parses to an object with `object_list` and `trial_list` arrays. |
| DEV-DATA-02 | Every `object_id` is a unique, non-empty string. |
| DEV-DATA-03 | Every stimulus is a non-empty string. |
| DEV-DATA-04 | `level_id`, `trial_id`, and `target_array_size` are valid integer tokens. |
| DEV-DATA-05 | `(level_id, trial_id)` is unique. |
| DEV-DATA-06 | `level_id` maps to `001`, `002`, or `003`. |
| DEV-DATA-07 | `target_array_size` is an integer from 2 through 7. |
| DEV-DATA-08 | `target_array` is a non-empty array of valid object IDs. |
| DEV-DATA-09 | `target_array.length` equals `target_array_size`. |
| DEV-DATA-10 | `obj_array` has exactly nine entries. |
| DEV-DATA-11 | Grid positions are integer pairs in the complete 3 by 3 position set. |
| DEV-DATA-12 | Every `obj_id` resolves through the object index. |
| DEV-DATA-13 | Exactly `target_array_size` grid stimuli satisfy the configured level rule. |
| DEV-DATA-14 | Every non-target foil stimulus is unique within the trial. |
| DEV-DATA-15 | Every referenced level has at least one trial and the configured `trialsPerLevel` count. |
| DEV-DATA-16 | Rule-specific stimulus validation passes for every trial in its level. |
| DEV-DATA-17 | Every local media reference is relative, remains beneath the build root, and resolves to a packaged file. |
| DEV-DATA-18 | The content fingerprint is deterministic over normalized valid content. |

Rule-specific validation:

- level `001`: all target stimuli are one uppercase ASCII letter; foils are not the same uppercase letter;
- level `002`: target stimuli are one ASCII letter in either case and share one case-insensitive semantic letter; at least one upper and one lower presentation is required across the target set;
- level `003`: target stimuli are the same exactly three-letter ASCII word after an explicitly defined case-normalization step; no target is a partial/four-letter value.

### 3.5 Supplied-content baseline

The exact supplied file shall produce diagnostics, at minimum, for:

- duplicate `"p"` object definition;
- undefined `"a"` references;
- repeated `"t"` foil in trial `001`;
- non-array `target_array` in trial `003`;
- incomplete rule coverage and trial-count coverage;
- inability to prove the `001` uppercase rule from lowercase `"a"`.

The production builder shall fail validation. A development fixture harness may use corrected fixtures, but shall not mutate or silently reinterpret this file.

## 4. Trial construction

### 4.1 Inputs

```ts
interface TrialStartInput {
  definition: TrialDefinition;
  random: RandomSource;
}

type RandomSource = () => number;
```

`RandomSource` shall return a finite number in `[0, 1)`. Invalid values shall throw a controlled invariant error rather than index outside the array.

### 4.2 Arrangement

1. Copy the normalized nine cells.
2. Sort positions by row and then column for a stable authored grid coordinate order.
3. Fisher-Yates shuffle the nine object occurrences.
4. Pair the shuffled occurrences with the sorted positions.
5. Derive correctness dynamically with the level rule and the trial target category.
6. Confirm that exactly `targetCount` displayed occurrences are correct.

The authored `obj_array` order shall not determine runtime display order. Position coordinates identify the nine slots but do not need to be used as authored object-to-screen locks after shuffling.

Each trial starts with `foundPositions = []`.

### 4.3 Trial selection

On a square activation:

1. Ignore it if `status` is not `awaiting-selection`.
2. Ignore it if the position has already been found.
3. Atomically enter `feedback`.
4. Evaluate the position using the pure rule function.
5. If correct:
   - add position to `foundPositions`;
   - emit one `target_selected` event;
   - play positive feedback;
   - retain the visual found state.
6. If incorrect:
   - set `temporaryFoilPosition`;
   - emit one `foil_selected` event;
   - play negative feedback;
   - clear the temporary foil state only after negative feedback ends.
7. If `foundPositions.size === targetCount`, enter `celebrating`.
8. Otherwise return to `awaiting-selection` after positive/negative feedback.

Correct and incorrect taps during feedback are ignored. A repeated pointer, keyboard, or programmatic action cannot create a duplicate selection event.

### 4.4 Trial completion

After `foundPositions` contains every target:

1. stop accepting cell actions;
2. emit `trial_completed` exactly once;
3. play the celebration animation;
4. when completion feedback ends, advance to the next configured trial;
5. if no trial remains, advance to the next level;
6. if the current level is `003` and no configured trials remain, enter `complete`.

The number of trials per level is configuration, not a hardcoded React component detail:

```ts
interface GameConfig {
  trialsPerLevel: number;
}
```

Production `trialsPerLevel` shall equal the count authored in the validated release configuration/data. The MVP may use one shared value `Y`; different per-level counts require an explicit future content schema extension.

## 5. Module requirements

### 5.1 `config`

**Goal:** Resolve launch and build configuration without a server.

Tasks:

- parse `cr_lang` once; support `english` only in MVP;
- parse `cr_user_id`; absent means `""`;
- ignore `cr_book` for Layout A;
- reject malformed language path values;
- load a static sub-app ID from build configuration;
- expose `isFileOrigin`.

Exit: invalid or unsupported input reaches a controlled error state.

### 5.2 `content`

**Goal:** Load, validate, normalize, and index local JSON.

Tasks:

- load `./lang/english/pick_n_x.json`;
- use `XMLHttpRequest` under `file:` and the same adapter under HTTP;
- do not use Cache Storage for local file loading;
- create structured diagnostics with stable IDs and source paths;
- build object and trial indexes;
- compute a deterministic fingerprint over valid normalized content;
- preload referenced local media with `Promise.allSettled`.

Exit: all DEV-DATA rules have unit coverage and production startup fails safely on diagnostics.

### 5.3 `game`

**Goal:** Own equivalence, progression, state transitions, and randomization independently of React.

Tasks:

- implement `getEquivalenceRule`;
- implement pure correctness predicates;
- implement a reducer/state machine for start, selection, feedback end, celebration end, and restart;
- select/configure the `Y` trials per level deterministically;
- inject randomness for testability;
- prevent duplicate selections and invalid positions;
- derive the `001 -> 002 -> 003 -> complete` sequence.

Exit: exhaustive reducer tests cover each valid transition and reject duplicate/out-of-order actions.

### 5.4 `media`

**Goal:** Load and play all media offline.

Tasks:

- resolve only safe relative paths;
- use `XMLHttpRequest` and `responseType = "arraybuffer"` for file-origin binaries;
- decode Web Audio buffers or use local `<audio>` sources;
- on a missing/corrupt optional audio decode, preserve gameplay with a diagnostic and a one-frame silent fallback;
- never allow media failure to make reporting throw into gameplay;
- keep a single in-flight feedback sound at a time.

Exit: file-origin tests load all valid fixtures and no invalid media path attempts network access.

### 5.5 `persistence`

Storage key:

```text
pick-n-of-x:v1:<language>
```

Stored shape:

```ts
interface SavedProgress {
  schemaVersion: 1;
  contentFingerprint: string;
  levelId: LevelId;
  trialId: string;
  levelTrialOrder: string[];
  trialIndex: number;
  foundPositions: string[];
  cellOrder: string[];
  savedAt: string;
  completed: boolean;
}
```

Tasks:

- save after a selection and a trial/level transition;
- validate all stored data before restoring;
- ignore corrupt or incompatible progress;
- continue in memory if storage access throws;
- never store `cr_user_id`, stimuli, or event payloads;
- clear saved active progress only on explicit restart or after successful completion policy is implemented.

Exit: reload resumes at the same logical cell/trial or completion state; blocked storage never crashes.

### 5.6 `reporting`

**Goal:** Emit the Curious Reader `cr_event` contract without network I/O.

Envelope:

```ts
interface EventEnvelope {
  payload_id: string;
  cr_user_id: string;
  sub_app_id: string;
  payload_version: 1;
  collection: "user_sessions_data";
  timestamp: string;
  data: Record<string, JsonValue>;
}
```

Event catalog:

| `data.type` | Emission point |
| --- | --- |
| `session_started` | once after valid content is ready |
| `trial_started` | once when a trial is first shown |
| `target_selected` | once per newly found target |
| `foil_selected` | once per accepted foil tap |
| `trial_completed` | once after all targets are found |
| `level_completed` | once after configured trials complete |
| `session_completed` | once on final completion |

Every `data` object shall contain `type` and `lang`. Trial events shall contain `level_id` and `trial_id`; selection events shall additionally contain `position`, `target_count`, and `selected_target` boolean. Completion events containing scores shall include matching `score` and `max_score`.

Reporting tasks:

- use a fresh UUID v4 for every envelope;
- read `cr_user_id` from the launch query and never invent one;
- serialize one outer message `{ type: "cr_event", payload: ... }`;
- no-op when the bridge is absent;
- wrap serialization and `postMessage` in `try/catch`;
- never await, batch, retry, queue, or perform network I/O;
- keep each message below 64 KB and target below 16 KB;
- omit `options` for `user_sessions_data`.

`sub_app_id` is a deployment configuration value that must be agreed with Curious Learning. It shall be immutable after first release.

Exit: exact envelope, event count, field, size, isolation, and no-bridge behavior pass.

### 5.7 `ui`

**Goal:** Implement `UISPEC.md` with no business-rule duplication.

Tasks:

- render loading, awaiting selection, positive feedback, foil feedback, celebration, completion, content error, and runtime error;
- always render the complete 3 by 3 region when playable;
- never display written task instructions;
- use native buttons and a polite live region;
- manage focus and reduced motion;
- isolate timers in the feedback/animation layer.

Exit: all component and accessibility tests pass.

## 6. State model

```ts
type GameStatus =
  | "loading"
  | "awaiting-selection"
  | "positive-feedback"
  | "negative-feedback"
  | "celebrating"
  | "complete"
  | "content-error"
  | "runtime-error";

interface GameState {
  status: GameStatus;
  levelId: LevelId | null;
  trialId: string | null;
  trialIndex: number;
  levelTrialOrder: string[];
  cellOrder: string[];
  targetCount: number;
  foundPositions: string[];
  feedbackPosition: string | null;
  errors: readonly GameError[];
}
```

Only the game reducer may transition out of `awaiting-selection` after an accepted tap. Timers dispatch completion actions but do not directly modify state from components.

## 7. Timers and failure behavior

Default values, configurable in one place:

| Effect | Default |
| --- | --- |
| Positive audio/highlight hold | duration of audio, bounded by 3,000 ms |
| Negative foil highlight | exactly until negative audio ends, bounded by 3,000 ms |
| Celebration | 1,200 ms |
| Reduced-motion celebration | 300 ms |
| Asset startup timeout | fail/control error after 10 s rather than hang forever |

If audio `ended` does not fire, the bounded timer shall release the feedback lock. It shall not leave a found mark or trial state incomplete.

Content errors show no choices and no fabricated fallback. Reporting errors are non-fatal. Persistence errors are non-fatal. Unexpected reducer/render/media-control errors show a controlled runtime error with Reload.

## 8. Technology stack and rationale

Required:

- TypeScript in strict mode;
- React with function components/hooks;
- Vite with `base: "./"`;
- Vitest for unit/integration behavior;
- React Testing Library for component behavior;
- Playwright for HTTP and `file://` E2E behavior;
- an automated accessibility rule package;
- a ZIP inspection script implemented in Node.js.

No state-management or UI framework is required. Keep dependencies small because the app is offline and packaged.

## Part II - Non-Functional Requirements

## 9. Offline compatibility

- no required HTTP(S) requests;
- no service worker registration or Workbox runtime;
- no Cache Storage path under `file:`;
- no `fetch` for local file assets under `file:`;
- no use of `window.location.origin` to construct local paths;
- no root-relative HTML/CSS/JS asset references;
- no `.map` files in package output;
- no remote analytics, feature flags, crash reporters, or fonts;
- `<div id="root">` shall exist in `index.html` before the module executes;
- asset preloads shall use `Promise.allSettled`;
- every path in JSON and CSS shall be relative;
- loading shall never wait for network availability or `navigator.onLine`.

## 10. Security and privacy

- allow-list `english` before constructing a path;
- reject URL schemes, host authorities, absolute paths, `..`, encoded traversal, and paths resolving outside the build root;
- render stimuli as text or local image sources only; never inject HTML;
- do not store or derive a user/device identifier;
- do not log full `cr_user_id`;
- never include credentials in source, build output, logs, or specs;
- future CMS upload credentials remain external to this repository.

## 11. Performance and reliability

- first playable or controlled error state within 10 seconds on a packaged device fixture;
- no geometry or image shift large enough to move the tapped slot during feedback;
- never issue multiple simultaneous feedback sounds from rapid input;
- all timers are cleared on unmount/trial change;
- one invalid optional media preload does not indefinitely block loading;
- release package contains only files needed by runtime or language pack.

## Part III - Implementation Guide

## 12. Functional repository tree

```text
content/
  lang/
    english/
      pick_n_x.json
      audios/
  assets/
    audios/
    images/
    icons/
src/
  App.tsx
  config/
  content/
  game/
  media/
  persistence/
  reporting/
  ui/
tests/
  fixtures/
  unit/
  integration/
  component/
  e2e/
scripts/
  build-package/
  audit-offline/
docs/
  specs/
dist/
release/
```

### 12.1 Suggested implementation layout

```text
src/
  config/runtime.ts
  content/binaryLoader.ts
  content/loader.ts
  content/parser.ts
  content/schema.ts
  content/validator.ts
  game/equivalence.ts
  game/progression.ts
  game/random.ts
  game/reducer.ts
  game/types.ts
  media/audio.ts
  media/paths.ts
  persistence/progress.ts
  reporting/events.ts
  reporting/uuid.ts
  ui/Game.tsx
  ui/Grid.tsx
  ui/Feedback.tsx
  ui/Completion.tsx
  ui/ErrorState.tsx
  App.tsx
  main.tsx
  styles.css
tests/
  fixtures/valid-mvp.json
  fixtures/invalid-*.json
```

### 12.2 Artifact lifecycle

| Path | Lifecycle |
| --- | --- |
| `src/`, `content/`, `tests/`, `scripts/`, `docs/specs/` | Versioned |
| `node_modules/`, `dist/`, `release/`, test reports | Ephemeral and gitignored |
| engine/CMS slugs, credentials, upload inventory | External durable records; never committed |

## 13. Vite and build outputs

`vite.config.ts` shall set:

```ts
base: "./",
build: {
  sourcemap: false
}
```

The build shall keep `index.html` at the output root and copy:

- shared engine assets into the engine output;
- `lang/english/pick_n_x.json` and English audio into the English language output;
- no `lang/` subtree into the engine ZIP.

Suggested scripts:

```text
npm run typecheck
npm run test
npm run build
npm run test:e2e
npm run audit:offline
npm run package
npm run test:packages
```

## 14. Curious Reader packaging

Use Layout A because the MVP has no language-independent shared core unit.

```text
<engine>-core.zip
  index.html
  assets/...      # engine JS/CSS/shared files

<engine>-lang-english.zip
  lang/
    english/
      pick_n_x.json
      audios/...
```

The historical `-core` token names the engine ZIP; it does not make that ZIP a middle core tier. Engine and language ZIPs shall merge cleanly without overwrites. `index.html` must be at ZIP root.

The deployment `engine` slug, `sub_app_id`, title, URL template, and English tile icon must be agreed before upload. No MCP authentication or upload is part of local implementation.

## 15. Clean-machine runbook

1. Install a supported Node.js LTS version.
2. Run `npm ci`.
3. Run `npm run typecheck`.
4. Run `npm run test`.
5. Run `npm run build`.
6. Run `npm run test:e2e`.
7. Run `npm run audit:offline`.
8. Run `npm run package`.
9. Run `npm run test:packages`.
10. Manually open the extracted engine and language packages from `file://` with network disabled.
11. Have a human verify pedagogy, audio, focus, privacy, and event payloads.

## 16. Milestones and exit criteria

### M1 - Scaffold and content contract

- strict Vite/TypeScript/React scaffold;
- raw and normalized types;
- all schema diagnostics;
- current-file diagnostic snapshot.

Exit: content tests T-CONT-001 through T-CONT-020 pass using valid and invalid fixtures.

### M2 - Pure gameplay

- fixed level/rule mapping;
- shuffle, reducer, progression, timers as pure/injectable dependencies.

Exit: progression and selection tests pass without React.

### M3 - UI and media

- 3 by 3 responsive game;
- positive/negative audio and visual feedback;
- celebration, error, and completion states.

Exit: component, accessibility, and media-integration tests pass.

### M4 - Offline integration

- XHR local loading;
- persistence;
- Curious Reader bridge;
- engine/language packaging.

Exit: offline E2E, ZIP, and event-contract gates pass.

## Part IV - Appendices

## 17. Resolved decisions

| Date | Decision | Rationale |
| --- | --- | --- |
| 2026-12-03 | MVP includes exactly levels 001-003 | Only GameSpecBrief's MVP Implementation is in scope |
| 2026-12-03 | Use TypeScript, React, and Vite | Explicit project requirement |
| 2026-12-03 | Strictly validate, never silently repair, supplied content | Spec integrity and reproducibility |
| 2026-12-03 | Use Layout A engine + English language ZIP | No reusable language-independent core unit is required |
| 2026-12-03 | Use rule functions as correctness authority | `obj_id` equality cannot express uppercase/lowercase equivalence |
| 2026-12-03 | Keep a target found until trial completion | Direct MVP requirement |
| 2026-12-03 | Expire foil highlight at negative audio end | Direct MVP requirement |

## 18. Open questions

| ID | Question | Blocks | Required owner |
| --- | --- | --- | --- |
| OQ-01 | What exact values/configuration define `Y` trials for each level? | Production progression/content | Product/content owner |
| OQ-02 | Are target cells represented by repeated `object_id` values, or by distinct IDs with equivalent stimuli? | Final parser semantics | Content owner |
| OQ-03 | What production engine slug and `sub_app_id` are reserved? | Deployment/package names and events | Curious Learning |
| OQ-04 | Which local positive, negative, and celebration assets shall be used? | Media packaging and feedback quality | Design/audio owner |
| OQ-05 | Should completed progress clear immediately or remain completed until explicit restart? | Reload behavior | Product owner |
| OQ-06 | What exact letter and word inventory is approved for English? | Release content validation | Curriculum/content owner |

Until OQ-05 is resolved, the implementation shall choose the conservative behavior: remember completion, and start a new session only from the explicit Restart action.

## 19. Out of scope

All Better Implementation and Great Implementation features from `GameSpecBrief`, server-side services, CMS upload/authentication, and content repair are outside MVP.

## 20. Lessons log

| Date | Lesson | Action |
| --- | --- | --- |
| 2026-12-03 | The supplied file is valid JSON but semantically inconsistent with the MVP data contract. | Keep strict structural and semantic validation in release gates. |

## 21. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 2026-12-03 | Initial implementation-ready MVP baseline. |

