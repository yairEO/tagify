# Design

## Context

`src/parts/persist.js` exports three curried functions. The constructor (`src/tagify.js`) binds each to `settings.id` as `this.getPersistedData`, `this.setPersistedData` and `this.clearPersistedData`. Binding `setPersistedData` writes the version key `@yaireo/tagify/<id>/v` at once. Three places use them:

- `applySettings` merges the saved whitelist into `settings.whitelist` through the `whitelist` setter. The setter saves it again.
- `loadOriginalValues` uses the saved value when the original field is empty.
- `update()` saves the value from its delayed timer (`reallyUpdate`).

The value is saved as `getInputValue()` gives it: the JSON of the tags, the mixed text in mix mode, or `""` without tags.

## Causes and decisions

### 1. Nothing is restored

`getPersistedData` compared `localStorage.getItem(…/v)`, always a string, with the number `VERSION` using `===`. 92dfd051 (4.31.4, the fix of #1374) made it `===`; before that it was `==`. `VERSION` is now the text `'2'` and is compared as it is, so no comparison against a number is left to slip (patch 04, from a second review).

### 2. What Tagify 4 saved (question 2)

Data saved while restoring was off may be two years old. `VERSION` becomes 2. Raising it is not enough on its own: binding `setPersistedData` writes the version before anything is read, so the old entries would then be read as version 2. `setPersistedData(id)` now removes the entries of the `id` (`clearPersistedData(id)()`) when another version is stored. Each save writes the version.

Two details came from the review (patch 03):

- **Only when a version is stored.** With none, there is nothing of the `id` to remove. The search of `clearPersistedData()` is by prefix, so a first creation with the `id` `a` would remove the entries of `a/b`.
- **Every save writes the version.** `clearPersistedData()` removes it with the rest. Without it, what was saved afterwards could not be read in that session, and the next creation removed it. Patch 04 then dropped the write when Tagify is created: no reader could see it, and it left a version entry for fields that never save.

*Rejected: write the version only together with data.* Then a version-1 key stays next to version-2 data until the first save, and the order of the writes decides what a reload reads.

### 3. An emptied field (question 3)

`setPersistedData` skipped every falsy value, so the `""` of a field without tags was never saved, and the next visit restored the tags of an earlier one. It now skips only `undefined`. On restoring, `""` is falsy, so `loadOriginalValues` takes the field's own value, as it does for an empty field.

### 4. A browser that refuses `localStorage` (question 4)

In a sandboxed frame or with strict privacy settings, reading `window.localStorage` throws a `SecurityError`. `localStorage?.` does not catch that. A full storage makes `setItem` throw a `QuotaExceededError`. Each of the three functions now catches those errors, and Tagify then works as without an `id`.

### 5. `clearPersistedData()`

Its key was `STORE_KEY + '/' + id`, `@yaireo/tagify//<id>/`, and matched nothing. It is now `STORE_KEY + id + '/'`, as in the other two.

### 6. Integrated mix mode (patch 03)

With `mixMode: { integrated: true }`, which the README does not describe, `build()` sets `DOM.originalInput` to `null`. `loadOriginalValues` read `originalInput.value` as soon as a value was saved, and threw. It now reads the field's own value first: the element's text in that mode, as the line after it already did.

### Kept as they are (stated to the maintainer on 2026-12-17)

- A value written in the original field wins over the saved one.
- The saved whitelist is added after the `whitelist` setting, without duplicates.
- `destroy()` leaves the saved data alone.

## Evidence

Run on 2026-12-17 in Playwright's Chromium, Firefox and WebKit, on `origin/next` at a0c19c12:

| What was run | Result |
|---|---|
| The 11 added tests and the 6 marked ones on today's code, with the marks removed | 9 and 6 fail, each for the reason its mark gives; the same in each engine (60 of 60 with the marks) |
| The patch, "with an \`id\` setting" and the README recipe | 63 of 63 pass in the three engines |
| The two added tests that pass today, with the fix broken on purpose | "a field emptied of its tags …" fails when `""` is not saved; "a value written in the field wins …" fails when the saved value is preferred |
| "data saved by Tagify 4 …" with the version raised but nothing removed | fails |
| `pnpm run test:fix` with patches 01 and 02 (`004a8ecd`) | `The fix is proven`: 1,680 runs of the tests of the title, then 5,115 passed and 85 skipped in the three engines and against the bundle |
| A review of the diff by an agent that did not write it, by reading | 3 defects of the change, fixed in patch 03; 4 older findings, under "Left out" |
| The 3 tests of patch 03, without their fix, in the three engines | each fails |
| Patch 03, both spec files in the three engines | 465 of 465 pass |
| `pnpm run test:fix` with patches 01 to 03 (`7c56222f`) | `The fix is proven`: 1,920 runs of the tests of the title, then 5,127 passed and 85 skipped |
| CI of #1596 at `7c56222f` | green: chromium 1,285, firefox 632 + 650, webkit 631 + 643, dist 1,286, fuzz 5 passed; no flaky test |
| A second review, of the pull request (2026-12-17) | no defect; two simplifications, applied as patch 04 |
| Patch 04, both spec files in the three engines, and the suite in Chromium | 465 of 465 pass; 1,285 passed and 18 skipped |

## Left out

Found by the review. Each behaves as it did before 4.31.4, when restoring worked.

- **The merged whitelist is saved.** Once a whitelist is saved, the whitelist of the settings is added to it. An item that the page later drops from its settings stays saved and suggested to earlier visitors until `clearPersistedData('whitelist')`.
- **A `storage` event during creation.** The `whitelist` setter saves, and the save dispatches a plain `storage` event on `window`, while the constructor runs.
- **`originalInputValueFormat`.** The value is saved in that format and read back as a value written in the field is, so a format that the delimiters cannot split restores as one tag.
- **Integrated mix mode saves no tags.** The saved value of that mode is the text without its tags (`hello  world`). The interval that watches the original field throws there on every tick (#1068). The test of patch 03 therefore seeds the saved value and stops the interval with `destroy()`.
- **An `id` with a `/` in it.** `clearPersistedData()` on `a` also removes the entries of `a/b`.

## Not verified

- **Desktop browsers and Android**: everything ran in Playwright's builds.
- **A real sandboxed frame** and real privacy settings. The tests replace `window.localStorage` with a getter that throws, and `Storage.prototype.setItem` with one that throws.
- **`sessionStorage`, cookies, and an `id` with a `/` in it**: untouched.

## Release notes

> **Breaking**
> - Persisted data works again: a field with an `id` gets back its tags and whitelist on the next visit, as the README describes (broken since 4.31.4). The saved whitelist is merged into the `whitelist` setting. A value written in the field still wins.
> - What Tagify 4 saved in `localStorage` is removed, not restored. This happens when Tagify v5 first runs on a field with an `id`, and includes keys written with `setPersistedData()`.
>
> **Fixed**
> - `getPersistedData()` returns what `setPersistedData()` saved, and `clearPersistedData()` removes it.
> - A field whose tags were all removed now comes back empty on the next visit, instead of bringing back older tags.
> - A field with an `id` no longer throws where the browser refuses `localStorage`. It remembers nothing there.

## Answers of the maintainer

On 2026-12-17 the maintainer took the four recommendations:

1. Restoring comes back whenever `id` is set, as the README says.
2. Data saved by Tagify 4 is ignored (the version becomes 2).
3. An emptied field is saved empty.
4. A refused `localStorage` is guarded, in this change.

## Open Questions

None.
