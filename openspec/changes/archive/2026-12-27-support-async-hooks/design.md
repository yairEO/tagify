# Design

## Cause

`extend()` in `src/parts/helpers.js` copies the settings, and copies deeply what `isObject()` calls an object. `isObject()` recognised a function by its type name, `Function`. An `async` function has the type name `AsyncFunction`, so its copy was an empty object. The same holds for generator functions.

A build tool that compiles `async` away makes ordinary functions, so an app with an old browser target does not see the fault.

## Decision

`isObject()` asks `typeof obj != 'function'`, which is true of every kind of function.

Rejected:

- Adding `AsyncFunction` to the list of names: generator functions would still be copied.
- Leaving functions out in `extend()` only: `isObject()` is public in `tagify.helpers` and has twelve other uses, and an `async` function is no more an object there than an ordinary one.

## What else changes

Every setting that is a function now arrives as given. Tried in Chromium before and after the fix, each as an `async` function:

Where the first four rows say "throws", a field with a value throws in `new Tagify()`, and an empty one with its first tag.

| Setting | Before | After |
|---|---|---|
| `transformTag` | throws | works, for changes made before the first `await` |
| `validate` | throws | every tag is refused |
| `originalInputValueFormat` | throws | the field holds `[object Promise]` |
| the `tag` template | throws | throws another error |
| `dropdown.sortby` | ignored: the list is not sorted | the list does not open, and `addTags()` with a whitelist of objects throws |
| `dropdown.mapValueTo` | ignored: the list shows each `value` | the list shows `[object Promise]` |
| `dropdown.appendTarget` | throws | throws |

Tagify needs the answer of these at once, and the README asks for a value, not a promise. After the fix they do what an ordinary function that returns a promise did already. No guard is added: a promise can never be the answer there, and an ignored setting hides the mistake. `sortby` and `mapValueTo` are the two that seemed to work before, so they are named in `proposal.md`.

## Found, not changed

Picking a suggestion while a tag is edited deletes the tag when `transformTag` returns something, such as an arrow function without braces, or an `async` one. Seen before the fix with an ordinary function, in three browsers. Opened as #1718.

An error in a `beforeKeyDown` or `beforePaste` hook is dropped without a warning, while `beforeRemoveTag` and `suggestionClick` log it. It was so for a hook that rejects, and is now so for an `async` one that throws.

## Can the tests fail?

All 4 fail on the code before the fix.

## Review

By `/code-review`, and by an agent that did not write the change (`tagify-review` and the ponytail review), on the first version: no fault in `src/`. They found the rows `sortby` and `mapValueTo` of the table above, a new test that could press Enter while the list was still closing, and unclear wording: all corrected. Another agent ran both reviews again on the final code of `src/` and `tests/`: nothing to fix there, and one wrong sentence in the proposal, corrected.

## Open Questions

None.
