# Spec Delta

## Purpose

Defines, for the cases fixed by the change `fix-dropdown-top-layer`, where the suggestions list is drawn, where it is placed, and which element it is appended to.

## ADDED Requirements

### Requirement: The list is shown above everything and placed below the field
Unless `dropdown.position` is `'manual'`, the list SHALL be shown in the top layer, so that no modal dialog, fullscreen element, z-index or `overflow` of an ancestor covers or cuts it, and it SHALL be placed below the field (below the caret with `position: 'text'`), whatever element `dropdown.appendTarget` names. A click on an item SHALL add it, and a dialog or popover the field is in SHALL stay open.

#### Scenario: In a modal dialog, appended to the dialog (#1222)
- **WHEN** the field is in a `<dialog>` opened with `showModal()`, `appendTarget` is the dialog, and the list opens
- **THEN** the list is right below the field, both items are visible, a click on `aaa` adds the tag `aaa`, and the dialog is still open

#### Scenario: In a modal dialog, appended to an element inside it
- **WHEN** `appendTarget` is a positioned element inside the modal dialog, below the field
- **THEN** the list is right below the field, both items are visible, a click on `aaa` adds it, and the dialog is still open

#### Scenario: In a modal dialog, with position text
- **WHEN** the field is in a modal dialog, `appendTarget` is the dialog, `position` is `'text'`, and the list opens on the empty field
- **THEN** the list is right below Tagify's input, both items are visible, a click on `aaa` adds it, and the dialog is still open

#### Scenario: Appended to a positioned element in a page with margins (#893, #1185)
- **WHEN** `appendTarget` is a positioned element inside elements with margins, and the list opens
- **THEN** the list is right below the field, not off by the margins, both items are visible, and a click on `aaa` adds it

#### Scenario: Appended to an element inside a transformed one (#1185)
- **WHEN** `appendTarget` is inside an element with a `transform` and a border
- **THEN** the list is right below the field, both items are visible, and a click on `aaa` adds it

#### Scenario: A field in a panel with a higher z-index (#963)
- **WHEN** the field is in a fixed panel with `z-index: 1000000`, and `appendTarget` is not set
- **THEN** the list is right below the field, both items are visible above the panel, and a click on `aaa` adds it

#### Scenario: Appended to a small element with overflow hidden
- **WHEN** `appendTarget` is a 60-pixel-high element with `overflow: hidden` that holds the field
- **THEN** the list is right below the field, both items are visible (not cut off by the element), and a click on `aaa` adds it

#### Scenario: Appended to a positioned element, in a page scrolled down
- **WHEN** the page is scrolled down 300 pixels and `appendTarget` is a positioned element below the field
- **THEN** the list is right below the field, both items are visible, and a click on `aaa` adds it

#### Scenario: In an open popover
- **WHEN** the field is in an element shown with `showPopover()`, and `appendTarget` is not set
- **THEN** the list is right below the field, both items are visible, a click on `aaa` adds it, and the popover is still open

### Requirement: Without appendTarget, the list is appended inside the dialog, popover or fullscreen element around the field
When `dropdown.appendTarget` is not set, the list SHALL be appended to the closest `dialog`, popover or fullscreen element that holds the field, and to `document.body` when there is none: what is outside a modal dialog or a fullscreen element cannot be clicked.

#### Scenario: In a modal dialog (#1222)
- **WHEN** the field is in a modal dialog, `appendTarget` is not set, and the list opens
- **THEN** the list is right below the field, both items are visible, a click on `aaa` adds it, and the dialog is still open

#### Scenario: In an element shown fullscreen (#1108)
- **WHEN** the element that holds the field is shown fullscreen, `appendTarget` is not set, and the list opens
- **THEN** the list is right below the field, both items are visible, a click on `aaa` adds it, and the element is still fullscreen

### Requirement: An appendTarget that is set is kept
When `dropdown.appendTarget` is set, the list SHALL be appended to that element, also when the field is in a modal dialog and the element is outside it.

#### Scenario: document.body for a field in a modal dialog
- **WHEN** the field is in a modal dialog, `appendTarget` is `document.body`, and the list opens
- **THEN** the list element is a child of `document.body`
