# Mix mode internals

Read before changing a `mode == 'mix'` branch, `parseMixTags`, `getMixedTagsAsString`, `onMixTagsInput`, `addMixTags` / `appendMixTags` / `prefixedTextToTag`, or a paste in mix mode.

## The DOM is the source

Tags are elements inside the contenteditable `DOM.input`, between text nodes. The field's value is not built from `tagify.value`: `getMixedTagsAsString()` walks the DOM, writing text as text, a `<br>` or a `<div>`/`<p>` as `\r\n`, `<b>`/`<i>`/`<u>` and styled elements as their text, and a tag as `mixTagsInterpolator[0] + JSON + mixTagsInterpolator[1]` (internal `__` properties dropped, tags with `__removed` skipped). So after a DOM change the field is right only once `update()` runs. A silent `removeTags(elm, true)` does not call it: a refused tag leaves the DOM but stays in the field (marks in `mix-mode.spec.js`, "a refused tag").

Kept around the tags on purpose:

- A zero-width space before a tag that is first or follows another tag (`fixCaretBetweenTags`, `onInputDOMChange`): without it Chrome draws no caret there.
- A trailing `<br>` in the input (`loadOriginalValues`, `onInputDOMChange`), against a Chrome caret bug when the last node is a tag.
- `mixMode.insertAfterTag` (a no-break space by default) after a new tag.
- A `MutationObserver` on the input, bound in mix mode only (`onInputDOMChange`), turns Chrome's `<div><br></div>` into `<br>` and unwraps a `<div>` around a tag.

## Loading: `parseMixTags`

It splits the value on the interpolator, reads each part as JSON or else through `normalizeTags`, and writes the result with `innerHTML`. Everything that is not a tag is text and goes through `escapeHTML`, the text after a tag and the text of a refused one included (#1411: an `<img onerror>` in the value ran). After the write it hands each tag element its data by index (`tagNodes[idx]` ↔ `tagsDataSet[idx]`), so the HTML string and `tagsDataSet` must list the same tags in the same order. With `{skipDOM: true}` (the paste path) it builds text nodes in a fragment instead, which need no escaping.

## Typing a tag

`onMixTagsInput` looks at the text before the caret for `pattern`. A match becomes `state.tag` (`prefix`, `value`, `baseOffset`); a delimiter inside it creates the tag at once. Closing the list while a tag is typed records it in `state.flaggedTags`, so the list stays closed for that tag. The `update()`, the `input` event and the list are run from a timer, after the keydown handler (durations: `tagify-test-timing`).

`pattern` defaults to `/@/` and may be a string. `convertPastedTextToMixTags` matches a string literally and steps past an empty match (both once froze the page); `onMixTagsInput` passes `pattern` to `String.match` and `split`, where a string is read as a regular expression. `validateTag` does not apply `pattern` in mix mode.

Other mix-mode settings set in `applySettings`: `delimiters` is `null` unless given, `autoComplete.rightKey` is `true`, `tagTextProp` is added to `dropdown.searchKeys`; the defaults of `pasteAsTags` (`false`) and `dropdown.position` (`'text'`) differ.

## Adding

`addTags` hands mix mode to `addMixTags`. With a `prefix` in the data, or a `state.tag` being typed, `prefixedTextToTag` swaps the typed `@text` for the tag (`replaceTextWithNode` splits the text node at the caret), or appends it to the end when no tag is being typed. Otherwise `appendMixTags` inserts at `state.selection.range`, the caret saved by `setStateSelection()` (on `dropdown.show()` and on blur; `dropdown.hide()` clears it), or appends to the end. `addTags()` on a field that never had the focus is a mark (decision 47). The `add` detail differs between these paths (a mark in `events.spec.js`).

## Removing

Backspace, Delete, undo, and select-all-then-delete remove tag elements natively. `onMixTagsInput` notices that the count of tag elements differs from `value.length` and rebuilds `value` from the DOM with `update({withoutChangeEvent: true})`. No `remove` event fires on that path (decision 13: one per tag is the target; marks). Readonly tags removed that way are put back.

## Keys

The mix branch of `onKeydown` sets `state.actions.ArrowLeft` (the list then lets ArrowRight move the caret), handles Backspace and Delete next to a tag (`backspace: 'edit'`, readonly tags, Android Chrome), and inserts a `<br>` on Enter itself unless `state.tag` is set (Enter then belongs to the suggestion). Line breaks differ between engines: `tagify-browser-differences`.

## `mixMode.integrated`

With it there is no original field: `DOM.originalInput` is `null` and the element given to the constructor is both `DOM.scope` and `DOM.input`. Code that touches `DOM.originalInput` checks `settings.mixMode.integrated` first, as `setOriginalInputValue` and `triggerChangeEvent` do.
