# Proposal

## Why

In mix mode, what Tagify does with the text typed after the pattern character goes wrong in four ways, recorded by five marks (`test.fail`) in `tests/mix-mode.spec.js`:

1. `@` directly after a letter opens the suggestions, so an e-mail address does too (#1345), and a pasted `me@stan.com` becomes a tag. Decision 12 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` says that `mixTagsAllowedAfter` decides where a tag may start.
2. Enter does nothing after a value that became no tag, such as `meet @ noon`.
3. A list shown within 100 ms after the previous one closed takes no key and no click.
4. With `duplicates: true`, a value that is a tag already is not offered (#366).

The first has two marks, one for typing and one for pasting.

Before any code was changed, 120 scenarios around these four were run on today's code in Chromium, Firefox and WebKit: 75 failed and 45 passed. They showed that the causes reach further than the marks:

- The third happens **in normal mode too**: after a tag, a quickly typed `b` and Enter add `b` and not the suggestion `bbb`.
- The typed value is remembered after its pattern character was deleted. `addTags()` then puts the tag in `tagify.value` but not in the field.
- A `beforeKeyDown` hook that answers later gets two line breaks from one Enter, and one that rejects Enter does not stop it.
- A delimiter typed after a value puts the tag in `tagify.value` but not in the field when the list is open (#1249, open since 2023, no mark).

## What Changes

Five patches in `reference/`, one commit each, every one with its tests. They apply in this order:

| Patch | What it does | Marks removed |
|---|---|---|
| `01-where-a-tag-may-start` | Typing and pasting share one rule for where a tag may start | 3: the test of the second way types an e-mail address |
| `02-enter-after-a-typed-value` | Enter breaks the line unless the list can take it or is turned off, and a value that is no longer typed is forgotten | none left |
| `03-list-shown-again` | A list shown again within 100 ms works, in every mode | 1 |
| `04-duplicates-in-the-list` | `dropdown.includeSelectedTags` follows `duplicates` unless it is given | 1 |
| `05-typed-delimiter` | The tag made by a typed delimiter is put where it was typed | none (#1249) |

`06-records` updates the skills and the record of decisions.

We will know it worked when the five marks are gone, the 85 tests that the patches add pass (53 of them fail today), and the rest of the suite passes in the three engines and against the bundle.

## Breaking changes

A correct program can observe patches 01, 02 and 04. They ship in v5, and their lines for the release notes are in `design.md`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: where a tag may start, what Enter does, when a typed value is forgotten, and the delimiter.
- `suggestions-list`: a list shown again at once, and which values it offers with `duplicates`.

## Impact

- **Source**: `src/tagify.js`, `src/parts/events.js`, `src/parts/dropdown.js`, `src/parts/helpers.js`, `src/parts/defaults.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the rows of `pattern`, `mixTagsAllowedAfter` and `dropdown.includeSelectedTags`.
- **Issues**: resolves #1345 and #1249. #366 was closed without a fix, and is fixed here.
- **The change `fix-adding-and-refusing-values` (#1562)** touches the same files. A test merge of the two conflicts only in the line of `src/parts/events.js` that imports the helpers: keep the names of both.
