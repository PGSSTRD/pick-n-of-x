# Pick N of X

Offline React/TypeScript/Vite implementation of the Curious Reader "Pick N of X" MVP.

The game loads `content/lang/english/pick_n_x.json`, validates it, renders a randomized 3 by 3 board, retains found targets, expires foil feedback, and advances through levels `001`, `002`, and `003`.

## Development

```cmd
npm.cmd ci
npm.cmd run dev
```

Optional build-time settings:

```text
VITE_TRIALS_PER_LEVEL=1
VITE_SUB_APP_ID=pick-n-of-x
```

The configured trial count is a strict release requirement. Production content is blocked rather than silently repaired when it does not match.

## Verification

```cmd
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run test:e2e
npm.cmd run audit:offline
npm.cmd run package
npm.cmd run test:packages
```

The E2E test uses Chromium's `--allow-file-access-from-files` flag to emulate the Curious Reader WebView's local-file behavior.

## Specifications

- [`docs/specs/PRD.md`](docs/specs/PRD.md)
- [`docs/specs/DEVSPEC.md`](docs/specs/DEVSPEC.md)
- [`docs/specs/UISPEC.md`](docs/specs/UISPEC.md)
- [`docs/specs/TESTSPEC.md`](docs/specs/TESTSPEC.md)

## Current content status

The supplied JSON passes strict validation when `VITE_TRIALS_PER_LEVEL=1`:

- Level 001 has four uppercase `A` targets and five unique foils.
- Level 002 has four mixed-case `A/a` targets and five unique foils.
- Level 003 has three `cat` targets and six unique foils.
- Every referenced object and grid position is valid.

Confirm final deployment values, media assets, the approved trial count, the engine slug, and `sub_app_id` before release.
