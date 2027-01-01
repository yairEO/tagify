# Design

## Cause

A form reset restores `defaultValue` of the field. The mount effect of `src/react.tagify.js` knows the text of an array's tags only once Tagify has loaded them, and wrote it to the field and into the object `inputAttrs`.

`createElement()` had copied `inputAttrs` at the first render, when its `defaultValue` was still empty, and React keeps that copy until the next render. On every `change` event of a field, React writes the props it has to the field again (`updateTextarea()` and `updateInput()` in React 19), also for a field without `value`. So the first change emptied `defaultValue`.

## Decision

`inputAttrs` is state (`useState`) in place of a memoized object, and the mount effect sets its `defaultValue`. React then renders once more and holds the right text itself. That render happens only for an array that is not empty, in mix mode, and only the first time. The effect no longer writes to the field: React does.

No line is added to the code: two writes become one `setInputAttrs()`. The other attributes stay those of the first render, as before.

## Rejected

- Removing a call or a line: leaving `defaultValue` out of the props does not stop React 19, which then writes an empty text to a `<textarea>`. Not letting React hear `change` would silence an `onChange` of the form around the field.
- The blind outline: `defaultValue: ['']`, an array whose item the effect replaces. The copy React holds shares that array, and React turns it into text. It is as short and needs no render, but it changes a prop behind React's back, and holds only as long as React reads an array there as text.
- A listener for `reset` on the form: more code, and a second way to restore what the browser restores.

## Recorded, not coded

- A reset brings back the first `value`, also after `value` changed to another array. A string does the same.
- A parent that resets the form in its own mount effect, before the extra render, finds the field empty right after that call. It gets the right tags a moment later, without events.

## Not verified

- Desktop Safari and iOS. The tests ran in Playwright's WebKit.
- React 18 in a browser: only React 19 is in the tests. The reviewer ran adding, removing and a reset on React 18.3.1 in jsdom.

## Open Questions

None.
