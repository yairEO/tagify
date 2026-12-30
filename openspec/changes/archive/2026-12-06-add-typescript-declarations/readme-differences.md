# Where the README and the code differ

Found while every documented member was checked against `src/` for the type declarations (2026-12-06, at commit `3016135` of `next`). The declarations follow the code in each case, as the maintainer decided. "Run" means the behaviour was seen in Chromium; "read" means it was only read in the source. On the same day a validation pass recorded, in Chromium, what each of the 22 events and the 4 hooks carries in normal, select and mix mode, and the return value of every declared method: the rows it confirmed say "run".

## Update of 2026-12-29, after the rebase onto `next` at `fcd9fdf6`

The tables below are the state of 2026-12-06. `next` has changed since, and the declarations were compared with it again. "Run" and "read" mean the same as below.

| What changed on `next` | Declared as now | Checked |
|---|---|---|
| "add" fires once for each tag in every mode, with the tag element (rows 13 and, for "add", 14) | `{ tag: HTMLElement; index?: number; data: T }`: `tags` is gone, `tag` and `data` are always there | run |
| "invalid" fires without `tag` and `index` when no tag is shown | `tag` optional | run (`createInvalidTags: false`), the rest read |
| "remove" has no `tag` when the browser removed the tag from a mix-mode text | the type allowed it already; its comment says so now | read |
| The setting `required` works (row 2) | `required?: boolean` | run |
| `mixMode.insertAfterTag` takes a Node (row 3) | `string \| Node` | read |
| `autoComplete: true` and `false` are documented (part C) | `boolean \| AutoCompleteSettings` | read |
| `mixTagsAllowedAfter: null` is documented | `RegExp \| null` | read |
| `dropdown.appendTarget` may be a shadow root, and `settings.dropdown.appendTarget` is `undefined` unless given | `HTMLElement \| ShadowRoot`, or a function that returns one | read; the `undefined` run |
| `tagify.helpers.escapeHTML()` is in a README example (part C) | `helpers: { escapeHTML }`, the only helper the README names | run |
| The tag property `readonly` | `readonly?: boolean` | read |
| `addMixTags()` returns an empty array when no tag is given (row 11) | `HTMLElement[]` added to its return type | run |
| React: `children` is the initial value (row 8), and `disabled` and `userInput` are documented (part C) | the three props | read |
| React: a template may be a React component | the `settings` prop takes templates that return an element | read |
| "edit:input": `data` holds only `newValue` for a tag that is not in `value`, such as that of `addEmptyTag()` | the other properties optional | read |
| `state.selection`: all three members are `undefined` when nothing on the page is selected | the three optional | read |
| `DOM.input` and the setting `classNames` (part C): the maintainer chose to document them, in this pull request | `input: HTMLElement`; `classNames?: Partial<ClassNames>` | run (the existing tests of both) |

Still true: rows 1, 4, 6, 7, 9 and 10 of part A, `autofocus` of row 2, and the rest of part C. Fixed since: `getPersistedData()`, `clearPersistedData()` and a string `pattern` (the paragraph under part B).

## A. The README says something else than the code does

| # | README | Code | Declared as | Checked |
|---|---|---|---|---|
| 1 | `originalInputValueFormat` gets the array of the tags ("Modify original input value format") | True in normal and select mode. In mix mode it is called once per tag, with that tag's data (the tests `#1037` in `original-field.spec.js` and "gets each tag" in `mix-mode.spec.js` pin this) | `(value: T[] & T) => string`, so a function written for either mode compiles (`design.md`, decision 5) | run |
| 2 | "HTML input & textarea attributes": the attributes "can also be set by Tagify settings Object" | `pattern`, `placeholder` and `readonly` (lower case; the README writes `readOnly`) work as settings. `required` does not: it is read from the attribute only (decision 43 of `decisions.md`, a known defect). `autofocus` does not either: `input.autofocus` is all that is read | settings `pattern`, `placeholder`, `readonly`; no `required`, no `autofocus` | read |
| 3 | `mixMode.insertAfterTag` is a "Node/String" | A string works. A Node breaks adding a tag: merging the settings copies it into a plain object (decision 42, a known defect) | `string` in the settings. The method `insertAfterTag(tagElm, node)` does take a Node | read |
| 4 | Methods: `getTagElms` "returns a DOM nodes list" | Returns an array (`tests/api.spec.js` pins it), and takes class names to filter by | `(...classNames: string[]) => HTMLElement[]` | run |
| 5 | Methods: `parseMixTags` "converts a String argument into HTML" | It also makes that HTML the content of the field and rebuilds `value` | `(s: string) => string`, with the side effect in its comment | read |
| 6 | Hooks: `suggestionClick` gets an "Object (click event data)" | It gets `(event, { tagify, tagData, suggestionElm })`. The event is a click, or a keydown when Enter chooses the suggestion | as the code | run |
| 7 | Hooks: `beforeKeyDown` has no parameters; `beforeRemoveTag` gets an array | `beforeKeyDown(event, { tagify })`; `beforeRemoveTag(tags, { tagify })`, each tag being `{ node, idx, data }` | as the code | run |
| 8 | React: `children` is a way to give the value ("`value`/`defaultValue` props are prefered") | `children` is never used as the value: in `defaultValue: children \|\| typeof _value == 'string' ? _value : JSON.stringify(_value)` the `\|\|` binds before the `?`, so with `children` the field gets `_value` | no `children` prop | read; React was not run |
| 9 | React: `defaultValue` is the "same as `value` prop" | When both are given `defaultValue` wins at mount; only a change of `value` is followed afterwards | both props, with that in their comments | read; React was not run |
| 10 | Settings: `delimiters` is a "String" | A RegExp works too (`new RegExp(delimiters, 'g')`), and mix mode sets `null` when none is given | `string \| RegExp \| null` | read |

## B. The README is silent, and the code is not what one would guess

| # | Member | Code | Declared as | Checked |
|---|---|---|---|---|
| 11 | `addTags()`, `addMixTags()`: the return value | Normal and select mode: an array of the tag elements. Mix mode: the element, for one tag with a `prefix` or while a tag is being typed; otherwise `frag.children` of a fragment that was emptied by appending it, so an `HTMLCollection` of length 0 | `HTMLElement[] \| HTMLCollection \| HTMLElement` | run |
| 12 | `removeTags()`: the return value | A promise (it waits for the `beforeRemoveTag` hook), or `undefined` when there was nothing to remove | `Promise<void> \| undefined` | run |
| 13 | "add" in mix mode | For `addMixTags()` the `detail` has only `tags`; for a typed tag, `detail.tag` is a copy of an internal `{tagElm, tagData}` object, not an element (marked in `tests/events.spec.js`) | all members optional; `tag?: HTMLElement`. **This is the one place the type is narrower than the code**: the non-element `tag` of the marked defect is described in the comment, not in the type, so that normal-mode code needs no `instanceof` check | run |
| 14 | "remove" | `removeAllTags()` fires it once with an empty `detail`; a refused tag that was kept (`keepInvalidTags`) and is then removed has no `data` | `tag`, `index` and `data` optional | run (`removeAllTags()`); the rest read |
| 15 | "input" in mix mode | The `detail` is `{ textContent, prefix?, value? }`, not the `value`, `inputElm` and `isValid` of the README | all members optional | run |
| 16 | "paste": `detail.clipboardData` | An empty plain object, not a `DataTransfer`: the copy of the `detail` loses it. The `beforePaste` hook gets the real one | left out of the event; present in the hook | run |
| 17 | `detail.event` of "keydown", "click", "paste", "edit:input", "edit:keydown", "dropdown:select" | A plain copy (decision 36): calling `preventDefault()` on it throws `TypeError: Illegal invocation` | `EventCopy<E>`: the values without the methods | run |
| 18 | `dropdown.hide()`, `dropdown.selectAll()`: the return value | `selectAll()` returns the instance; `hide()` returns it, or `undefined` when the list was not shown | as the code | run (`selectAll()`, and `hide()` on a closed list); the rest read |
| 19 | `tagify.value[n].value` | Always a string for an added tag (`123` becomes `"123"`), while whitelist items keep a number | `string \| number` in `TagData` | read |
| 20 | `transformTag`: its return value | Ignored when a tag is added. Used in place of the data when a suggestion is chosen while a tag is edited | returns `void` | read |

Known defects that the declarations do not show, because the signature is right and the behaviour is not: `getPersistedData()` returns nothing and `clearPersistedData()` removes nothing (decisions 23 and 24); a string `pattern` is ignored outside mix mode (decision 7, fixed by the open pull request #1538).

## C. Not documented in the README, so not declared

A TypeScript user gets a compile error for these until they are documented and declared, or casts.

- Members of the instance: `DOM.input` (and the other elements of `DOM` beside `scope`, `originalInput` and `dropdown`), `getInputValue()`, `trigger()`, `getLastTag()`, `removeTag()` (the old name of `removeTags()`), `helpers`, every `state` entry beside `inputText`, `editing` and `selection`, and the rest of the prototype.
- Settings: `classNames` (readable on `tagify.settings.classNames`, not accepted by the constructor), `mixMode.integrated`, a boolean `autoComplete`, `isJQueryPlugin`.
- Parameters: `getSetTagData(tagElm, data, override)`, `parseMixTags(s, { skipDOM })`, `createTagElem(tagData, extraData)`, `dropdown.selectAll(onlyRendered)`.
- React props that the component reads: `disabled`, `userInput`.
- The Vue wrapper (`dist/tagify.vue`) and the deprecated jQuery plugin.
