// Type declarations of the React wrapper (react.tagify.js): the props that README.md documents.
// Written by hand, as tagify.d.ts is. `pnpm run test:types` compiles tests/types/ against it.

import type { ReactElement, ReactNode } from 'react'
import Tagify = require('./tagify')

type Listener<K extends Tagify.EventName, T extends Tagify.TagData> = (e: Tagify.TagifyEvent<K, T>) => void

/** The `templates` setting, whose functions may be React components too. Each gets the arguments of the template, not a `props` object */
type ReactTemplates<T extends Tagify.TagData> = {
    [K in keyof Tagify.Templates<T>]?: Tagify.Templates<T>[K] | ((...args: Parameters<NonNullable<Tagify.Templates<T>[K]>>) => ReactElement | string | null)
}

export interface TagsProps<T extends Tagify.TagData = Tagify.TagData> {
    /** Tagify's settings. Read once, when the component mounts */
    settings?: Omit<Tagify.Settings<T>, 'templates'> & { templates?: ReactTemplates<T> }
    /** The `name` attribute of the original field */
    name?: string
    /** The tags: text as the original field holds it, or an array (at the first render only, for a mix-mode field). A change replaces the tags */
    value?: string | Array<string | number | T>
    /** The tags to start with. Used in place of `value` when both are given */
    defaultValue?: string | Array<string | number | T>
    placeholder?: string
    readOnly?: boolean
    disabled?: boolean
    /** Whether the user may type. When not given, `settings.userInput` applies */
    userInput?: boolean
    /** Gets the Tagify instance as its `current`, once the component has mounted */
    tagifyRef?: { current: Tagify<T> | null | undefined }
    /** Read when it changes, not at the first render. A string shows the suggestions list filtered by that text, and `''` or `false` hides it. `true` is meant to show the whole list, but is taken as the text "true" today */
    showDropdown?: boolean | string
    loading?: boolean
    whitelist?: Array<string | number | T>
    className?: string
    /** The initial value, when neither `value` nor `defaultValue` is given. In mix mode the children are joined into one text */
    children?: ReactNode | Array<string | number | T>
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
