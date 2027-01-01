# react-wrapper Specification

## Purpose

Defines what the React wrapper (`src/react.tagify.js`) does with the props of `<Tags>` and `<MixedTags>`: templates that are components, shared settings, the initial and the changed value, and effects that React runs again.

## Requirements

### Requirement: A template can be a React component
A function in `settings.templates` SHALL be called with the arguments and the `this` of any Tagify template. When it returns a React element, its static markup SHALL be used, otherwise the string it returned. When it returns `null` or `false`, nothing SHALL be drawn. It MAY use hooks.

#### Scenario: a component with a hook
- **WHEN** `templates.tag` calls `useState` and returns a React element
- **THEN** the tag is drawn from the markup of that element

#### Scenario: a string
- **WHEN** `templates.tag` returns an HTML string
- **THEN** the tag is drawn from that string

#### Scenario: nothing
- **WHEN** `templates.dropdownFooter` returns `null`
- **THEN** the list is drawn without a footer

### Requirement: The `settings` object of the app is not changed
Mounting `<Tags>` or `<MixedTags>` SHALL leave the `settings` object and its `templates` as they were.

#### Scenario: two components share one object
- **WHEN** a `<MixedTags>` with a `whitelist` prop and then a `<Tags>` are mounted with the same `settings`
- **THEN** the second is not in mix mode and has no whitelist

### Requirement: `children` are the initial value of last resort
The initial value SHALL be `defaultValue` or `value` when one of them is given, else `children`, without `null`, booleans and React elements. In mix mode a list of children SHALL be one text.

#### Scenario: only children
- **WHEN** `<Tags>a,b</Tags>` is mounted
- **THEN** the tags are `a` and `b`

#### Scenario: children and a value
- **WHEN** `<Tags value={['v']}>a</Tags>` is mounted
- **THEN** the only tag is `v`

#### Scenario: a condition that is false
- **WHEN** `<Tags>{false}</Tags>` is mounted
- **THEN** there is no tag

#### Scenario: text and a value in mix mode
- **WHEN** `<MixedTags>Hello {'Bob'}</MixedTags>` is mounted
- **THEN** its text is `Hello Bob`

### Requirement: `className` and `loading` follow their props
A changed `className` SHALL change the classes of the field, also from none and to none. `loading` SHALL apply from the start and when it changes.

#### Scenario: a class that is added later
- **WHEN** `className` changes from not given to `x`, and back
- **THEN** the field gets the class `x`, and loses it

#### Scenario: loading from the start
- **WHEN** `<Tags loading />` is mounted
- **THEN** the field is shown as loading

### Requirement: Effects that run again lose nothing
When React runs the effects of a mounted component again (StrictMode, `<Activity>`), the field SHALL keep its tags, `settings.whitelist`, its lock and the current props.

#### Scenario: StrictMode
- **WHEN** a field with `settings.whitelist` and a `readOnly` field are mounted in StrictMode
- **THEN** the first keeps its whitelist, and nothing in the second is editable

### Requirement: A changed `name` renames the field
When the `name` prop changes, the original field SHALL get the new name and retain it across renders until the prop changes again.

#### Scenario: a renamed field in a form
- **WHEN** `name` changes from `one` to `two`
- **THEN** the submitted field has the name `two`, including after an unrelated prop changes.

#### Scenario: removing the name
- **WHEN** `name` is removed and an unrelated prop subsequently changes
- **THEN** the field contributes no key to form data.

### Requirement: Equal tags are not loaded again
When the `value` prop becomes an array that holds the current tags in their order, the tag elements SHALL stay, and in mix mode the text around them too. An object is equal when it has the same properties in the same order; a string or a number is equal to a tag that has that `value` and no other data. With a whitelist of objects, an array of strings SHALL be loaded again, since its tags may get other data from it.

#### Scenario: a new array with the same strings
- **WHEN** `value` is `['a', 'b']` and the parent renders again with another array `['a', 'b']`
- **THEN** the tag elements are the same ones as before

#### Scenario: the whitelist arrives later
- **WHEN** `value` is `['a']`, and the parent renders again with another `['a']` and the whitelist `[{ value: 'a', id: 1 }]`
- **THEN** the tag has `id: 1`

#### Scenario: another property
- **WHEN** `value` changes from `[{ value: 'a', id: 1 }]` to `[{ value: 'a', id: 2 }]`
- **THEN** the tag has `id: 2`

#### Scenario: the same objects in mix mode
- **WHEN** a `<MixedTags>` with the whitelist `[{ value: 'a', id: 1 }]` holds the text `one` and the tag `a`, and `value` becomes `[{ value: 'a', id: 1 }]`
- **THEN** the text `one` stays

### Requirement: `settings.userInput` applies without the prop
When the `userInput` prop is not given, `settings.userInput` SHALL decide if the user can type, and the user can when neither is given.

#### Scenario: only the setting
- **WHEN** `settings.userInput` is `false` and there is no `userInput` prop
- **THEN** the user cannot type

### Requirement: `showDropdown` opens and closes the list
When the `showDropdown` prop changes to `true`, the suggestions list SHALL open for the text typed in the field, with all suggestions when there is none, and in mix mode always. When it changes to a string, the list SHALL be filtered by that string. When it changes to `false`, the list SHALL close.

#### Scenario: true in an empty field
- **WHEN** the whitelist is `['a1', 'b1']` and `showDropdown` changes to `true`
- **THEN** the list shows `a1` and `b1`

#### Scenario: true with typed text
- **WHEN** the user typed `b` and `showDropdown` changes to `true`
- **THEN** the list shows only `b1`

#### Scenario: a string
- **WHEN** `showDropdown` changes to `'a'`
- **THEN** the list shows only `a1`

### Requirement: An array is the initial value of a field in mix mode
In mix mode, an array in `value` or `defaultValue` SHALL give the tags of its items on the first render, with no text between them and without an `add` or `change` event. A form reset SHALL bring them back, whether or not the component rendered since the user changed the field. When React runs the effects again, the field SHALL keep what the user changed. An empty array SHALL be as an empty string.

#### Scenario: strings
- **WHEN** `<MixedTags value={['a']}>` is mounted with the whitelist `[{ value: 'a', id: 1 }]`
- **THEN** the only content is the tag `a`, with `id: 1`

#### Scenario: an empty array
- **WHEN** `<MixedTags value={[]}>` is mounted
- **THEN** the field is empty

#### Scenario: a form reset
- **WHEN** `<MixedTags defaultValue={['a']}>` is in a form, the user changes the content, and the form is reset
- **THEN** the only content is the tag `a`
