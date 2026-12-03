# Pick N of X - Test Specification

**Document:** TESTSPEC  
**Version:** 1.0  
**Status:** Baseline  
**Date:** 2026-12-03

This specification verifies `PRD.md`, `DEVSPEC.md`, and `UISPEC.md`. Tests shall not redefine product behavior.

## 1. Quality gates

A release candidate is not ready until all gates pass:

1. install from lockfile;
2. strict TypeScript type-check;
3. lint/static checks;
4. unit tests;
5. content validation;
6. React component and accessibility tests;
7. integration and `file://` E2E tests;
8. offline/build audit;
9. ZIP integrity tests;
10. Curious Reader event-contract tests;
11. human pedagogy, privacy, architecture, and packaged-media review.

The current engine may be developed and tested with valid fixtures while the supplied production JSON still fails release validation.

## 2. Required tooling

- TypeScript strict mode;
- React and React DOM;
- Vite;
- Vitest;
- React Testing Library and user-event;
- Playwright;
- an automated DOM accessibility checker;
- Node.js ZIP inspection.

Suggested commands:

```powershell
npm ci
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
npm run audit:offline
npm run package
npm run test:packages
```

The default test suite shall not require network access. Curious Reader CMS/container verification is a separate staff acceptance gate.

## 3. Traceability matrix

| Source requirements | Tests |
| --- | --- |
| PR-FR-01 through PR-FR-06 | T-PROG-001 through T-PROG-005, T-CONT-010 through T-CONT-015 |
| PR-FR-07 through PR-FR-12 | T-SEL-001 through T-SEL-010, T-UI-003 through T-UI-007 |
| PR-FR-13 through PR-FR-19 | T-PROG-006 through T-PROG-014, T-UI-008 through T-UI-010 |
| PR-FR-20 through PR-FR-24 | T-CONT-001 through T-CONT-020 |
| DEV-DATA-01 through DEV-DATA-18 | T-CONT-001 through T-CONT-020 |
| PR-UX-01 through PR-UX-08 | T-UI-001 through T-UI-020, T-A11Y-001 through T-A11Y-010 |
| PR-NFR-01 through PR-NFR-11 | T-OFF-001 through T-OFF-018, T-PKG-001 through T-PKG-010 |
| UI-01 through UI-09 | T-UI-001 through T-UI-020 |
| Reporting module | T-EVT-001 through T-EVT-015 |

## 4. Test fixtures

### 4.1 Required JSON fixtures

Create:

- `valid-mvp.json`: all three levels, at least three authored trials per level, all rule variants, target counts spanning 2 and 7;
- `valid-single-trial.json`: one valid level `001` trial with four targets;
- `valid-upper-lower.json`: valid level `002` trial with upper/lower targets;
- `valid-word.json`: valid level `003` trial with repeated three-letter words;
- `malformed-json.txt`;
- `missing-root-array.json`;
- `duplicate-object.json`;
- `missing-object-reference.json`;
- `empty-stimulus.json`;
- `invalid-level.json`;
- `invalid-trial-id.json`;
- `decimal-target-count.json`;
- `target-count-out-of-range.json`;
- `target-array-string.json`;
- `target-array-length-mismatch.json`;
- `invalid-grid-length.json`;
- `invalid-position.json`;
- `duplicate-position.json`;
- `missing-position.json`;
- `duplicate-foil.json`;
- `wrong-rule-uppercase.json`;
- `wrong-rule-mixed-case.json`;
- `wrong-rule-word.json`;
- `invalid-path.json`;
- `incomplete-levels.json`.

Fixture generation shall be explicit. Tests shall not silently mutate or repair production content.

### 4.2 Media fixtures

Provide:

- a valid very short WAV/MP3 positive clip;
- a valid very short WAV/MP3 negative clip;
- an intentionally undecodable mock/buffer;
- a one-pixel valid local SVG/image where image stimuli are used.

Use resolver/mocks where decoding is platform-sensitive, but keep one direct browser offline audio test.

### 4.3 Randomness

Provide:

- `SequenceRandomSource` for exact permutations;
- invalid random sources returning `-1`, `1`, `NaN`, and `Infinity`;
- a seeded deterministic generator for repeated statistical sanity checks.

Never assert a particular implementation of `Math.random`.

## 5. Content tests

### T-CONT-001 - Valid normalization

Parse `valid-mvp.json`.

Assert:

- IDs remain normalized strings;
- integer strings normalize to integers;
- `objectsById` is unique and indexed;
- `trialsByLevel` contains levels 001-003;
- positions are integer `[row, column]` pairs;
- no raw numeric strings remain in the normalized model.

### T-CONT-002 - Root shape

Reject absent, null, non-object, or non-array roots and absent arrays.

### T-CONT-003 - Duplicate object ID

Reject duplicate `"p"`-style definitions with a DEV-DATA-02 diagnostic.

### T-CONT-004 - Empty values

Reject blank/whitespace object IDs, stimuli, and trial IDs.

### T-CONT-005 - Numeric normalization

Accept complete base-10 integer strings and numbers. Reject whitespace-only, decimal, exponent, signed-plus, hexadecimal, partial, `NaN`-like, and malformed values.

### T-CONT-006 - Level mapping

Accept 001, 002, 003 after numeric normalization. Reject every other level and an unknown non-numeric level.

### T-CONT-007 - Trial identity

Reject duplicate `(level_id, trial_id)` and permit the same `trial_id` only when paired with a different level.

### T-CONT-008 - Target count range

Accept 2 and 7. Reject 0, 1, 8, 9, negative, and non-integer counts.

### T-CONT-009 - Target array type

Reject the string `"cat"`; require an array.

### T-CONT-010 - Target array integrity

Reject empty arrays, unknown object IDs, and length mismatch. Accept repeated IDs that represent repeated target occurrences.

### T-CONT-011 - Nine objects

Reject 0-8 and 10+ `obj_array` entries. Accept exactly nine.

### T-CONT-012 - Complete positions

Reject any coordinate not in row/column 0-2 and reject omitted, repeated, decimal, negative, or malformed positions.

### T-CONT-013 - Reference integrity

Reject a grid `obj_id` missing from the object index.

### T-CONT-014 - Actual target count

For each rule, derive all matching cells and assert the count equals `target_array_size`. Reject too few or too many.

### T-CONT-015 - Foil uniqueness

Reject repeated non-target foil stimuli/IDs within one trial. Repeated target occurrences are allowed.

### T-CONT-016 - Uppercase rule

Level `001` accepts only an uppercase one-letter target class. Lowercase-only or multi-letter target evidence is invalid.

### T-CONT-017 - Mixed-case rule

Level `002` requires target stimuli representing one letter case-insensitively and includes both uppercase and lowercase target forms.

### T-CONT-018 - Word rule

Level `003` requires all target stimuli to normalize to one exact three-letter word. Reject different three-letter words as one target class and words of any other length.

### T-CONT-019 - Configured trial coverage

With configured `trialsPerLevel = Y`, reject missing levels or a level with fewer/more trials than `Y`.

### T-CONT-020 - Current production JSON diagnostic snapshot

Run the parser against the exact supplied `content/lang/english/pick_n_x.json`.

Assert diagnostics include at least:

- duplicate `object_id` `"p"`;
- unknown `"a"` object reference;
- duplicate `"t"` foil in trial 001;
- `"target_array"` string in trial 003;
- incomplete/invalid rule coverage;
- configured level coverage failure.

The test shall verify that diagnostics are surfaced and no corrected model is returned.

### T-CONT-021 - Path safety

Reject absolute `/` paths, URL schemes, `//host`, backslash root paths, `..`, encoded traversal, and resolved paths outside the build root.

### T-CONT-022 - Fingerprint

Equivalent whitespace/key-order-only source changes produce the same normalized fingerprint. A semantic target/cell/stimulus change produces a different fingerprint.

## 6. Rule and progression tests

### T-PROG-001 - Level rule map

Assert:

```text
001 -> same-uppercase-letter
002 -> same-letter-any-case
003 -> same-three-letter-word
```

Unknown IDs throw a controlled invariant error.

### T-PROG-002 - Uppercase equality

`A` equals `A`; `A` does not equal `a`; `A` does not equal `B`.

### T-PROG-003 - Mixed-case equality

`A` and `a` match; `A` does not match `B` or `b`.

### T-PROG-004 - Word equality

`cat` matches `cat`; `cat` does not match `bat`; case normalization policy for level 003 is verified and documented.

### T-PROG-005 - Invalid random source

Reject random source results outside `[0, 1)` before using them as array indices.

### T-PROG-006 - Nine-cell construction

For every valid fixture, runtime construction yields nine unique positions and exactly `targetCount` matching occurrences.

### T-PROG-007 - Shuffle

Given different deterministic random sequences, arrangements differ while the multiset of object occurrences and unique target count remain unchanged.

### T-PROG-008 - Target event count

Selecting each target exactly once produces one progress increment and one event per target.

### T-PROG-009 - Found-cell repeat

Repeat a found position during awaiting or feedback. Assert no extra event, no changed found count, and no repeated audio.

### T-PROG-010 - Foil repeat

Selecting the same foil on later accepted attempts emits one event per accepted attempt and never increments found target count.

### T-PROG-011 - Feedback lock

Dispatch two selection actions without a feedback-end action. Only the first is accepted.

### T-PROG-012 - Trial completion

After the last target, state becomes `celebrating`; `trial_completed` emits exactly once.

### T-PROG-013 - Trial progression

Celebration end advances to the next configured trial, then to the next level after the last current-level trial.

### T-PROG-014 - Session completion

The final level 003 trial advances to `complete`, emits one session event, and a refresh preserves completion until Restart.

## 7. Selection and feedback integration tests

### T-SEL-001 - Positive flow

Accept target -> found set grows -> positive audio starts -> found mark persists after feedback end.

### T-SEL-002 - Negative flow

Accept foil -> temporary position set -> negative audio starts -> position clears after feedback end -> target progress unchanged.

### T-SEL-003 - Audio event fallback

Never fire/resolve audio completion; bounded timer releases the feedback lock within the configured maximum.

### T-SEL-004 - Audio reject

Reject audio playback/decode. Assert a one-frame silent fallback/diagnostic, no thrown gameplay error, and visual feedback continues.

### T-SEL-005 - Timers cleaned

Unmount or advance a trial before a timer ends. Assert the old timer cannot mutate the new trial.

### T-SEL-006 - Rapid input

Dispatch mixed pointer and keyboard activations in one feedback frame. Assert at most one accepted action.

### T-SEL-007 - Non-displayed position

Reject a position absent from the nine-cell model with no event/state mutation.

### T-SEL-008 - Event order

For the final target, observable event order is selection, completed trial, then next state/level transitions as applicable.

### T-SEL-009 - Foil uniqueness

A valid constructed trial cannot contain equivalent foil stimuli.

### T-SEL-010 - Rule authority

Correctness uses `level_id` rule mapping, not ID equality alone. In particular, distinct upper/lower object IDs can both be correct on level 002.

## 8. Persistence tests

### T-PERSIST-001

Save mid-trial, reload, and restore the same level, trial, random cell order, and found positions.

### T-PERSIST-002

Reject corrupt JSON, unknown schema, wrong content fingerprint, invalid level/trial, impossible trial index, duplicate/unknown found positions, and malformed cell order.

### T-PERSIST-003

Throw independently from `localStorage.getItem`, `setItem`, and `removeItem`; gameplay continues in memory without runtime errors.

### T-PERSIST-004

`cr_user_id` does not occur in the saved value or storage key.

### T-PERSIST-005

Explicit Restart clears active state. A page reload alone does not restart a completed session.

## 9. Component and UI tests

### T-UI-001 - Loading

Initial loading state has text and no cell buttons.

### T-UI-002 - Nine-cell board

Awaiting state has exactly nine native buttons in row-major DOM order and a 3 by 3 CSS/grid contract.

### T-UI-003 - No instructions

Awaiting UI contains no written task prompt identifying the equivalence rule.

### T-UI-004 - Correct visual state

Selecting a target adds a check/icon plus accessible text and retains the state after audio end.

### T-UI-005 - Correct repeat

Selecting a found cell cannot replay sound or update progress/event counts.

### T-UI-006 - Negative visual state

Selecting a foil adds X/icon plus accessible text only to that cell; it clears after feedback end.

### T-UI-007 - Input lock

During either feedback state, a second button activation cannot be accepted.

### T-UI-008 - Celebration

Final target shows celebration, disables/inerts all grid actions, and delays advance until completion.

### T-UI-009 - Trial transition

Next trial keeps the 3 by 3 surface and resets found/temporary state.

### T-UI-010 - Completion

Final state shows heading and exactly one Start again action; no interactive grid is present.

### T-UI-011 - Content error

Invalid content shows UI-08 and zero answer buttons.

### T-UI-012 - Runtime error

Inject reducer/media-control invariant failure; UI shows Reload.

### T-UI-013 - Reporting isolation

Throw from bridge `postMessage`; gameplay feedback and progression continue.

### T-UI-014 - Storage isolation

Throw from storage; current and future trials remain playable.

### T-UI-015 - No non-goals

No points, score display, stars, timer challenge, leaderboard, menu, or later equivalence instruction is rendered.

### T-UI-016 - Reduced motion

With reduced-motion preference, no translate/scale/bounce/repeating animation runs; status/completion remains present.

### T-UI-017 - Focus

Keyboard focus is stable during selection, transitions to a stable point for the next trial, and moves to the completion/error heading.

### T-UI-018 - Keyboard activation

Enter and Space on each button create exactly one action under normal state.

### T-UI-019 - Responsive overflow

At 320 px portrait, 768 px, and short landscape viewports, assert no horizontal overflow and all nine cells/essential controls are visible.

### T-UI-020 - Status semantics

Feedback uses a polite status live region, not routine `alert`; content/runtime errors use appropriate headings.

## 10. Accessibility tests

### T-A11Y-001

Automated rule checks report no serious/critical violation in every UI state.

### T-A11Y-002

Every interactive control has an accessible name and role.

### T-A11Y-003

All state meaning includes icon/text and not color alone.

### T-A11Y-004

Automated geometry checks establish at least 44 by 44 CSS pixels for all nine cells and Restart/Reload controls.

### T-A11Y-005

Focus indicator is visible and has sufficient contrast in idle, found, foil, and disabled/inert contexts.

### T-A11Y-006

No keyboard trap exists; keyboard-only execution can play and complete a fixture session.

### T-A11Y-007

Contrast checks meet WCAG AA for all normal, focus, found, foil, and celebration text/control states.

### T-A11Y-008

Image stimuli have useful non-filename accessible descriptions without duplicate announcements.

### T-A11Y-009

Screen-reader smoke test verifies cell stimulus, row/column order, found/foil result, celebration, completion, and error/reload states.

### T-A11Y-010

At 200% browser zoom, essential game content is still usable without horizontal clipping.

## 11. Offline, build, and runtime tests

### T-OFF-001 - File-origin startup

Open extracted `index.html?cr_lang=english` from `file://` with network disabled. A playable state or controlled error appears within 10 seconds.

### T-OFF-002 - Zero external requests

Record requests. Only `file:`, `data:`, `blob:`, and `about:` are allowed, and zero HTTP(S)/WebSocket requests are attempted.

### T-OFF-003 - Relative paths

Inspect HTML, JS, CSS, and JSON for root-relative or absolute local asset paths and `origin + path` construction.

### T-OFF-004 - File loader

Assert the `file:` path uses `XMLHttpRequest` for JSON and binary assets and never calls `fetch`.

### T-OFF-005 - HTTP preview

HTTP development preview remains playable; it may use the same loader rather than a separate incompatible implementation.

### T-OFF-006 - Cache and service worker

Throw if `caches.open`, `navigator.serviceWorker.register`, or service-worker runtime execution occurs in standalone output.

### T-OFF-007 - Source maps and CDNs

No `.map` files, `.map` comments, remote `<script>`, remote font, or CDN dependency exists in standalone output.

### T-OFF-008 - Forbidden modules

Bundle audit shows no feature-flag SDK, GTM, Sentry/remote crash reporter, direct analytics SDK, dynamic network config, WebSocket/EventSource data path, or required network service.

### T-OFF-009 - Preload resilience

Reject one asset preload under `Promise.allSettled`; the app enters a controlled diagnostic or valid silent-audio path and never hangs.

### T-OFF-010 - Audio decode fallback

Corrupt/decode-failing audio produces no uncaught exception; feedback lock releases and a diagnostic is retained.

### T-OFF-011 - No bridge browser

HTTP/file browser without `ReactNativeWebView` produces no error and zero bridge attempt.

### T-OFF-012 - Local persistence

Save/reload a partial game from `file://`.

### T-OFF-013 - Console

Valid offline fixture run produces no uncaught exception or error-level console event.

### T-OFF-014 - Startup timeout

Simulate permanently unresolved mandatory loading. A controlled content/runtime error replaces loading at the bounded timeout.

### T-OFF-015 - Language handling

Missing `cr_lang` may default to English only for documented development preview; `english` works in packaged mode; any other/malformed value is controlled failure.

### T-OFF-016 - Rotation

Change viewport orientation mid-trial. State, found cells, and cell order remain unchanged.

### T-OFF-017 - No online gate

Mock `navigator.onLine = true` and block the network; gameplay still uses local files and does not attempt online fallback.

### T-OFF-018 - Root element

Built `index.html` includes `#root` before the script executes.

## 12. Event bridge tests

### T-EVT-001 - Outer transport

Exactly one JSON string is posted in this form:

```json
{
  "type": "cr_event",
  "payload": {}
}
```

### T-EVT-002 - Exact envelope

Envelope contains the documented fields. `payload_version` is 1 and `collection` is `user_sessions_data`.

### T-EVT-003 - Fresh UUID

Every envelope has a valid fresh UUID v4; no reused mock/random payload is emitted twice.

### T-EVT-004 - Opaque user

URL `cr_user_id` is sent exactly; absent value sends `""`; no fallback identifier is generated.

### T-EVT-005 - Stable sub-app

`sub_app_id` comes from one deployment config and is lowercase/stable for all event types.

### T-EVT-006 - Timestamp

Timestamp is UTC ISO-8601 and ends in `Z`.

### T-EVT-007 - Event data

Every `data` has snake-case `type` and `lang: "english"`.

### T-EVT-008 - Selection fields

`target_selected`/`foil_selected` include `level_id`, `trial_id`, `position`, `target_count`, and boolean `selected_target`.

### T-EVT-009 - Score consistency

Any event with `score` also has integer `max_score`; never send NaN/infinity.

### T-EVT-010 - Occurrence count

One target produces one `target_selected`; one foil produces one `foil_selected`; one completed trial produces one `trial_completed`.

### T-EVT-011 - Reload deduplication

Restoring found progress does not replay selection/completion events for already saved actions.

### T-EVT-012 - Error isolation

JSON serialization or `postMessage` throw cannot alter gameplay state or produce an uncaught error.

### T-EVT-013 - No queue/retry

Failed bridge delivery is not queued, retried, batched, or network-fallbacked.

### T-EVT-014 - Size

Every serialized message is under 16 KB and always under the 64 KB hard limit.

### T-EVT-015 - Serializable values

`data` contains no `undefined`, function, cycle, NaN, or Infinity.

## 13. Package tests

### T-PKG-001 - Engine ZIP root

Engine ZIP contains `index.html` at root and has no wrapping directory.

### T-PKG-002 - Tier separation

Engine ZIP has no `lang/`; English ZIP contains only `lang/english/...`.

### T-PKG-003 - Merge safety

Extracting engine then language produces no path overwrite.

### T-PKG-004 - Names

Files use `<engine>-core.zip` and `<engine>-lang-english.zip`; engine token uses approved lowercase slug.

### T-PKG-005 - Full language pack

Every path referenced by `pick_n_x.json` exists in the merged result, especially audio.

### T-PKG-006 - Offline merged play

Merged extracted engine + language content plays from `file://?cr_lang=english`.

### T-PKG-007 - Maps

No `.map` file or sourceMappingURL exists.

### T-PKG-008 - Relative references

All emitted HTML/CSS/JS/data references resolve from the extracted directory.

### T-PKG-009 - True formats

Each PNG/JPEG/WebP/WAV/MP3 is the actual format its extension claims.

### T-PKG-010 - Icon

Release handoff includes a separate true-PNG square tile icon, at least 192 by 192 px and preferably 512 by 512 px. It is not required inside the language ZIP.

## 14. Manual acceptance

The following require human sign-off on representative Android WebView and iOS WebView devices:

1. child can infer the pattern without written instructions;
2. uppercase, mixed-case, and same-word levels are pedagogically distinguishable;
3. positive and negative sounds are clear and age-appropriate;
4. found marks remain while foil marks disappear exactly when intended;
5. celebration is motivating but not intrusive and honors reduced motion;
6. the game is playable at low end-device performance and with poor/no connectivity;
7. touch, orientation, screen-reader, and 200% zoom checks pass;
8. event payloads appear once in the Curious Reader diagnostic log;
9. airplane-mode events sync through the container later, without the game making network calls;
10. production slugs, user privacy, media rights, and package contents are approved.

## 15. Release-blocked behavior

An implementation shall not mark a release ready if:

- production content validation fails;
- the current content file is silently replaced or "fixed" by runtime defaults;
- targets are inferred from the first object in `target_array`;
- duplicate foils are allowed;
- a 3 by 3 grid is not preserved;
- found targets disappear during a trial;
- foil highlights persist after audio completion;
- any external network request is attempted;
- the bridge is stubbed in the standalone build;
- package tiers overwrite each other;
- a required audio reference is missing.

## 16. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 2026-12-03 | Initial comprehensive verification baseline for the Pick N of X MVP. |
