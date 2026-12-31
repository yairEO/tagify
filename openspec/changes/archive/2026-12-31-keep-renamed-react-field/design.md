## Cause and decision

The React wrapper passed the name from its first render to its input on every render. An effect changed the DOM name when the prop changed; when another prop later changed, React wrote the first name again, without running the effect. That changes the key in FormData, not just the markup.

React now gets the current name at render time for both the input and the textarea. The memoized initial defaults of the field, in particular its value, stay as they were. Falsy names still contribute no key. Dropping just the effect would keep the first name; running it after every render would leave two writers. Recreating every initial attribute on a change of name could replace defaults owned by Tagify.

A reviewer given only the issue and the original source independently proposed the same change. A separate source review found no effects on listeners, focus, the caret, typing, or settings. It requested that the tests also exercise restoring a name and the textarea, now covered.

## Not verified

An actual device, Safari on macOS, and versions of React other than the one pinned by this project.

## Open Questions

None.
