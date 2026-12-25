# Proposal

**Recorded afterwards.** This change was written on 2026-12-25, after its code, tests and review were done in #1615. It records what was done and why; it did not guide the work.

## Why

In select mode with `createInvalidTags: false`, a refused value is wiped instead of staying in the input to be corrected, and the value selected before is lost with it (#1589). Normal mode keeps the text (#1562), and the README promises it without an exception.

## What Changes

- `addTags()` (`src/tagify.js`) empties a select field only once there is a tag to show, or for an empty option. It used to do so before the validation.
- In an empty field the refused text stays in the input, and the field stays marked as invalid.
- While a value is selected, that value stays and shows its own text; the refused text is dropped, because the input is hidden then.
- The README row of `createInvalidTags` says so.

No mark is removed: none recorded this. Fifteen tests are added to `tests/select-mode.spec.js`.

## Breaking changes

A correct program can observe it. Line for the release notes, which the maintainer left to this change on 2026-12-25:

- In select mode, a value refused with `createInvalidTags: false` or `skipInvalid: true` no longer clears the selected value.

Also observable in select mode: a refused `addTags()` from code no longer clears the field, and `transformTag` and the listeners of `invalid` find the selected value in `tagify.value`, where it was already emptied.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: what a refused value and an empty option do to the selected one.

## Impact

- **Source**: `src/tagify.js` (`prepareNewTagNode`, `addTags`, `postUpdate`, `toggleScopeValidation`). `dist/` is rebuilt at the next release.
- **README**: the row of `createInvalidTags`.
- **Issues**: resolves #1589.
- **The open change `fix-select-mode-follow-ups`**: its code is on `next` already and none of its requirements conflicts with these. It touches the same ground in two places, see `design.md`.
