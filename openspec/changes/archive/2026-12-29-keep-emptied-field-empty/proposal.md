# Proposal

## Why

With the `id` setting, a field that the page emptied after Tagify was created, by a form reset or by a script, got its old tags back within a second, and the form submitted them (#1819).

## What Changes

- The saved tags are restored only when Tagify is created. A field emptied later loses its tags, as without an `id`, and is saved as empty.

It works when the two "#1819 ..." tests in `tests/original-field.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

A small one, for the release notes: `loadOriginalValues()` without an argument, called on an empty field, no longer restores the saved tags. It reads the field, as the README says. And a page that writes `''` into the field right after creating Tagify now empties it: the restored tags are removed.
