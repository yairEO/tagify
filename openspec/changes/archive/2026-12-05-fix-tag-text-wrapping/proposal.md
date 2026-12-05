# Proposal

## Why

The text of a tag with spaces wraps inside the tag. A long tag of several words becomes a tall block of two to five lines instead of staying one line high, and the two README recipes that keep the tags in one row ("Single-row tags with horizontal scrollbar", "Render tags in one single line") give rows of tall tags as soon as a tag has a space. The maintainer decided on 2026-12-04 that this is a defect of the stylesheet: the text of a tag does not wrap (decision 44 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, rows "deferred, batch 4" 10, 12 and 13 of `scenarios.md` there). The README already promises it: "Tags can be trimmed via `hellip` by giving `max-width` to the `tag` element", and `--tag--max-width` is the "Maximum tag width, which gets trimmed with *hellip* after".

On 2026-12-05 the maintainer restated the intent: tags still wrap onto new rows inside the field; only the text inside each tag does not wrap.

## What Changes

Three rules of `src/tagify.css` (one patch, 4 lines added and 2 removed):

- The text of a tag keeps its spaces and no longer wraps: `white-space: pre-wrap` becomes `white-space: pre` on the children of a tag. A tag too wide for its `max-width` is cut with an ellipsis, as a tag of one long word already is.
- The field is at most as wide as its container: `max-width: 100%` on `.tagify`, which is `inline-flex` and so far grew as wide as its widest tag. Without it, `--tag--max-width: 100%` cuts nothing in a field that has no width of its own: the field grows past its container instead, as it already does for a long single word. The `transition` of `.tagify` leaves `max-width` out (`transition: .1s, max-width 0s`), so that a `max-width` set by the page's own CSS applies at once instead of animating.
- In select mode, the chosen value may shrink to the width of the field: `min-width: 0` on the tag of a select-mode field. Without it, a long value sticks out of the field's edge by up to 85 px (today only a long single word does).

Three expected-failure marks are removed. They are the three tests of decision 44:

- `tests/templates.spec.js`: "with a `max-width` on the tags, the text of a long tag of several words stays on one line and is cut with an ellipsis"
- `tests/recipes.spec.js`: "FAQ: Single-row tags with horizontal scrollbar, 30 tags of two words stay in one row, each one line high, and the field scrolls"
- `tests/recipes.spec.js`: "FAQ: Render tags in one single line, 60 tags of two words stay in one row, each one line high"

No issue number: decision 44 came from the test catalogue, not from a GitHub issue. No setting, method, event or class name changes.

**Can a correct program observe the difference?** Only on screen: long tags are one line high and cut, a select-mode value stays inside its field, and a field is no wider than its container, also when the page gives it a larger width. No value, event or API changes. The maintainer decided on 2026-12-05 that it is a visible change, not a breaking one, with this line in the release notes and no README change:

> The text of a tag no longer wraps, and the field is no longer wider than its container: a tag wider than its max-width (by default the width of the field) is cut with an ellipsis, also when it has spaces. To get the old behaviour back: `.tagify { max-width: none }` and `.tagify__tag > div > * { white-space: pre-wrap }`.

## Capabilities

### New Capabilities

- `tag-layout`: how tags are laid out in the field: tags wrap onto rows, the text of each stays on one line and keeps its spaces, a tag is cut with an ellipsis at its maximum width, and the field stays inside its container.

### Modified Capabilities

None.

## Impact

- **Source**: `src/tagify.css` only. `dist/` is rebuilt at the next release as usual; this change does not commit it.
- **Tests**: the three marks above are removed; no assertion changes and no test is added (the three tests are the specification).
- **Records**: a row in "Fixed since" of `decisions.md` in `openspec/changes/archive/2026-12-05-overhaul-test-suite/`.
- **README**: unchanged, as the maintainer decided. It already describes the behaviour (Features, and the `--tag--max-width` row), and both recipes still give one row of tags one line high.
- **Users**:
  - Long tags of several words are one line high and cut with an ellipsis at the width of the field (or at a `max-width` given to the tags).
  - A field without a width of its own stays inside its container instead of growing past it.
  - A field given a width larger than its container (`.tagify { width: 500px }` in a box of 300 px) is now as wide as the container.
  - With the README recipe "Render tags in one single line" (`.tagify { flex-wrap: nowrap }`), the field is as wide as its container and a row of tags longer than that runs past its right edge; before, the field grew as wide as the row (4,553 px for 60 tags). The recipe's other variant, "Single-row tags with horizontal scrollbar", scrolls as before.
  - Custom tag templates that relied on wrapping stop wrapping; the release-notes line gives the way back.
- **Seen on the way, not fixed here**:
  - A tag cut at `--tag--max-width: 100%` still sticks out past the field's edge by its own left margin, because the maximum width does not count the margin. This is true today for any field that has a width.
  - While a tag is edited in normal mode, its text is not limited to 350 px, although `src/tagify.css` gives edited text `max-width: 350px` (measured 553 px wide before this change, 659 px after it, in a field of 600 px).
- **Depends on** nothing open. The change `fix-browser-differences` is still open for two maintainer tasks; it touches neither `src/tagify.css` nor the three tests.
