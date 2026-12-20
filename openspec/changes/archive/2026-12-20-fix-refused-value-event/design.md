# Design

## Cause

`prepareNewTagNode()` in `src/tagify.js` validates each value. With `createInvalidTags: false` it returns the refused text to `addTags()` before a tag element exists, and `invalid` is fired only from `postProcessNewTagNode()`, which runs for a tag element. So the event never fires in this mode.

## Decision

Fire `invalid` in the branch that returns the refused text: `this.trigger('invalid', {data:tagData, message:tagData.__isValid})`. `tagData.__isValid` holds the reason (`TEXTS` in `src/parts/texts.js`, or what `validate` returned).

Rejected:

- **A new event (`refused`)**: one listener would no longer cover both modes. The maintainer chose `invalid`.
- **Firing from `addTags()` after the text went back to the input**: two places instead of one, for a moment the maintainer did not ask for. A listener that needs the input reaches it through `e.detail.tagify.DOM.input`.
- **Firing only on the paths where the text goes back**: the default mode fires on every path, and the maintainer chose the same.
- **Styling the input**: `input.validate()` already gives it the class `tagify__input--invalid` (`classNames.inputInvalid`) while it holds text that fails `validateTag()`, without CSS and without a line in the README. Not touched: the maintainer asked for an event only.

## Answers of the maintainer (2026-12-19)

1. Reuse `invalid`: yes.
2. `e.detail` holds `data`, `message` and `tagify`, without `tag` and `index`: yes.
3. Fire on every path, as the default mode does: yes.
4. The line for the release notes in `proposal.md`: yes.

## Evidence

- The five tests failed on `origin/next` in Chromium because no event fired, and pass with the fix in Chromium, Firefox and WebKit, also 10 times in a row in Chromium.
- The initial value has no test: `customBinding()` binds the `callbacks` setting after `loadOriginalValues()` in the constructor, so no event of that load can be heard, in any mode. The row "written to the field from outside" goes through the same `loadOriginalValues()`.

## Review (2026-12-19)

An agent that did not write the change applied the checks of `tagify-review`. No finding is new to this change; each holds for `invalid` in the default mode as well:

- A listener that writes Tagify's input is overwritten: `addTags()` puts the refused text back, or empties the input, after the loop.
- A listener that calls `addTags()` meanwhile appends its tag before the valid tags of the running call, which are still in a fragment (suspected, not run).
- `data` is the value after `transformTag`, with `__isValid`; the input gets the text from before it. `trigger()` copies `data`, so a listener cannot change Tagify's state through it.
- In select mode, a value edited into a refused one and then left by a blur may fire `invalid` twice: from `onEditTagBlur` with `tag`, then from `addTags()` without it (suspected, not run).
- `skipInvalid` returns before the new line, so it still fires nothing.

## Not verified

- `dropdown.selectAll()` over `maxTags` is not tested for the event; it goes through the same `addTags()` and `prepareNewTagNode()`.
- Select mode: `addTags()` calls `removeAllTags()` first (#1589), so a refused value there is rarely a duplicate; the event fires from the same line.
- Mix mode reaches `prepareNewTagNode()` through `addMixTags()` and `prefixedTextToTag()`, which then read `.tagElm` of the refused result without a check and throw (a known gap in `tagify-internals`). So in mix mode `invalid` now fires, and the operation then throws as before. Not fixed here.

## Open Questions

None.
