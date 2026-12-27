# Design

## Cause

`normalizeTags()` gives a typed tag its text twice: as `value` and as the `tagTextProp` property. `onEditTagBlur()` (`src/parts/events.js`) changed only the second, and `validateEditedTag()` then refused the `value`, which was still the old text.

## Decision

`onEditTagBlur()` already wrote the `value` of one kind of tag, that of `addEmptyTag()`: the `value` of the whitelist item with that text, or else the text (#1700). It now does the same for a tag that was refused before the edit and whose `value` is the text it shows.

An edit notes the `value` that it took from the text (`__textValue`, an internal property), or `false`. While the tag stays refused, the next edit compares the `value` with that note, not with the text: `foo` corrected to the refused `Bob` has the `value` of that whitelist item, and `Cid` would be saved with it. The note is the `value` and not a flag, so that an id which the app gives the tag meanwhile is kept. It goes once the tag is allowed: from then on a `value` that is not the text stays, also if the app refuses the tag later. A `value` that is the text still goes with it: a server that refuses `Cid` has to accept its correction.

A tag that lacks the `tagTextProp` property does not count: typed tags always have it, and `{ value: '17' }` may hold an id.

Rejected:

- To write the text into the `value` of every edited tag: a tag that has the property keeps its `value` on an edit, and an app may use it as an id (#1700).
- To do so for every refused tag: the duplicate `{ value: '1', name: 'Ann' }` would lose its id. #1709 asks that such a `value` stays.
- To mark a tag as typed when it is made: apps hand tag data on in many forms, and such marks got lost (#1683). `__textValue` lives only while the tag stays refused; where an app drops it, the text decides again.

## Situations

Old and new code side by side in the three engines, in normal, mix and select mode, with `tagTextProp: 'name'` and the default, with `editTags.keepInvalid` on and off. With the default `tagTextProp` nothing changed.

| The refused tag, then its edit | Before | Now |
|---|---|---|
| Typed; `blacklist`, `pattern`, `enforceWhitelist`, or a duplicate; corrected | refused again | allowed, with the new text as its `value` |
| The same, corrected to the text of a whitelist item | refused again | allowed, with the `value` of that item |
| The same, first edited to another refused text | refused again | the second edit is allowed |
| Typed, and refused by a `validate` that reads the name | allowed, `value` is the refused text | allowed, with the new text as its `value` |
| Typed with `maxTags` reached | refused | same; it has the new text as its `value` |
| Escape during the edit | the old tag | same |
| Corrected to a whitelist item that is refused too, then to another text | refused again | allowed, with the last text as its `value` |
| An allowed tag, or a refused one whose `value` is an id | keeps its `value` | same |

## Recorded, not coded

- A refused duplicate of `{ value: '1', name: 'Ann' }` stays refused when only its text is corrected, since its `value` stays. Choosing a suggestion in the edit replaces the whole tag.
- A whitelist item whose `value` is also its text cannot be told from a typed tag. Refused and then edited, it gets a new `value` as a typed tag does and keeps its other properties, as with the default `tagTextProp`. If only its text was refused (by a `validate` that reads the name, or by the app), it kept its `value` before this change.
- The tag gets only the `value` of the whitelist item, not its other properties, as the tag of `addEmptyTag()`.
- A `transformTag` that changes only the `value` of a typed tag, or only its text, makes it differ from the text. The tag then stays refused as before, unless `transformTag` makes the `value` from the text.
- A refused tag without the `tagTextProp` property, such as `{ value: 'foo' }`, keeps its `value`, and stays refused if that is what is refused. So does `{ value: 5, name: 5 }` given by code: its `value` becomes a string, its name does not.
- With `enforceWhitelist`, a refused tag corrected to the `value` of a whitelist item (`2` for `{ value: '2', name: 'Bob' }`) is allowed and shows `2`. The same edit of an allowed tag, or of the tag of `addEmptyTag()`, gives that too.

- When two whitelist items have the same name and the first is in the field, a tag corrected to that name gets the first one's `value` and is refused as a duplicate. Typed in the input, the name gives the second. The tag of `addEmptyTag()` does the same.

## Review

- First version (c0f4796), one agent with `tagify-review` and the ponytail review, and `/code-review`. Three faults, all fixed with a test: an id in a tag without the text property was overwritten, a second correction kept the `value` of a whitelist item, and an id was replaced after a refused edit to that same text. Not a fault: `whitelist: null`, with which the constructor already throws. The others are under "Recorded, not coded".
- Second version (1881652), the whole change, the same three reviews. The note was then a flag: it was missing when the app refused the edit, and it stayed on an allowed tag, so that a later edit could replace an id. Fixed as described above, each with a test. The rest is under "Recorded, not coded".
- Third version (c9592e3), the whole change, the same three reviews: nothing that must be fixed. The note is now deleted in `replaceTag()`, which also covers a tag that the app allows, and a test with `transformTag` was added.
- Fourth version (680b17f), the whole change, the same three reviews: no fault in the code. Two sentences here and one comment claimed too much, and were corrected.

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
