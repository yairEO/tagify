// Type declarations of the React wrapper (react.tagify.js): the props that README.md documents.
// Written by hand, as tagify.d.ts is. `pnpm run test:types` compiles tests/types/ against it.

import type { ReactElement } from 'react'
import Tagify = require('./tagify')

type Listener<K extends Tagify.EventName, T extends Tagify.TagData> = (e: Tagify.TagifyEvent<K, T>) => void

export interface TagsProps<T extends Tagify.TagData = Tagify.TagData> {
    /** Tagify's settings. Read once, when the component mounts */
    settings?: Tagify.Settings<T>
    /** The `name` attribute of the original field */
    name?: string
    /** The tags: text as the original field holds it, or an array. A change replaces the tags */
    value?: string | Array<string | number | T>
    /** The tags to start with. Used in place of `value` when both are given */
    defaultValue?: string | Array<string | number | T>
    placeholder?: string
    readOnly?: boolean
    /** Gets the Tagify instance as its `current`, once the component has mounted */
    tagifyRef?: { current: Tagify<T> | null | undefined }
    /** `true` shows the suggestions list; a string shows it filtered by that text */
    showDropdown?: boolean | string
    loading?: boolean
    whitelist?: Array<string | number | T>
    className?: string
    /** `"textarea"` renders a `<textarea>` and turns mix mode on */
    InputMode?: 'input' | 'textarea'
    autoFocus?: boolean
    onChange?: Listener<'change', T>
    onInput?: Listener<'input', T>
    onAdd?: Listener<'add', T>
    onRemove?: Listener<'remove', T>
    onInvalid?: Listener<'invalid', T>
    onClick?: Listener<'click', T>
    onKeydown?: Listener<'keydown', T>
    onFocus?: Listener<'focus', T>
    onBlur?: Listener<'blur', T>
    onEditInput?: Listener<'edit:input', T>
    onEditBeforeUpdate?: Listener<'edit:beforeUpdate', T>
    onEditUpdated?: Listener<'edit:updated', T>
    onEditStart?: Listener<'edit:start', T>
    onEditKeydown?: Listener<'edit:keydown', T>
    onDropdownShow?: Listener<'dropdown:show', T>
    onDropdownHide?: Listener<'dropdown:hide', T>
    onDropdownSelect?: Listener<'dropdown:select', T>
    onDropdownScroll?: Listener<'dropdown:scroll', T>
    onDropdownNoMatch?: Listener<'dropdown:noMatch', T>
    onDropdownUpdated?: Listener<'dropdown:updated', T>
}

/**
 * `NoInfer` keeps `T` from being guessed from the whitelist or the value: it is `Tagify.TagData` unless given, as in `<Tags<MyTag> ... />`
 */
declare const Tags: {
    <T extends Tagify.TagData = Tagify.TagData>(props: TagsProps<NoInfer<T>>): ReactElement | null
    displayName?: string
}

/** `<Tags InputMode="textarea">`: a mix-mode field */
export declare const MixedTags: <T extends Tagify.TagData = Tagify.TagData>(props: TagsProps<NoInfer<T>>) => ReactElement | null

export default Tags
