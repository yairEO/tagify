# Spec Delta

## Purpose

Defines, for the cases fixed by the change `fix-keyboard-follow-ups`, where the focus goes after a tag is removed from its focused × button, and what ArrowRight does in typed text, in a field in normal mode. They complete the requirements of `fix-keyboard-and-focus-defects`.

## ADDED Requirements

### Requirement: A tag removed from its focused × hands the focus on
With `a11y.focusableTags`, Enter or Space on a focused × button SHALL remove its tag and put the focus on the next tag, or on Tagify's input when no tag follows, as Backspace and Delete on a focused tag or × do (#803). The key SHALL do nothing more where the focus lands: it starts no edit and adds nothing.

#### Scenario: A tag in the middle
- **WHEN** a field with `a11y.focusableTags` holds `a`, `b` and `c`, the × of `b` is focused and Enter (or Space) is pressed
- **THEN** the tags are `a` and `c`, the tag `c` has the focus, and no `edit:start` fires

#### Scenario: The last tag
- **WHEN** a field with `a11y.focusableTags` holds `a` and `b`, the × of `b` is focused and Enter (or Space) is pressed
- **THEN** the only tag is `a`, the input has the focus and is empty, and neither `add` nor `edit:start` fires

### Requirement: ArrowRight moves only an empty input between the tags
With `allowCaretBetweenTags` (the default), ArrowRight SHALL move Tagify's input past the tag after it only while the input holds no text. While it holds text, ArrowRight SHALL move the caret inside that text, and the input SHALL stay where it is.

#### Scenario: Text typed between two tags
- **WHEN** the field holds `a` and `b`, the input is clicked, ArrowLeft moves it between `a` and `b`, `xy` is typed, ArrowLeft and ArrowRight are pressed and `Z` is typed
- **THEN** the input holds `xyZ`, the tags are still `a` and `b`, and the input still stands between them

#### Scenario: An empty input
- **WHEN** the field holds `a`, `b` and `c`, the input is clicked, ArrowLeft is pressed twice and ArrowRight once
- **THEN** the input stands between `b` and `c` and keeps the focus
