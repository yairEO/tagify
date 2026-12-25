# Proposal

## Why

`src/react.tagify.js` has eight defects and no tests (#1564; the last three were found while planning and reviewing):

1. A template that is a React component was recognised by the text `jsxRuntime` in its source, which only one compiler output contains. Any other build broke every tag.
2. Mounting wrote `userInput`, `mode`, `whitelist` and the converted templates into the app's own `settings` object, so components that share one changed each other.
3. `children` were lost, although the README documents them.
4. A changed `name` prop did nothing, although the README marks it updatable.
5. The `value` prop was compared as text with the field, so an equal array of strings, an empty array, or objects with their properties in another order were loaded again on every render that made a new array.
6. The prop `userInput` defaulted to `true` and always replaced `settings.userInput`.
7. When React ran the effects of a mounted component again, the new Tagify was treated as an updated one: `settings.whitelist` was emptied, a `readOnly` field became editable, and tags the user had added were replaced by `value`. StrictMode does this in development, and `<Activity>` (React 19.2) in production.
8. `loading`, when set from the start, and a `className` that changed from or to nothing, did nothing.

One defect is in `src/tagify.js`: `tagify.userInput = true` made a read-only or disabled field editable, and `false` set while it was locked was forgotten when it was unlocked.

## What Changes

- The eight are fixed in `src/react.tagify.js`, and the setter `userInput` in `src/tagify.js`.
- A template that gives `null` or `false` draws nothing, where it printed that word.
- `tests/react.spec.js` tests the wrapper against `src/` in the three engines. `react` and `react-dom` are pinned to 18.2.0 as development dependencies; that version was installed already, as a peer dependency.
- The README documents components as templates, and its table of props is corrected (`className` is updatable; `disabled` and `userInput` were missing).

No mark is removed: none recorded these.

## Breaking changes

Lines for the release notes, confirmed by the maintainer on 2026-12-25:

- React: a component given as a template is now called as `(tagData, tagify)`, like any other template. It used to get one object, `{ props: [tagData, tagify] }`.
- React: `settings.userInput: false` now applies when the prop `userInput` is not given.
- React: `children` are now the initial value when neither `value` nor `defaultValue` is given. They used to be ignored.
- React: a `value` array that holds the same tags is no longer loaded again, so with `keepInvalidTags` a new empty array no longer clears refused tags when there are no other tags. Call `removeAllTags()` for that.
- React: `loading` now also applies when it is set from the start.
- `tagify.userInput = true` no longer makes a read-only or disabled field editable. It applies once the field is unlocked, and so does `false`.

## Capabilities

### New Capabilities

- `react-wrapper`: what the props of `<Tags>` and `<MixedTags>` do.

### Modified Capabilities

- `readonly-and-disabled`: `tagify.userInput` on a locked field.

## Impact

- **Source**: `src/react.tagify.js`, and the setter `userInput` in `src/tagify.js`.
- **Issues**: resolves #1564.
