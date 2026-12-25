# Design

## Decisions

**Templates.** Each template function is called inside a small component that `renderToStaticMarkup` renders, so it may use hooks, with the arguments and the `this` Tagify gives it. When its result is a React element (`isValidElement`) the markup is used, otherwise the result itself. Rejected: reading the source of the function (the defect); calling it once outside of React to look at the result, which throws with hooks; reading `$$typeof`, whose symbol changed in React 19.

**Escaping.** Tagify escapes `value`, `title`, `class` and the shown text before a template gets them (README, "DOM Templates"), and React escapes text again, so `R&D` printed as a child shows as `R&amp;D`. The README example uses `dangerouslySetInnerHTML` for the escaped text. Unescaping in the wrapper was rejected: it cannot tell which properties Tagify escaped.

**Settings.** The mount effect works on a copy of `settings` and of `settings.templates`. Tagify copies the rest itself (`extend`).

**`value`.** An array is the current value when each item matches the tag at its place: an object by all its data, whatever the order of its properties; a string or a number names a tag by its `value` or its `tagTextProp`, and when a whitelist item has that name, the tag must have the data of that item, so that a whitelist that arrives later is still applied. Text equal to the field's is the current value, as before. Another text, and any other value in mix mode, is loaded, as before. Text needs no more than that, because the effect only runs when the text changes.
Rejected: `normalizeTags()` on the prop. It resolves strings through `filterListItems()`, which leaves out whitelist items that are already tags, so `['a']` did not match its own tag, and which overwrites `state.dropdown.suggestions` of an open list.

**`userInput`.** The prop, else `settings.userInput`, else `true`, at mount and on every change.

**Test harness.** An import map gives the wrapper `react` and `react-dom/server` from the browser builds of React 18, so no bundler is needed. React 19 has no such builds. The tests are skipped in the project `dist`, because the wrapper always imports `src/tagify.js`.

## Answers of the maintainer

The eight questions were asked and not answered; by the maintainer's standing rule (2026-12-06) each takes its recommendation:

1. Call component templates as `(tagData, tagify)` and drop the old shape: yes.
2. A README example of a component as a template: yes.
3. A changed `name` renames the field: yes.
4. Compare `value` by the full tag data, in any property order; mix mode by text: yes.
5. `children` only when neither `value` nor `defaultValue` is given: yes.
6. Apply the prop `userInput` only when it is given: yes.
7. Correct the README table of props: yes.
8. Pin React 18.2.0 and use its browser builds: yes.

## Evidence

On the wrapper before the fix, 18 of the first 30 tests failed in Chromium, each for the reason of its defect. The others pin what worked. With the fix the file passes in the three engines.

## Review (2026-12-25)

An agent that did not write the change applied the checks of `tagify-review`, by reading and in Node. Fixed, each with a test: strings ignored a whitelist that arrived later; a template that gave `null` or `false` printed that word; `{condition && 'a'}` as `children` became the tag `false`; objects with a number as `value` were always loaded again; `className` did not change from or to nothing. The README named too few attributes and did not mention escaped text in attributes.

Left as it is:

- A component that calls another of the app's templates and then a hook throws "Invalid hook call". Hooks before that call work.
- Class components cannot be templates; the README says "function component".
- A `settings` object whose `userInput` changes after mount applies it, though the README asks not to change `settings`.
- Tag data with `readonly: false` is loaded again with every new array, because Tagify drops that property.

## Not verified

- React 17 and 19 were not run.
- Tag data that holds something `JSON.stringify` cannot write (a cycle) throws in the comparison, as before.

## Found, not fixed

In React's `StrictMode` (development only) the effects run twice, and the second pass takes the new instance for one that was updated: `settings.whitelist` is emptied when there is no `whitelist` prop, and a `readOnly` field becomes editable. Seen in Chromium, the same before and after this change.

## Open Questions

- The lines for the release notes in `proposal.md`.
