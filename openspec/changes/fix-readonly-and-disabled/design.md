# Design

## Context

A field is locked by the attribute `readonly` or `disabled` of the original field, by the setting `readonly: true`, or by `setReadonly(true)` and `setDisabled(true)` (`setDisabled(x)` is `setReadonly(x, 'disabled')`). `src/tagify.js`:

- `applySettings` reads `_s.disabled` from the attribute alone and `_s.readonly` from the setting or the attribute. For a locked field it sets `userInput = false`, which makes `dropdown.enabled` 0, and for a disabled one `dropdown.enabled = false`.
- `events.binding` returns early while the field is locked, so a field created locked has none of the main listeners until it is unlocked (`customBinding` still binds `settings.callbacks`). `setReadonly(true)` unbinds nothing: a field locked by a method keeps its listeners.
- The templates read the settings once, when they render: the input is `contenteditable` unless read-only or without `userInput`, always with `tabIndex="0"`; the text of a select-mode value is `contenteditable` while `userInput` is on.
- `setContentEditable(state)` changes `contentEditable` and `tabIndex` of the elements marked `[data-can-editable]`, which is the input alone. The setter `tagify.userInput` calls it, and select mode calls it with `true` whenever its value is removed (`removeTags` unless `silent`, `removeAllTags`) while `userInput` is on.

## Causes and decisions

### 1. Unlocking throws (defect 26, #1498, #1454, #1221)

`setReadonly(false)` ends with `_s.dropdown.enabled = this.origSettings.dropdown.enabled`. `origSettings` is a shallow copy of the settings given to the constructor, so without a `dropdown` setting `origSettings.dropdown` is `undefined` and the line throws. 9f3c338a (2026-04-17) added that line.

### 2. Locking and unlocking switch typing on (question 1)

`setReadonly()` sets `this.settings.userInput = true` whatever it does. 37ba3124 (2023, the fix of #1221) added it so that a field created disabled could be typed into once unlocked. Its effects:

- Unlocking undoes `userInput: false`, the setting or a later `tagify.userInput = false`. So does `setReadonly(false)` on a field that was never locked, as the React wrapper's `readOnly` prop can call it.
- A field locked by a method keeps `userInput` on while locked. In select mode a value given by `addTags()` is then rendered editable, and `removeTags()` and `removeAllTags()` make the input editable again.

**Decision.** A lock keeps what it takes and gives it back, as the maintainer chose (answer 1). When the field goes from unlocked to locked, `this.unlockedSettings = { userInput, dropdownEnabled }` keeps the two values and `userInput` becomes `false`. When the last lock is lifted, both are given back. The constructor keeps them in the same way for a field created locked. It now applies the lock after `dropdown.enabled` is computed, so that it keeps the value of an unlocked field. The settings it leaves are the same as today: `userInput: false`, and `dropdown.enabled` 0, or `false` when disabled. `setReadonly()` then calls `setContentEditable(_s.userInput, !isLocked)`: editable when unlocked with `userInput` on, focusable when unlocked.

The value given to `setContentEditable()` is `!!_s.userInput`: the `contentEditable` property takes only `"true"`, `"false"`, `"plaintext-only"` or `"inherit"`, so a setting such as `userInput: 0` made unlocking throw (found by the review, patch 03).

Two guards came from the check of the plan (`tasks.md`, 0.3), each with a test that fails without it:

- **Only a call that changes the lock touches the elements.** Without it, `setDisabled(false)` on a field that is only read-only gave its input `tabIndex = -1`, so Tab no longer reached it ("setDisabled(false) on a field that is only read-only leaves it read-only and reachable with Tab").
- **Nothing is given back when nothing was kept.** An app that sets `settings.readonly` or `settings.disabled` itself and then calls `setReadonly(false)` made `this.unlockedSettings` undefined, and the call threw; today it works ("setReadonly(false) unlocks a field whose `settings.readonly` the app set itself").

While a lock made by a method holds, `userInput` is now `false` with the listeners still bound, so the branches for `!userInput` run: no typing (`onInput`), no paste, no Backspace on a select-mode value (`events.js`, `suggestions.js`). A field created locked behaves the same way today.

*Rejected: give back the settings of the constructor (`origSettings`).* A `tagify.userInput = …` made after the creation would be lost, and the React wrapper sets `userInput` that way whenever its prop changes.

*Rejected: keep `userInput` as the user wants it, and test the lock wherever `userInput` is read.* About a dozen places in four files read it.

*Rejected: `setContentEditable(_s.userInput)` alone.* It sets `tabIndex` from the same value, so a field with `userInput: false` would lose its place in the Tab order after a lock and an unlock. A field created that way keeps `tabIndex="0"` on its input, and Tab is how a keyboard user opens its list. Hence the second argument, `focusable`, which defaults to `state` for the other callers.

### 3. Two locks (question 2)

`setReadonly()` treats the lock it changes as the only one. `wasLocked` and `isLocked` look at both, `_s.readonly || _s.disabled`, so lifting one lock of two gives nothing back and leaves `userInput` off. For a field created locked, the main listeners stay unbound, since `events.binding` returns early while either is set.

### 4. The value of select mode stays editable (#1443)

Its text is `contenteditable` from the template, and `setContentEditable()` reaches only `[data-can-editable]`. `setContentEditable()` now also sets `contentEditable` on the text of each tag (`getTagTextNode`) in select mode, without a `tabIndex`: the text is focusable only while editable, as the template makes it. That covers locking, unlocking and the setter `tagify.userInput`. A custom `tag` template without the text class is skipped.

*Rejected: `data-can-editable` on the text in `templates.tag`.* Apps replace that template, and `setContentEditable()` would give the text `tabIndex="0"`.

### 5. A disabled field is reached by Tab

The template gives the input `tabIndex="0"`, and nothing calls `setContentEditable()` for a field created locked. In normal and select mode the stylesheet hides the input while the field has tags, which hides the defect; in mix mode nothing hides it, so a disabled mix-mode field is reached with any content. The template now writes `tabIndex="-1"` when `_s.disabled`. A read-only field keeps `tabIndex="0"`, as an HTML field with `readonly` can be focused.

*Rejected: base `tabIndex` on `userInput` in the template.* A field created with `userInput: false` could then not be reached by Tab.

### 6. `required: true` (decision 43, question 3)

`applySettings` wrote `_s.required = input.hasAttribute('required')` over the setting. It is now `_s.required || input.hasAttribute('required')`, as `readonly` is read. The original field does not get the attribute (answer 3): it is hidden with `tabIndex = -1`, and a refused submit focuses it, a defect marked in `tests/original-field.spec.js`.

## Evidence

Run on 2026-12-17 in Playwright's Chromium, Firefox and WebKit, on `origin/next` at 5f6ad368:

| What was run | Result |
|---|---|
| A copy of `tests/readonly.spec.js` with every mark removed, on today's code, in Chromium | the 7 marked tests and the 29 added ones fail, each for the reason its mark gives; the marks of 13 added tests were reworded to the first assertion that fails |
| The marked file on today's code, in the three engines | 236 passed, 4 skipped (Backspace in WebKit) |
| The first patch 01, the file in the three engines | 236 passed, 4 skipped |
| The first patch 01, the suite in Chromium | 1,314 passed, 18 skipped; no marked test passed unexpectedly |
| A check of every fact of the plan by an agent that did not write it, by reading | 8 facts corrected; 4 effects of the patch the design did not state, of which 2 defects (above, "Two guards") and 2 now described |
| A cheaper model applying `tasks.md` literally (tasks 0.5 to 2.2 of today's numbering) | every Verify held; 3 ambiguous wordings, corrected |
| The 3 tests added after the check, on today's code with their marks removed | the 2 marked fail for their reasons, the third passes, in the three engines |
| The same 3 tests on the first patch 01 | the two guard tests fail in the three engines (a `TypeError`, and Tab not reaching the field); the mix-mode row passes |
| Patch 01 with the guards, the file in the three engines | 245 passed, 4 skipped |
| Patch 01 with the guards, the suite in Chromium | 1,317 passed, 18 skipped; no marked test passed unexpectedly |
| A review of the diff by an agent that did not write it, by reading, with `.agents/skills/tagify-review/SKILL.md` | 1 defect (`userInput: 0` made unlocking throw), 1 README sentence that claimed too much (`a11y.focusableTags` keeps tags reachable by Tab), 2 parts of the fix no test pinned (the argument `focusable`, and where the constructor keeps `dropdown.enabled`); fixed in patch 03 with a test each |
| The 3 tests of patch 03, each with its own part of the fix broken on purpose, in Chromium | each fails only with its own part broken (a `SyntaxError`; Tab not reaching the field; no list on a click) |
| Patch 03, the file in the three engines | 254 passed, 4 skipped |
| Patch 03, the suite in Chromium | 1,320 passed, 18 skipped |
| `pnpm run test:fix` at `a662fbbd`, with 10 repeats as the maintainer chose | `The fix is proven`: 1,760 runs of the 44 tests of the title, then 5,267 passed and 85 skipped in the three engines and against the bundle |

Every added marked test fails today. The one that passes today fails on the first patch 01, without its guard.

## Left out

- **The setting `disabled: true`** (answer 4). It is read from the attribute alone and the README does not document a setting; `setDisabled(true)` locks a field after its creation.
- **`tagify.userInput = …` while the field is locked** calls `setContentEditable()` and makes the field editable, and unlocking then gives back the value from before the lock, so the one set during the lock is lost. A change of `settings.dropdown.enabled` during a lock is lost in the same way. The React wrapper sets `userInput` that way when its prop changes while `readOnly` is set.
- **The `readonly` attribute and `setReadonly(true)` differ on Tab** for an empty field: the attribute leaves the input focusable but not editable, the method makes it unfocusable. As today.
- **`tagify.dropdown.show()` on a field locked by `setDisabled(true)`** opens the list: `show()` checks `readonly` and `dropdown.enabled === false`, and the method changes neither. As today.
- **With `a11y.focusableTags: true`** the tags of a disabled field keep `tabIndex="0"` and Tab reaches them. As today; the README now says only that Tab skips the input.
- **A custom `tag` template in select mode without the text class**: `setContentEditable()` skips it rather than throw; no test (found by the review).
- **`origSettings`** is no longer read by `src/` (it is still assigned). It stays, since apps may read it.

## Not verified

- **Desktop browsers and mobile**: everything ran in Playwright's builds.
- **The React wrapper**: not run. That it keeps a `userInput` set by its prop is read from `src/react.tagify.js`.
- **A custom `tag` template in select mode** without the text class: the guard in `setContentEditable()` is read, not tested.

## Release notes

Confirmed by the maintainer on 2026-12-17, after a check that added the line about `tagify.userInput` and narrowed the line about Tab.

> **Breaking**
> - Turning read-only or disabled off with `setReadonly(false)` or `setDisabled(false)` now restores the `userInput` and `dropdown.enabled` values the field had before. For a field created read-only or disabled, those are the values its settings give. Before, these calls always allowed typing: even on a field with `userInput: false`, and even on a field that was neither read-only nor disabled.
> - While a field is read-only or disabled, `tagify.userInput` is `false`. Before, `setReadonly(true)` and `setDisabled(true)` set it to `true`.
> - A field that is both read-only and disabled stays locked until both are turned off: `setReadonly(false)` leaves it disabled, and `setDisabled(false)` leaves it read-only.
> - The setting `required: true` now adds the `required` attribute to Tagify's element, as the attribute on the original field already did. The original field itself does not get the attribute. In select mode, a field that has been emptied is then marked invalid.
>
> **Fixed**
> - `setReadonly(false)` and `setDisabled(false)` no longer throw an error when Tagify was created without a `dropdown` setting (#1498).
> - In select mode, the value can no longer be edited after `setReadonly(true)`, `setDisabled(true)` or `tagify.userInput = false` (#1443).
> - <kbd>Tab</kbd> skips the input of a field created with the `disabled` attribute. Before, it stopped there when the field was empty, and in mix mode always.

## Answers of the maintainer

On 2026-12-17 the maintainer took the four recommendations:

1. Unlocking gives back what the field had just before it was locked, a later `tagify.userInput = …` included.
2. Lifting one of two locks leaves the field locked.
3. `required: true` puts the attribute on Tagify's element only.
4. The undocumented `disabled` setting is left out.

## Open Questions

None.
