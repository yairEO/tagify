# Design

## Cause

`src/tagify.scss` exists only in the `exports` of `package.json`. Vite, webpack's `sass-loader` and Sass `pkg:` URLs read those. A Sass load path, or a relative path into `node_modules`, looks for the file itself.

With the file there, `@import` still failed in Sass 1.74.1 to 1.97.2: `Top-level selectors may not contain the parent selector "&"`. The cause is a Sass bug, fixed in 1.97.3 (its changelog: "nesting an at-rule within multiple style rules in plain CSS could cause outer style rules to be omitted"). `src/tagify.css` had one such at-rule, `@supports (-moz-appearance: none)`. Those versions turned it into a rule for `&::after` without its selectors. So in Firefox, the `::after` of a focused empty field was not hidden for any app that compiled `src/tagify.css` with them.

## Decision

- `src/tagify.scss` holds `@forward "tagify.css"`. The extension is needed: `"tagify"` would mean the file itself.
- The `@supports` rule stands on its own, with the whole selector written out: the same specificity as before.
- `exports` still points the alias at the CSS file, so that a JavaScript `import` of it works without Sass.
- The test reads the two files as text, so the project needs no Sass: the maintainer wants no `sass` package. It asserts that the alias forwards to `tagify.css` and that no at-rule there is nested. That Sass compiles them was tried by hand ("Checked").

Rejected:

- Only limiting the README's promise to tools that read `exports`: the file is one line.
- `@forward` alone: `@import` fails before 1.97.3 (January 2026), and `@import "…/src/tagify"` without the extension, which works today in those versions, would break.
- A second file, `tagify.import.scss`, which Sass prefers for an `@import`, with `@import "../dist/tagify"`: works in every version, but leaves the wrong rule, and adds a second deprecation warning.

## Checked

With the packed package installed in a separate folder. Each cell: before, after.

| | Sass 1.74.1 to 1.97.2 | Sass 1.97.3 to 1.109.0 |
|---|---|---|
| `@import` or `@use` of `src/tagify.scss` | not found, works | not found, works |
| the same without `.scss` | works, works | works, works |
| the `@supports` rule | wrong, right | right, right |

Sass 1.72 and older can't read nested CSS at all, before and after.

The computed styles of the page, the field and its input, with `::before` and `::after`, are the same with the old and the new `src/tagify.css` in Chromium, Firefox and WebKit: empty field, field with tags, select and mix mode, each with and without the focus and the loading state. Only the values of running animations differed.

## Can the test fail?

It fails without `src/tagify.scss`, and with the old `src/tagify.css`.

## Review

`/code-review`: no findings. An agent that did not write the change (`tagify-review` and the ponytail review): nothing to fix in the code. It rated two findings, 2 and 1 of 5: the test missed one form of nested at-rule, and a comment in `src/tagify.css` said too much. The comment is corrected, and the test, which compiled the files with a pinned `sass` at that time, was replaced after the review by the one above, which sees every form.

## Open Questions

None.
