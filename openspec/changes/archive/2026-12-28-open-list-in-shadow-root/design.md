# Design

## Cause

For a caret in a shadow root, `window.getSelection()` gives in Chromium and WebKit a place at the host, outside the field. Three functions on the way from `@` to the tag read it:

- `onMixTagsInput()` looks for the pattern in the text before the caret. The place at the host is no text, so it never looked.
- `setStateSelection()` saves the caret, where `replaceTextWithNode()` later splits the text to put the tag.
- `getCaretGlobalPosition()` finds where to draw a list with `dropdown.position: 'text'`, and gave up in a shadow root.

## Decision

Read the caret with `getCaretRange()`, which knows the shadow root (#1591), in these three, and in `getMixInsertRange()`. That one has to change with `setStateSelection()`: now that a caret in the field is saved, a tag added after the caret moved would go to the saved one, not to that of the moment.

`state.tag.baseOffset`, the key that remembers for which value Escape closed the list, comes from the range too. It came from `selection.baseOffset`, which Firefox does not have: there the key was always `NaN`, the same for all values.

Once `@` is found there, two lines that this never reached in a shadow root run, and the first reviews found both wrong:

- `replaceTextWithNode()` splits the text at the saved caret, and without one at that of the window, which is at the host: `addTags()` threw with the list turned off, or after Escape. `onMixTagsInput()` now saves the caret whenever it finds a value, and no longer only for a delimiter; after Escape, which clears it, `setStateSelection()` reads it again.
- `onClickAnywhere()` listens on `document`, where the target of a click in a shadow root is the host. It took a click in the field for one outside, so the list closed and ignored the keys. It now looks for the field, and for the list, in `e.composedPath()`. The first element of that path alone is not enough: for a web component inside a tag or a suggestion it is an element in the shadow root of that component, which the field does not "contain".

`setStateSelection()` saves the end of the range where the selection began. With the last letter of `@ke` selected backwards, the start of the range is before the `e`, and `addTags()` lost the tag. In a page `anchorNode` tells which end it is. In a shadow root it is the host, and only `selection.direction` tells.

`getCaretRange()` limits an offset to the length of its node. In WebKit, `getComposedRanges()` can still give the place from before a script split the text, and `setStart()` threw there.

`replaceTypedTag()`, which puts a late answer of the `suggestionClick` hook in the text (#1787), reads the caret of the moment with `getCaretRange()` too. In a shadow root it took the caret for one outside the field, and moved it away from where the user had typed on.

## Not fixed here

Other places still read the window's selection in a shadow root: `setRangeAtStartEnd()`, and Backspace, Delete and Enter in `onKeydown()`. They are older and not on the way from `@` to the tag. Two faults were seen and opened: Enter puts its `<br>` outside the field (#1795), and in WebKit the right arrow key completes a suggestion in the middle of the text (#1796).

## Limits

Where `selection.direction` is missing (Chrome before 137) or `none` (by its source, text selected with the mouse on a Mac), a selection made backwards in a shadow root still loses the tag. In a page it does not.

In a closed shadow root the browser hides the target of a click also from `composedPath()`: there a click in the field still counts as one outside, as before.

A reviewer suspected that Chromium's `getSelection()` of a shadow root is a character off after a tag was edited. Logged in the three engines: it names the same place in another way (the start of the text after the tag, where the window's selection says "after the tag"), and is exact once a character is typed.
