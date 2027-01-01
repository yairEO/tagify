# Design

## Cause

`setReadonly()` (`src/tagify.js`) reads whether the field is locked (`wasLocked`), and then takes the focus out of it. That fires `blur`, and the listener locks the field: it keeps `userInput: true` in `unlockedSettings` and turns `userInput` off. The outer call still has `wasLocked` as `false`, so it keeps the settings a second time, now with `userInput: false`, and the unlock gives that back.

## Decision

`wasLocked` is read again after the blur: one line of code. The outer call then finds the field locked, and keeps nothing. The blur itself still needs the value from before it.

## Rejected

- Removing the blur: it ends an open edit and saves its text (#671, #1625).
- Moving the blur after the lock: every listener that it calls would then find the field already locked, in every app.
- Keeping the settings only when `unlockedSettings` is empty: an app that sets `settings.readonly` itself can leave an old one there, and the unlock would give that back.

The blind outline gave the same line.

## Recorded, not coded

- A `blur` listener that writes `tagify.settings.readonly = true` itself, instead of calling the method: `setReadonly(true)` on a focused field then leaves it open for typing. Before this change it locked the field. Without the focus it left the field open before, too (both run in Chromium, before and after). No issue or README line describes writing that setting.
- A listener that calls the other method (`setDisabled(true)` during `setReadonly(true)`): both locks have to be lifted, as documented.

## Not verified

- Desktop Safari and iOS. The tests ran in Playwright's WebKit.

## Open Questions

None.
