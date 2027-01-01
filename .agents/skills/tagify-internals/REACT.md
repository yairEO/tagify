# The React wrapper

`src/react.tagify.js` creates one Tagify in a **mount effect** and passes later prop changes on in one **update effect** per prop, except `name`, which React gets on every render (#1838). Nothing in `src/` imports it, and only `tests/react.spec.js` loads it.

- **Effects run again.** React can clean up and re-run every effect of a component that stays mounted, with its refs kept: StrictMode in development, `<Activity>` (React 19.2) in production. The mount effect then creates a second Tagify on the same field. Its cleanup resets `mountedRef`, so the update effects apply nothing to the new one: what must survive goes through the mount effect. #1564 lost a tag the user had added here.
- **Props change without effects.** While `<Activity>` hides the component it renders, but its effects wait. So the mount effect reads the props of the moment, not `inputAttrs`, which holds those of the first render, and the `value` effect compares with `lastValueRef`.
- **`false` means "not given".** `className={condition && 'x'}` gives `false`, and React leaves such an attribute out. A DOM property or a template turns it into the text `false`: write `prop || ''`, since `??` lets `false` through.
- **`children` is a list** as soon as JSX mixes text and values (`Hello {name}`), and it can hold `null`, booleans and elements.
- **An array in JSX is a new one on every render**, so the `value` effect runs each time: `isCurrentValue()` keeps it from loading the same tags again. It covers the common forms only, by the maintainer's choice: an array it does not recognise is loaded again.
- **An array in mix mode** cannot be the text of the field, as it is in the other modes: the mount effect loads its tags, the first time only, since a second run would remove what the user changed (#1836).
- **React writes `defaultValue` to the field again**, and the `name` of an `<input>`, as they were in its last render: on every render and on every `change` of the field. So what a form reset restores goes through a render (`setInputAttrs()`): written to the element alone, it is gone after the user's first change (#1856).
- **The caller's `settings` object is shared** between components: copy it, never write to it.
- **Templates** may be components, so each is called inside a render, with Tagify's arguments and `this`.

A change here is tried with the prop missing, `false`, changed, and changed back, and in StrictMode. The tests run the development build of React 19: it has both StrictMode, which only runs effects twice there, and `<Activity>`.
