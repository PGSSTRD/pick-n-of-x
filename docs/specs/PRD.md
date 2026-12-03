# Pick N of X - Product Requirements Document

**Document:** PRD  
**Version:** 1.0  
**Status:** Baseline  
**Date:** 2026-12-03

## 1. Purpose

Pick N of X is an offline literacy game for Curious Reader. A child examines a 3 by 3 set of letter or word stimuli, discovers an equivalence pattern through trial and error, and selects every stimulus that belongs to the active equivalence.

This document is the stable, product-level source of truth for the MVP. It defines the what and why. `DEVSPEC.md` defines system behavior and implementation, `UISPEC.md` defines presentation and interaction states, and `TESTSPEC.md` defines verification.

## 2. Scope boundary

Only the **MVP Implementation** section of `GameSpecBrief` is in scope. The Better Implementation and Great Implementation sections are non-goals.

The MVP has three equivalence-rule levels:

| Level ID | Equivalence rule |
| --- | --- |
| `001` | Pick the same uppercase letter. |
| `002` | Pick the same letter in uppercase and lowercase. |
| `003` | Pick the same three-letter word. |

The product shall not silently add first-letter, prefix, suffix, timing, or other later-stage rules.

## 3. Product objective

The product shall help a child recognize:

- visual equivalence between identical uppercase letters;
- equivalence between uppercase and lowercase forms of one letter;
- equivalence between repeated three-letter words;
- the difference between matching stimuli and foils;
- a hidden pattern by using immediate positive and negative feedback.

No written instruction shall tell the child what to select.

## 4. Users

### 4.1 Primary user: learner

- A child using Curious Reader on an Android or iOS device.
- May have intermittent or absent connectivity.
- Discovers the rule from the stimuli and feedback rather than from a text explanation.
- Needs large, clear tap targets, immediate audio/visual feedback, and no account or menu flow.

### 4.2 Secondary user: content producer

- Supplies the English JSON and any media referenced by it.
- Needs deterministic content validation and a clear distinction between the engine and language content.

### 4.3 Release operator

- Builds and verifies the engine and English language ZIPs.
- Needs an offline-compliant build, package inspection, and documented Curious Reader integration behavior.

## 5. Product goals

| ID | Goal |
| --- | --- |
| PG-01 | Deliver the three-level MVP equivalence progression. |
| PG-02 | Present exactly nine selectable cells in a 3 by 3 grid for every trial. |
| PG-03 | Place between 2 and 7 equivalent target cells and enough unique foils to fill nine cells. |
| PG-04 | Let the child learn the rule from feedback without written instructions. |
| PG-05 | Run fully offline in the Curious Reader `file://` WebView. |
| PG-06 | Load English objects and trials from `content/lang/english/pick_n_x.json`. |
| PG-07 | Support a configurable number of trials per equivalence rule without changing code. |
| PG-08 | Report stable gameplay milestones through the Curious Reader bridge without game-side network I/O. |
| PG-09 | Be reproducible, type-safe, testable, and packageable from a clean checkout. |

## 6. Functional requirements

### 6.1 Trial surface

| ID | Requirement |
| --- | --- |
| PR-FR-01 | Each trial shall display exactly nine squares in a 3 by 3 grid. |
| PR-FR-02 | Each square shall display one resolved object stimulus. |
| PR-FR-03 | A trial shall contain `target_array_size` equivalent cells, where `2 <= target_array_size <= 7`. |
| PR-FR-04 | The other cells shall contain foils, and each foil stimulus shall be distinct from every other foil in that trial. |
| PR-FR-05 | The trial shall contain no duplicate grid position. |
| PR-FR-06 | The learner shall be able to tap any not-yet-completed square. |

### 6.2 Selection feedback

| ID | Requirement |
| --- | --- |
| PR-FR-07 | Selecting an equivalent target shall play positive audio and visibly mark that square as found. |
| PR-FR-08 | A found square's highlight shall remain visible until the trial is complete. |
| PR-FR-09 | Selecting a foil shall play negative audio and visibly mark that square temporarily. |
| PR-FR-10 | A foil highlight shall disappear after its associated negative-audio feedback ends. |
| PR-FR-11 | Tapping an already-found square shall not increment progress or duplicate events. |
| PR-FR-12 | Rapid taps shall not bypass the one-response-at-a-time feedback lock. |

### 6.3 Trial completion and progression

| ID | Requirement |
| --- | --- |
| PR-FR-13 | When every equivalent target cell has been found, the trial shall be completed. |
| PR-FR-14 | Trial completion shall play a celebration animation. |
| PR-FR-15 | The next trial shall begin only after the celebration completes or a reduced-motion equivalent transition completes. |
| PR-FR-16 | A level shall support a configurable `Y` trials using the same equivalence rule. |
| PR-FR-17 | Completion of the configured trials for one level shall advance to the next `level_id`. |
| PR-FR-18 | Completion of the final level shall display a completion state with an explicit restart action. |
| PR-FR-19 | Level selection shall be a function of `level_id`; components shall not infer a rule from trial content. |

### 6.4 Content and randomness

| ID | Requirement |
| --- | --- |
| PR-FR-20 | `target_array` shall identify the active equivalent objects for a trial. |
| PR-FR-21 | `target_array_size` shall agree with the number of target occurrences represented in the authored grid. |
| PR-FR-22 | `obj_array` shall define all nine objects and their grid positions. |
| PR-FR-23 | The engine shall randomize each authored trial's cell arrangement without changing which cells satisfy the rule. |
| PR-FR-24 | An engine shall not silently repair unknown objects, malformed coordinates, duplicate foils, or inconsistent target metadata. |

## 7. Content requirements

The canonical MVP content instance is:

```text
content/lang/english/pick_n_x.json
```

The file shall remain English-only for MVP.

| ID | Requirement |
| --- | --- |
| PR-CR-01 | The root shall contain `object_list` and `trial_list` arrays. |
| PR-CR-02 | Every `object_id` shall be a unique, non-empty string. |
| PR-CR-03 | Every object shall contain a non-empty `stimulus`. |
| PR-CR-04 | Every trial shall use a supported `level_id`. |
| PR-CR-05 | Every combination of `level_id` and `trial_id` shall be unique. |
| PR-CR-06 | `target_array_size` shall normalize to an integer from 2 through 7. |
| PR-CR-07 | `target_array` shall normalize to a non-empty array of valid object IDs. |
| PR-CR-08 | `obj_array` shall contain exactly nine entries with all nine positions in a 3 by 3 grid. |
| PR-CR-09 | Every referenced object ID shall exist exactly once in the normalized object index. |
| PR-CR-10 | All target occurrences shall be internally consistent with the selected level rule. |
| PR-CR-11 | Foil object IDs/stimuli may not duplicate one another within a trial. |
| PR-CR-12 | Object stimuli and media paths shall never require external network access. |

### 7.1 Current supplied-content status

The supplied JSON is syntactically valid after the trailing-comma correction, but it is not a valid MVP release content pack.

Known blockers that the validator shall report:

- `object_id` `"p"` is duplicated in `object_list`;
- `"a"` is referenced by trial `001` but is not defined in `object_list`;
- trial `001` has repeated foil `"t"`, violating foil uniqueness;
- trial `003` declares `target_array` as the string `"cat"` instead of an array;
- the three trials are assigned only once and do not define a configurable trial set for all three levels;
- level and trial IDs are strings while the conceptual source describes them as numbers; the parser may normalize integer strings but must not accept malformed numeric values;
- the supplied content does not show the required uppercase/mixed-case letter coverage clearly enough to prove the intended equivalence rule.

These findings make engine development and tests possible, but block a production release. The game shall never replace missing content with guessed letters, inferred targets, or fabricated objects.

## 8. UX and accessibility requirements

| ID | Requirement |
| --- | --- |
| PR-UX-01 | No written selection instruction shall be displayed. |
| PR-UX-02 | Every square shall be a semantic button with an accessible name. |
| PR-UX-03 | Each tap target shall be at least 44 by 44 CSS pixels. |
| PR-UX-04 | Positive, negative, and found states shall not rely on color alone. |
| PR-UX-05 | All game actions shall be operable with pointer, keyboard, and assistive technology. |
| PR-UX-06 | Feedback shall be announced without forcing focus away unexpectedly. |
| PR-UX-07 | Motion shall respect `prefers-reduced-motion`. |
| PR-UX-08 | The grid shall not overflow horizontally at a 320 CSS-pixel viewport width. |

## 9. Curious Reader and technical requirements

| ID | Requirement |
| --- | --- |
| PR-NFR-01 | The app shall be a client-only TypeScript and React application built with Vite. |
| PR-NFR-02 | Vite shall emit relative asset paths compatible with `file://`. |
| PR-NFR-03 | The app shall make no required runtime network request. |
| PR-NFR-04 | The app shall read `cr_lang` and `cr_user_id` from `window.location.search`. |
| PR-NFR-05 | The MVP supports only `english`; unsupported languages shall produce a controlled content error. |
| PR-NFR-06 | Reporting shall use `window.ReactNativeWebView.postMessage` and shall be a silent no-op outside Curious Reader. |
| PR-NFR-07 | Progress shall be stored in `localStorage`; storage denial shall not prevent play. |
| PR-NFR-08 | Packaging shall use Curious Reader Layout A: one engine ZIP and one English language ZIP. |
| PR-NFR-09 | The engine ZIP shall contain no `lang/` directory. The language ZIP shall contain only language-specific files. |
| PR-NFR-10 | The standalone output shall contain no service worker, source map, CDN dependency, remote analytics, remote error reporter, or required runtime network call. |
| PR-NFR-11 | Supported media are local MP3/WAV audio and PNG/JPEG/WebP/SVG images. |

## 10. Product metrics

The game shall support these measurements:

- sessions started and completed;
- trials started and completed;
- correct and incorrect selections;
- the level, trial, target count, and selected cell position;
- trial elapsed time in seconds;
- session elapsed time in seconds.

Only the opaque `cr_user_id` supplied by Curious Reader is used. The game shall not create or persist another user/device identifier.

## 11. Success criteria

A release candidate is complete only when:

- the complete `001 -> 002 -> 003` MVP progression is playable;
- every playable trial has exactly nine unique positions, 2-7 targets, and unique foils;
- the child receives positive audio/highlight and temporary negative audio/highlight as specified;
- all targets remain marked until trial completion;
- the celebration precedes the next trial;
- the current production JSON and all referenced local media pass validation;
- a clean build reaches a playable state from `file://` within 10 seconds while offline;
- offline testing observes zero external network requests and zero uncaught JavaScript errors;
- unit, integration, component, accessibility, offline, package, and event-contract tests pass;
- human reviewers approve pedagogy, privacy, architecture, and packaged assets.

## 12. Non-goals

The MVP excludes:

- first-letter and prefix equivalence rules;
- first-two-letter rules with or without same-first-letter foils;
- same-ending-character rules;
- timing challenges;
- written instructions;
- points, scores, stars, leaderboards, streaks, badges, maps, collections, accounts, purchases, or ads;
- multiplayer or teacher dashboards;
- speech recognition, generated speech, microphone, or camera access;
- non-English content;
- backend services and network synchronization;
- runtime correction of invalid JSON.

## 13. Dependencies and risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Current JSON is incomplete/inconsistent | Incorrect or unplayable trials | Strict validation and release-blocking diagnostics |
| Audio is absent or cannot autoplay | Feedback not understandable | Local preloading, explicit replay where needed, visual feedback, autoplay-safe handling |
| `file://` loaders differ from HTTP | Startup or media failure | XHR-based local loader and direct offline tests |
| Repeated target taps | Inflated progress/events | Found-cell guard and single-flight feedback lock |
| Repeated foils | Ambiguous challenge | Reject duplicate foils at validation time |
| Bridge absent in browser preview | Runtime exception | Type-checked silent no-op bridge adapter |
| Bridge call fails | Gameplay interruption | Fire-and-forget exception isolation |
| Random order makes tests flaky | Unreliable CI | Inject seeded random source into pure progression logic |

## 14. Source precedence and references

When project documents disagree:

1. `PRD.md` controls scope;
2. `DEVSPEC.md` controls behavior and architecture;
3. `UISPEC.md` controls presentation;
4. `TESTSPEC.md` controls verification.

External-source precedence:

1. only the MVP Implementation section of `GameSpecBrief`;
2. `pick_n_x.json` as the supplied content instance, subject to validation;
3. `ThirdPartySpec` for Curious Reader delivery and compatibility;
4. `SDAD` for specification-first structure, traceability, and change discipline.

References:

- SDAD: <https://medium.com/@guruduth.banavar/spec-driven-ai-development-engineering-discipline-for-the-ai-coding-era-22a678067b1c>
- ThirdPartySpec: <https://docs.google.com/document/d/1GHSxckarR4x6ERPmKJlM3IL34-3LuplQ/edit#heading=h.xbi1mcqif22u>
- GameSpecBrief: <https://docs.google.com/document/d/1tOO5ApZOej_d2BEaFEq_bpJM4kYSXp6t1X1H1eMmIeI/edit?tab=t.0>

## 15. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 2026-12-03 | Initial MVP-only baseline derived from the three supplied references and `content/lang/english/pick_n_x.json`. |

