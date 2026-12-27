# Design

## Cause

`selectOption()` in `src/parts/suggestions.js` ended an edit on its own: it split a string by `delimiters` and took the first part, gave the "no match" item, which has no data, to `onEditTagDone()`, which removes a tag without data, and marked everything else as valid.

## Decisions

- **One way to end an edit.** The second half of `onEditTagBlur()` (validate, fire `invalid`, keep open, revert or save) is now the function `saveEditedTag()`. `selectOption()` calls it too, so refused text and a refused suggestion follow the same settings. It stands where the code stood, so that the diff shows no moved lines.
- **The "no match" item stands for the typed text**, so it ends the edit with a blur, as Enter does. In select mode too, so it keeps the other data of the value (an id), fires the `edit:*` events, and does nothing when the text is unchanged. A suggestion there still goes through `addTags()` (decision 18).
- **A suggestion is validated with `validateTag()`**, as when it is chosen for a new tag, and not with `validateEditedTag()`. The latter also checks the text of `tagTextProp`: a `pattern` meant for ids would refuse every name.
- **Its `value` becomes text**, also when the whitelist holds numbers, as for a new tag and in mix and select mode. A `validate` that calls `value.trim()` would throw otherwise. In normal mode a number was saved before when some text was typed first.
- **A refused suggestion stays the suggestion** (`pickedSuggestion`, on the text element) until its text is changed. Without that, leaving the tag checked `Bob` as typed text and saved it with the `value` of the old tag: the name of one person with the id of another.
- **The focus goes back into the open edit**, so that the user can type on or press Escape. Refused typed text loses the focus instead, because Enter there blurs the tag.
- **`maxTags`** refuses an edit only when the tag was not in `tagify.value` when it started (`wasCounted`, noted by `editTag()`): a refused tag, or that of `addEmptyTag()`. The code asked for `__isValid: true` instead. A tag that the app replaced has none, and choosing a suggestion for it, which worked before, would have been refused. This changes typed text too: an edit of such a tag is no longer refused for `maxTags`.
- **The edit is over before the events fire**, so that an edit started by a listener is not ended by mistake. A refused one is taken up again when the focus returns to it.

Rejected: to bring the old tag back at once after a refused suggestion. Refused text leaves the edit open, and `editTags.keepInvalid: false` gives the other behaviour. The issue left this open. The maintainer has not chosen it: the pull request names it.

Rejected: to blur the tag for a suggestion too, with the suggestion kept on the element. `blur` would fire on every choice.

## Situations

Old and new code, with a click and with Enter.

| Situation | Before | Now |
|---|---|---|
| "no match", normal and mix mode | the tag is deleted | the typed text is saved, whole also with a comma |
| "no match", select mode | the field is cleared | the typed text is the value |
| "no match", the typed text is refused | the tag is deleted | the edit stays open, one `invalid`. In select mode the old value stays |
| "no match" in select mode, with a `suggestionClick` hook that answers late | the field is cleared | the typed text is the value |
| `New York, NY`, nothing typed | `New York` | `New York, NY` |
| refused suggestion, default settings | saved | not saved, the edit stays open, one `invalid` |
| … then a click elsewhere | | still not saved, a second `invalid`, as for refused text |
| … then another suggestion, or Escape | | that one is saved, or the old tag is back |
| … with `editTags.keepInvalid: false` | saved | the old tag is back |
| … and with `keepInvalidTags: true` as well | saved | the tag stays, marked as refused, not in the value |
| the value of the edited tag chosen again | saved | same |
| numbers in the whitelist, normal mode | `"2"` when nothing was typed, else `2` | `"2"` |
| `maxTags` reached; select mode with a suggestion | works | same |

## Recorded, not coded

- With a `suggestionClick` hook that answers late, the blur saves the typed text first, and the suggestion is then added as a new tag. Older, another cause, opened as #1740.
- Outside an edit, in mix mode, the "no match" item makes a tag of the whole text of the field. Older, another cause, opened as #1741.
- The tag of `addEmptyTag({ value: 'x' })` gets into the value with `x` when its edit is refused, also over `maxTags`. Older, opened as #1742. When such a tag was refused once and then takes the last free place, a suggestion chosen for it is refused for `maxTags`, as typed text was before: the value counts it already.
- A whitelist item with an empty `tagTextProp`, chosen during an edit, deletes the tag, as before; with `enforceWhitelist` it is refused.
- With a whitelist of strings, `tagTextProp`, `keepInvalidTags: true` and `editTags.keepInvalid: false`, a kept refused suggestion that is corrected by typing stays refused for its `value`. Another suggestion can be chosen for it. It was saved unchecked before.
- With `closeOnSelect: false` the list stays open after a refused suggestion, as after any choice.

## Not verified

- Safari and Firefox on a real desktop, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
