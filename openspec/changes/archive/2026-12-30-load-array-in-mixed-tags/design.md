# Design

## Cause

`src/react.tagify.js` writes the first value into the `<textarea>` with `toText()`, which gives the JSON of an array. In the other modes `loadOriginalValues()` reads that JSON as tags; in mix mode it is text, and has to stay so, since a user may have typed it.

## Decision

The field starts empty, and the mount effect gives the array to `loadOriginalValues()`, which turns it into tags since #1817. That fires no `add` and no `change`.

- Only the first time. When React runs the effect again (StrictMode, `<Activity>`), the field already has the text of the tags, with what the user changed since.
- The text of the tags is then written to `defaultValue` of the field, which is what a form reset restores, and to `inputAttrs`, since React writes the `defaultValue` it has to the field again whenever the component renders.
- An empty array is not loaded, so it is as an empty string: text saved by the setting `id` is shown. Loading it would empty the field, but StrictMode's second Tagify would show the saved text again.

## Rejected

- The blind outline: write the text of the tags at once, `[[a]]` for a string and `[[{"value":"a"}]]` for an object. 2 lines instead of about 8. But `'a[0]'` becomes the tag `a[0` and the text `]`, and `''` the text `[[]]`, both saved like that. #1817 rejected it for the same reason, and the same array would give other tags on the first render than on a later one.
- `[[{"value":"a"}]]` for a string too: the tag would lack the data of its whitelist item, which only a Tagify instance finds.
- Reading a JSON array as tags in mix mode, in `src/tagify.js`: text that a user typed would become tags.
- Removing a call or a line: none causes this.

## Recorded, not coded

- `<Tags value={[]}>` with the setting `id` shows no saved tags, unlike `<MixedTags value={[]}>`.
- An app that writes `value={[]}` inside its JSX gives a new empty array on every render, and the second one empties the field when it holds a tag, also one saved by `id`. The README says so for every array.
- The text for a reset is that of the finished tags. With a `transformTag` that changes its own result again (`a`, `#a`, `##a`), or an `originalInputValueFormat` that leaves data out, a reset gives other tags. In mix mode the same already happens to a string when React runs the effects again.
- On the server the `<textarea>` is empty until the component is mounted; it held the JSON of the array before.

## Not verified

- Desktop Safari and iOS. The tests ran in Playwright's WebKit.

## Open Questions

None.
