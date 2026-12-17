# Proposal

## Why

Text gets lost or changed on its way to becoming a tag (#1562):

1. With `createInvalidTags: false`, a refused value stays in the input after Enter, a paste or a blur (decision 6), but not after a delimiter: with the tag `a`, typing `a,` wipes the text.
2. `addTags(' ')`, `addTags([' '])` and `addTags([{ value: ' ' }])` throw in mix mode. `addTags([null])` throws in every mode.
3. Text pasted between typed characters becomes a tag in the wrong order: `X` pasted between `a` and `b` gives `abX`. A selected part that the paste replaced comes back: `X` over the `b` of `abc` gives `abcX`.

Two more were found while planning:

4. With `pasteAsTags: false`, typing on after a paste splits the text without a delimiter: `ab`, a pasted `X`, then `Z` gives the tags `ab` and `XZ`. The suggestions match the pasted text alone.
5. Several refused values go back to the input joined by the `delimiters` setting as it is written: `a,| b` with `",| "`, where the next key makes a tag `|`, and `a/[,;]/b` with the RegExp `/[,;]/`. A paste can do this today, and so can a suggestion that holds a delimiter; with 1 fixed, typing could too.

No test carries a mark for any of these.

## What Changes

| Patch | Source | What it does |
|---|---|---|
| `01-typed-delimiter` | `onInput`, `src/parts/events.js` | Clears the input before `addTags()`, asks `addTags()` to put a refused value back, and selects it |
| `02-joined-refused-values` | `addTags`, `src/tagify.js` | Joins several refused values by one delimiter |
| `03-nothing-to-add` | `normalizeTags`, `addMixTags`, `src/tagify.js` | Accepts a list that is empty or starts with `null` |
| `04-paste-at-the-caret` | `onPaste`, `src/parts/events.js` | Reads the text from the input after the paste |
| `05-paste-without-tags` | `onPaste`, `onEditTagPaste`, `src/parts/events.js`; `mergeTextNode`, new in `src/parts/helpers.js` | Joins the pasted text to the typed text, with the code that a paste into an edited tag already used |

We will know it worked when the 21 tests titled `#1562` pass in the three engines and against the bundle, with the rest of the suite.

Not a breaking change: the README already describes 1, and no correct program relies on the others. The lines for the release notes are in `design.md`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `validation`: a typed delimiter is one more way to confirm a value, and several refused values are joined by one delimiter, no longer by `delimiters` as written.
- `paste`: pasted text stays where it was pasted, with and without `pasteAsTags`, so typed text after the caret joins the last pasted line.
- `events-and-methods`: `addTags()` with nothing to add.

## Impact

- **Source**: the files in the table. `dist/` is rebuilt at the next release as usual.
- **README**: no change. The row of `createInvalidTags` already says what the code will do.
- **Records** (`06-records.patch`): a row in "Fixed since" of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, and two sentences of the skill `tagify-internals`.
