# Proposal

## Why

In mix mode the field is free text with tags inside it. A tag gets there in six ways: a suggestion chosen with a click or with Enter, a value typed after the pattern character and ended with a delimiter, `addTags()`, `addMixTags()`, and `injectAtCaret()` of a tag element (the README's FAQ recipe). `parseMixTags()` replaces the whole content with a saved text.

Adding is broken in five ways:

- **`addTags()` in a focused field throws** `IndexSizeError` when the list was never opened, or puts the tag on a new line at the end. Only the list (`dropdown.show()`) and the blur save the caret, and without a saved caret `appendMixTags` reads the caret's offset in a text node as an index among the children of the input (row 15 of "mix-mode, batch 1" of `scenarios.md`).
- **On a field that never had the focus the tag goes after the trailing `<br>`**, on a new line (decision 47, #709). The same for a tag given with a `prefix`, and for the FAQ recipe "Add a tag at *caret* position in *mixed mode*".
- **`mixMode.insertAfterTag` given as a Node breaks adding** (decision 42): the merge of the settings copies it into a plain object, and `insertBefore` throws.
- **The `add` event differs from the other modes.** A typed tag and a chosen suggestion give in `detail.tag` an internal `{tagElm, tagData, aggregatedInvalidInput}` object and no `index`; `addTags()` and `addMixTags()` fire one `add` with a list `detail.tags`.
- **`parseMixTags()` on a field that has tags** adds the new tags to `tagify.value` without emptying it: the old ones stay, a tag already there is written as raw text, and a tag that ends the text is dropped from `tagify.value` and from the field at once.

Five marks (`test.fail`) record these on `next`:

- `tests/mix-mode.spec.js`: "\`mixMode.insertAfterTag\` given as a Node is what follows a tag made of a suggestion"
- `tests/mix-mode.spec.js`: "addTags() › adds the tag at the caret of the focused field, and fires "add" once"
- `tests/recipes.spec.js`: "FAQ: Writing to tagify textarea, parseMixTags() of a saved text on a textarea that already holds the saved text shows its text and its tags" (the defect of one row of a table)
- `tests/recipes.spec.js`: "FAQ: Add a tag at *caret* position in *mixed mode*, in a field never focused the tag and a space go right after the text"
- `tests/events.spec.js`: "in mix mode, "add" gives the tag element and the data of the tag, for a tag chosen from the list and for one added with addMixTags()"

The plan commit adds 17 tests to `tests/mix-mode.spec.js` and `tests/events.spec.js`, all marked: each fails on today's code in Chromium, Firefox and WebKit. It also gives "#709 adds a tag at the end of a field that never had the focus" the assertion of decision 47 and a mark, and corrects a no-break space in the expected field of the marked "adds the tag at the caret of the focused field" (`design.md`, "Evidence"). The maintainer took the six recommendations on 2026-12-17 (`design.md`, "Answers of the maintainer").

## What Changes

`reference/01-fix.patch` changes `src/tagify.js` and `src/parts/events.js`, removes 10 `test.fail` calls, and narrows an eleventh to Chromium:

- **`applySettings`** keeps a Node given as `mixMode.insertAfterTag`, as it keeps `dropdown.appendTarget`; **`insertAfterTag()`** inserts a copy of the setting's Node after each tag.
- **`appendMixTags`** inserts at the caret of the moment when the selection is in the input and no caret was saved; otherwise at the end of the text, before the trailing `<br>`. It fires `add` once for each added tag with `{tag, index, data}`, and none for what `injectAtCaret()` inserts.
- **`prefixedTextToTag`** appends before the trailing `<br>`, writes the field after the node that follows the tag is inserted, and fires `add` with `{tag, index, data}`.
- **`parseMixTags`** empties `tagify.value` before it writes the content.
- **`onInputDOMChange`** removes the last tag for a removed `<br>` only when that `<br>` came right after the tag, so a content replaced as a whole keeps its last tag.

`reference/02-records.patch` adds the row to "Fixed since" of `decisions.md`, updates five rows of `README.md` (`addMixTags`, `injectAtCaret`, `parseMixTags`, the `add` event, `mixMode.insertAfterTag`) and the paragraph "Adding" of `.agents/skills/tagify-internals/MIX-MODE.md`.

We will know it worked when the marked tests pass in the three engines and `pnpm run test:fix` proves it. 12 marks are on `next` today, 19 after the plan commit, and 9 will remain.

## Breaking changes

A correct program can observe them. They ship in v5, and the lines for the release notes are in `design.md`:

- In mix mode `add` fires once for each tag, with `detail.tag` the element, `detail.index` and `detail.data`; `detail.tags` is gone.
- `injectAtCaret()` fires no `add`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: how tags are added and what `add` gives.

## Impact

- **Source**: `src/tagify.js` (`applySettings`, `insertAfterTag`, `parseMixTags`, `appendMixTags`, `prefixedTextToTag`) and `src/parts/events.js` (`onInputDOMChange`). `dist/` is rebuilt at the next release as usual.
- **README**: five rows (above).
- **Issues**: none open is resolved. #709 is closed; #983 and #1197 were read and are about other things (the trailing line break, a custom `dropdown.show()`).
- **React wrapper** (`src/react.tagify.js`): unchanged; an `onAdd` prop that read `e.detail.tags` in mix mode gets `e.detail.tag` and `e.detail.data` instead.
