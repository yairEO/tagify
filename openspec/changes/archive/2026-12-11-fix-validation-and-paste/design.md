# Design

## Context

See `proposal.md` for the motivation. Everything below was measured on 2026-12-06 in scratch worktrees of commit `3016135` (`origin/next`, with the change `fix-event-and-api-defects` merged), with `@playwright/test` and its builds of Chromium, Firefox and WebKit, the same results in the three engines unless stated. "Before" is the source of `next`; "after" is the five patches of `reference/`.

The five defects have five causes, in four functions. They share a theme, not code: each patch can be applied, reviewed and reverted alone (patch 5 only after patch 4, whose code it continues), and each removes only its own marks or brings its own test.

### 1. A `pattern` given as a string

**Cause.** `src/tagify.js`, `applySettings`: only the field's `pattern` attribute is compiled (`_s.pattern = new RegExp(input.pattern)`); a string setting stays a string. `validateTag` tests the pattern only when it is one (`_s.pattern instanceof RegExp`), so a string is skipped and every value passes. The maintainer's `roadmap.md` notes it: "Currently it may be a String (this fails "validateTag" method)".

**Mix mode reads the string on purpose.** In mix mode `pattern` is the character, or the alternatives, that start a tag (`/@/` by default). `onMixTagsInput` (`src/parts/events.js`) uses it with `split()`, which takes a string literally, and with `match()` and `replace()`; `validateTag` skips the pattern in mix mode. Two tests pin a string in mix mode: "a `pattern` given as a string works like the regular expression" (row mix-mode 5.13) and the paste of row deferred 2.11, fixed on 2026-12-04.

### 2. `createInvalidTags: false`

**Cause.** `src/tagify.js`, `prepareNewTagNode`: for a refused value it pushes the value into its own local array `aggregatedInvalidInput` and returns nothing. `addTags` skips the value (`if( !newTagNode) return;`) and never sees the array, so at its end `this.input.set.call(this, _s.createInvalidTags ? '' : aggregatedInvalidInput.join(_s._delimiters))` joins an empty array and clears the input. A second fault hides behind the first: `addTags` assigned each returned array instead of adding to it (`aggregatedInvalidInput = newTagNode.aggregatedInvalidInput`), so a valid value after a refused one would have emptied the list again.

**History.** Commit `e446b1d` (2022, #1074) added the setting with the array inside `addTags`, where it worked. Commit `2c12c02` (2024-02-12, "Refactored similar user-input-to-tag preparation logic") moved the code that prepares one tag into `prepareNewTagNode`, and the array with it.

**Where the text goes back.** Every path that ends with `addTags(…, true)`: Enter and Tab (`onKeydown`), the focus leaving the field (`onFocusBlur`) and a paste (`onPaste`). Typing a delimiter takes another path: `onInput` calls `addTags(value)` without `clearInput` and clears the input itself afterwards (`src/parts/events.js`, `if( this.addTags( value ) ){ this.input.set.call(this) }`), so there the refused text is still cleared. The maintainer decided on 2026-12-06 to leave that out of this change.

### 3. Pasted lines

**Cause.** `src/parts/events.js`, `onPaste`: with `pasteAsTags`, it prevents the browser's paste and calls `this.addTags(this.state.inputText + result, true)`. `normalizeTags` splits that string by `delimiters` alone (`","` by default), so the line breaks stay inside one value.

**History.** Line breaks were made delimiters in 2019 (`ebf9508` for #160, `f77ad60` for #267), in `input.normalize` (`src/tagify.js`), which replaces every line break with the first character of `delimiters`. That function reads Tagify's input after an `input` event. Since `pasteAsTags` came in (`f142d1b`, 2021, #826), a paste gives its text to `addTags` directly and never goes through `input.normalize`; row paste 1.4 of `scenarios.md` notes it.

### 4. A paste into a tag being edited

**Cause.** `src/parts/events.js`, `onEditTagPaste`, written for #1131 in 2022 (`49b83f9`) so that a paste inserts plain text: it inserts the pasted text as a new text node at the caret (`injectAtCaret`, `range.insertNode`). Inserting into the middle of a text node splits it, so the tag's text becomes three text nodes: `a`, `bold` and an empty one. When the edit ends, `onEditTagBlur` reads the text with `input.normalize`, which joins the text nodes with `\n` (written in 2019 for the `<br>` that Firefox put between pasted lines) and then turns every `\n` into the first delimiter: `a,bold,`.

The edited text, while it shows, is right (`abold`, no child element): only reading it is wrong.

### 5. The caret after a paste into a tag being edited

**Cause.** The same function. After `range.insertNode`, the selection spans the inserted text, and the `setRangeAtStartEnd(false, newNode)` that follows does nothing: its guard (`src/tagify.js`, "do not force caret placement if the current selection (focus) is on another element") returns when the selection's focus is an element outside Tagify's input, and here it is the tag's `<span>`. Measured in the three engines right after the handler: the selection is not collapsed and holds `bold`. So the pasted text stays selected and the next key replaces it: `a`, paste `bold`, type `Z` gives `a,Z,` today. With patch 4 alone, Chromium and Firefox give `aZ`; in WebKit, `normalize()` moves the caret to the end of the merged text, so a paste in the middle gives `aXbZ` instead of `aXZb`.

No mark records it, and no decision. The maintainer decided on 2026-12-06 to fix it in this change, and asked for as little code as possible, reusing what Tagify has.

## What the fix does

Measured with a scratch spec (not committed). "Before" was measured in Chromium only; the marked tests show that the four defects are the same in the three engines. "After" is the same in the three engines unless stated.

| Case | Before | After |
|---|---|---|
| `pattern: '^\\d+$'` given as a string, `createInvalidTags: false`, `abc` typed, Enter | the tag `abc` | no tag; the input holds `abc` |
| `pattern: '['` (not a regular expression), `addTags('x')` | the tag `x`, no error | the same |
| attribute `pattern="^a"` and setting `pattern: '^b'`, `addTags(['apple', 'banana'])` | the tag `apple` | the same |
| mix mode, `pattern: '@'` | `settings.pattern` is the string | the same |
| `createInvalidTags: false`, field `a`, `a` typed, a click outside | the input is empty | the input holds `a` |
| `createInvalidTags: false`, field `a`, `a,` typed (a delimiter) | the input is empty | the same (Open Questions) |
| `createInvalidTags: false`, `blacklist: ['bad']`, field `tag1,tag2`, `tag1, bad, ok` pasted | the tag `ok` added, the input empty, one `add`, no `invalid` | the tag `ok` added, the input holds `tag1,bad`, one `add`, no `invalid` |
| `createInvalidTags: false`, `delimiters: ',\| '`, field `a,b`, `a b c` pasted | the tag `c` added, the input empty | the tag `c` added, the input holds `a,\| b` (joined with the setting as written) |
| `createInvalidTags: false`, `a\nb\na` pasted into an empty field | one tag `a\nb\na` | the tags `a` and `b`; the input holds `a` |
| mix mode, `createInvalidTags: false`, `addTags([{ value: 'a' }])` twice | the second throws "Cannot read properties of undefined (reading 'tagElm')" | the second throws, from `appendChild` (seen on the way) |
| `a\r\nb\rc` pasted | one tag holding the line breaks | the tags `a`, `b`, `c` |
| `\na\n\n  \nb\n` pasted | one tag | the tags `a`, `b` |
| `x` typed, then `a\nb` pasted | one tag `xa\nb` | the tags `xa`, `b` |
| `a, b\nc` pasted | the tags `a` and `b\nc`; two `add` | the tags `a`, `b`, `c`; one `paste`, three `add`, one `change` |
| a whitelist of objects `{ value, id }`, `a\nb` pasted | one tag `a\nb`, without an `id` | the tags `a` and `b`, with the `id` of their whitelist items |
| select mode, `enforceWhitelist`, whitelist `foo`, `bar`, `foo\nbar` pasted | nothing selected | `bar` selected |
| `pasteAsTags: false`, `a\nb` pasted, then Enter | the input holds `a\nb`; Enter makes one tag `a\nb` | the same |
| edited tag `a`, `bold` pasted, a click outside | `a,bold,` | `abold`; `edit:start`, `edit:beforeUpdate`, `edit:updated` as before |
| edited tag `abc`, select all, `X` pasted, Enter | `,X,` | `X` |
| edited tag `a`, `X\nY` pasted, Enter | `a,X,Y,` | `aX,Y`: a line break inside the pasted text is still a delimiter (a non-goal) |
| edited tag `a`, `bold` pasted, `Z` typed, Enter | `a,Z,`: the pasted text stays selected and the next key replaces it | `aboldZ` (with patch 4 alone: Chromium and Firefox `aZ`, WebKit `aboldZ`) |
| edited tag `ab`, ArrowLeft, `X` pasted, `Z` typed, Enter | `a,Z,b` | `aXZb` (with patch 4 alone: Chromium and Firefox `aZb`, WebKit `aXbZ`) |
| edited tag `ab`, Home, `X` pasted, `Z` typed, Enter | not measured | `XZab` |
| edited tag `abc`, select all, `X` pasted, `Z` typed, Enter | not measured | `XZ` |
| edited tag `abc`, select all, Backspace, an empty paste, `Z` typed, Enter | not measured | `Z`, no error |

**The prototype.** The patches of `reference/` were applied in scratch worktrees of `3016135`:

- With the ten marks removed and no fix, the 12 tests fail in Chromium for the reasons their marks give: the five of the string `pattern` accept `B1` or `banana`, the two of `createInvalidTags` find the input empty, the three of pasted lines find one tag holding the line breaks, and the two of the edited tag find the value joined with commas.
- Groups 1 to 5 run as `tasks.md` says, on a clean worktree, in the three engines: each source part made exactly its marked tests pass unexpectedly (15, 6, 9 and 6), the new test of group 5 failed 5 times without its source part (at the end in Chromium and Firefox, `aZ`; in the middle in the three engines, `aZb` or `aXbZ`), and each group then passed.
- Then, with the five patches: `git diff --shortstat -- src tests README.md` printed `6 files changed, 48 insertions(+), 34 deletions(-)`; `pnpm exec playwright test` gave Chromium 989 passed, 18 skipped, and WebKit 980 passed, 27 skipped, each exit 0; `pnpm run test:dist` 990 passed, 17 skipped; both runs of `check-scenarios.mjs` exit 0; and `git grep -c "test.fail("` counts 80 marks. Firefox failed once: "a listener added with on("dblclick") gets the element, the index and the data of the tag" (`tests/events.spec.js`) timed out while the `page` fixture was being set up, before the test ran. Alone with `--repeat-each=20 --retries=0` it passed 20 times, and the whole Firefox suite run again gave 988 passed, 19 skipped, exit 0. It touches no code of this change; it may be a new flaky test under load, for `tagify-ci-and-prs` to watch.
- The five patches, applied with `git apply` in order on a clean worktree of `3016135`, give exactly the prototype's diff; the four first were also proven alone on the whole suite (Chromium 987 passed, 18 skipped; Firefox 986 passed, 19 skipped; WebKit 978 passed, 27 skipped; `pnpm run test:dist` 988 passed, 17 skipped).

**Not verified.**

- Desktop browsers and the real clipboard. Every paste in the tests and in the measurements is a `ClipboardEvent` dispatched by the page (`t.paste()`), which Tagify handles like a real paste; a real paste of lines copied from a text editor or a spreadsheet, and of rich text from a web page into an edited tag, was not tried (task 7.1).
- Patch 5 counts the caret's offset from the text node before the pasted one. The review found that a custom `tag` template whose editable element holds an element before the text made it throw `IndexSizeError`, because it collapsed the selection on `tagElm.firstChild`, that element; patch 8 collapses it on the text node that the merge keeps, and a test covers it. Not tried: edited text split into several text nodes before the paste (the merge then keeps the first of them, and the caret is not moved).
- Android and IME input. `onEditTagPaste` and `onPaste` were run only with the synthetic event.
- Mix mode: a string `pattern` keeps today's handling, and the paste of mix mode is a separate path (`convertPastedTextToMixTags`) that this change does not touch. Its tests pass.
- A `delimiters` setting given as a regular expression of several characters, with `createInvalidTags: false` and several refused values: they go back to the input joined with the setting as written (`_s._delimiters`), measured below; that the user finds this useful was not judged.

## Goals / Non-Goals

**Goals:**

- A `pattern` string validates in normal and select mode (`specs/validation/spec.md`).
- With `createInvalidTags: false` a refused value stays in the input after Enter, a blur or a paste (`specs/validation/spec.md`).
- A line break in pasted text ends a tag (`specs/paste/spec.md`).
- A paste into an edited tag is saved as it shows, and leaves the caret after the pasted text (`specs/paste/spec.md`).
- The ten marks disappear, one patch per cause, and the caret gets a test.

**Non-Goals:**

- Mix mode: a string `pattern` there, and pasting there.
- Typing a delimiter after a refused value with `createInvalidTags: false` (left out by the maintainer on 2026-12-06).
- `pasteAsTags: false`: pasted lines stay in the input as they are.
- Line breaks inside text pasted into an edited tag: they still become delimiters when the edit ends, as today.
- Rebuilding or committing `dist/`.
- Line breaks on the typing path (`input.normalize`, Enter and the blur with `pasteAsTags: false`): a later change of their own.
- The shadow DOM beyond what patch 9 must not break: Tagify claims no support for it, and no test is committed for it.

## Decisions

### 1. Compile a string `pattern` in `applySettings`, outside mix mode

Four lines before the attribute is read, so that the attribute still wins: `if( typeof _s.pattern == 'string' && _s.mode != 'mix' ) try { _s.pattern = new RegExp(_s.pattern) } catch(e){}`. `new RegExp(string)` without flags is what the attribute gets, and decision 7 says "A string validates like the attribute". A string that is not a valid regular expression stays a string and is ignored, as an invalid attribute is (the same `try`).

*Alternative rejected: compile in mix mode too.* Mix mode reads the string itself, and two of its tests pin that; compiling it changes `split()` from a literal to a regular expression there. It belongs to the change for mix mode, if anywhere.

*Alternative rejected: accept a string in `validateTag`.* It would compile the pattern on every validation, and `settings.pattern` would keep two types for every other reader.

The `pattern` row of the README's settings gets one sentence, as the maintainer decided on 2026-12-06: "A String is turned into a RegEx without flags, as the attribute is: `'^[a-z]+$'` works like `/^[a-z]+$/`. In *mix-mode* it is what starts a tag". It is in patch 1, so that the README changes in the same commit as the behaviour.

### 2. `prepareNewTagNode` returns the refused text

`return` becomes `return {aggregatedInvalidInput}`, and `addTags` adds what it gets to its own array, then skips the value when there is no tag element (`if( !newTagNode.tagElm ) return;`). This brings back what `e446b1d` did before the refactoring, with the smallest change to the contract of `prepareNewTagNode`: it still returns `undefined` for a value skipped by `skipInvalid`, and an object for everything else.

The two other callers, `addMixTags` and `prefixedTextToTag` (mix mode), read `.tagElm` without a check. With `createInvalidTags: false` a refused value threw there before and throws there after, with another message (measured below). Mix mode is out of scope; noted under "Seen on the way".

*Alternative rejected: pass the array into `prepareNewTagNode` through its `options`.* It works, but leaves the returned `aggregatedInvalidInput`, which no caller would read, as a trap.

*Alternative rejected: bring the code back into `addTags`.* It would undo the refactoring for one array.

### 3. Cut the pasted text into lines in `onPaste`

`this.addTags(this.state.inputText + result, true)` becomes `this.addTags((this.state.inputText + result).split(/\r\n|\r|\n/), true)`. `normalizeTags` already takes an array of strings: it splits each by `delimiters`, trims the parts, and drops the empty ones, so blank lines add nothing. Typed text still joins the first line (#668).

*Alternative rejected: replace each line break with the first character of `delimiters`, as `input.normalize` does.* The first character of the regular expression's source is not always a delimiter: for `delimiters: "\\.|,"` it is the backslash.

*Alternative rejected: add the line break to the default `delimiters`.* It changes a documented default, which `addTags()`, the initial value and the text given back by `createInvalidTags: false` (joined with `_s._delimiters`) all use.

*Alternative rejected: split line breaks in `normalizeTags`.* It would change `addTags()` with a string, and the loading of the original field, for every caller; decision 8 is about pasting.

### 4. Merge the text nodes of the edited tag after a paste

After the existing `injectAtCaret` and `setRangeAtStartEnd`, `tagElm.normalize()` (the DOM method; the parameter named `tagElm` is the editable text element) merges the adjacent text nodes and removes the empty ones. What the tag shows does not change; what is read from it at the end of the edit is now the same text.

Patch 4 leaves the caret as it is; patch 5 sets it (decision 5). They are two patches so that the fix of the marks can be read, and reverted, without the fix the maintainer added.

*Alternative rejected: change `input.normalize` to join text nodes without a separator.* It is also how Tagify's own input is read after every `input` event, and its `\n` stands for the `<br>` that Firefox puts between lines; changing it reaches every typing path.

*Alternative rejected: `document.execCommand('insertText')`.* It inserts into the text node and keeps the caret, but it is deprecated, and it fires `input`, which would add an `edit:input` event and a validation that today's paste does not run: behaviour beyond the marks.

### 5. Put the caret after the pasted text with `Selection.collapse()`

Patch 5 changes two lines of `onEditTagPaste` and adds one: before the merge, `caretOffset = (newNode.previousSibling?.length || 0) + pastedText.length`, the length of the text node before the pasted one (all the text before the caret, which the edited plain text holds in one text node; empty or missing at the start) plus the pasted text; after the merge, `window.getSelection().collapse(tagElm.firstChild, caretOffset)` in place of `this.setRangeAtStartEnd(false, newNode)`. It gives `aboldZ`, `aXZb`, `XZab` and `XZ` in the three engines, and after an empty paste into an emptied tag nothing is thrown and a key typed next still lands in the tag (measured; which node `collapse` got there was not looked at).

The maintainer asked for less code than the first prototype (14 lines, with a `Range` to count the offset and an early return for an empty paste), reusing what Tagify has. The helpers were tried first:

*Alternative rejected: `this.setRangeAtStartEnd(caretOffset, tagElm)` after the merge.* Its guard refuses a selection whose focus is an element outside Tagify's input, which is the edited tag: Chromium and Firefox still gave `aZ`, and WebKit `Z` for a paste at the start. Changing that guard reaches every caller of `setRangeAtStartEnd`.

*Alternative rejected: `placeCaretAfterNode(newNode)` before the merge (`helpers.js`, already imported by `events.js`).* Right in Chromium and Firefox, where the DOM standard moves the selection along with the merged text; WebKit moves it to the end of the merged text, `aXbZ`.

*Alternative rejected: Tagify's `injectAtCaret()` method.* It places the caret with `placeCaretAfterNode`, as above, and also updates `value` and the original field from the tags in Tagify's input, which is wrong while a tag is being edited.

### 6. Tests

The 12 marked tests are the specification and are not changed beyond removing their marks. In `tests/validation.spec.js` the tables `rules` and `cases` then have no row with a defect, so their column of defects, the `test.fail(!!defect, defect)` lines and the half of their comments that describes the column go (`reference/01-pattern-string.patch`), as the change `fix-tag-text-wrapping` did for the table `singleRow`. Their titles do not change.

Patch 5 adds one test to `tests/edit-tags.spec.js`, after "text pasted into a tag being edited is inserted as plain text at the caret": a table of two rows, "text pasted into a tag being edited, at the end, leaves the caret after it" (`a`, `bold`, `aboldZ`) and "…, in the middle, …" (`ab`, ArrowLeft, `X`, `aXZb`). It waits for the edited text to have the focus, as the test of #1131 does. Without its source part it fails five times (group 5).

No other test is added. The scenarios of the specs that no test covers were measured in the prototype; whether they get tests is task 7.3.

## Review follow-ups

The review of #1538 on 2026-12-06 led to patches 6 to 11, decided by the maintainer in rounds of questions the same day. Measured in the three engines on the branch, with a scratch spec (not committed) and with the committed tests.

### 6. The text that goes back is the stored value

**Cause.** `prepareNewTagNode` pushed `tagData.value`: the value after `transformTag`, and for a whitelist item its `value`, not the text the user typed and saw. **Fix.** `originalData[_s.tagTextProp] || originalData.value`: `originalData` is the copy made before `transformTag`. With `tagTextProp: 'name'`, choosing the suggestion `John` (the item `{ value: 'u1', name: 'John' }`) when that tag is already there gave `u1` in the input and now gives `John`; a typed `a` that `transformTag` turns into the duplicate `A` gave `A` and now gives `a`. Typed text that matches a whitelist item is not that item yet when it is refused, so typing `John` gave `John` before as well: the suggestion is the case that shows it.

### 7. Only the user's own text goes back

**Cause.** The end of `addTags` puts the refused text back for every call with `clearInput`, and `clearInput` is also passed by `loadOriginalValues` (the initial value, an outside change of the field), `dropdown.selectAll()` and user code. So the first version of patch 2 wrote text nobody typed into the input, on page load among others (`a,a` gave the tag `a` and the text `a`).

**Decision.** The maintainer chose (a) of three: only the user's paths keep the text, and the argument that says so is internal. `addTags( tagsItems, clearInput, skipInvalid, keepInvalidInput )`, with `keepInvalidInput` documented in the JSDoc as internal and left out of the README; the input gets `keepInvalidInput ? aggregatedInvalidInput.join(_s._delimiters) : ''`. `aggregatedInvalidInput` is empty unless `createInvalidTags` is `false`, so with the default nothing changes. The six calls that pass it: `onFocusBlur` (blur), `onKeydown` (ArrowRight with `autoComplete.rightKey`, Enter and Tab), `onPaste`, the list's Enter (`suggestions.js`, `onKeyDown`) and `selectOption`. 9 lines added and 8 removed.

*Alternatives rejected:* the same argument documented in the README (a public opt-in nobody asked for); an internal method `addUserTags()` that sets a flag in `state` around `addTags` (16 lines added and 7 removed, and an `add` listener that calls `addTags(x, true)` during a user path would see the flag and keep its text).

**The caret after a chosen suggestion.** With the text kept, a refused suggestion clicked in the list stayed in the input, but the caret was at its start in Chromium and WebKit: typing gave `Za`. The same happens on `next` with `clearOnSelect: false` (`b_`, a click on `b_1`, then `2` gave `2b_`). The cause is the `focus()` that `selectOption` calls from a timer, which puts the caret at the start of the input in those engines. One line after it, `isMixMode || this.setRangeAtStartEnd(false, this.DOM.input)`, puts it at the end in the three engines. Mix mode is left out: there the caret is placed after the new tag, and the line broke the mix-mode test of #1169 and #1109.

### 8. The caret on the text node that the merge keeps

**Cause.** Patch 5 collapsed the selection on `tagElm.firstChild`. With a template whose editable element starts with an element (`<span class="tagify__tag-text"><i>*</i>a</span>`), that is the `<i>`, and the offset counted in characters is beyond its children: `IndexSizeError`, uncaught, where the code before the change did nothing. **Fix.** `normalize()` merges the pasted text node into the text node before it when that one holds text, and otherwise keeps the pasted node: the selection is collapsed on that node, at the same offset. The same three lines, and the text node before the caret is all `normalize()` touches.

### 9. Tagify takes the caret and the focus from other elements

**Cause.** `setRangeAtStartEnd` (`src/tagify.js`) is how Tagify puts the caret at the end of its input after adding tags, loading the original field or choosing a suggestion. Its guard, "do not force caret placement if the current selection (focus) is on another element", read the selection's `focusNode` and returned only when it was an element outside Tagify's input. A caret in the text of another editable element has a text node as its `focusNode`, so the guard let it through, and the range of that selection was moved into Tagify's input. Chromium leaves the focus where it was, so the next key is lost; Firefox and WebKit follow the selection, so the focus moves into Tagify. The guard came with #1115 (`d112fa7`) and was narrowed for #1149 (`22c90ec`).

Measured before the patch, then after it:

| Case | Before | After |
|---|---|---|
| the caret in another editable element after `he` of `hello`, `b` written to the original field, `Z` typed | Chromium: `hello`, the key lost; Firefox and WebKit: the focus in Tagify, `Z` in its input | `heZllo`, the three engines |
| Tagify created on `a,b` while another editable element has the caret, `Z` typed | the same | `heZllo` |
| Tagify created on `a,b` while `world` of a paragraph is selected | the selection moved into Tagify's input (Firefox and WebKit: with the focus) | `world` stays selected, the focus on the page |
| `q` typed, a button that calls `addTags('x', true)` clicked | Firefox: the focus back in Tagify's input | the focus stays where the click left it (WebKit: on the page, and the caret where the typing left it, before and after) |
| `q` typed, another editable element clicked | Firefox: the focus back in Tagify, `Z` in its input | `Z` in the other element |

**Decision.** The guard reads the focus instead: `if( !this.DOM.scope.contains(this.DOM.scope.getRootNode().activeElement) ) return true`. The root node is the document, or the shadow root the field is in, whose `activeElement` is the element focused inside it (`document.activeElement` would be the shadow host, and Tagify would never place the caret there). For a field removed from the page the root node is the removed subtree, which has no `activeElement`, so the guard returns.

*Alternatives rejected:* `document.activeElement` (the shadow root, above); `state.hasFocus`, a timestamp that Tagify's own focus and blur handlers set in four places, which can be stale for a moment.

The full suite in the three engines found five marks that the patch makes pass, and no other change: each records a part of this defect.

- `tests/edit-tags.spec.js`, Firefox: "editTag() › called while Tagify's input has the focus, puts the caret at the end of the tag", and "`backspace: 'edit'` › the caret is at the end of the tag that Backspace put in edit mode". The old guard compared the selection with the input only, so it refused a tag being edited, where Firefox leaves the caret at the start.
- `tests/keyboard.spec.js`, Firefox: "Tab and Enter with suggestions › Tab with no highlighted suggestion adds the typed text and moves to the next field", and "the arrow keys, Backspace and Escape › Escape with no list leaves the field, which adds the typed text": the blur adds the tag, and the caret placed after it took the focus back.
- `tests/select-mode.spec.js`, Chromium: "#900 removing the field from the page in a "change" listener throws and logs nothing": the caret was placed in a field no longer in the page, and `getRangeAt` logged `IndexSizeError`.

In a shadow root (measured once, as the maintainer decided; no test committed): a field whose `<input>` is inside an open shadow root, with Tagify's stylesheet there. `b` typed and Enter, then `c` typed: the tags `a`, `b` and `c` in the input, in the three engines, before and after the patch. `dropdown.clearOnSelect: false`, `ap` typed, the suggestion `apple` clicked, then `Z` typed: before, `Zap` in Chromium and WebKit and `apZ` in Firefox; after, `apZ` in Chromium and Firefox, and still `Zap` in WebKit (why was not looked into). So nothing that worked there stops working.

### 10. More pasted lines

The scenarios of `specs/paste/spec.md` that patch 3 was measured with, and that no test covered (task 7.3 asked), get a table of four rows in `tests/paste.spec.js`, each also checking that one `paste` event fires. They pass with patch 3 and fail without it.

### 11. The three settings of refused values

The maintainer asked whether `skipInvalid` and `createInvalidTags: false` are the same, to deprecate one. They are not: both create no tag, but `createInvalidTags: false` keeps the user's text to correct, and `skipInvalid` drops it silently, without an `invalid` event, and wins when both are set (`prepareNewTagNode` checks it first). Nothing is deprecated; the README rows and the comments of `defaults.js` say what each does, and the skill `tagify-internals` gets a section "Refused values" for agents. A refused value is marked in the input only when `validateTag()` refuses its text (`input.validate`); one refused for `maxTags` is not, so the README row does not promise the mark.

### Proof (2026-12-06)

- Each new test, and each test whose mark patch 9 removes, was run against the branch before the follow-ups and failed as task group 8 says; with the follow-ups they pass in the three engines.
- Each fix commit was checked out alone and its spec files run in the three engines: patch 6 (6 passed), patch 7 (`validation` and `dropdown`, 662 passed; one Firefox timeout while setting up the page of an unrelated test), patch 8 (`paste` tests of `edit-tags`, 12 passed); patch 9 leaves `src/` as the final state.
- The whole suite in the three engines: 3013 passed, 64 skipped; one WebKit failure of the known flaky test "Backspace while the frame of the field has the focus never reaches the original field, in select mode, ...", 40 of 40 alone. `pnpm run test:dist`: 1009 passed, 17 skipped. Both runs of `check-scenarios.mjs` exit 0. 75 marks remain.

### Answers of the maintainer (2026-12-06)

1. The refused text goes back only after the user's own input: (a), as above (7).
2. The caret goes on the node that the merge keeps, and "Not verified" is corrected (8).
3. The release-notes line of the string `pattern` says to write it without slashes and to give a RegExp for flags (`proposal.md`).
4. The text goes back as typed, with a test for `tagTextProp` and for `transformTag` (6).
5. No shared helper for line breaks: `input.normalize` is the only other place, it reads a DOM node rather than a string, and its handling of the first delimiter character is one of the typing-path defects left for later.
6. `skipInvalid` and `createInvalidTags: false` stay both, documented (11).
7. Four rows of pasted lines are tested (10).
8. The six user paths pass the fourth argument; it is internal, in the JSDoc only (7).
9. The caret goes to the end after a chosen suggestion, in the commit of patch 7.
10. Seven rows test the paths of `createInvalidTags: false`.
11. The caret-stealing defect is fixed here, with a test (9); the guard reads the root node's `activeElement`; the shadow root is measured once and recorded, without a test.
12. The typing-path defects of line breaks, and the missing mark of a value refused for `maxTags`, are recorded under "Seen on the way" of `proposal.md`, for later.

## Risks / Trade-offs

- **A program that gave `pattern` as a string, and relied on it doing nothing, now has values refused** → the maintainer decided on 2026-12-06 that this is a breaking change: its release-notes line is under "Breaking change", and the README row says what a string does.
- **A program that read the input as empty after Enter with `createInvalidTags: false`** → the README always said the input is kept; a release-notes line says it.
- **In select mode, pasting several lines selects each in turn and keeps the last** → as pasting several values with a delimiter does today; measured below.
- **Measured with synthetic paste events only** → the same events CI uses; task 7.1 is a look with the real clipboard.

## Migration Plan

One commit per patch, then one commit with the rows of "Fixed since" and this change's `tasks.md`. Rollback: `git revert` of the commit of one cause leaves the others in place; reverting patch 4 needs patch 5 reverted first.

## Open Questions

None. Answered by the maintainer on 2026-12-06:

1. The caret after a paste into an edited tag: fix it here, with as little code as possible, reusing what Tagify has (decision 5; three lines, after the helpers were tried). The maintainer did not choose between a group of its own and folding it into patch 4; it is group 5, as recommended, so that it can be dropped alone.
2. A typed delimiter after a refused value, with `createInvalidTags: false`: leave it out of this change.
3. The release notes: the string `pattern` is a breaking change; the three others are fixes (`proposal.md`).
4. The README: clarify the `pattern` row (decision 1).
