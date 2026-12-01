# dropdown

dropdown 1.1 | #508 clicking a suggestion adds it, fires "dropdown:select" then "add", and removes the list
dropdown 1.2 | #32 clicking a suggestion of the typed text adds one tag and empties the input
dropdown 1.3 | #102 #1369 with `enabled: 0`, a click shows the list in the body and marks the field as expanded
dropdown 1.4 | with `enabled: 0`, reaching the field with Tab shows the list
dropdown 1.5 | with the default `enabled`, a click shows no list and ArrowDown shows it
dropdown 1.6 | with the default `enabled`, the list shows after two typed characters
dropdown 1.7 | #1307 with `enabled: 1`, the list follows every typed character
dropdown 1.8 | #16 with `enabled: 3`, the list shows after the third character, with at most `maxItems` items
dropdown 1.9 | #978 with `enabled: false`, no list ever shows
dropdown 1.10 | Escape removes the list and keeps the typed text and the focus
dropdown 1.11 | #168 a click outside the field removes the list
dropdown 1.12 | #173 #171 the list is removed once the typed text matches no item
dropdown 1.13 | #1094 on open, the first suggestion is the one active item, and Enter adds it
dropdown 1.14 | #306 Enter adds the highlighted suggestion, not the typed text
dropdown 1.15 | #28 #11 #8 Enter on a suggestion chosen with ArrowDown adds the whole suggestion
dropdown 2.1 | Enter adds the suggestion chosen with ArrowDown, once
dropdown 2.2 | #262 #233 in a <textarea>, Enter with no active suggestion adds the typed text and leaves no line break
dropdown 2.3 | no item is active on open, and
dropdown 2.4 | the arrow keys move the active item and wrap around the ends
dropdown 2.5 | a suggestion chosen with Enter brings all the data of its whitelist item
dropdown 2.6 | #183 Enter on text typed in another case adds the whitelist item, spelled as in the whitelist
dropdown 2.7 | on a highlighted suggestion, the first Tab completes the text and the second adds the tag
dropdown 2.8 | with `autoComplete.tabKey: false`, one Tab adds the highlighted suggestion
dropdown 2.9 | #1480 #293 with nothing typed, leaves a field whose list is open
dropdown 2.10 | completes the suggested text
dropdown 2.11 | with `autoComplete.rightKey: true`, adds the suggested tag
dropdown 2.12 | #358 with `autoComplete.rightKey: true`, ArrowRight adds the active suggestion of a custom template, with its data
dropdown 2.13 | #253 after Enter added a suggestion, ArrowDown shows the list again
dropdown 2.14 | #175 the suggested completion follows the active item
dropdown 2.15 | #1099 hovering a suggestion makes it the active item and the suggested completion
dropdown 3.1 | moving the mouse off the list leaves no item active and no suggested completion
dropdown 3.2 | #106 with `enabled: 1`, one typed character shows its single match and suggests the rest of it
dropdown 3.3 | the list shows and the input suggests
dropdown 3.4 | with the keyboard, is called with the "keydown" event, and a promise that
dropdown 3.5 | with the mouse, is called with the "mousedown" event, and a promise that
dropdown 3.6 | #530 a rejecting hook lets a button inside a suggestion act without selecting it
dropdown 3.7 | carries the item's data, its element and the
dropdown 3.8 | "dropdown:show" and "dropdown:hide" carry the instance, whose list is in the document at "show" and out of it at "hide"
dropdown 3.9 | removing a tag while the list is open lists it again, and fires "dropdown:updated"
dropdown 3.10 | NOT WRITTEN: differs from the row
dropdown 3.11 | #299 with `closeOnSelect: false`, the list stays open after a click and after Enter
dropdown 3.12 | #600 with `clearOnSelect: false`, the typed text stays after a click on a suggestion
dropdown 3.13 | by default, the typed text is cleared after a click on a suggestion
dropdown 3.14 | #249 a suggestion of a whitelist set on "input" is added once, and later typing stays in the input
dropdown 3.15 | #122 #116 an empty whitelist shows no list, and `dropdown.show()` after filling it does
dropdown 4.1 | assigning the whitelist leaves the open list as it is, and the next `dropdown.show()` lists the new one
dropdown 4.2 | `loading(true)` marks the field and keeps the list hidden, and `loading(false).dropdown.show()` lists the whitelist
dropdown 4.3 | the "Ajax whitelist" of the README shows the loaded suggestions, and a click adds one
dropdown 4.4 | #1363 #1342 items whose values are 0 and 1, shown by `name`, are both added, as strings
dropdown 4.5 | the suggestion 0 of the whitelist ${JSON.stringify(whitelist)} can be selected
dropdown 4.6 | #547 #399 numeric values can be listed, filtered and selected
dropdown 4.7 | #650 characters that are special in a regular expression are searched for as they are
dropdown 4.8 | #1224 a selected suggestion keeps a double space
dropdown 4.9 | , "app" lists ${app.join(' and ')}, and "nge" lists
dropdown 4.10 | , an accented item is found by
dropdown 4.11 | #567 with `caseSensitive`, the suggestion selected is the item of that case, with its data
dropdown 4.12 | "AB" lists ${listed.join(' and ')}
dropdown 4.13 | lists the item whose \`searchBy\` has every keyword, in any order
dropdown 4.14 | #592 #367 `searchKeys` searches only the keys it names
dropdown 4.15 | "un" lists only the item that starts with it
dropdown 5.1 | #623 with `searchKeys: []`, typed text lists the whole whitelist
dropdown 5.2 | #117 the list leaves out the values that are already tags
dropdown 5.3 | #1098 with `includeSelectedTags`, the list holds the values that are tags too, marked as selected
dropdown 5.4 | limits the list ${how} to the first items
dropdown 5.5 | #1013 with `maxItems: Infinity`, every item is listed and there is no footer
dropdown 5.6 | #580 the template `dropdownItemNoMatch` is listed when an empty whitelist matches nothing
dropdown 5.7 | #1042 a click on the item of `dropdownItemNoMatch` adds the typed text
dropdown 5.8 | without a template, text that matches nothing shows no list and fires "dropdown:noMatch"
dropdown 5.9 | #1091 #703 `mapValueTo` shows another property, and the selected tag keeps the data of the item
dropdown 5.10 | #1150 with `mapValueTo` and `searchKeys`, the list and the suggested completion use the mapped text
dropdown 5.11 | `mapValueTo` as a function shows what it returns, and a click adds the value
dropdown 5.12 | #68 the `class` and the attributes of an item go to its tag
dropdown 5.13 | #240 #165 a click on an element nested in a custom item adds the item, with its data
dropdown 5.14 | markup in an item ${isMarkup ? 'is rendered' : 'is shown as text'}
dropdown 5.15 | `dropdown.classname` adds its classes to the list
dropdown 6.1 | the templates `dropdownHeader` and `dropdownFooter` frame the items and get the listed suggestions
dropdown 6.2 | the default footer says how many items `maxItems` hides
dropdown 6.3 | `dropdown.show(value)` lists the matches of the value without focusing the field
dropdown 6.4 | `dropdown.show()`, `toggle(true)`, `hide()` and `toggle()` open and close the list
dropdown 6.5 | `hide()` leaves the list where it was put, and `hide(true)` removes it
dropdown 6.6 | `dropdown.selectAll()` adds every suggestion and removes the list
dropdown 6.7 | `dropdown.refilter()` lists the current whitelist again, filtered by its argument
dropdown 6.8 | `startsWith` lists the exact match, then the items that start with the text, then the others
dropdown 6.9 | a function orders the list, and gets the filtered items and the typed text
dropdown 6.10 | by default, the list is in the body, below the field
dropdown 6.11 | the list opens at the ${placement}, whatever the room
dropdown 6.12 | without room below the field, the list opens above it
dropdown 6.13 | with the default `position`, the list is as wide as the field and aligned with it
dropdown 6.14 | the list is narrower than the field and starts within its input
dropdown 6.15 | the list is as wide as Tagify\'s input and aligned with it
dropdown 7.1 | in a viewport of 480 px or less, the list is placed as with
dropdown 7.2 | #450 with `position: \'text\'`, a click on the empty input shows the whole list inside the viewport
dropdown 7.3 | #1421 in mix mode, the list of a field at the right edge of the viewport does not extend past it
dropdown 7.4 | with `RTL`, the list is right to left and starts at the right edge of the field
dropdown 7.5 | `appendTarget` as an element puts the list in it, and a click on an item adds it
dropdown 7.6 | `appendTarget` as a function puts the list in the element it returns
dropdown 7.7 | #244 typing fills the list without putting it in the document, and a click on an item put in the page adds it
dropdown 7.8 | #654 items can be clicked one after the other, and the list stays where it was put, unstyled
dropdown 7.9 | #525 a whitelist set after the list was put in the page is listed, and a click adds its item once
dropdown 7.10 | #286 a click on the list of one field adds the tag to that field only
dropdown 7.11 | #1423 a click on a tag of another field removes the list
dropdown 7.12 | #1054 a click on a suggestion that lies over another field selects it, and leaves the other field alone
dropdown 7.13 | #1321 a click on a tag of an unfocused field shows no list
dropdown 7.14 | #1383 a click on the padding of an unfocused field shows the list
dropdown 7.15 | a second click on the input, later than 500 ms after the focus, removes the list, and typing goes on
dropdown 8.1 | #1286 #1282 `addEmptyTag()` appends a tag being edited, with the focus, and shows the list
dropdown 8.2 | #741 a press on the scrolling wrapper of the list selects nothing and keeps the list
dropdown 8.3 | #1101 the list stays below the field when a container of the field scrolls
dropdown 8.4 | #72 in a page scrolled sideways, the list is aligned with the field
dropdown 8.5 | #1108 in an element shown fullscreen, a list appended to it is placed below the field and painted

## Found while writing tests

- `dropdown 3.10`: the row says `dropdown:scroll` fires for each of the three assignments of `scrollTop` (0, half, `scrollHeight`), with the percentages 0, about 50 and about 100; the test shows that the first assignment fires nothing in all three engines, because the list is already at `scrollTop` 0 when it opens (no scroll happens), so only 50 and 100 are recorded. Tried three ways: polling after each assignment, waiting for Tagify's delayed update before scrolling, and assigning inside the page with 100 ms between the assignments
