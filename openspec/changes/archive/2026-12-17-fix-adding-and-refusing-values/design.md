# Design

## Context

What a refused value does is described in the skill `tagify-internals`, "Refused values": `addTags()` puts the text back when its internal fourth argument, `keepInvalidInput`, is `true`. `onInput` did not pass it, and cleared the input itself afterwards. Its condition, `if( this.addTags(value) )`, was always true: an empty array is truthy.

`onPaste` injects the pasted text into the input and then built the tags from `state.inputText + result`, which is right only with the caret at the end and nothing selected.

## Decisions

1. **Clear the input first, then call `addTags(value, true, false, true)`.** Dropping the clear, as the issue suggests, leaves a delimiter typed into an empty input there, because `addTags()` clears only when it found a value. Clearing afterwards when the text did not change would wipe two refused values with a comma typed between them: what goes back equals what was typed. One difference remains: what runs inside `addTags()` on this path (`validate`, `transformTag`, and the listeners of `add`, `invalid` and `dropdown:updated`) now finds the input empty.
2. **On this path the refused text goes back selected** (the maintainer, 2026-12-16, after a review). Someone who types several tags in one go does not stop at a refused one: with the tag `red`, typing `red,blue,` would add `redblue`, where today it adds `blue`. Selected, the text is replaced by the next key, and a click or an arrow key still lets the user correct it. It is selected only while the focus is inside Tagify: a listener of `add` may have moved it to another field, and Tagify never takes the focus back.
3. **The separator is the first delimiter found in the setting's own text** (the maintainer agreed to one real delimiter, 2026-12-16): `",| "` and `/[,;]/` both give `,`. A setting that is not a valid RegExp, such as `"+"`, is used as text, so it is the delimiter itself: matching it as a pattern would throw, also in the constructor of a field that has a value. Where the text of a RegExp holds no delimiter, as in `/\s+/`, it is a comma, the default of `join()`; Enter then makes one tag of `a,b`. Today that setting puts `a/\s+/b` in the input. This replaces "joined with `delimiters` as written" in the spec `validation`.
4. **`addMixTags()` returns early on an empty list.** Guarding only the read in `normalizeTags`, `tagsItems[0]?.value`, moves the error to the next line, `tagsData[0].prefix`. That guard is still needed for `[null]`.
5. **Read the input after the paste only when the text got there.** `hooks.beforePaste` may answer late, for example from a dialog. When the focus has moved to another field by then, `injectAtCaret` injects nothing, and today the pasted text still becomes a tag. Reading the input without this check, as the issue suggests, loses the paste (measured in the three engines). With the check, all 8 cases measured come out as today.
6. **One helper for both pastes.** `input.normalize` reads each text node as a line of its own, so the pasted node has to be joined to the text around it. `onEditTagPaste` did that already (#1131), so its lines became `mergeTextNode`. A shorter version, which put the caret at the end of the pasted node and left the rest to the browser, was tried: in WebKit the caret jumped to the end of the input.

## Left out

- **Select mode** wipes a refused value on every path: Enter, blur, paste and delimiter. The cause is another one, so it has its own issue, #1589 (the maintainer, 2026-12-16).
- **Mix mode with `createInvalidTags: false`** throws on a refused value. It goes to the planned change `fix-mix-mode-adding`, because what happens to the typed text has to be decided first (the maintainer, 2026-12-16).
- **`addTags([null])` in select mode** clears the selected value, as `addTags(' ')` does today; it used to throw.
- **Typing with `delimiters: '+'`**, or another text that is not a valid RegExp, throws on every key (`value.search` in `onInput`), as today.
- **A `beforePaste` that answers after the focus left**, with `pasteAsTags: false`: the text does not reach the input, as today. Only the text Tagify remembers differs, when the input still holds typed text (`addTagOnBlur: false`): it is now the typed and the pasted text, and was the pasted text alone.
- **Enter after a refused value, then typing on**, still joins the two: `red`, Enter, `blue`, Enter adds `redblue`, as today.

## Not verified

- **Desktop browsers and real clipboards**: everything ran in Playwright's builds, with a dispatched `paste` event.
- **A page without Tagify's CSS**: there a browser may write a typed space as a no-break space. The tag of a paste after it could then keep that character, since the text is read from the input as it is.
- **Phone keyboards**, which may treat selected text in another way.
- **Firefox and decision 5**: its two tests cannot fail there. A click into another field leaves the selection in Tagify's input, and a paste in a shadow root is injected. Both fail in Chromium and WebKit when the check is taken out.
- **A paste in a shadow root with `pasteAsTags: false`**: Chromium and WebKit lose the pasted text, as today; Firefox keeps it now. Reported as #1591.

## Release notes

> **Fixed**
> - With `createInvalidTags: false`, a value Tagify refuses (for example a duplicate, or one that fails the `pattern`) stays in the input when a delimiter is typed after it. It is selected, so the next key you type replaces it (#1562).
> - With `createInvalidTags: false`, several refused values put back in the input are joined by one delimiter, for example `a,b` (#1562).
> - Text pasted in the middle of typed text, or over a selected part of it, becomes a tag in the right order (#1562).
> - With `pasteAsTags: false`, typing after a paste no longer splits the text into several tags, and the suggestions match the whole text (#1562).
> - `addTags()` called with no usable value, such as `' '` or `[null]`, no longer throws. It returns an empty list (#1562).

## Open Questions

None. The maintainer answered them on 2026-12-16.
