# Proposal

## Why

`src/react.tagify.js` has six defects and no tests (#1564; the sixth was found while planning):

1. A template that is a React component was recognised by the text `jsxRuntime` in its source, which only one compiler output contains. Any other build broke every tag.
2. Mounting wrote `userInput`, `mode`, `whitelist` and the converted templates into the app's own `settings` object, so components that share one changed each other.
3. `children` were lost, although the README documents them.
4. A changed `name` prop did nothing, although the README marks it updatable.
5. The `value` prop was compared as text with the field, so an equal array of strings, an empty array, or objects with their properties in another order were loaded again on every render that made a new array.
6. The prop `userInput` defaulted to `true` and always replaced `settings.userInput`.

## What Changes

- All six are fixed in `src/react.tagify.js`.
- `tests/react.spec.js` tests the wrapper against `src/` in the three engines. `react` and `react-dom` are pinned to 18.2.0 as development dependencies; that version was installed already, as a peer dependency.
- The README documents components as templates, and its table of props is corrected (`className` is updatable; `disabled` and `userInput` were missing).

No mark is removed: none recorded these.

## Breaking changes

Lines for the release notes, not yet confirmed by the maintainer:

- React: a component given as a template is now called as `(tagData, tagify)`, like any other template. It used to get one object, `{ props: [tagData, tagify] }`.
- React: `settings.userInput: false` now applies when the prop `userInput` is not given.
- React: `children` are now the initial value when neither `value` nor `defaultValue` is given. They used to be ignored.

## Capabilities

### New Capabilities

- `react-wrapper`: what the props of `<Tags>` and `<MixedTags>` do.

### Modified Capabilities

None.

## Impact

- **Source**: `src/react.tagify.js` only.
- **Issues**: resolves #1564.
