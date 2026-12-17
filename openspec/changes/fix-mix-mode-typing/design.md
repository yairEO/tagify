# Design

## Context

`onMixTagsInput` (`src/parts/events.js`) reads the text before the caret and keeps the value being typed in `state.tag`. Enter, `addTags()`, the `input` event and the list all read `state.tag`. `dropdown.show()` and `hide()` (`src/parts/dropdown.js`) keep two signs of an open list: `state.dropdown.visible`, which stays set for 100 ms after `hide()`, and `state.dropdown.query`, which is `null` from `hide()` on.

## Causes and decisions

### 1. Where a tag may start (patch 01)

`onMixTagsInput` took the last pattern character before the caret, whatever stood before it. `convertPastedTextToMixTags` (`src/tagify.js`) tested `mixTagsAllowedAfter` only on the character after the value.

Both now call `getMixTagStarts`, which keeps the matches of `pattern` at the start of the text, after a tag or a line break, or after a character `mixTagsAllowedAfter` matches. What is easy to get wrong in it, each with a test:

- **The character before may be in another text node**, since the text nodes of mix mode are never joined: after a tag between two letters was removed, and for a paste after a letter of the field. `getCharBefore` (`src/parts/helpers.js`) walks back over them.
- **The zero-width space** that Tagify puts before a tag counts as no character. Otherwise no tag could be typed between two tags.
- **`/(^|\s)@/`**, a likely workaround for #1345, matches the space itself. It works today, so spaces at the start of a match are skipped.
- **`search` and not `test`** on `mixTagsAllowedAfter`: with the flag `g`, `test` remembers where it stopped, and today loses a pasted tag.
- **`null`** for the setting allows every character. Today it works for typing and throws on a paste.

The last allowed match is the one that counts, so `#` after an unfinished `@zzz` opens its own list (with `/@|#/`, today the search is for `zzz #`), and `@bob@x` searches for `bob@x`, so a whitelisted address can be typed. The same rule restarts a value that holds the other pattern character: `@issue #5` now searches for `5`. `@@` searches for `@`. A `pattern` given as a string is matched literally when typing, as it already was when pasting: today `'$'` never opens the list, and `'+'` throws.

*Rejected: test the character only, and leave the search as it is.* `a@b.com #` would then find the `@`, refuse it, and never reach the `#`.

### 2. Enter, and a value that is no longer typed (patch 02)

Since b0e38e12 Enter returned whenever `state.tag` was set (it was meant for Enter on a suggestion), and nothing cleared `state.tag` when the value became no tag.

- **Enter belongs to the list** when a value is being typed and its list is open (`query`), about to be drawn, or loading. Otherwise it breaks the line. "About to be drawn" is the 10 ms before `dropdown.show()` runs (`state.mixMode.isListPending`): without it, an Enter pressed at once after the last letter breaks the line where the list was about to open. "Loading" is `tagify.loading(true)`, as in the README's example of a whitelist from a server.
- **With `dropdown.enabled: false` Enter does nothing while a value is typed**, as today. That setting is how a program that shows suggestions of its own turns Tagify's off, and its Enter handler then calls `addTags()`, which needs the typed value to replace (a review finding).
- **This is read when the key is pressed**, and Enter is prevented there too, as in the other modes (`tagify-internals`, "Keys"). In the callback of the hook it is too late: the browser has made its own line break.
- **`onMixTagsInput` clears `state.tag`** unless the caret is after a pattern character, and closes the list then, as before. Its two early returns (a tag removed by the browser, and `maxTags` reached) and a caret moved without typing leave it as it was, as today.

*Rejected: clear `state.tag` when no list can open.* A program that shows its own suggestions relies on `state.tag` when it calls `addTags()`, and on `prefix` and `value` in the `input` event.

### 3. A list shown again (patch 03)

`show()` bound the keys and clicks of the list only when `visible` was unset, so for 100 ms after a list closed the next one got none. Then the timer of the first `hide()` marked the new, open list as closed. Both now read `query`. `visible` keeps its 100 ms, which stops a returning focus from opening the list again.

`onInput` has the same test for the other modes. The check after it must read `query` as well: the first version left `visible` there, which bound the keys of a list that had just closed because nothing matched, and Enter was lost in select mode. Three tests of `tests/select-mode.spec.js` caught it.

### 4. `duplicates` (patch 04)

`applySettings` copies `duplicates` into `includeSelectedTags` when that is `undefined`, but the default was `false`, so it never was. The default is now `undefined`. This applies to normal and mix mode, as that line of `applySettings` is written; select mode sets `includeSelectedTags` to `true` before it, as today. `includeSelectedTags: false` still hides the used values. With `duplicates: true`, `dropdown.selectAll()` now adds the whitelisted values that are tags already a second time, since it adds what the list offers.

### 5. The typed delimiter (patch 05)

`replaceTextWithNode` splits the text at the saved selection, and the one saved when the list was shown is from before the delimiter. It looked for `@foo` in `@fo` and gave up. The selection is now saved again first. WebKit leaves the caret before the new tag, so the caret is put after the delimiter.

Now that the tag takes the place of the typed text, a refused one (a duplicate, or outside the whitelist with `enforceWhitelist`) takes the text with it when it goes after 1000 ms, as a refused suggestion chosen with Enter already does (decision 55).

## Evidence

Run on 2026-12-16 and 17 in Playwright's Chromium, Firefox and WebKit, on `origin/next` at ad1c8658:

| What was run | Result |
|---|---|
| The 120 scenarios on today's code | 75 fail, 45 pass, the same in each engine except one that fails only in WebKit |
| The 85 added tests and the 5 marked ones on today's code | 53 and 5 fail. The other 32 pin what must stay |
| The fixes broken on purpose, in 20 places | each of those 32 tests fails under at least one |
| Each patch in turn, with the files that `tasks.md` names, and the tests of patch 02 20 times | all pass: the counts are in `tasks.md`; 960 of 960 |
| `pnpm run test:fix` with the five patches | `The fix is proven`: 7,200 runs of the added and unmarked tests, then 4,983 passed and 85 skipped in the three engines and against the bundle |
| A review of the plan and the patches by an agent that did not write them, by reading | 14 findings, worked in (`tasks.md`, 0.2) |

## Left out

- **A paste with `pasteAsTags` before an existing tag** gives the existing tag the data of the pasted one: `onPaste` takes the last tag elements for the new ones. One of the 45 controls meant to pass showed it. It loses data, and it belongs to `fix-mix-mode-adding`.
- **Enter while a tag is being edited** writes white space into its text, and **Enter does not write the original field** until the next key. Both are older and have other causes.
- **`mixTagsAllowedAfter` given as a string**, which the README does not allow, now throws when typing too, as it already did when pasting.
- **With `createInvalidTags: false`, a refused value typed before a delimiter** throws, as before, a line earlier. It is the known gap of `fix-mix-mode-adding`.

## Not verified

- **Desktop browsers and Android**: everything ran in Playwright's builds.
- **IME composition** after the pattern character.

## Release notes

> **Breaking**
> - Mix mode: the pattern character starts a tag only at the start of the text, after a tag or a line break, or after a character that `mixTagsAllowedAfter` matches, when typing as when pasting. `me@site.com` stays text (#1345). So do mentions written right after a letter, also in scripts without spaces such as Chinese, and after a bracket or a quote: add such characters to the setting where tags should start after them. A `pattern` given as a string is matched as it is.
> - Mix mode: Enter breaks the line after a typed value whose suggestions are not open. A program that chooses the value itself on Enter while Tagify's list is on should call `tagify.loading(true)` until it has, or turn the list off with `dropdown.enabled: false`.
> - With `duplicates: true`, the suggestions include the values that are tags already, in normal and mix mode, and `dropdown.selectAll()` adds them again. Set `dropdown.includeSelectedTags: false` for the old list (#366).
>
> **Fixed**
> - Mix mode: Enter breaks the line after text such as `meet @ noon`, or after Escape closed the suggestions, with one line break also when `hooks.beforeKeyDown` answers later.
> - A suggestions list that opens right after another one closed can be used.
> - Mix mode: a tag made by typing a delimiter appears in the field (#1249).

## Open Questions

1. **Should the default of `mixTagsAllowedAfter` change?** With the default of decision 12, `(@kenny`, `"@kenny` and `你好@kenny` stop opening the list. Adding brackets and quotes would cover the first two, but a pasted `(@kenny)` would then also need `)` after the value. A default of "anything but a Latin letter, a digit, `_`, `%`, `+` or `-`" (`/[^\w%+-]/`) would cover all three and still keep e-mail addresses as text, but a pasted `@kenny@stan` would make `kenny` a tag. *Recommended: keep the decided default*, as the patches do, and say in the release notes which characters to add. Either other default is one line of `defaults.js`, the README row and a few rows of tests.
2. **Should `duplicates: true` change the list in normal mode too, or only in mix mode?** *Recommended: normal mode too*, as the patches do. The code was written for that, and a list that hides a value the field accepts is wrong in normal mode too. `selectAll()` then adds duplicates.
3. **Should #1249 stay in this change?** It has no mark, and you wrote in the issue that mix mode has no delimiters. *Recommended: yes*, as the patches do. The code does have them, the tag is lost from the field, and the patch is a few lines that can be dropped without touching the others.
4. **With `dropdown.enabled: false`, should Enter keep doing nothing while a value is typed?** *Recommended: yes*, as the patches do (section 2). The price: with the list off, Enter right after an unfinished `@value` breaks no line until something else is typed.
