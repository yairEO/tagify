# Design

## Cause

`loadOriginalValues()` (`src/tagify.js`) gives its value to `parseMixTags()` as it is, and that method takes only text. The content is removed before.

## Decision

An array is first turned into the text that a field with those tags holds, `[[{"value":"a"}]]`, and takes the same path as any text. A string goes through `normalizeTags()`, which finds the data of its whitelist item and skips an empty string or `null`; an object is taken as it is. Three details:

- It happens after `removeAllTags()`. While a tag is in the field, `normalizeTags()` does not find its whitelist item, so its data would be lost.
- `normalizeTags()` gets one item at a time. Given all of them, it drops a string that is not in a whitelist of objects when another one is.
- It gets no delimiters: `'a,b'` is one tag, as `[[a,b]]` is.

In `src/react.tagify.js`, `isCurrentValue()` skipped the comparison of any array when the whitelist holds objects, since a string may get new data from it. An array of objects cannot, so it is compared now, without the internal `__tagId` that the tags of `tagify.value` have. Otherwise an app that gives the tags of each `change` back in `value` would lose the text between them, on a path that threw before.

## Rejected

- `[[a]]` for a string, so that `parseMixTags()` alone looks up the whitelist (the second version of this fix): shorter, but `'a[0]'` became the tag `a[0` and the text `]`.
- `normalizeTags()` before the content is removed (the first version): see above.
- Removing a call or a line: none causes this.
- `addTags()` for an array: in mix mode it adds at the caret, moves the focus into the field and fires `add`.
- An array of pieces of text, joined, as the children of `<MixedTags>` are: everywhere else in the API the items of an array are tags.
- Saying in the README that mix mode takes only text: `value` of `<MixedTags>` is documented as `String/Array` too, and reaches this method.

## Recorded, not coded

- A tag that is refused (a duplicate, `maxTags`, `enforceWhitelist`) stays in the field as its text, `[[{"value":"a"}]]`, as when a text with it is loaded. The README says so.
- An object without a value, `{ value: '' }`, becomes an empty tag, as in a loaded text.
- What JSON cannot hold in the data of a tag changes, as when the field is saved: a `Date` becomes text, a function goes.
- A new empty array in the `value` of `<MixedTags>` leaves a field that holds only text as it is, since it has the same tags: none.
- An item that JSON cannot hold (an object that refers to itself) throws after the content was removed. The field could not save its tag either.
- In `<MixedTags>` with a whitelist of objects, a changed array with strings in it is always loaded, so the text between the tags goes: a string may get new data from the whitelist, as the README says.
- A string that holds JSON, `'["a"]'`, stays text in mix mode. So an array given to `<MixedTags>` for its first render still shows as that text: another cause, in `src/react.tagify.js`.

## Not verified

- Desktop Safari and iOS. The tests ran in Playwright's WebKit.

## Open Questions

None.
