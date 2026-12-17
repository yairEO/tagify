# Proposal

## Why

A Tagify field is **locked** when it is read-only or disabled: by the `readonly` or `disabled` attribute of the original field, by the setting `readonly: true`, or by `setReadonly(true)` and `setDisabled(true)`. The same methods with `false` unlock it. Locking turns `userInput` off, as the constructor always did for a field created locked.

Unlocking is broken in three ways, and locking in two:

- `setReadonly(false)` and `setDisabled(false)` throw on a field created without a `dropdown` setting: they read `this.origSettings.dropdown.enabled` (defect 26 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, open issue #1498).
- Locking and unlocking both set `userInput` to `true`, so unlocking undoes `userInput: false`, and a field locked by a method keeps `userInput` on while locked.
- Lifting one lock of a field that is both read-only and disabled makes its input editable while the other lock still holds.
- In select mode the text of the value stays editable after `setReadonly(true)` or `setDisabled(true)`: Tab or Shift+Tab reaches it and typing changes it (#1443).
- A field created with the `disabled` attribute is reached by Tab: when it is empty, and in mix mode always.

Besides, the setting `required: true` does nothing without the attribute (decision 43).

Seven marks (`test.fail`) of `tests/readonly.spec.js` record these:

- "#1454 tags can be added again, with the settings {}"
- "#1454 setReadonly(false) without a \`dropdown\` setting lets a tag be typed"
- "#1221 setDisabled(false) without a \`dropdown\` setting lets a tag be typed"
- "#1443 a select field made read-only by setReadonly(true) takes no typing after Tab, and nothing in it is editable"
- "a select field after setDisabled(true) cannot be focused with Tab, and its value stays"
- "an empty field with the \`disabled\` attribute cannot be focused with Tab"
- "the setting \`required: true\` gives <tags> the \`required\` attribute"

The plan commit adds 32 tests to the same file. 31 are marked: they fail on today's code in the three engines. The other one passes today and pins what the fix must keep: unlocking a field whose `settings.readonly` the app set itself (`design.md`, "Evidence"). The maintainer answered four questions on 2026-12-17 (`design.md`, "Answers of the maintainer").

## What Changes

`reference/01-fix.patch` changes `src/tagify.js` and `src/parts/templates.js`, and removes the 22 marks of `tests/readonly.spec.js`, which make 38 tests expected to fail (two of the marks are conditional and spare one row of their table each):

- **What a lock takes is kept and given back.** When a field becomes locked, at creation or by a method, its `userInput` and `dropdown.enabled` are kept in `this.unlockedSettings`, and `userInput` is turned off. Lifting the last lock gives both back. Lifting one of two locks leaves the field locked, and a call that neither adds the first lock nor lifts the last one changes nothing.
- **`setContentEditable()` reaches the value of select mode**, so locking, unlocking and the setter `tagify.userInput` change whether it can be edited.
- **The input of a field created disabled has `tabindex="-1"`.**
- **`required` reads the setting** as `readonly` does: `_s.required || input.hasAttribute('required')`.

`reference/03-review-findings.patch` fixes what the review of the diff found (`design.md`, "Evidence"), with 3 more tests: a `userInput` that is not a boolean, Tab after unlocking a field with `userInput: false`, and the list of a select field created read-only.

`reference/02-records.patch` adds the row to "Fixed since" of `decisions.md` and updates three rows of `README.md`: the attribute `required`, and the methods `setReadonly` and `setDisabled`.

We will know it worked when `tests/readonly.spec.js` has no mark left and passes in the three engines, and `pnpm run test:fix` proves it. 19 marks are on `next` today; 12 will remain.

## Breaking changes

A correct program can observe it. It ships in v5, and the lines for the release notes are in `design.md`:

- Unlocking gives back the `userInput` and `dropdown.enabled` the field had before it was locked, instead of switching typing on.
- Lifting one lock leaves the other in force.
- `required: true` in the settings adds the attribute to Tagify's element.

## Capabilities

### New Capabilities

- `readonly-and-disabled`: how a field is locked and unlocked, and what a locked field allows.

### Modified Capabilities

None.

## Impact

- **Source**: `src/tagify.js` (`applySettings`, `setReadonly`, `setContentEditable`) and `src/parts/templates.js` (`input`). `dist/` is rebuilt at the next release as usual.
- **README**: the rows of the attribute `required` and of the methods `setReadonly` and `setDisabled`.
- **Issues**: resolves the open #1498. #1454, #1221 and #1443 are closed.
- **React wrapper** (`src/react.tagify.js`): unchanged. Its `readOnly` and `disabled` props call the two methods, and its `userInput` prop the setter; unlocking now keeps a `userInput` the prop set before the lock.
