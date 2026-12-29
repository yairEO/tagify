# Design

## Cause

`generateClassSelectors()` in `src/tagify.js` puts a dot before the class: `.px-2.5` is a syntax error, and `.w-1/2` too. Every lookup by class in `src/` goes through these `…Selector` properties; the rest of the code uses `classList`, which takes any name.

## Decision

- The selector is `[class~="px-2.5"]`, "an element whose `class` has this word". Inside the quotes only `"` and `\` need a backslash, and `JSON.stringify()` adds it.
- `split(" ")[0]` becomes `splitClasses()`, already used for `tag` on that line, so that both cases go through one path.
- The default `dropdownItem` template puts its classes in double quotes, as the other templates do. In single quotes, `before:content-['→']` ended the attribute, and no suggestion could be chosen. The review found this one.
- The browser needs longer for this selector: 0.25 ms instead of 0.02 ms to find 1,000 tags in Chromium. Adding 1,000 tags at once, or 200 more one by one, takes as long as before (0.16 s and 1.8 s).
- `getTagElms()` stays: its arguments are part of a selector, and an app may pass `'bad.red'`.

Rejected:

- `CSS.escape()`, the built-in for this. jsdom does not have it, and apps run their tests there: `new Tagify()` would throw.
- A backslash before each special character, with `replace()`. It breaks on a name that starts with a digit, such as `2xl:p-4`, which needs another form of escape.

A blind outline arrived at the same line. It also rewrote `getTagElms()`, which this issue does not need.

## Left alone

- A class with a double quote, such as `content-["x"]`: it ends the `class` attribute in the templates. That is new for `dropdownItem` and `dropdownItemSelected`, whose quotes were single, and as before for the others. Tailwind takes single quotes too.
- An app that passes a class such as `px-2.5` to `getTagElms()` has to escape it.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
