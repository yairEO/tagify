# Design

## Context

See `proposal.md` for the motivation. Everything below was measured on 2026-12-05 in a scratch worktree of commit `b4756bb` (`origin/next`), with `@playwright/test` and its builds of Chromium, Firefox and WebKit, the same numbers in the three engines unless stated. "Before" is the stylesheet of `next`.

**Cause.** `src/tagify.css`, rule `.tagify__tag > div > *` (the children of a tag's inner `<div>`: the text span of the default template, and whatever a custom `tag` template puts there), line 231: `white-space: pre-wrap`. It keeps spaces and lets the text wrap at them. A word without spaces cannot wrap, which is why a long single word is already cut with an ellipsis (where the tag is limited in width) and a long value of several words is not.

**Why `pre-wrap` is there.** The rule was `white-space: nowrap` until commit `9a7eb15` (2020-08-05, "optionally trim tags white spaces") made it `pre-wrap`, together with the new setting `trim`: with `trim: false`, a tag's leading, trailing and repeated spaces must show, and `nowrap` collapses them. Wrapping came along as a side effect. `white-space: pre` keeps the spaces as `pre-wrap` does and does not wrap, as `nowrap` does not: what both the 2020 commit and decision 44 ask for.

**What `pre` alone would do.** The field is `display: inline-flex` with no width, so it is as wide as its content, and its minimum width is that of its widest tag that cannot break. `--tag--max-width: 100%` cannot cut a tag that the field grows to hold. Today a long single word pushes the field past its container this way; with `pre`, so does a long tag of several words. In select mode the tag has `max-width: none`, and its editable text has `max-width: 350px`; as a flex item with `min-width: auto`, the tag cannot be narrower than that, so a long value sticks out of even a field that has a width. The maintainer chose (2026-12-05) to fix both here, which gives the three rules of the decisions below.

**What the marked tests show.** With their marks removed and no fix, all three fail in the three engines for the reason the mark gives: the long tag is 162 px taller than the tag `a`; in the two recipes, the text of each tag of two words takes 5 lines (Chromium) or 3 (Firefox, WebKit). With the fix, they pass.

**What changes on screen.** A value of 80 characters (14 words) in a box 300 px wide unless stated:

| Case | Before | After (`reference/tag-text-on-one-line.patch`) |
|---|---|---|
| normal mode, field without a width | field 300 px, tag 46 px high (2 lines) | field 300 px, tag 28 px high, cut with an ellipsis |
| normal mode, the same value as one word | field grows to 612 px | field 300 px, tag cut with an ellipsis |
| 20 short tags of one or two words | several rows | 7 rows, every tag inside the field, each 28 px high |
| select mode | value 74 px high (wraps) | value 261 px wide, inside the field, 38 px high (as a short value), cut |
| mix mode | tag 64 px high | tag 28 px high, 288 px wide, cut |
| editing the long tag, field 600 px | text on 2 lines | text on 1 line; typing at its end keeps the caret visible |
| `trim: false`, value `  a   b  ` | text 43 px wide (`a b`: 19 px) | unchanged |
| field given `width: 500px` in the box of 300 px | field 500 px | field 300 px |
| recipe "Single-row tags with horizontal scrollbar" (its rule added after the field was created) | field 500 px, scrolls | field 500 px, scrolls |
| recipe "Render tags in one single line", 60 tags | field as wide as the row (4,553 px) | field as wide as the page (1,264 px); the row runs past its right edge |

**The prototype.** `reference/tag-text-on-one-line.patch` (the three rules of `src/tagify.css`) and `reference/remove-marks.patch` (the three marks) were applied in the scratch worktree:

- `pnpm run test:browsers`: 2,933 passed, 64 skipped, exit 0.
- `pnpm run test:dist`: 982 passed, 17 skipped, exit 0.
- `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs` and the same with `deferred`: both exit 0.
- The three recipe tests ("Single-row tags…", "Render tags in one single line…", "Scroll all tags within one line…"), 10 times each in the three engines: 150 passed.
- `git apply --check` accepts both patches on `origin/next` (`b4756bb`).
- An earlier run with the rule of `pre` alone failed once, in `#563 custom classNames replace the default ones everywhere` in WebKit, with the tag `a` missing: the flaky test that `tagify-ci-and-prs` lists (there in Chromium, with the same symptom). Repeated 20 times in WebKit, it passed 20 times with the fix and 20 times without it.

**Not verified.**

- Desktop browsers, apart from Chrome. Everything was measured in the builds Playwright ships; on 2026-12-05 the maintainer looked at the demo page of the branch in desktop Chrome and found it right (task 3.1). Desktop Firefox and Safari were not checked.
- Custom `tag` templates whose children of the inner `<div>` hold more than one line of text by design (a name above an e-mail address in one element, for example). They stop wrapping too. The examples of `docs/examples/` were covered only by `pnpm run test:dist`, which does not measure the height of tags.
- A tag whose value contains a line break (`\n`, see the marks in `tests/paste.spec.js`). Both `pre` and `pre-wrap` keep line breaks by the CSS specification, so the tag should look as it does today; it was not measured.
- Right-to-left fields.
- Pages that change the field's `max-width` with their own transition: `transition: .1s, max-width 0s` on `.tagify` is overridden by any `transition` the page sets on `.tagify`.

## Goals / Non-Goals

**Goals:**

- Tags wrap onto rows; the text of each stays on one line and keeps its spaces (`specs/tag-layout/spec.md`).
- A tag wider than the field is cut with an ellipsis, in normal, select and mix mode, and the field stays inside its container.
- The three marks of decision 44 disappear.

**Non-Goals:**

- The 4 px by which a tag cut at `--tag--max-width: 100%` overhangs the field's edge (its left margin is not counted). It is the same today in any field that has a width.
- The editing limit of 350 px, which does not apply in normal mode.
- Chromium not scrolling the edited text to the caret on End alone (Firefox in 1 run of 3): the caret shows again at the first character typed. A long single word behaves the same today.
- Rebuilding or committing `dist/`.

## Decisions

### 1. `white-space: pre` on the children of a tag

One word changes in the rule `.tagify__tag > div > *`. The selector stays as it is, so the rule still covers every child of a tag's inner `<div>`, as `nowrap` did before 2020 and `pre-wrap` does now.

*Alternative rejected: `white-space: nowrap`.* It is what the rule was before 2020, and it breaks `trim: false`: repeated and edge spaces collapse.

*Alternative rejected: `.tagify__tag { flex-shrink: 0 }`.* Row 12 of the catalogue names it as a fix for the recipe "Single-row tags". It only stops tags from shrinking in a row that does not wrap; the test with `max-width: 60px` still fails, because the text still wraps inside the 60 px.

*Alternative rejected: narrow the selector to the text span (`.tagify__tag-text`).* It would leave custom templates wrapping, and the stylesheet does not use that class anywhere today.

### 2. The field is at most as wide as its container

`max-width: 100%` is added to `.tagify`. The field still sizes to its content while that fits, so a field with short tags is still as narrow as its content (184 px for the tag `abc` and the input); only a field whose tags do not fit stops at the width of its container, and the tag's own `max-width: 100%` then cuts it. Decided by the maintainer on 2026-12-05 ("fix it here"), knowing that it also caps a field given a larger width than its container, and that in the recipe "Render tags in one single line" a long row runs past the field's edge instead of the field growing as wide as the row.

`.tagify` has `transition: .1s`, which covers every property. `max-width` used to be `none`, which cannot be animated; `100%` can, so a `max-width` added by the page later (as the recipe tests do, and as CSS loaded after Tagify does) animated over 100 ms, and the recipe test "Single-row tags…" read the field at 512 px instead of 500 px (4 of 12 runs, in Chromium and Firefox). `transition: .1s, max-width 0s` keeps every other transition and applies a new `max-width` at once.

*Alternative rejected: `width: 100%` on `.tagify`.* Every field would fill its container, also with few tags: a visible change for every user, not only for long tags.

*Alternative rejected: a narrower `transition-property` list.* It would need the list of everything `.tagify` animates today (the border colour on hover and focus, and whatever pages rely on); excluding the one property is smaller.

### 3. In select mode the value may shrink to the field

`min-width: 0` is added to `.tagify--select .tagify__tag`, after its `max-width: none`. The flex item may then be narrower than its text, and the text span's own `overflow: hidden` and `text-overflow: ellipsis` cut it. A short value is unaffected (38 px high, as before). It also brings a long single word inside the field, which sticks out today. Decided by the maintainer on 2026-12-05.

*Alternative rejected: `max-width: 100%` on the select-mode tag instead of `none`.* `max-width: none` and `flex: 1` are there so that the value fills the field; `min-width: 0` keeps that and only removes the floor.

### 4. Tests

The three marked tests are the specification and are not changed beyond removing their marks. In `tests/recipes.spec.js` the table `singleRow` then has no case with a defect, so its two columns of defects, the two `test.fail` lines and the half of the comment that describes them go (`reference/remove-marks.patch`). The test titles do not change, so `written/recipes.md` and `check-scenarios.mjs` need nothing.

No test is added with the fix. The cases of decisions 2 and 3 (a field without a width, a select-mode value) are scenarios of the spec and were measured in the prototype; the maintainer decided that they get tests (task 3.2), which came in a pull request of their own after the fix.

## Risks / Trade-offs

- **Fields given a width larger than their container are capped** → decided by the maintainer; the release-notes line gives `.tagify { max-width: none }` to undo it.
- **Custom tag templates that relied on wrapping stop wrapping** → the release-notes line gives the one rule that brings it back.
- **A page that sets its own `transition` on `.tagify` brings the animation of `max-width` back** → only a 100 ms animation when the page changes the field's `max-width`; noted under "Not verified".
- **Measured in Playwright's builds only** → the same builds CI uses; task 3.1 is a look in desktop browsers.

## Migration Plan

One commit with the stylesheet, the removed marks and the row of "Fixed since". Rollback: `git apply --reverse` of both patches.

## Open Questions

None. Answered by the maintainer on 2026-12-05:

1. Select mode: add `min-width: 0` (decision 3).
2. Release notes: a visible change, not a breaking one; the line is in the proposal.
3. A field without a width: fix it here with `max-width: 100%` (decision 2).
4. The README recipe "Render tags in one single line": the maintainer answered "I DO want tags to wrap to new lines within the field. I just don't want text INSIDE each tag to wrap". By default tags still wrap onto rows (measured: 20 tags take 7 rows), which the spec now states; the recipe, which turns that off on purpose, stays as it is.
5. README: no change; the release notes only.
