# Pick N of X - User Interface Specification

**Document:** UISPEC  
**Version:** 1.0  
**Status:** Baseline  
**Date:** 2026-12-03

This document specifies the MVP user-facing surface. System behavior is authoritative in `DEVSPEC.md`; verification is in `TESTSPEC.md`.

## 1. Product surface

The MVP is one full-screen game surface. It contains:

1. a 3 by 3 machine/board region;
2. nine square interaction points;
3. transient positive/negative feedback;
4. a celebration transition;
5. completion and controlled error states.

It does not contain a menu, instructions, numeric score, progress bar that reveals the rule, text prompt, account controls, links, ads, or rewards.

## 2. Core layout

```text
+--------------------------------------------------+
|                    game region                  |
|                                                  |
|      +----------+----------+----------+          |
|      |  cell 0  |  cell 1  |  cell 2  |          |
|      +----------+----------+----------+          |
|      |  cell 3  |  cell 4  |  cell 5  |          |
|      +----------+----------+----------+          |
|      |  cell 6  |  cell 7  |  cell 8  |          |
|      +----------+----------+----------+          |
|                                                  |
|              transient feedback                 |
+--------------------------------------------------+
```

The visual treatment shall evoke one machine/board with nine interaction points, but no source image for "Unlock the Food" is required to reproduce the interaction.

### 2.1 Grid behavior

- exactly three columns and three rows while playable;
- equal-width square cells;
- consistent row and column gaps;
- DOM and reading order: row 0/column 0 through row 2/column 2;
- grid remains visible during correct and incorrect feedback;
- the grid may become inert while celebrating but remains geometrically stable.

### 2.2 Sizing

At 320 CSS pixels:

- outer padding at least 12 px;
- minimum cell target 44 by 44 px;
- preferred cell width 82-92 px when viewport permits;
- no horizontal scroll.

At 768 CSS pixels and above:

- board width is capped at 720 CSS px;
- vertical space centers the board while respecting device safe-area insets.

Landscape short-height views may reduce outer margins and gaps first. Cell touch targets and readable text shall not fall below the minimums.

## 3. Visual design tokens

Use a locally bundled font or a system font stack. No web font is required.

Suggested baseline tokens:

| Token | Value | Use |
| --- | --- | --- |
| `--canvas` | `#eef6fb` | page background |
| `--board` | `#ffffff` | machine/board surface |
| `--ink` | `#14213d` | text and outlines |
| `--cell` | `#f8fafc` | idle square |
| `--focus` | `#006d8f` | keyboard focus ring |
| `--found-bg` | `#dff3e5` | persistent correct state |
| `--found-border` | `#2f7642` | persistent correct outline |
| `--foil-bg` | `#fde8df` | temporary foil state |
| `--foil-border` | `#9a3412` | temporary foil outline |
| `--celebration` | `#f4b942` | celebration accent |

The values are implementation defaults, not a requirement to match unavailable source artwork.

## 4. Cell anatomy

Each cell is a native `<button>`.

Content may be:

- one uppercase/lowercase ASCII letter;
- one three-letter word;
- a future locally packaged image, if the normalized content explicitly names that stimulus type.

For text:

- center the stimulus;
- use bold readable text;
- choose responsive font size, never below 22 CSS px;
- preserve case exactly for the visible stimulus.

Each cell shall carry:

- `aria-label` naming the displayed stimulus and, after selection, its feedback state;
- no `aria-pressed` solely to represent a found square unless the complete control semantics warrant it;
- `disabled`/`aria-disabled` behavior while feedback or celebration locks interaction.

For an image stimulus:

- image has a meaningful alt description when the button has no equivalent text label;
- otherwise the image is decorative and the button label provides the concept;
- never use a filename as the accessible name.

## 5. State specification

### UI-01 Loading

Show:

- centered local loading indicator;
- text `Loading game…`;
- no grid or answer choices.

The state clears within 10 seconds into gameplay or a controlled error when opened from a packaged `file://` path.

Acceptance:

```gherkin
Given valid local English content
When the app starts
Then Loading game is shown until mandatory initial data is ready
And the first nine-cell trial replaces loading
And no external network request is attempted
```

### UI-02 Awaiting selection

Show:

- exactly nine cells;
- no written instruction;
- no explanatory target;
- idle styling on cells;
- persistent found styling on previously found targets.

Behavior:

- all not-found cells are interactive;
- found cells remain visible but do nothing when activated;
- first pointer/keyboard/assistive activation per feedback cycle is accepted.

Acceptance:

```gherkin
Given a playable trial
When the grid is visible
Then exactly nine semantic buttons are present
And there is no task instruction text
And every target/foil count matches validated content
```

### UI-03 Positive target feedback

On a matching target:

- play the positive local audio;
- immediately add persistent found styling;
- add a check mark/icon and an assistive text label;
- announce `Found` or an equivalent localized neutral status;
- keep every previously found square marked;
- lock other cells while feedback is active.

The selected target remains highlighted after audio ends and until the trial completes.

Acceptance:

```gherkin
Given a not-yet-found equivalent cell
When the child selects it
Then positive audio starts
And the cell receives a non-color-only found state
And that state remains after feedback ends
And only one event/progress increment is recorded
```

### UI-04 Negative foil feedback

On a non-matching foil:

- play the negative local audio;
- temporarily add foil styling and an X or equivalent icon;
- announce `Try another` or an equivalent neutral status;
- lock additional selections during active feedback;
- remove the foil styling immediately after the audio feedback ends.

The feedback must not reveal or mark an actual target unless the source-level acceptance later requires such a change.

Acceptance:

```gherkin
Given a foil cell
When the child selects it
Then negative audio starts
And only that cell receives temporary incorrect styling
And the styling disappears when feedback ends
And target progress is unchanged
```

### UI-05 Found-cell activation

Show the same persistent found state. Activating the cell again:

- has no score/event result;
- does not play duplicate positive audio;
- does not interrupt another feedback sequence.

Found buttons may be natively disabled if focus loss is managed. Otherwise use `aria-disabled="true"` and reducer-level no-op guards.

### UI-06 Celebration

When the last target is found:

- complete the positive sound/state;
- show a celebration animation over or around the board without covering all stimuli until feedback is complete;
- stop accepting cell input;
- announce a neutral completion status;
- advance to the next trial/level after the configured celebration duration.

Default animation is a brief scale/fade/confetti-like visual using CSS. A heavy animation library is unnecessary.

Acceptance:

```gherkin
Given the final unfound target is selected
When positive feedback completes
Then a celebration is displayed
And the trial is not advanced early
And the next trial follows once celebration completes
```

### UI-07 Complete

Show:

- heading `Activity complete`;
- neutral text such as `You found all the matching items.`;
- one `Start again` button;
- no automatic replay loop.

The completion state survives a reload unless the Restart action clears it.

Acceptance:

```gherkin
Given all configured level 003 trials are complete
When progression ends
Then the completion heading and Start again button are shown
And no grid remains interactive
```

### UI-08 Content error

Show:

- heading `This activity could not be loaded`;
- neutral text `The activity content is incomplete. Please ask a teacher or content administrator for help.`;
- zero answer buttons;
- no fabricated Continue action.

Development mode may show an expandable technical diagnostic list, including validation IDs and source paths. Production displays no raw stack or absolute filesystem path.

### UI-09 Runtime error

Show:

- heading `Something went wrong`;
- `Reload` control;
- no silent reset of progress.

Reporting, persistence, or a single optional media failure shall not by itself replace gameplay with this state.

## 6. Feedback status and motion

Use `aria-live="polite"` and `aria-atomic="true"` for transient feedback. Routine feedback shall not use `role="alert"`.

Reserve one small feedback area so feedback appearance does not move the grid.

`prefers-reduced-motion: reduce` shall:

- remove translation, scale, bounce, and repeating motion;
- replace celebration with a short opacity/outline change;
- retain required persistent state and equivalent status announcement.

## 7. Focus and keyboard behavior

- native buttons activate with Enter and Space;
- tab order follows DOM row/column order;
- after loading, focus may remain on the main game heading rather than forcing a random cell;
- during feedback, either retain focus on the selected button or move it to the feedback region without trapping it;
- when a new trial begins, focus moves to the first cell or to a stable trial heading;
- no focus trap exists;
- a 3 px minimum focus outline has adequate contrast and offset;
- disabled states remain visually distinguishable;
- error and completion headings receive focus on transition.

## 8. Audio behavior

Positive and negative feedback audio is mandatory for a release. The MVP may play short local feedback clips for every selection; there is no separate spoken instruction required.

- audio files shall be local relative MP3/WAV assets;
- one feedback sound plays at a time;
- negative highlight remains until `ended` or a bounded fallback timer;
- a failed audio decode does not crash or leave feedback locked;
- visual state remains understandable when device audio is unavailable.

## 9. Responsive and orientation behavior

- portrait and landscape shall be playable;
- browser/device rotation preserves the current trial state;
- no trial rerandomization occurs on resize or orientation change;
- the board keeps equal square dimensions;
- safe-area insets are respected;
- zoom up to 200% does not cause horizontal clipping of essential controls.

## 10. Accessibility contract

- semantic `<main>`, headings, status region, and buttons;
- each stimulus has an accessible name;
- no meaning relies only on color;
- found and foil icons include textual semantics;
- WCAG AA contrast for text, controls, focus, and states;
- no autoplaying speech instruction;
- reduced motion support;
- no keyboard trap;
- minimum 44 by 44 px tap targets;
- meaningful alternatives for any images.

## 11. UI traceability

| UI state | Requirements |
| --- | --- |
| UI-01 | PR-NFR-01, PR-NFR-02, PR-NFR-03 |
| UI-02 | PR-FR-01, PR-FR-02, PR-UX-01 |
| UI-03 | PR-FR-07, PR-FR-08, PR-FR-11 |
| UI-04 | PR-FR-09, PR-FR-10, PR-FR-12 |
| UI-06 | PR-FR-13 through PR-FR-17 |
| UI-07 | PR-FR-18 |
| UI-08 | PR-FR-24, PR-CR-01 through PR-CR-12 |
| UI-09 | DEV error-handling requirements |

## 12. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 2026-12-03 | Initial MVP UI baseline with 3 by 3 grid, persistent found state, temporary foil state, and offline/error states. |

