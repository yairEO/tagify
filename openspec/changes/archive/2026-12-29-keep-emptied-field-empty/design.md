# Design

## Cause

The interval that watches the field (`observeOriginalInputValue`, `src/parts/events.js`) calls `loadOriginalValues()` without a value. For an empty field, that method (`src/tagify.js`) took the value saved in `localStorage`, which is meant for the creation of Tagify.

## Decision

`loadOriginalValues()` takes the saved value only on its first run of the instance, the one in the constructor. `state.lastOriginalValueReported` tells: every run sets it at its end, and nothing sets it before. One condition, with as many lines in `src/` as before.

## Rejected

- Removing a call or a line: without the call in the interval, no outside change is loaded; without the saved value, nothing is restored on creation.
- Passing the value of the field from the interval (the blind outline of another agent, one changed line in `events.js`): the same size, but `field.value = ''; tagify.loadOriginalValues()` would still bring the old tags back, to be submitted.
- Moving the saved value into the constructor: more lines, since the constructor would have to read the field in each mode.

## Recorded, not coded

- A page or a framework that writes `''` into the field right after Tagify was created now removes the restored tags, and the field is saved as empty. Before, they came back. Tagify cannot tell this write from one that empties the field on purpose.
- Tags that `enforceWhitelist` refused on creation, because the whitelist was not there yet, could be restored by setting the whitelist and calling `loadOriginalValues()` within 100 ms, before the refused load was saved as empty. Now they cannot.
- Text that is typed but not yet a tag stays in the input after `form.reset()`, as without an `id`. Before, the old tags coming back cleared it.

## Not verified

- Desktop Safari and iOS. The tests ran in Playwright's WebKit.

## Open Questions

None.
