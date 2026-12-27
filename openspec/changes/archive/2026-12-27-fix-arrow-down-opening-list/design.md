# Design

## Cause

Two handlers open the list on ArrowDown. `onKeydown`, on the input, returns at once with `userInput: false`. `onWindowKeyDown` returned whenever the input had the focus, so no handler was left (#1636). For everything else inside Tagify, `onWindowKeyDown` opened the list without asking what had the focus (#1685).

## Decisions

- `onWindowKeyDown` takes ArrowDown on the input when `userInput` is off. Its case already skips mix mode and an open list, and `dropdown.show()` already refuses a locked field, an empty whitelist and `dropdown.enabled: false` set later.
- The page scrolls on ArrowDown when the focused element is not editable, as the input is then. The key is prevented only when the list did open, so that a field without suggestions still scrolls (a locked text of a select-mode value never did). The same for a focused tag or its × (#1756), found by the review: with `userInput: false` in select mode it has the focus after every choice. Only on elements of Tagify itself that have no use for the key (the input without user input, the frame, a tag, its ×): a text moves its caret, and a web component may hold a field that Tagify cannot see.
- What counts as a field inside a tag is what the open list already leaves the key to (#1673): the condition moved into `usesArrowKeys()`, used by both. In select mode, an editable element of a tag without the class of the text is the value's own text (`isValueText`), as in `onFocusBlur`: there ArrowDown goes on opening the list. `/code-review` found that the first version stopped it.
- "The focus is in another field" (`isInOtherField`, #1649) also looks into an open shadow root. After an edit, a listener may focus a web component outside Tagify: ArrowDown there opened the list, Tab went to the text of a tag, and the first version of this change also kept the key from the field. `/code-review` found it after the rebase.

Rejected:

- Letting ArrowDown through `onKeydown`. It would be prevented only after the `beforeKeyDown` hook answered, too late to stop the scroll, or always, also when no list opens. So with `userInput: false` the key that opens the list calls no `beforeKeyDown` hook and fires no `keydown`, as every key on that input did before, and as on a focused tag. Once the list is open, its own handler calls the hook.
- Letting every key through to `onWindowKeyDown` without `userInput`. Its Tab case focuses the text of the first tag, which a custom template may make focusable.

## Situations

The change of #1636 was compared before and after in the three engines, with real keys: `userInput` on and off, normal, select and mix mode, `enforceWhitelist`, an empty whitelist, `dropdown.enabled` set to `false` later (the constructor makes it `0` without user input) and a read-only field. Only `userInput: false` in normal and select mode changed.

## Left alone

- A field of a web component with a closed shadow root: Tagify cannot see it, so ArrowDown still opens the list. That key still reaches the field; then the open list takes the keys that move its highlight, and Escape. Outside Tagify, after an edit, Backspace in such a field then also removes the last tag, as before: #1774. With an open shadow root it opens none (`getFocusedInside()`, which came with #1686 while this was open).
- On a button inside a tag, ArrowDown opens the list and also scrolls the page, as before.
- The modifier keys are ignored, as everywhere ArrowDown opens the list: Ctrl or Cmd with ArrowDown on the input without user input opens the list too, where it only scrolled the page.
- With `dropdown.position: 'manual'` the list counts as open once it was shown, so ArrowDown then opens nothing and scrolls the page, as before.
- In select mode, an editable element around a text that is not editable itself (a custom template) counts as a field of its own, as for the open list: ArrowDown there no longer opens the closed list.
- An `<input>` of any type counts as a field, a checkbox or `type="button"` too, as it does for the open list.
- For 100 ms after the list closed, ArrowDown does not open it (`state.dropdown.visible`), as with user input. The page may scroll then.
- Escape on the closed list takes the focus out of the input with user input, and not without.

## Can the tests fail?

The `#1636` tests about the reopened list, the `#1685` tests about a field and the `#1756` tests fail on the code before the fix. Each condition was taken out in turn, and a test went red for it. These guard what already worked: the button and the web component with a closed shadow root, inside a tag or outside Tagify, the value in select mode, the hook that rejects, Tab, and the fields that show no list.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
