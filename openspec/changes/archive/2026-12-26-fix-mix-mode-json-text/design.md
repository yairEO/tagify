# Design

## Cause

`parseMixTags()` takes whatever `JSON.parse` returns as the data of the tag, except a number. `null`, a boolean and a string throw when their `value` is read or written. An array, possible with the interpolators `{{ }}`, gave a tag with the text `undefined`.

`normalizeTags()` calls `split(delimiters)`, and `split(null)` looks for the word "null". `match(null)` did the same for a typed value until the change `fix-mix-mode-typing`.

## Decisions

1. **Only a JSON object is the data of a tag** (`isObject()`). The check replaces the one for numbers, and all other JSON takes the path that numbers and plain text took. The `?.` that guarded `tagData` against `null` is no longer needed.
2. **`[["homer"]]` gives the tag `"homer"`, with its quotes.** The README says that everything between the interpolators becomes a tag, and a normal field with the value `"homer"` keeps the quotes too. Rejected: `homer`, which would drop characters that the user wrote.
3. **The text of a tag is not cut at the `delimiters`.** With that setting, `[[homer, simpson]]` was loaded as the tag `homer`, and the rest was gone from the field. JSON such as `[["homer, simpson"]]`, which threw before, would have lost its end the same way. `parseMixTags()` now tells `normalizeTags()` not to split. Rejected: only for JSON, which takes more code and leaves the same loss in plain text.
4. **`delimiters: null` is fixed in the same pull request**, in a commit of its own: without it `[[null]]` loads, but without the data of its whitelist item. `onInput()` had the same fault: `search(null)` looks for the word too, so typing `nullable` added a tag at once. An empty string counts as `null`, as it does for `data-whitelist` (#1566); it used to split between all letters.

## Situations

Old and new code were compared in Chromium on 30 texts, each loaded, pasted, repeated in one text and as text without interpolators, with 7 sets of settings (840 cases: `enforceWhitelist`, whitelists of strings and of objects, `tagTextProp`, `delimiters`, `duplicates: false`). The result differs only where the text between the interpolators is JSON that is no object, or holds the word "null" while splitting is off. Nothing throws any more. (Compared again after decision 3: the only new difference is a tag whose text holds a delimiter.)

## Limits, as before

- A JSON object without a `value`, such as `[[{}]]`, gives a tag with the text `undefined`.

## Not verified

Nothing.

## Review

Findings rated 1 to 5 for confidence that they are real and must be fixed.

First round, on the first version (2026-12-26). `/code-review`:

- 5, fixed: with `delimiters: null` in normal mode, typing "nullable" still split at the word "null" (decision 4).
- 5, fixed: with `delimiters` in mix mode, the text of a tag was cut at the first delimiter (decision 3).

Second round, on the final code of `src/` (2026-12-26). `/code-review`: no findings. `tagify-review` and the ponytail review, by an agent that did not write the change: nothing to fix in the code.

- 2, fixed: the line for the release notes left out `enforceWhitelist`: with the whitelist `a`, `b` and `delimiters: ','`, `[[a,b]]` was the tag `a` without its `,b`, and stays text now.
- 2, fixed: the README did not say that the text between the interpolators is not split.
- 1, no action: with `delimiters: ''`, which the README does not list, several refused values go back to the input joined without a separator, as before.
- 1, no action: decisions 3 and 4 go beyond #1657. Without them the texts that no longer throw would lose a part or their whitelist data.

## Can the tests fail?

Each condition of the fix was taken out or weakened on its own, in Chromium (2026-12-26). At least one new test failed every time, with the wrong result that the condition prevents:

- without `isObject()`, or with a check for `null` only, or one that lets arrays through: the constructor throws, or a tag is `undefined`;
- with the text of a tag split at the `delimiters`: the tags `[1` and `a`;
- with `split(null)`: the tag `able`, and `[[null]]` without its `id`; with `split('')`: single letters. The second had no test at first, so one was added;
- without the check in `onInput()`: typing `nullish x` gives the tags `null` and `ish x`.

Only `[[1]]`, in the first `#1657` test, guards what worked before.

## Open Questions

None.
