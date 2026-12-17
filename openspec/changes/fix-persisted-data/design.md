# Design

## Context

`src/parts/persist.js` exports three curried functions. The constructor (`src/tagify.js`) binds each to `settings.id` as `this.getPersistedData`, `this.setPersistedData` and `this.clearPersistedData`. Binding `setPersistedData` writes the version key `@yaireo/tagify/<id>/v` at once. Three places use them:

- `applySettings` merges the saved whitelist into `settings.whitelist` through the `whitelist` setter. The setter saves it again.
- `loadOriginalValues` uses the saved value when the original field is empty.
- `update()` saves the value from its delayed timer (`reallyUpdate`).

The value is saved as `getInputValue()` gives it: the JSON of the tags, the mixed text in mix mode, or `""` without tags.

## Causes and decisions

### 1. Nothing is restored

`getPersistedData` compared `localStorage.getItem(…/v)`, always a string, with the number `VERSION` using `===`. 92dfd051 (4.31.4, the fix of #1374) made it `===`; before that it was `==`. It is now `=== String(VERSION)`, so a later "fix" back to `===` against a number cannot recur unnoticed.

### 2. What Tagify 4 saved (question 2)

Data saved while restoring was off may be two years old. `VERSION` becomes 2. Raising it is not enough on its own: binding `setPersistedData` writes the version before anything is read, so the old entries would then be read as version 2. `setPersistedData(id)` now removes the entries of the `id` (`clearPersistedData(id)()`) when the stored version is not this one, and then writes it.

*Rejected: write the version only together with data.* Then a version-1 key stays next to version-2 data until the first save, and the order of the writes decides what a reload reads.

### 3. An emptied field (question 3)

`setPersistedData` skipped every falsy value, so the `""` of a field without tags was never saved, and the next visit restored the tags of an earlier one. It now skips only `undefined`. On restoring, `""` is falsy, so `loadOriginalValues` takes the field's own value, as it does for an empty field.

### 4. A browser that refuses `localStorage` (question 4)

In a sandboxed frame or with strict privacy settings, reading `window.localStorage` throws a `SecurityError`. `localStorage?.` does not catch that. A full storage makes `setItem` throw a `QuotaExceededError`. Each of the three functions now catches those errors, and Tagify then works as without an `id`.

### 5. `clearPersistedData()`

Its key was `STORE_KEY + '/' + id`, `@yaireo/tagify//<id>/`, and matched nothing. It is now `STORE_KEY + id + '/'`, as in the other two.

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

## Not verified

- **Desktop browsers and Android**: everything ran in Playwright's builds.
- **A real sandboxed frame** and real privacy settings. The tests replace `window.localStorage` with a getter that throws, and `Storage.prototype.setItem` with one that throws.
- **`sessionStorage`, cookies, and an `id` with a `/` in it**: untouched.

## Release notes

> **Breaking**
> - Persisted data works again: a field with an `id` gets back its tags and whitelist on the next visit, as the README describes (broken since 4.31.4). A value written in the field still wins.
> - What Tagify 4 saved in `localStorage` is removed on the first load, not restored. That includes keys written with `setPersistedData()`.
>
> **Fixed**
> - `getPersistedData()` returns what `setPersistedData()` saved, and `clearPersistedData()` removes it.
> - A field emptied of its tags is restored empty.
> - A field with an `id` no longer throws where the browser refuses `localStorage`. It remembers nothing there.

## Answers of the maintainer

On 2026-12-17 the maintainer took the four recommendations:

1. Restoring comes back whenever `id` is set, as the README says.
2. Data saved by Tagify 4 is ignored (the version becomes 2).
3. An emptied field is saved empty.
4. A refused `localStorage` is guarded, in this change.

## Open Questions

None.
