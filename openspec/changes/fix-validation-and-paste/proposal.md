# Proposal

## Why

Four settings or actions of normal mode do not do what the README says they do, and the maintainer confirmed each as a defect:

- **A `pattern` given as a string is ignored.** The README types `pattern` as "String/RegEx", but only a RegExp setting and the field's `pattern` attribute validate; with `pattern: '^a'` every value is accepted. Decision 7 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`: "A string validates like the attribute".
- **`createInvalidTags: false` clears the refused text** (#1074). The README: "Otherwise, keep the editable input and do not create tags from it". No tag is created, but the typed text is cleared, so the user has to type it again to correct it. Decision 6: "No tag is created and the text stays in the input".
- **Pasted lines become one tag that holds the line breaks** (#267). The README's features: "Can paste in multiple values: `tag 1, tag 2, tag 3` or even newline-separated tags". Decision 8: "One tag per line".
- **Text pasted into a tag that is being edited is saved joined with the delimiter** (#1131). The tag shows `abold` while it is edited, and is saved as the one value `a,bold,`. Rows deferred 1.3 and 3.4 of `scenarios.md` (decision 49: a defect, as the row describes).

Two of the four are regressions: `createInvalidTags` worked until a refactoring of 2024, and pasted lines were split until 2021, when the paste handler started to give the text to `addTags` directly. The paste into an edited tag has been joined with the delimiter since the fix of #1131 in 2022 made it insert plain text. A string `pattern` was never converted; the maintainer's `roadmap.md` notes it.

## What Changes

Five patches, one per cause, in `src/tagify.js` and `src/parts/events.js` (21 lines added and 5 removed in all), with one line of `README.md` and one new test:

1. **A `pattern` string validates.** `applySettings` compiles a string `pattern` with `new RegExp()`, as it already does for the attribute. Not in mix mode, where the string is the character that starts a tag and is read as a string on purpose. The `pattern` row of the README's settings says so (decided by the maintainer on 2026-12-06).
2. **`createInvalidTags: false` keeps the refused text.** `prepareNewTagNode` returns the refused text instead of nothing, and `addTags` collects it and puts it back in the input, as it did before the refactoring.
3. **Each pasted line is split on its own.** The paste handler cuts the pasted text at its line breaks before it gives it to `addTags`, which splits each line by the `delimiters`.
4. **A paste into an edited tag joins the text around it.** After the pasted text is inserted, the tag's text nodes are merged, so that reading the text no longer takes each piece for a line of its own.
5. **The caret is left after text pasted into an edited tag.** Today the pasted text stays selected (Chromium, Firefox), so the next key replaces it; in WebKit a paste in the middle sends the caret to the end. No mark records it; the maintainer decided on 2026-12-06 to fix it here, with as little code as possible. A new test, with two cases, asks for it.

Ten expected-failure marks are removed. They mark 12 tests:

- `tests/validation.spec.js`, the row "a value that does not match `pattern` given as a string" of the table `rules` (two marks, four tests):
  - "a refused value › a value that does not match `pattern` given as a string, typed, adds no tag, fires "invalid" with the reason and leaves the input empty", and the same "…, pasted, …" and "…, given to addTags(), …"
  - "a refused value › a value that does not match `pattern` given as a string, in the initial value, becomes no tag"
- `tests/validation.spec.js`, the row "a string setting" of the table `cases`: "`pattern` › given as a string setting, refuses a value that does not match"
- `tests/validation.spec.js`: "with `createInvalidTags: false` a refused value stays in the input"
- `tests/validation.spec.js`: "#1074 with `createInvalidTags: false` a value that does not match `pattern` creates no tag and stays in the input"
- `tests/paste.spec.js`: "pasting several lines adds one tag per line"
- `tests/paste.spec.js`: "pasting as tags › pasting three lines into an empty field adds one tag per line"
- `tests/paste.spec.js`: "pasting as tags › #267 pasted lines of e-mail addresses become one tag each, and a repeated one is refused"
- `tests/paste.spec.js`: "#1131 text and markup pasted into a tag being edited are inserted as plain text, and the tag keeps one value"
- `tests/edit-tags.spec.js`: "text pasted into a tag being edited is inserted as plain text at the caret"

The new test, in `tests/edit-tags.spec.js`, is one table with two rows: "text pasted into a tag being edited, at the end, leaves the caret after it" and "…, in the middle, …".

Issues: #267, #1074, #1131. No setting, method, event or class name changes, and no default.

**Can a correct program observe the difference?** Yes, in each of the five:

- a program that gives `pattern` as a string now has its values validated, and refused when they do not match: a breaking change, as the maintainer decided on 2026-12-06;
- with `createInvalidTags: false`, Tagify's input keeps the refused text after Enter, a paste or a blur (and `tagify.state.inputText` holds it);
- pasting lines fires one `add` per tag and gives one tag per line;
- a tag edited with a paste is saved with the text it shows, and a key typed after the paste goes after the pasted text.

The lines for the release notes, as the maintainer decided on 2026-12-06 (the wording to be confirmed, task 7.2):

> **Breaking change**
>
> - A `pattern` given as a string now validates, like the `pattern` attribute: it is turned into a RegEx without flags. Before, it was ignored and every value was accepted. Check that a string `pattern` of yours accepts the values you expect.
>
> **Fixes**
>
> - With `createInvalidTags: false`, a refused value stays in the input, as documented, instead of being cleared (#1074).
> - Pasted text is split into tags at its line breaks as well as at the delimiters (#267).
> - Text pasted into a tag that is being edited is saved as it shows, instead of being joined with the delimiter, and the caret is put after it: the pasted text no longer stays selected, to be replaced by the next key (#1131).

## Capabilities

### New Capabilities

- `validation`: how a `pattern` validates a new value, and what happens to a refused value when `createInvalidTags` is `false`.
- `paste`: how pasted text becomes tags, and how a paste into a tag being edited changes it.

### Modified Capabilities

None.

## Impact

- **Source**: `src/tagify.js` (`applySettings`, `prepareNewTagNode`, `addTags`) and `src/parts/events.js` (`onPaste`, `onEditTagPaste`). `dist/` is rebuilt at the next release as usual; this change does not commit it.
- **Tests**: the ten marks above are removed, and in `tests/validation.spec.js` the two tables lose their column of defects, which then holds nothing. No assertion changes (the 12 tests are the specification). One test is added for patch 5, a table of two cases that fails without it. The titles of the existing tests do not change, so `written/` and `check-scenarios.mjs` need nothing.
- **Records**: four rows in "Fixed since" of `decisions.md` in `openspec/changes/archive/2026-12-05-overhaul-test-suite/`.
- **README**: one sentence added to the `pattern` row of the settings (patch 1), as the maintainer decided: a String is turned into a RegEx without flags, as the attribute is, and in mix mode it is what starts a tag. The rows of `createInvalidTags` and the features line on newline-separated pasting already say what the code now does.
- **Users**: as listed under "Can a correct program observe the difference?". In select mode, pasting several lines selects each line in turn and keeps the last, as pasting several values with a delimiter already does.
- **Seen on the way, not fixed here** (measured; `design.md`, "What the fix does"):
  - With `createInvalidTags: false`, typing a delimiter after a refused value still clears it (left out by the maintainer on 2026-12-06), and a refused value that is not created fires no `invalid` (row validation 1.15 leaves that open).
  - With `createInvalidTags: false`, several refused values go back to the input joined with `delimiters` as written: for `delimiters: ',| '` that is the text `,| `.
  - In mix mode, with `createInvalidTags: false`, a refused value given to `addTags()` throws, before and after this change (with another message).
  - A line break inside text pasted into an edited tag becomes a delimiter when the edit ends (`aX,Y`), as today.
  - With `pasteAsTags: false`, pasted lines stay in the input, and Enter makes one tag that holds the line breaks, as today.
- **Depends on** nothing open. The change `fix-event-and-api-defects` is merged into `next` and not yet archived; this change was planned and proven on top of it (`origin/next` at `3016135`). The change `fix-browser-differences` is open for two maintainer tasks only.
