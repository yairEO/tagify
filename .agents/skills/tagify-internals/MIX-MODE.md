# Mix mode internals

Read before changing a `mode == 'mix'` branch, `parseMixTags`, `getMixedTagsAsString`, `onMixTagsInput`, `addMixTags` / `appendMixTags` / `prefixedTextToTag`, or a paste in mix mode.

## The DOM is the source

Tags are elements inside the contenteditable `DOM.input`, between text nodes. The field's value is not built from `tagify.value`: `getMixedTagsAsString()` walks the DOM, writing text as text, a `<br>` or a `<div>`/`<p>` as `\r\n`, `<b>`/`<i>`/`<u>` and styled elements as their text, and a tag as `mixTagsInterpolator[0] + JSON + mixTagsInterpolator[1]` (internal `__` properties dropped, tags with `__removed` skipped). So after a DOM change the field is right only once `update()` runs. A silent `removeTags(elm, true)` (a refused tag going away, or with `keepInvalidTags` a kept one removed with its ×) calls it in mix mode only, since in the other modes the refused tag was never in the field.

Kept around the tags on purpose:

- A zero-width space before a tag that is first or follows another tag (`fixCaretBetweenTags`, `onInputDOMChange`): without it Chrome draws no caret there.
- A trailing `<br>` in the input (`loadOriginalValues`, `onInputDOMChange`), against a Chrome caret bug when the last node is a tag.
- `mixMode.insertAfterTag` (a no-break space by default) after a new tag.
- A `MutationObserver` on the input, bound in mix mode only (`onInputDOMChange`), turns Chrome's `<div><br></div>` into `<br>` and unwraps a `<div>` around a tag.

## Loading: `parseMixTags`

`splitMixText` splits the value at its tags: it reads a saved tag to the closing brace of its JSON, since the data may hold the interpolator (nested arrays hold `[[`, and with `{{ }}` every JSON ends with a brace, #1646), and splits the text between those tags on the interpolator. After 100 broken tags (`[[{` that starts no saved tag) it splits the rest on the interpolator too, since reading each of thousands to the end of the text froze the page. The first part is the text before the first `[[`, never a tag, also with a `]]` in it (#1654). `parseMixTags` reads each other part as a JSON object or else, any other JSON included (`[[null]]`, #1657), as text through `normalizeTags`, which does not split it there, and writes the result with `innerHTML`. A part that makes no tag goes back with its `[[`, also when it is empty (#1647). Everything that is not a tag is text and goes through `escapeHTML`, the text after a tag and the text of a refused one included (#1411: an `<img onerror>` in the value ran). After the write it hands each tag element its data by index (`tagNodes[idx]` ↔ `tagsDataSet[idx]`), so the HTML string and `tagsDataSet` must list the same tags in the same order. With `{skipDOM: true}` (the paste path) it builds text nodes in a fragment instead, which need no escaping.

A paste with `pasteAsTags` first takes the tags it replaces (the selected ones) out of `value`, so that they are neither duplicates nor counted for `maxTags` (#1630). Their elements go only when the text is inserted: an error thrown before, by `validate` or `transformTag`, loses no content, and `onPaste` puts `value` back. `convertPastedTextToMixTags` then replaces each whitelisted mention by a key between the interpolators, and keeps a JSON copy of its data and its pasted text under that key in the Map `mentions`, so that a refused mention can go back as it was pasted. A `\0` on both sides of the interpolators keeps them apart from a `[` or `]` in the text; `addText` takes every `\0` out again, and adds no empty text node. `parseMixTags` alone decides which tags are made: with `skipDOM` too it adds each one to `value`, so the next is compared with the field and with the tags before it in the paste (#1629). A mention it refuses goes back as it was pasted; one that `maxTags` refuses also fires `invalid`, without `tag` and `index`, once the text is in the field (#1619). Any other refused mention (a duplicate, a blacklisted value) stays text without an event.

## Typing a tag

`onMixTagsInput` looks at the text before the caret for `pattern`. `getMixTagStarts` gives the matches that may start a tag: at the start of the text, after a tag or a line break, or after a character that `mixTagsAllowedAfter` matches (decision 12). The character before may be in an earlier text node (`getCharBefore`), since the text nodes are never joined. The last match becomes `state.tag` (`prefix`, `value`, `baseOffset`); a delimiter inside it creates the tag at once, from the caret of that moment (#1249). With no match `state.tag` is `null`: `addTags()` and Enter read it, so one left behind lost a tag. Closing the list while a tag is typed records it in `state.flaggedTags`, so the list stays closed for that tag. The `update()`, the `input` event and the list are run from a timer, after the keydown handler (durations: `tagify-test-timing`).

`pattern` defaults to `/@/` and may be a string. `getMixTagStarts`, which typing and pasting share, matches a string literally and leaves out an empty match (both once froze the page). `validateTag` does not apply `pattern` in mix mode.

Other mix-mode settings set in `applySettings`: `delimiters` is `null` unless given, `autoComplete.rightKey` is `true`, `tagTextProp` is added to `dropdown.searchKeys`; the defaults of `pasteAsTags` (`false`) and `dropdown.position` (`'text'`) differ.

## Adding

`addTags` hands mix mode to `addMixTags`. With a `prefix` in the data, or a `state.tag` being typed, `prefixedTextToTag` swaps the typed `@text` for the tag (`replaceTextWithNode` splits the text node at the caret), or inserts it at the end of the text, before the trailing `<br>`, when no tag is being typed. Otherwise `appendMixTags`, like `injectAtCaret()` without a range, inserts where `getMixInsertRange()` says: the caret of the moment, which it saves first with `setStateSelection()`, or else the caret saved last (on `dropdown.show()`, on blur, after each insert; `dropdown.hide()` clears it), each only when its start is in the input and not inside a tag, since a saved `Range` stays where it was when the caret moves and the text of a tag being edited is in the input too. With neither, at the end of the text, before the trailing `<br>`. Both fire `add` once for each tag with `tag`, `index` and `data`, as in normal mode; what `injectAtCaret()` inserts fires none. A Node in `mixMode.insertAfterTag` survives the merge of the settings only because `applySettings` puts it back, and `insertAfterTag()` inserts a copy of it for each tag.

`parseMixTags()` empties `value` first, unless `skipDOM`. Its `innerHTML` removes the trailing `<br>` in the same record as the rest, which `onInputDOMChange` tells from a deleted line break by `record.previousSibling`: it removes a last tag for a removed `<br>` only when that `<br>` came right after it.

## Removing

Backspace, Delete, undo, and select-all-then-delete remove tag elements natively. `onMixTagsInput` notices that the count of tag elements differs from `value.length` and rebuilds `value` from the DOM with `update({withoutChangeEvent: true})`. It then fires `remove` for each entry of the old value whose `__tagId` is gone, with `index` and `data` but no `tag` (decision 13), after `setStateSelection()` so that a listener can insert at the caret (#1366); like `updateValueByDOMTags()`, it counts neither a refused tag nor a hiding one. A tag kept by `keepInvalidTags` is not in the value: `onMixTagsBeforeInput` (a `beforeinput` listener) notes those tags before each edit of the browser, and `onMixTagsInput` fires `remove` with `tag` and `index`, as the × does, for each one the edit removed. Readonly tags removed that way are put back.

## Keys

The mix branch of `onKeydown` sets `state.actions.ArrowLeft` (the list then lets ArrowRight move the caret), handles Backspace and Delete next to a tag (`backspace: 'edit'`, readonly tags, Android Chrome, and Backspace with a tag right before the caret between two children of the input, where Chromium and WebKit delete nothing: it removes that tag with `removeTags()` unless the tag is already hiding, #1482; the node before the caret is read when the key is pressed), and inserts a `<br>` on Enter itself. Enter belongs to the list instead when a tag is being typed (`state.tag`) and its list is open, about to be drawn (`state.mixMode.isListPending`, the 10 ms between the `input` event and `dropdown.show()`) or loading, or when the list is turned off (`dropdown.enabled: false`), which leaves Enter to the program. That is read when the key is pressed, as is the rest of what a key acts on. Line breaks differ between engines: `tagify-browser-differences`.

## `mixMode.integrated`

With it there is no original field: `DOM.originalInput` is `null` and the element given to the constructor is both `DOM.scope` and `DOM.input`. Code that touches `DOM.originalInput` checks `settings.mixMode.integrated` first, as `setOriginalInputValue`, `triggerChangeEvent` and `loadOriginalValues` do: restoring a persisted value once read it without the check, and threw (#1596).

The interval that watches the original field (`bindOriginaInputListener`) has no such check, and once an update has run it throws on every tick (#1068). A test of this mode therefore reads what it asserts and calls `destroy()`, which stops the interval before it throws itself, in the same `page.evaluate()`: `tests/original-field.spec.js`, "in integrated mix mode, an empty element with an \`id\` gets back the saved text and tags".
