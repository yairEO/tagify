# Design

## Decisions

**Templates.** Each template function is called inside a small component that `renderToStaticMarkup` renders, so it may use hooks, with the arguments and the `this` Tagify gives it. When its result is a React element (`isValidElement`) the markup is used, otherwise the result itself. Rejected: reading the source of the function (the defect); calling it once outside of React to look at the result, which throws with hooks; reading `$$typeof`, whose symbol changed in React 19.

**Escaping.** Tagify escapes `value`, `title`, `class` and the shown text before a template gets them (README, "DOM Templates"), and React escapes text again, so `R&D` printed as a child shows as `R&amp;D`. The README example uses `dangerouslySetInnerHTML` for the escaped text. Unescaping in the wrapper was rejected: it cannot tell which properties Tagify escaped.

**Settings.** The mount effect works on a copy of `settings` and of `settings.templates`. Tagify copies the rest itself (`extend`).

**`value`.** The prop is the current value when its text is that of the field, as before, or when it is an array whose text, with each string written as `{ value }`, is that of the tags. A whitelist of objects turns the second comparison off: a string may get other data from it, also from a whitelist that arrives later.
Shrunk on 2026-12-25, after the archive, on the maintainer's word. The first version, about 25 lines, also ignored the order of properties, took a number for the `value` of an object, and matched strings to their whitelist items. Those arrays are now loaded again with every new array, as on `next`, and so are strings with a `tagTextProp` other than `value`.
Rejected: `normalizeTags()` on the prop. It resolves strings through `filterListItems()`, which leaves out whitelist items that are already tags, and which overwrites `state.dropdown.suggestions` of an open list.

**`userInput`.** The prop, else `settings.userInput`, else `true`, at mount and on every change.

**`children`.** Nested lists are flattened; `null`, booleans and React elements are left out. Outside mix mode a list gives one or more tags per item. In mix mode the pieces are joined into one text, because JSX splits `Hello {name}` into a list.

**Effects that run again.** The cleanup of the mount effect resets `mountedRef`, so the effects that follow a new Tagify count as its first ones. They then apply no props, so the mount effect writes the current `className`, `placeholder`, `readOnly` and `disabled` to the field before Tagify reads it, and applies `loading`. The cleanup also keeps the data of the tags. The next Tagify reads them from the field, where they are written as JSON, with `transformTag` off: the text of the field may lack data (`originalInputValueFormat`), and `transformTag` would change a value twice. In mix mode the text of the field is used. The `value` effect compares with the last `value` prop instead of asking `mountedRef`, and the `name` effect always runs, because a prop may change while `<Activity>` hides the component and its effects do not run.

**`tagify.userInput` on a locked field.** The setter writes to `unlockedSettings`, which `setReadonly()` restores, and forgets, when the last lock is lifted. Rejected: a check in the wrapper alone, because plain Tagify has the same defect.

**A `value` array replaces the user's tags.** Kept, and now written in the README: comparing with the previous prop instead would keep them, but an app that sets the same value again to reset the field would stop working.

**Test harness.** An import map gives the wrapper `react` and `react-dom/server` from the browser builds of React 18, so no bundler is needed. React 19 has no such builds. The tests are skipped in the project `dist`, because the wrapper always imports `src/tagify.js`.

## Answers of the maintainer

The eight questions were asked and not answered; by the maintainer's standing rule (2026-12-06) each takes its recommendation:

1. Call component templates as `(tagData, tagify)` and drop the old shape: yes.
2. A README example of a component as a template: yes.
3. A changed `name` renames the field: yes.
4. Compare `value` by the full tag data, in any property order; mix mode by text: yes. (Changed by the maintainer on 2026-12-25: without the property order.)
5. `children` only when neither `value` nor `defaultValue` is given: yes.
6. Apply the prop `userInput` only when it is given: yes.
7. Correct the README table of props: yes.
8. Pin React 18.2.0 and use its browser builds: yes.

## Evidence

On the wrapper of `next`, 23 of the first 39 tests failed in Chromium, each for the reason of its defect; the others pin what worked, or a fault of an earlier version of this change (seen red with that fix taken out). The 12 tests of the second review failed before their fixes. With the fixes the file passes in the three engines.

React 19.3.1, production build, in Chromium, outside of the repository: `tests/react.spec.js` passes, and a field hidden and shown again by `<Activity>` keeps its whitelist, its lock, a changed `className` and `placeholder`, and a tag the user added, and gets a `value` and a `name` that changed while it was hidden. Before the fix it lost the whitelist, the lock, the `className` and the tag.

## Review (2026-12-25)

An agent that did not write the change applied the checks of `tagify-review`, by reading and in Node. Fixed, each with a test: strings ignored a whitelist that arrived later; a template that gave `null` or `false` printed that word; `{condition && 'a'}` as `children` became the tag `false`; `className` did not change from or to nothing. The README named too few attributes and did not mention escaped text in attributes.

Left as it is:

- A component that calls another of the app's templates and then a hook throws "Invalid hook call". Hooks before that call work.
- Class components cannot be templates; the README says "function component".
- A `settings` object whose `userInput` changes after mount applies it, though the README asks not to change `settings`.
- An equal array is still loaded again when Tagify does not keep the tags as given: `readonly: false` (dropped), `transformTag` that changes the value, a duplicate or another refused tag, or text in another letter case than its whitelist item.

## Second review (2026-12-25)

A review of this plan found that `<MixedTags>` printed a list of children as JSON, that a React element among the children threw, that the effects run again in production too, and that `tagify.userInput` unlocks a locked field. All are fixed. The README example ignored `tagTextProp`, and the spec and the release notes were incomplete.

An agent that did not write these fixes then reviewed them. Fixed, tests first: `value` and `name` changed while the component was hidden were lost; `className={false}` gave the class `false`; tags rebuilt from the text of the field lost data; and `unlockedSettings` stayed after an unlock, so a later `tagify.userInput` did nothing on a field whose `settings.readonly` the app sets itself.

Left as it is, when effects run again: what the app set on the instance itself through `tagifyRef` (listeners, a whitelist), refused tags that are shown, half-typed text, and a `change` that was still waiting are lost, as on `next`. With `enforceWhitelist`, and the whitelist only set that way, the tags are then refused too. In mix mode `transformTag` applies again.

## Not verified

- React 17 was not run. `<Activity>` has no test in the repository, because the tests run React 18; StrictMode covers the same effects with unchanged props.
- `showDropdown`, when set from the start, still does nothing until it changes.
- Tag data that holds something `JSON.stringify` cannot write (a cycle) throws in the comparison, as before.

## Open Questions

None.
