# Design

## Cause

In select mode the text of the value is always editable. Tab puts the caret in it without starting an edit; a click starts one. `editTag()` (`src/tagify.js`) then clones the tag element into `__originalHTML`, with the text typed so far. `onEditTagBlur()` puts that clone back when the edit changed nothing, and `onEditTagkeydown()` does so on Escape. The data of the tag was right all along, so the value showed one text and the field held another, and the next edit saw the shown text as typed.

## Decision

`editTag()` already renders the tag again from its data in select mode, to know the text it shows (#1700). When the text of the element differs from that, the clone gets the rendered text. Both are read as at the end of the edit, with `input.normalize()` and trimmed, which leaves out the text of an icon or a badge that an app added. The first version compared `textContent`, and a click with nothing typed took away such an icon (found by `/code-review` and `tagify-review`).

Rejected:

- To use the rendered tag itself instead of the clone: classes, attributes or elements that an app added to the tag would be gone after a click that changes nothing.
- To replace the text always: the same, for an icon that an app put in the text.
- To start the edit when the text gets the focus: it changes which events fire and when the list opens.
- To save the typed text when the click starts the edit: the user has not left the field.

## Situations

Old and new code in the three engines, 210 combinations each: 15 kinds of value and settings (`tagTextProp` with and without the property, `enforceWhitelist`, `a11y.focusableTags`, `blacklist` with `keepInvalidTags` or `editTags.keepInvalid`, a refused value, `trim: false`, a number, HTML characters, double spaces, custom templates, `editable: false`), with and without text typed before the click, and 7 ways to go on.

| After `x` was typed over `Ann`, then a click on it | Before | Now |
|---|---|---|
| The `x` deleted, then Enter, Tab or a click outside | shows `Annx`, saved by the next click | `Ann` |
| Escape | the same | `Ann` |
| The same with `Annx` in the blacklist | shows `Annx`, and the next click fires `invalid` | `Ann`, no event |
| Nothing more, and the focus leaves | `Annx` is saved, or refused | same |
| No text typed before the click, in every combination, when no app changed the shown text | | same |

Normal and mix mode take no new path: there the shown text is that of the element itself.

## Recorded, not coded

- A custom template with a `<div>` or `<span>` as its root: Escape ends no edit and throws, with or without text typed before the click (#1640).
- New: when an app changed the shown text itself, for example with `setTagTextNode()` to `Ann (3)`, or by adding ` <i>star</i>` with a space after the text, Escape after a click now shows what the data gives, `Ann`. Before, it showed the app's text. Leaving without Escape takes that text as typed and saves it, as before.
- New: an icon that an app added next to the text is gone when text was typed before the click and then taken back: the clone gets the rendered text. Before, the icon stayed next to the wrong text, and the next click saved that text without the icon.
- Older: formatted text, pasted or typed after Ctrl+B before the click, still comes back, and Tab through the value then saves it, since `input.normalize()` does not read text inside a `<b>` (#1717). Comparing `textContent` instead would take away icons.
- Older: a select value with `editable: false` can be changed by typing (#1711).

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
