# Design

## Cause

An edit ends in the `blur` of the tag's text. Since #1697 the tag keeps its element when `relatedTarget`, the element that gets the focus, is a field inside the tag. Outside a shadow root the browser does not name an element in it, only the web component. When that is the tag itself, `onEditTagBlur()` saw a click on the tag, and `swapTagElm()` put a new element in its place, with a new shadow root. In select mode the edit stayed open instead when nothing had been typed.

## Decision

The browser tells a listener *inside* the shadow root which element gets the focus. The text of the tag is shown through a `<slot>` there, so its `blur` passes the shadow root first, while it goes down to the text. `editTag()` adds a capturing listener there, `onShadowRootBlur()`, which leaves that element on the event as `focusTarget`. `onEditTagBlur()` gets the same event next and reads it. It is one function for all edits, so a tag that stays for many edits has it once.

`askSuggestionClick()` ends an edit late, with an event of its own. By then the field has the focus, so it reads `shadowRoot.activeElement`.

`isInsideTag()` is `contains()` that also looks into the shadow root of the tag, in the three places that ask whether the focus stays in the tag.

A tag that stays is made to look like the newly rendered one (`updateElement()`). That took away what the web component had changed on its own tag: `role`, a class that shows it is ready, an icon, or a `quantity` from which it fills its field, so that the field was emptied again. A replaced tag was a new component, which did all that again. So for a web component `swapTagElm()` renders the old text too, and `applyDifference()` changes only what the template gives differently for the old and the new text. This goes for a web component without a shadow root as well, whose own field in the tag was lost since #1697. The class and `title` that the edit itself put on the tag are undone first.

A × in the shadow root counts as a button there. Tagify does not hear its click, only the web component does, so the tag has to stay until then.

Rejected:

- To keep the element after every click on such a tag, also on its edge: one condition and no listener. But the tag would then get the focus, and the next Backspace would remove it; in mix mode the caret would no longer go after the tag.
- To note the element that was pressed: Tab in select mode, a program that focuses the field, and `delegatesFocus` have no press.
- To note the field on the tag element, in place of the event: it would have to be cleared, and a text without a tag be allowed for.
- To take the attributes of the component from the copy that `editTag()` makes for Escape (the first version). A refused edit stays open while the user types in the field, and what the component wrote then was lost (found by all three reviews).
- To do the same for a plain `<tag>`: nothing in it changes by itself, and what an app puts on it is dropped at the end of an edit today.
- To leave all attributes of the tag as they are: `title`, `value` and the classes of the edit have to change.

## The situations

Old and new code side by side with real clicks and keys. In Chromium: normal, mix and select mode, `a11y.focusableTags`, select mode with a whitelist; with and without `tabindex` on the tag; a changed and an unchanged text; a click on the field, on a button and on the edge of the tag. A plain `<tag>` came out the same as before in all of them, and the web component now comes out as the plain tag does. In Chromium, Firefox and WebKit, in the three modes, with a changed and an unchanged text: a component with `delegatesFocus`, one with its field in another component in its shadow root, one that writes `role` and a class on itself, and one that keeps the text of its field in an attribute of its own, which the template prints or not. All kept the text, the focus and those attributes.

## Left alone

- A closed shadow root: no script outside can look into it, so the tag is replaced as before.
- A tag that was refused before the edit is still replaced, and its field with it, as for a plain field (#1697).
- A suggestion picked during the edit replaces the tag, as for a plain field.
- A click on the edge of the tag, or Enter, replaces the tag, and the field in it starts anew, as for a plain field.
- When the template gives other children for the new text, apart from the text itself (or a text element that it did not give for the old text), an element that the web component added next to them is taken out, and the component is not told.
- A refused tag that becomes allowed when another tag goes is still made to look like a new one, so what the web component changed on it is lost (`reCheckInvalidTags()`). Older, seen in the three engines: #1785.
- With `dropdown.enabled: 0`, a click on the field leaves the list open when nothing was typed, as for a plain field in a tag. Seen in the three engines, in normal and select mode. In select mode it is new for a web component, whose edit used to stay open instead.
- Data that the app sets with `getSetTagData()` while a refused edit is open is not saved, whatever the tag is. Older, seen in the three engines: #1786.
- Data that the app sets on a tag without rendering it, or that a listener of `edit:beforeUpdate` adds when a refused edit is taken back, is saved, but such a tag shows it only when it is next rendered. The old and the new rendering both have it, so it looks like something the web component took away itself. By reading.
- A `title` that the web component changes while the edit is open goes back to the one from before the edit, since Tagify writes the reason of a refusal there. By reading.
- A customized built-in element (`<div is="…">`) without a shadow root is treated as a plain tag, as before.
- In select mode, a click on a focusable box around the text, in the shadow root, comes out as before, and as in a plain tag: the typed text is saved, and the text keeps the focus. Seen in Chromium.

## Not verified

Safari and Firefox on a real desktop, and touch screens. The tests ran in Playwright's builds.

## Open Questions

None.
