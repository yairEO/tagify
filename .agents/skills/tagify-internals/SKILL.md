---
name: tagify-internals
description: Tagify internals, the mechanisms that span files in `src/` and the invariants that past bugs broke. Use before changing or debugging code in `src/`.
---

# Tagify internals

A **mark** is a `test.fail(...)` in `tests/` that records a known defect; a **guard** is a flag in `tagify.state` set for a short time to suppress a reaction.

## Before you change a behaviour

- A behaviour that looks wrong may be a known defect with a decided target, or intended. Check first: `grep -n "test.fail(" tests/*.spec.js`, then `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` (its "Fixed since" lists what was repaired until 2026-12-26; for later fixes, search `openspec/changes/archive/` for the issue number). To fix a marked defect, follow `tagify-fix-known-defect`.
- The README is the API reference: a change of behaviour or of a default updates it in the same pull request.
- Edit `src/` only. `dist/`, `index.html` and `docs/examples/dist/` are written by the build, which the release (`version` script) runs; pull requests leave them alone (`tagify-ci-and-prs`). `src/tagify.css` is native CSS with nesting, shipped as-is, ASCII-only (see `rollup.config.mjs`).
- Before you change `src/react.tagify.js`, read [REACT.md](REACT.md).

## The three modes

Normal and select mode keep tags as siblings of the input span inside `<tags>` (`appendTag` inserts before `DOM.input`). Mix mode keeps them inside the contenteditable `DOM.input`, among text nodes. The paths split in `applySettings`, `addTags`, `loadOriginalValues`, `getInputValue`, `removeTags`, `onKeydown`, `onInput`, `onFocusBlur`; `repositionScopeInput` does nothing in mix mode. Before you change a mix-mode path, read [MIX-MODE.md](MIX-MODE.md).

Select mode: `addTags` empties the field, once a new value has an element to show, and calls `selectTag`, which `replaceTag`s the last tag and sets `value[0]`, valid or not. The tag's text is contenteditable (`plaintext-only`, so that no bold text gets in, #1717; not with `editable: false` or `readonly: true` in the data, where the text only takes the focus, #1711, #1722) and a click on it enters edit mode (without `edit:start`), so the user can type to filter the list. A choice made then clears `state.editing` and goes through `addTags`, as in an empty field: it fires `add`, not the `edit:*` events (decision 18). The "no match" item stands for the typed text, and ends the edit as Enter does (#1726). While a value is selected the input is `display: none`, so code that moves the focus in select mode targets the value's text (`getTagTextNode`), not `DOM.input`.

## Three copies of the tags

The tag elements (data on `elm.__tagifyTagData`), `tagify.value`, and the hidden original field must agree, and they change at different moments:

- `update()` writes the field at once (`setOriginalInputValue`). What it debounces is the rest: the `change` event, the persisted data, and `postUpdate()` (state classes, clearing `blockChangeEvent`). Several calls in a burst give one `change`.
- Adding writes the element and `value` in the same call. Removing waits for the `beforeRemoveTag` promise, and only then marks the tag `__removed` (a refused tag that is not kept, and an emptied one, before the hook is asked) and updates `value` and the field; the element stays in the DOM, with the class `classNames.tagHide` and `__removed: true`, until the hide transition ends. Tags removed together go at once, one after the other, and all have the class before the first goes; a re-check of the refused tags skips a tag that has it (#1681). The transition's duration is what the browser computes from the CSS variable `--tag-hide-transition` (`getCSSVars`), so editing that variable changes the JS timing.
- A refused tag (`tagNotAllowed`) is in the DOM but not in `value`, except in select mode. `updateValueByDOMTags()` rebuilds `value` from the elements and skips refused and hiding ones.
- Match a tag to its entry in `value` by `__tagId`. Object identity does not hold: `getSetTagData(elm, data)` stores a merged copy, and `createTagElem` gives every new element a new `__tagId` (so after `replaceTag` the entry is re-read from the DOM).
- Internal tag properties start with `__` and are listed in `dataProps`; `getCleanValue` and `getCustomAttributes` drop them from the field and from attributes.

## The original field is watched

An interval (`observeOriginalInputValue`, events.js) compares `field.value` with `field.tagifyValue`, which `setOriginalInputValue` sets. Any other write to the field is treated as an outside change and reloaded by `loadOriginalValues()`, which rebuilds every tag. Write the field through `update()` only.

Invariant: the original field never has the focus and no key event reaches it. Once Backspace on the focused `<tags>` frame moved the focus to its next sibling, the field, deleted one character of its JSON, and the interval loaded the broken value as tags (commit 34b99fc). `build()` gives the field `tabIndex = -1`; a `<label for>` and a refused `required` submit still focus it (marks in `original-field.spec.js`).

`binding()` sets `this.listeners.main` to `undefined` at its end, so the re-arm in `update()` returns early, and `binding(false)` creates new bound callbacks that remove nothing. A fix here touches both. The interval id is kept on `this.listeners` itself, which `binding()` leaves alone, so that `destroy()` can stop the interval (decision 25).

`loadOriginalValues()` sets the guard `blockChangeEvent`; only the delayed `postUpdate()` clears it, so a change made in the same burst as a load fires no `change` (decision 21 is a mark; the decision records a one-line fix).

## `this`, settings and templates

- `this.events.callbacks`, `this.input` and `this.dropdown.events.callbacks` are shared prototype objects: call their functions with `.call(this, …)`, and keep each bound listener in `this.listeners` so the remove gets the same reference. The top-level `this.dropdown.*` methods are bound per instance by `initDropdown`.
- Templates run with `this` bound to the instance; `tag` and `dropdownItem` also get the instance as their second argument (the built-in `tag` destructures `{settings}` from it). What is escaped before a template gets it: "Text into HTML", below.
- `this.settings` holds derived values: `delimiters` becomes a RegExp (the string is in `_delimiters`), stays that string when it is not a valid RegExp (`'+'`), and is `null` when splitting is off, so code that uses it as a RegExp handles all three (`split(null)`, `search(null)` and `match(null)` look for the word "null"); `disabled` and `required` are read from the field's attributes only, and its `pattern` attribute replaces the setting; `userInput: false`, and select mode without a `dropdown.enabled`, force `dropdown.enabled = 0`. `origSettings` is what was passed (`setReadonly(false)` reads `origSettings.dropdown.enabled`, a mark when it was not given). Change settings on `this.settings`: the objects in `defaults.js` are shared by every instance, and `extend` copies a nested object one level deep, so an array inside one (`dropdown.searchKeys`) is still the shared one: replace it, never push to it (#1566).
- `editTags: false` turns editing off; `null` throws on a click (decision 11: not supported).

## Keys: three keydown handlers

- `onKeydown`, on the input.
- `onWindowKeyDown`, on `window`, for every instance and every key on the page. It returns when the input has the focus and acts while a tag, or `<tags>` itself, has it. A click on the padding or edge focuses `<tags>`, which in normal mode hands the focus on to the input at once (`onFocusBlur`, decision 34); where `<tags>` keeps it (select and mix mode), Backspace there is only prevented.
- The suggestions list's `onKeyDown`, on `window`, bound from a timer after `dropdown.show()` and removed by `hide()`; it ignores keys while `state.hasFocus` is false. On Backspace with nothing typed it removes the last tag as the `backspace` setting says. In select mode this is what removes the chosen value: focusing the frame opens the list. It leaves Backspace alone while a tag is edited, and while a tag or anything inside one (its ×, a field of a custom template) has the focus, except the text of a select-mode value, which stands for the input (#1633). Every key but Escape it leaves to such a field (#1673). `isFieldInTag` is true for anything focused inside a tag: on a × or a button there, the list leaves Enter, Tab and ArrowRight alone too (#1634), but ArrowUp, ArrowDown, Page Up, Page Down, Home and End still move its highlight. On a focused tag the arrow keys and Enter still choose. Where Enter acts on the tag, `onWindowKeyDown` closes the list first, so that the list does not get the same key; in select mode the list gets it instead while a suggestion is highlighted (not with `position: 'manual'`), and no edit starts (#1634).

On `window`, for a field in a shadow root, `e.target` and `document.activeElement` are the host: the two `window` handlers read the focused element from `DOM.scope.getRootNode().activeElement` (#1625). They run one after the other for the same key, so when the first moves the focus, the second finds it already moved.

Both `onKeydown` and the list handler do their work inside `hooks.beforeKeyDown(e).then(…)`. A promise callback runs after the key's own action, so whatever the key must not do by itself is `preventDefault()`ed synchronously, before the hook is called (commit a3071bd: Enter added the tag twice in Firefox). For the same reason what the key acts on is read there too, the typed text (commit 8508ae9, #910), in the list the focused element and whether a tag is edited (#1633; the edit is checked again in the callback, since one may have started), and in mix mode the node before the caret (the change `fix-mix-mode-removing`): read in the callback, it may already be what the key's own action left. The Tab condition is written in both files; keep the two in step. A hook that rejects cancels the key. The other hooks (`beforeRemoveTag`, `suggestionClick`, `beforePaste`) also mean "reject to prevent", which is why `removeTags()` is asynchronous. Its promise resolves when the hook rejects, and rejects only with an error of the removal itself (#1563).

## Focus, blur and the list

- `state.hasFocus` is a timestamp or `false`, kept by `onFocusBlur` (focusin and focusout on `<tags>`) and `onClickAnywhere` (capture on `document`). `e.relatedTarget` tells a move into a tag, into the list, or onto `<tags>` itself (then the input is refocused) from a real blur. The end of an edit replaces the tag inside its `blur`, so `focusout` may never reach `<tags>`: `onEditTagBlur` clears the state itself when the focus goes to another element, and keeps it after Enter, so that Tab goes on from the field. The state can thus be set while another field has the focus, where `onWindowKeyDown` ignores the key (#1649).
- On a real blur the typed text, or the suggestion Tab completed while its text is unchanged (`input.autocomplete.completed`), becomes a tag (`addTagOnBlur`, `addTagOn`), unless the guard `state.actions.selectOption` says a suggestion was just chosen.
- The list element is appended to `dropdown.appendTarget` (by default the closest `dialog`, popover or fullscreen element around the field, else `document.body`: what is outside a modal dialog or a fullscreen element cannot be clicked), outside `<tags>`: "inside Tagify" checks also test `DOM.dropdown` (it carries `__tagify`). Unless `position: 'manual'`, `render()` shows it as a popover, in the top layer, so `position()` places it against the document wherever it is appended (the change `fix-dropdown-top-layer`).
- Invariant: Tagify never takes the caret or the focus from an element outside it. `setRangeAtStartEnd` returns unless the active element of `DOM.scope`'s root node (the document, or a shadow root) is inside `<tags>`; every caret placement after adding tags, loading the original field or choosing a suggestion goes through it. Its guard (added for #1115, changed for #1149) read the selection until 2026-12-06: creating Tagify, or an outside change of the field, moved the caret out of another editable element, and Firefox took the focus back after a blur.

## Text into a whitelist item

`normalizeTags` splits text by `delimiters`. When the whitelist holds objects, it looks for each part with `filterListItems(text, { exact: true })`, which compares it with the properties in `dropdown.searchKeys` (with `value`, for an item that has none of them). `tagTextProp` only chooses between several matches, and `mapValueTo` plays no part. So the text the user sees may lead to no item, and is then added as a tag of its own (#1397, #1579). Mix mode alone adds `tagTextProp` to `searchKeys`.

Code that knows the item passes the item to `addTags()`, not its text. A test about this keeps the default `searchKeys`: adding the shown property to them hides the fault.

## Refused values

`prepareNewTagNode` refuses a value when `hasMaxTags()` or `validateTag()` says so. Three settings decide what follows, and the first that applies wins:

1. `skipInvalid`, the setting or the third argument of `addTags()`: dropped silently. No element, no `invalid`, nothing goes back to the input.
2. `createInvalidTags: false`: no element. `invalid` fires from `prepareNewTagNode` with `data` and `message` only, since there is no `tag` and no `index` (#1605). The user's text goes back to the input (below).
3. Otherwise a refused tag element is shown, `invalid` then `add` fire (decision 55), and it is removed after 1000 ms unless `keepInvalidTags`.

So `skipInvalid` and `createInvalidTags: false` differ on purpose (the maintainer kept both, 2026-12-06): one drops the text, the other keeps the user's text to be corrected.

The text goes back only on a **user path**: Enter, Tab and ArrowRight (`onKeydown`), a typed delimiter (`onInput`, which also selects the text, so that typing on replaces it), the blur (`onFocusBlur`), a paste (`onPaste`), Enter in the list and a chosen suggestion (`suggestions.js`). Each passes the internal fourth argument of `addTags()`, `keepInvalidInput`, which the README leaves out. The initial value and an outside change of the field (`loadOriginalValues`), `dropdown.selectAll()` and calls from user code drop the text. A new path where the user adds tags passes it too. What goes back is the text as typed, `originalData[tagTextProp] || originalData.value`, from before `transformTag`. `prepareNewTagNode` returns it to `addTags`: the refactoring that created that function (2c12c02, 2024) once left the array behind, and the text was lost until 2026-12-06.

In select mode a value refused without an element leaves the selected value in place, and its text goes back only to an empty field: the input is hidden while a value is selected (#1589). `addTags` calls `removeAllTags()` only once it has an element to show, so `prepareNewTagNode` empties `value` while it validates (`replacesValue`): the new value takes the place of the selected one, and is no duplicate of it. On a user path the value is then rendered again, since the user may have typed in its text. An empty option normalizes to no value, and clears the field. On a user path a refused value never makes a tag when an allowed one was selected before the call, whatever `createInvalidTags` says (`keepSelected` in `addTags`), and `onEditTagBlur` brings the value back after a refused edit (#1624).

Known gap, not marked: in mix mode `addMixTags` and `prefixedTextToTag` read `.tagElm` without a check, so `createInvalidTags: false` throws there on a refused value.

## Undo and redo

Tagify has no undo of its own (decisions 57, 58): the keys run the browser's, whose history holds only the browser's edits of the input. `onInput` notes the input as the browser's edit left it (`state.history.edited`), as its first line, before Tagify reacts; `historyContent()` reads it without attributes, which Tagify changes from timers. `onBeforeInput`, the input's `beforeinput` listener in every mode, finds the input changed since when they differ: Tagify changed it, and the browser's earlier steps would replay in the wrong place. It then cancels `historyUndo` until the user edits again, and lets `historyRedo` through only for undos it let through since (`state.history.redos`). In mix mode both also get the events of a form field inside a tag (a custom template) and ignore them (`isFormFieldInTag`, #1672): `beforeinput` goes to the element whose step the browser is about to undo, whatever has the focus. A new script change of the input needs nothing more; a change made inside `onInput` before its first line would count as the browser's.

## Guards

`state.actions.selectOption` (set when a suggestion is chosen: blur and the deferred Enter skip adding), `state.dropdown.visible` (stays truthy for a while after `hide()` removed a drawn list, so a refocus does not reopen it; while shown it holds the query. To ask whether the list is open, read `state.dropdown.query`, which is `null` from `hide()` on: a list shown again in that while once got no listeners), `state.blockChangeEvent`, the `state.hasFocus` age that `onClickScope` compares (a click that focused versus a click on a focused field), `state.composing` (IME), `state.editing` (reset when the input gets the focus, also while a refused edit stays open, and set again by the `focus` listener of the tag's text (#1670): to ask whether an edit is open, look for the class `classNames.tagEditing`), `state.isRemovingAll` (while `removeAllTags()` takes the tags away: the `focusout` that Chromium fires for a focused one reports no `change` and adds no tag). Durations and how tests wait for them: `tagify-test-timing`. Before you shorten or remove a guard, read part 1 of `openspec/changes/archive/2026-12-11-fix-browser-differences/design.md`: preventing Enter while the list still counts as open lost typed tags.

## Edit mode

`editTag()` saves `__originalData` and a clone in `__originalHTML` (in select mode without the text typed before the edit started, #1707), sets `state.editing = {scope, input}`, and binds listeners on the tag's text span. Escape restores the clone; blur ends the edit (`onEditTagBlur` → `onEditTagDone` → `replaceTag`). However an edit ends, it puts another element in the place of the tag. That, and every other `replaceTag()`, leaves `__tagifyReplacedBy` on the old one: `removeTags()` follows it once its hook agrees, since the tag may have been edited meanwhile (#1627), and looks again whether the tag is still refused. The focus then goes to the new element (`a11y.focusableTags`) or, in mix mode after a change, to the caret after it, unless the user went on to another element (`focusMovedOn` in `onEditTagBlur`, #1677). Typed text is validated with `validateEditedTag()`, not `validateTag()`: with `tagTextProp` the latter reads the `value` and never sees the edited text (#1624). A suggestion chosen during an edit is validated with `validateTag()`, as for a new tag; `selectOption()` and `onEditTagBlur` both end in `saveEditedTag` (#1728). It stays on the text element as `pickedSuggestion`: when it is refused, and the text is still its text, the blur checks that suggestion again, since typed text would be saved with the `value` from before the edit. Typed text leaves the `value` as it is, except that of a refused tag whose `value` is its text, as a typed tag has it: it would be refused for its old text (#1709). `__textValue` notes that `value` while the tag stays refused, since it may be that of a whitelist item by then. While a refused edit stays open the element holds the data from before it, so that the next `updateValueByDOMTags()` does not save the refused text; `__preInvalidData` marks a tag whose refused edit `keepInvalidTags` keeps, so that `reCheckInvalidTags()` checks its text too. Of a tag that is being edited it reads `__originalData`. A refused tag that has become valid keeps its element: `updateElement()` changes only the attributes and children that the template now gives differently, so that the focus and a click on its × that has begun are not lost (#1715, #1716); only one whose edit is open is replaced. It leaves alone a tag whose reason (`__isValid`, a string) is not in `state.ownReasons`: the app refused it (`replaceTag()`, or a listener of `edit:beforeUpdate`) (#1683). A new check of Tagify's own passes its reason through `ownReason()`. The start of an edit writes `false` over the reason (`editTagToggleValidity()`), and `replaceTag()` takes it back from `__originalData`. What marks a refused tag (`getInvalidTagAttrs()`) is given to the template only, never written into its data: the tag keeps its own `class` and `title` for when it becomes valid (#1642). Code that replaces or removes the tag being edited sets `state.editing = false` first: Chromium fires `blur` inside `replaceChild`, the blur handler then replaced the tag itself, and `replaceChild` threw (#1367). `focusout` follows in the same moment: in select mode `onFocusBlur` would save the typed text, so `replaceTag()` and Escape write `__tagifyReplacedBy` on the old tag before `replaceChild` (#1639). `edit:beforeUpdate` is triggered with `cloneData: false`, so its listeners can change the data that is saved.

## Events

- `EventDispatcher.trigger` hands listeners a copy (`extend`), decided as intended: top-level element properties are put back live, `detail.event` is a plain copy whose methods cannot be called, and `detail.tagify` is the instance (the list element is `e.detail.tagify.DOM.dropdown`). With `isJQueryPlugin` events go through jQuery and `remove` is named `removeTag`.
- `customBinding()` binds `settings.callbacks` as `this.on(name, fn)` for each name in `customEventsList`; a new event needs its name there (`dblclick` is missing: decision 19 is a mark). The constructor calls it after `loadOriginalValues()`, so the `add` and `invalid` events that loading the initial value fires reach no listener. Only an event the load defers would reach one: #1362 (a late `add`) and #1478 (a late `remove`) were that.
- A refused tag is added, then removed after a delay: `invalid` fires, then `add` (decision 55, intended).

## Text into HTML

A string that reaches `innerHTML` goes through `escapeHTML` first, as in `input.set`, `setTagTextNode`, and the text between tags in `parseMixTags` (#1411: markup in a mix-mode value ran).

Tag data and whitelist items are **untrusted**: they come from saved values, so another user may have written them, property names included (#1567).

- Escape in the data a template gets, not in `templates.js`: apps replace the templates with their own. `createTagElem` escapes the text property, `title`, `value` and `class`, after merging in the `class` and the reason of a refused tag; `createListHTML` escapes `class`, and `mappedValue` while `dropdown.escapeHTML` is `true`.
- What a template gets is public API, described in the README: a custom `dropdownItem` relies on an empty `mappedValue` to see that `mapValueTo` gave nothing. So only the default template falls back to `value`, and it escapes it there.
- `getCustomAttributes` escapes every other value, and leaves out a property whose name is empty, starts with `on`, or holds a character that ends an attribute name. The symbol `ESCAPED` on the template data tells it what `createTagElem` already escaped, so that nothing is escaped twice.
- A property can be named `__proto__` (`extend()` skips it) or `hasOwnProperty` (use `Object.hasOwn(data, key)`).

After a change here, run `pnpm exec playwright test --project=fuzz -g "#1567"` (seconds): it gives random data to the default templates and reads what the browser's parser made of it. The `#1567` tests of `templates.spec.js` cover custom templates.

Behaviour that differs per engine or OS: `tagify-browser-differences`. Writing and running tests: `tagify-testing`.
