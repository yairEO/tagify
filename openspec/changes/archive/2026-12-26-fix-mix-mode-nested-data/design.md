# Design

## Cause

`parseMixTags()` splits the value on every `mixTagsInterpolator[0]`, and each part on `mixTagsInterpolator[1]`. It also splits at those inside the JSON of a tag, and at one that a character of the text before the tag completes.

## Decisions

1. **Fix the reading, not the format.** Rejected: writing the JSON so that it never holds the interpolators (`[ [`, `\u005b`). Values that are already saved would stay broken, and every server that reads the field would get another text.
2. **`splitMixText()` looks for the interpolator followed by `{`**, reads to the closing brace of that object, and takes it as a tag only when the closing interpolator follows and `JSON.parse` accepts it. Otherwise it goes on one character further, which finds a tag after a `{` of the text when the interpolator is `{{`. Braces in strings do not count. Rejected: a regular expression for the strings, the first version, which threw a `RangeError` on a string of 10 MB. Also rejected: leaving out `JSON.parse`, since the broken data of one tag then takes in the good tags after it.
3. **The text between those tags is split as before**, so tags written by hand (`[[aa]]`), broken JSON and #1647 stay as they are. 300,000 random texts made of interpolators, braces, quotes and tags with flat data gave the same tags and text as the old code.
4. **A paste uses it too**, since `pasteAsTags` calls the same function: a saved tag pasted as its source keeps nested data. A whitelisted mention inside its data (`"ask @zz, ok"`) still breaks it: `convertPastedTextToMixTags()` replaces the mention first. The keys of pasted mentions never start with `{`.

5. **The search for saved tags ends after 100 broken ones** (`[[{` that starts no saved tag, so `[[{name}]]` counts too). Each may be read to the end of the text, so the time grew with the square of the length: 100 KB of `[[{"` took 5.5 s. Saved text may come from one user and load in the browser of another. 1 MB of it takes 0.5 s now, and the slowest text found, nested tags whose data breaks at the very end, about 5 s for 1 MB. A real text does not hold 100 broken tags. Rejected: a parser that follows every `{` at once, which is much more code. Also rejected: trying `JSON.parse` at each `}]]` in turn, which is 25 lines shorter, but takes 2 s for one real tag with 5,000 nested objects.

## Limits, as before

- Spaces between the interpolator and the JSON (`[[ {…} ]]`), which Tagify never writes: read as before, so nested data breaks there.
- A `[[` at the end of a text, or right before a tag, is lost (#1647).
- A `]]` in the text before the first tag makes a tag of that text when it is loaded: `foo]] bar` gives the tag `foo` (#1654).
- New: after 100 broken tags the rest of the text is split as before, so a tag after them breaks where it broke before this change (decision 5).

## Not verified

Nothing. With `mixMode.integrated`, a tag with nested arrays was loaded with its data in Chromium.

## Review

Findings rated 1 to 5 for confidence that they are real and must be fixed; those below 4 were reassessed.

First round, on the first version (2026-12-26). `/code-review`:

- 5, fixed: a string of 10 MB in the data, such as an image as a data URL, threw in the constructor (decision 2).
- 4, fixed in part: 200 KB of escaped quotes took 18.8 s, now 3 ms. Unclosed tags: see the second round.

`tagify-review`, by an agent that did not write the change:

- 4, fixed: the requirement promised more than the code does (#1647, a mention inside pasted data).
- 3, reassessed as 4, fixed: no test of a paste, nor of the check that the closing interpolator follows the JSON.
- 3, fixed: the comment that explains the steps of one character named the wrong case.
- 2, fixed: the reason `MIX-MODE.md` gave for the Map `mentions` was not true.

Second round, on the final code but for its last fix. `/code-review`:

- 4, fixed: 99 KB of `[[{`, or 50,000 `{` with `{{ }}`, froze the page for 6 to 8 s. Text where the `{` is not followed by a `"` or a `}` was then refused at once. Decision 5 replaced that check.

The ponytail review and `tagify-review`, by another agent that did not write the change: nothing to fix. It rated the same slow case 2.

Third round, on the final code: `/code-review`, and `tagify-review` by a third agent, about the last fix. In 2.46 million random texts that fix changed no result.

- 3, recorded at first, then fixed after the pull request opened: a text made of unfinished tags was still slow (decision 5).

Fourth round, on the limit (2026-12-26). `/code-review`: no findings. `tagify-review` and the ponytail review, by a fourth agent:

- 2, fixed: the comment and "Limits" were too narrow for `{{ }}`, and the slowest text was not named.
- 1, no action: a broken tag that is short counts too.

Fifth round (2026-12-26): the maintainer asked, twice, for the least code that does the job. The result is the same on 800,000 random texts. `/code-review` and `tagify-review` with the ponytail review, by an agent that did not write it, on a version without `JSON.parse`:

- 5, fixed: broken data of one tag, such as a quote that is not escaped, took in the good tags after it, and they were lost. The check is back, with a test.
- 5, fixed by the same: a pasted source whose data holds a whitelisted mention became one broken tag.

From the second round:

- 1, no action: `[[{"a":[[{"value":"b"}]]}]]` was the tag `b` between text, and is one tag now. The text is also valid nested data, so nothing can tell the two apart.

## Open Questions

None.
