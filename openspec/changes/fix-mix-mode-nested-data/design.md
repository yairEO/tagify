# Design

## Cause

`parseMixTags()` splits the value on every `mixTagsInterpolator[0]`, and each part on `mixTagsInterpolator[1]`. It also splits at those inside the JSON of a tag, and at one that a character of the text before the tag completes.

## Decisions

1. **Fix the reading, not the format.** Rejected: writing the JSON so that it never holds the interpolators (`[ [`, `\u005b`). Values that are already saved would stay broken, and every server that reads the field would get another text.
2. **`splitMixText()` looks for the interpolator followed by `{`**, reads the JSON object to its closing brace, and takes it as a tag only when the closing interpolator follows and `JSON.parse` accepts it. Otherwise it goes on one character further, which finds a tag after a `{` of the text when the interpolator is `{{`. Braces in strings do not count. Rejected: a regular expression for the strings, the first version, which threw a `RangeError` on a string of 10 MB.
3. **The text between those tags is split as before**, so tags written by hand (`[[aa]]`), broken JSON and #1647 stay as they are. 300,000 random texts made of interpolators, braces, quotes and tags with flat data gave the same tags and text as the old code.
4. **A paste uses it too**, since `pasteAsTags` calls the same function: a saved tag pasted as its source keeps nested data. A whitelisted mention inside its data (`"ask @zz, ok"`) still breaks it: `convertPastedTextToMixTags()` replaces the mention first. The keys of pasted mentions never start with `{`.

## Limits, as before

- Spaces between the interpolator and the JSON (`[[ {…} ]]`), which Tagify never writes: read as before, so nested data breaks there.
- A `[[` at the end of a text, or right before a tag, is lost (#1647).
- A `]]` in the text before the first tag makes a tag of that text when it is loaded: `foo]] bar` gives the tag `foo`.
- New: a text with thousands of saved tags that never close is slow, since each one is read to the end of the text. In Node, 104 KB of `[[{"value":"x` take 1.9 s and 40 KB of `[[{"` take 0.9 s (100 KB: 5.5 s), growing with the square of the length. For comparison, 100 KB of plain tags (9,000) take 2.4 s in Chromium, as before. 5,000 saved tags with nested data are split in under 20 ms.

## Not verified

- `mixMode.integrated` with nested data: it goes through the same function, and was not run.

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

- 4, fixed: 99 KB of `[[{`, or 50,000 `{` with `{{ }}`, froze the page for 6 to 8 s. Text where the `{` is not followed by a `"` or a `}` is now refused at once, and both take about 10 ms. What stays slow is under "Limits".

The ponytail review and `tagify-review`, by another agent that did not write the change: nothing to fix. It rated the same slow case 2.

Third round, on the final code: `/code-review`, and `tagify-review` by a third agent, about the last fix. In 2.46 million random texts that fix changed no result.

- 3, reassessed and recorded: a text made only of unfinished tags is still slow, as under "Limits". Only text made for it is, the same size of plain tags takes seconds too, and a linear reader would need a parser that follows every `{` at once.

From the second round:

- 1, no action: `[[{"a":[[{"value":"b"}]]}]]` was the tag `b` between text, and is one tag now. The text is also valid nested data, so nothing can tell the two apart.

## Open Questions

None.
