# Design

## Context

`selectOption(elm, event, onSelect)` in `src/parts/suggestions.js` (line 334 on `origin/next` 40ab6df) adds the suggestion that was clicked, or chosen with Enter or Tab. It finds the item in `this.suggestedListItems`, which holds a whitelist string as the string when the list was opened without typed text, and as `{ value }` after typing.

Since #1543 (the change `fix-dropdown-defects`, cause 2, and its review follow-up) it reads the string out of either form and decides how to add it (lines 374 to 379):

```js
// a string of the whitelist (listed as `{value}` after typing) is split by its delimiters, typed or not (#208),
// unless `enforceWhitelist` allows only whole items
let item = isObject(tagData) ? tagData.value : tagData

if( !isMixMode && typeof item == 'string' && _s.whitelist.includes(item) )
    tagData = _s.enforceWhitelist ? {value: item} : item
```

A string goes to `addTags`, which splits it by `settings.delimiters`; `{ value }` is added whole. In select mode `addTags` calls `selectTag` once per part (`src/tagify.js`, the loop of `addTags`, "mode-select overrides"), and each part replaces the one before.

## The cause

Select mode takes the string path. Measured on 2026-12-11 in Chromium, `mode: 'select'`, `whitelist: ['Paris, France', 'Berlin']`, `Paris, France` clicked:

| | `origin/next` before #1543 (79bc8e3) | `origin/next` after #1543 (215d97d) |
|---|---|---|
| without typed text | `France` | `France` |
| `Par` typed first | `Paris, France` | `France` |

## Decision

Wrap the string as `{ value }` in select mode too, as for `enforceWhitelist`:

```js
tagData = _s.enforceWhitelist || _s.mode == 'select' ? {value: item} : item
```

The comment above gains "or select mode keeps one value". The patch is `reference/01-select-mode-whole-item.patch` (the source and the two tests).

Why: a select field holds one value, so splitting a chosen item can only lose part of it. The item is in the whitelist by definition, so it is valid whole. Both paths then agree, which was the reason the maintainer accepted the change in select mode on 2026-12-08 (`fix-dropdown-defects`, open question 5); they now agree on the whole item instead of on the last part.

Rejected:

- **Exclude select mode from the unwrapping** ("one more condition (`!isSelectMode`) in patch 2", the alternative named in open question 5 of `fix-dropdown-defects`). It restores the typed path only: without typed text `tagData` is still the bare string, `addTags` still splits it, and the older defect stays.
- **Revert cause 2 of #1543 in select mode only, by reading `tagData` as before**: the same result as the previous item.
- **Stop `addTags` from splitting in select mode** (in `src/tagify.js`). It would also change text that the user types with a comma and confirms with Enter, and values given to `addTags()` by code: wider than the defect, and not decided. See "Left out".

## Tests

`tests/select-mode.spec.js`, a new `test.describe('a whitelist item that holds a comma', …)` after the group "items that are objects", with a table of two rows like the one of #208 in `tests/add-tags.spec.js`:

- `a whitelist item that holds a comma, clicked in the suggestions without typed text, becomes the value whole`
- `a whitelist item that holds a comma, clicked in the suggestions after typing, becomes the value whole`

Each mounts `select` with `whitelist: ['Paris, France', 'Berlin']`, clicks the input, waits with `t.listReady()`, types `Par` or nothing, clicks `t.suggestion('Paris, France')` and asserts `t.expectTags('Paris, France')`.

Measured on 2026-12-11 (`tests/select-mode.spec.js`, Chromium, Firefox and WebKit, `--retries=0`): without the source part of the patch, 6 failed (the two tests in each engine), 183 passed, 3 skipped; with it, 189 passed, 3 skipped. Also with it, `tests/add-tags.spec.js` and `tests/dropdown.spec.js` together with `tests/select-mode.spec.js`: 768 passed, 3 skipped, so the #208 tests of normal mode and the `enforceWhitelist` tests still pass.

The titles name no issue: #208 is about normal mode, where the intended result is the opposite (two tags), and a `-g "#208"` that found both would mislead.

## Left out

- **Typed text with a delimiter in select mode** (`Paris, France` typed and confirmed with Enter, or `addTags('a, b')` from code): `addTags` splits it and the last part is selected. Not measured, not decided, and not a choice from the whitelist. Not in this change.
- **Mix mode**: excluded by `!isMixMode`, as before.

## Not verified

- **Desktop browsers**: everything ran in Playwright's builds.
- **The whole suite**: only the three spec files above ran before planning. Tasks 2.1 to 2.4 run the rest.
- **`fix-keyboard-follow-ups`**: planned in parallel on the local branch `fix/keyboard-follow-ups`, not yet on `origin/next`. Its edits of `src/parts/suggestions.js` (lines 57, 65, 134 and 194) leave `selectOption` alone, as checked on 2026-12-12; a later version of it may differ.
- **A whitelist changed after creation** (`tagify.whitelist = […]` or `settings.whitelist`): the test of `_s.whitelist.includes(item)` comes from #1543 and is unchanged here.

## Risks / Trade-offs

- **The maintainer accepted the opposite on 2026-12-08** → task 0.1 asks again, with the measurement. If they keep that answer, this change is dropped.
- **`fix-keyboard-follow-ups` also adds rows at the end of "Fixed since" in `decisions.md`** → whichever pull request is merged second resolves a one-line conflict there.
- **A page relies on the split in select mode** (a whitelist string meant as several values in a one-value field) → unlikely: only the last part ever survived.

## Release notes

> **Fixes**
> - In select mode, a whitelist item that holds a comma (or another delimiter) is selected whole when it is picked from the suggestions. Before, only its last part was selected.

## Migration Plan

One commit with the patch, then one commit with the row of `decisions.md` and `tasks.md`. Rollback: `git revert` of the fix commit.

## Open Questions

1. **Select mode keeps a whitelist string with a delimiter whole.** On 2026-12-08 you accepted that a whitelist string chosen in select mode is split by its delimiters, typed or not, from reasoning, not a measurement (`fix-dropdown-defects`, open question 5). Measured, the split leaves only the last part (`France` of `Paris, France`). (a) Wrap it as `{ value }` in select mode, as with `enforceWhitelist`: both paths select `Paris, France` (this change). (b) Keep the decision of 2026-12-08 and drop this change. *Recommendation: (a).*
   **Answer (maintainer, 2026-12-12):** (a).
2. **The release-notes line** under "Release notes": confirm or rewrite it. *Recommendation: as written.*
   **Answer (maintainer, 2026-12-12):** as written.
