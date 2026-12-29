# Design

## Cause

`noteOwnChange()` in `src/parts/events.js` finds a change by Tagify by comparing the input with what the browser's last edit left (`state.history.edited`). `addTags()` empties the input and puts a refused text back in one go (`input.set()`), so the two are equal: `abc` before and after. The text node is a new one, though, and the browser's older steps no longer fit it. Undo ran the step that had typed `abc`, which changed nothing, and redo typed it again beside the text that was there.

## Decision

`input.set()` is the one place where normal and select mode replace the text of the input. When there was text, it clears `state.history.edited`, so the next `beforeinput` finds a change whatever the content is. `parseMixTags()` and `replaceTag()` do the same in mix mode.

It also calls `noteContent()`, which no longer returns early outside mix mode. In Chromium and Firefox `execCommand()` fires no `beforeinput`, so `onInput()` compares `edited` with the noted content (`state.history.seen`). With `edited` cleared and an old `seen`, undo would stop at text that is gone: after Enter made the tag `abc` and a program inserted `E`, redo gave `abcabc`. The old code was right there.

## Rejected

- To leave the input alone when the new text is equal to the old one, so that the browser's steps keep working. A typed delimiter empties the input first and puts the text back after (`aa,bb`, both refused), so that case would still be wrong.
- To clear `edited` also when the input was empty. Text that was typed and undone could then not be redone after a suggestion was chosen, which works today.

## Situations

Old and new code ran side by side in Chromium, Firefox and WebKit. There were 110 sequences in each: 5 settings (refused by a whitelist, the same without a list and autocomplete, select mode, the default settings, `maxTags: 0`), 11 beginnings (Enter once and twice, Tab, a blur, a typed delimiter, two texts with a delimiter, two refusals, an undo before Enter, an accepted tag, `addTags()` with and without text in the input), and `E` added by the user or by a program. Then undo three times, redo three times, undo twice, redo.

- With the new code none of these sequences holds a text twice in any engine. The section below names two others that do.
- In Firefox the old code did not repeat the text, but redo still worked after an undo that had nothing left to take back. In some sequences it did in Chromium and WebKit too. Now that undo ends the redo, as it does everywhere else where undo stops (`onBeforeInput()`).
- In select mode, text typed right after Enter replaced the refused text in some runs and joined it in others, with the old and the new code alike.

## Recorded, not coded

Found by a review with 450 random sequences in each engine. The old code gives the same result in each.

- WebKit: an undo that Tagify stops, then typing, redo, undo and redo, may still repeat the text (`abcE,abcabc`), also after Enter made a tag with the default settings. WebKit moves a cancelled step to its redo history, the fault of #1789.
- Chromium: when the whole refused text is selected and a program inserts the very same text, `onInput()` sees no difference, and redo after several undos repeats the text. The same after a listener of the page calls `tagify.update()` between the program's insert and `onInput()`.

## Not verified

- Real Safari and Firefox on a desktop. The tests ran in Playwright's builds.

## Open Questions

None.
