# Where `README.md` and the source disagree

Found while the scenario catalogue was written (`scenarios.md`). Fixing them is not part of this change: each line needs the maintainer to decide whether the README or the code is right. Line numbers (`L123`) are lines of `README.md` at commit `cab9bd2`.

Every line comes from reading the source. Those marked **(run)** were also run in the prototype and behaved as described.

- **(run)** L310-315 (Persisted data): restoring never happens. `getPersistedData` compares the stored version string `"1"` with the number `1` using `===` (src/parts/persist.js:1, 10-12).
- **(run)** L1074 (`clearPersistedData`): removes nothing; the key prefix is built with a doubled slash, `'@yaireo/tagify/' + '/' + id` (src/parts/persist.js:2, 38), while data is stored without it (persist.js:31).
- L372: `Tagify.prototype.TEXTS = {...Tagify.prototype.TEXTS, {duplicate: …}}` is a syntax error, and `TEXTS` is not on the prototype; it is set per instance (src/tagify.js:185).
- L431-452 (tag template example): the `tag` method is not closed before `dropdownFooter` starts; the snippet cannot be parsed.
- L491-499 ("Will render"): the source never adds a class `tagify__dropdown--text`; the position is the attribute `position="text"` (src/parts/dropdown.js:367). The `classname` `color-blue` is missing from the shown markup (src/parts/templates.js:52), the first whitelist item `aaa` is missing although `maxItems` is 5, the style uses `min-width`/`max-width`, not `width` (dropdown.js:364), and the items lack `tabindex` and `role` (templates.js:68-73).
- L520: "the above `dropdown.searchBy` setting" does not exist; `searchBy` is a property of a whitelist item, searched because of `dropdown.searchKeys` (src/parts/defaults.js:83).
- L568-571: "convert everything between `[[` & `]]` to a tag, if tag exists in the whitelist". The whitelist is checked only with `enforceWhitelist: true` (src/tagify.js:1232-1235).
- L1195 (`enforceWhitelist`): "In mix-mode, setting it to `false` will not allow creating new tags" is the opposite of the source: new tags are allowed when it is `false` (src/parts/dropdown.js:45).
- L1192 (`mixTagsAllowedAfter`): described for typed content, but the source uses it only for pasted text (src/tagify.js:1297, 1366); the use while typing is commented out (src/parts/events.js:688).
- **(run)** L1236 (`dropdown.highlightFirst`): README default `false`; the source default is `true` (src/parts/defaults.js:89).
- L1238 (`dropdown.clearOnSelect`): the description "Keep typed text after selecting a suggestion" is the meaning of `false`; the default `true` clears it (src/parts/defaults.js:91, src/parts/suggestions.js:353).
- L1237 (`dropdown.closeOnSelect`): "if `enabled:0` is set" is not a condition in the source; the list closes after any selection (src/parts/suggestions.js:364).
- L1189 (`pattern`): type `String/RegEx`, but a string given as a setting is ignored (src/tagify.js:1034); only the attribute is converted (src/tagify.js:171-173).
- L1188 (`delimiters`): the example `",|.| "` is used as a RegExp, where `.` matches every character (src/tagify.js:178). The same example is in the comment of src/parts/defaults.js:2.
- L1202 (`whitelist`): refers to `autoCompletion.enabled`; the setting is `autoComplete.enabled` (src/parts/defaults.js:40-41).
- **(run, the Tab part)** L1200-1201 (`autoComplete.rightKey`, `tabKey`), by reading: with the defaults, ArrowRight never completes the suggestion, because the dropdown handler returns when `allowCaretBetweenTags` is `true` (src/parts/suggestions.js:112-117); and Tab on a highlighted suggestion only completes the text, also with `tabKey: false`, because the test is `!rightKey || !tabKey` (suggestions.js:118-131). The same affects "can be accepted with →" in L1236.
- **(run)** L1210 and L325 (`editTags: null`), by reading: a click on a tag throws, `_s.editTags.clicks` is read from `null` (src/parts/events.js:809).
- **(run)** L1217 (`createInvalidTags`), by reading: "keep the editable input" does not happen. `prepareNewTagNode` returns nothing for a refused value (src/tagify.js:1484-1487), so `addTags` never receives the collected text and clears the input (src/tagify.js:1610, 1641).
- **(run)** L1038 (`addTags`): a single `Object` is listed as accepted; by reading it throws (src/tagify.js:1101-1186, 1607).
- L1039 (`addMixTags`): "Bypasses the normalization process"; the method calls `normalizeTags` first (src/tagify.js:1655).
- L1043 (`getTagIndexByValue`): "Returns the index"; it returns an array of indices (src/tagify.js:936-946).
- L1044 and L1048: `getTagElmByValue` is listed twice.
- L1061 (`setRangeAtStartEnd`), by reading: `true` places the caret at offset 1, not at the start (src/tagify.js:460-473).
- L1063 (`toggleClass`): parameter given as `Boolean`; the signature is `(className, force)` (src/tagify.js:411-414).
- **(run)** L1126 (`dblclick`): not in `customEventsList` (src/tagify.js:75), so it cannot be given in `callbacks` (src/parts/events.js:32-36); it is fired (events.js:1131) and `on('dblclick')` works.
- L1132 (`edit:updated`): `replaceTag()` fires no event (src/tagify.js:676-690).
- L1135-1136 (`dropdown:show`, `dropdown:hide`), by reading: the detail is not the dropdown node but a cloned object (src/parts/EventDispatcher.js:71-87).
- L1140 (`dropdown:updated`), by reading: fired by every `refilter()`, also when the list is closed and when a tag was added (src/parts/suggestions.js:227-237, src/tagify.js:1646).
- L1178 (`beforePaste`): parameters given as `tagify`, `pastedText`, `clipboardData`; the call is `beforePaste(event, {tagify, pastedText, clipboardData})` (src/parts/events.js:858).
- L323: "ctrl z will revert the change" has no code behind it in `src/` (no key handler for it in src/parts/events.js:1072-1106).
- L164: "or even newline-separated tags" needs `delimiters` that include `\n` and `\r`; pasted text is split by `delimiters` only (src/parts/events.js:896, src/tagify.js:1108).
- **(run)** L117: a whitelist with the number `0`; by reading that item is not found when typing and cannot be chosen (src/parts/suggestions.js:334-342, 470, 485).
- L741: "These can also be set by Tagify settings": `required` and `disabled` are always taken from the attribute (src/tagify.js:134, 137) and `autofocus` is read from the element only (src/tagify.js:65).
- L749: `required` "Does nothing more"; in select mode it also drives the scope's invalid state (src/tagify.js:416-424).
- L746: the placeholder "is visible unless something is being typed"; by the CSS it is hidden as soon as there are tags, except while the empty input has focus (src/tagify.css:458-476, 580-590).
- L1190: "The 'pattern' setting must be set"; mix mode defaults it to `/@/` (src/tagify.js:160).
- L1197: the broken local link "use-case example" is removed, with its words; the description is unchanged
- L1213 (`templates`): the default column lists three templates; there are nine (src/parts/templates.js, and L408).
- L797-800 (Dynamic whitelist), unsure: `tagify.settings.whitelist = […]` is called incorrect, but the getter reads that same property (src/tagify.js:92-100); only the persisting differs.
- FAQ #474, #862, #247, #252, #465: the linked recipes use names or shapes that no longer exist (`__isValid` set in `transformTag`, `Tagify.prototype.TEXT`, the `edit` event, `e.detail.length`); details are in the Recipes table.

## Settled by `decisions.md`

The maintainer decided these on 2026-11-29. "Code" means the code is wrong and the README states the intended behaviour; "README" means the README line is to be corrected.

| README line | About | Decision | To change |
|---|---|---|---|
| L117 | a whitelist that contains the number `0` | 10 | Code |
| L164 | pasting newline-separated tags | 8 | Code |
| L310-315 | persisted data is restored | 23 | Code |
| L325, L1210 | `editTags: null` | 11 | README |
| L1038 | `addTags` with one object | 9 | Code |
| L1074 | `clearPersistedData` | 24 | Code |
| L1126 | `dblclick` in `callbacks` | 19 | Code |
| L1132 | `edit:updated` and `replaceTag()` | 15 | README |
| L1178 | arguments of `beforePaste` | 32 | README |
| L1189 | `pattern` as a string | 7 | Code |
| L1192 | `mixTagsAllowedAfter` while typing | 12 | Code |
| L1195 | `enforceWhitelist` in mix mode | 31 | README |
| L1200 | ArrowRight completes the text | 3 | Code |
| L1201 | `autoComplete.tabKey` | 1 | Both: the code ignores the setting, and the README gives the default as `false` where it becomes `true` |
| L1217 | `createInvalidTags: false` | 6 | Code |
| L1236 | default of `dropdown.highlightFirst` | 29 | README |
| L1238 | `dropdown.clearOnSelect` | 30 | README |

Every other line of this file is still open.

## Settled by the decisions of 2026-12-04

These came from the open questions, not from the first reading of the README. In each, the code stays and the README is corrected.

| README | About | Decision | Correction |
|---|---|---|---|
| Settings, `delimiters` | the example for "comma, dot or whitespace" | 50 | escape the dot: unescaped it matches every character, and no tag can be typed |
| Events, `dropdown:show` (and `dropdown:hide`, `dropdown:updated`) | "The dropdown DOM node is passed in the callback" | 36 | the listener gets a plain object; the element is `e.detail.tagify.DOM.dropdown` |
| Events, `dropdown:updated` | tied to a visible list | 38 | it fires after every added and removed tag |
| `required` attribute | "Does nothing more" | 41 | an emptied select-mode field is also marked invalid (`tagify--invalid`, `title="empty"`) |
| FAQ, custom validation (#474) | `tagData.__isValid = false` inside `transformTag` | 48 | replace by the `validate` setting; the flag is overwritten by the validation that follows |

Three README statements were decided the other way: the README is right and the code is a defect (decisions 35, 42 and 43: `onChangeAfterBlur`, a Node as `mixMode.insertAfterTag`, and `required` given in the settings).

## Applied to the README on 2026-12-04

Line numbers are those of `cab9bd2`, as above.

- L325: "set the `editTags` setting to `false`" (`(or null)` removed; decision 11)
- L1210: `editTags`: "`false` will disallow editing (`null` is not supported)" (decision 11)
- L1132: `edit:updated`: "A tag has been updated by editing it (directly calling the `replaceTag()` method does not fire this event)" (decision 15)
- L1178: `beforePaste` parameters: "`event`, `{tagify, pastedText, clipboardData}`" (decision 32)
- L1195: `enforceWhitelist`: "In `mix-mode`, setting it to `false` allows creating new tags, and `true` does not." (decision 31)
- L1236: `dropdown.highlightFirst` default: `true` (decision 29)
- L1238: `dropdown.clearOnSelect`: "Clear the typed text after selecting a suggestion. `false` keeps it" (decision 30)
- L1188: `delimiters` example: `",\|\.\| "`, the dot escaped (decision 50). The same example in the comment of `src/parts/defaults.js:2` is unchanged
- L1135: `dropdown:show`: "The dropdown DOM node is `e.detail.tagify.DOM.dropdown`" (decision 36). The `dropdown:hide` row (L1136) said nothing about the node and is unchanged
- L1140: `dropdown:updated`: "Fired when the dropdown list is re-filtered: after every added or removed tag, also while the suggestions list is closed" (decision 38)
- L749: `required`: "In `select` mode, an emptied field is also marked invalid (`tagify--invalid` class, `title="empty"`)" replaces "Does nothing more" (decision 41)
- FAQ #474: the line adds "use the `validate` setting: `__isValid` set in `transformTag` is overwritten" (decision 48)
- L372: "Or by directly manipulating the `TEXTS` property of a *Tagify* instance": `tagify.TEXTS = {...tagify.TEXTS, duplicate: "…"}`
- L431-452: the `tag` method of the template example is closed before `dropdownFooter`
- L520: "like the above `searchBy` property"
- L1202: `autoComplete.enabled`
- L1039: `addMixTags`: "Normalizes the tags (as `addTags` does) and forcefully adds them at the last caret location …"
- L1043: `getTagIndexByValue`: "Returns an array of the indices of the tags with a specific value"
- L1048: the duplicate row of `getTagElmByValue` is removed (the row of L1044 stays)
- L1063: `toggleClass` parameters: "`String` (`className`), `Boolean` (`force`)"
- L1190: `mode`: "In mix mode the 'pattern' setting defaults to `/@/`."
- L1237: `dropdown.closeOnSelect`: "close the dropdown after selecting an item"
- L1213: `templates` default: all nine templates of `src/parts/templates.js`
- L568-571: "convert everything between `[[` & `]]` to a tag (with `enforceWhitelist: true`, only if the tag exists in the *whitelist*)"
- L1197: the broken local link "use-case example" is removed, with its words; the description is unchanged

No item of group B was skipped.
