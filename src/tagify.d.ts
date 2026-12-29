// Type declarations of Tagify's public API: the members that README.md documents, typed as the code behaves.
// Written by hand: a change to a documented method, setting or event changes this file in the same pull request.
// `pnpm run test:types` compiles tests/types/ against it.

export = Tagify
export as namespace Tagify

/**
 * @typeParam T the data of a tag. Give your own interface (it extends `Tagify.TagData`) to type the properties you add to tags. A tag that the user types has only a `value`, so make those optional unless `enforceWhitelist` is on
 */
declare class Tagify<T extends Tagify.TagData = Tagify.TagData> {
    /**
     * @param input the `<input>` or `<textarea>` to turn into a Tagify field. For a field that already is one, its existing instance is returned
     * @param settings `NoInfer` keeps `T` from being guessed from the whitelist: it is `Tagify.TagData` unless given, as in `new Tagify<MyTag>(...)`
     */
    constructor(input: HTMLInputElement | HTMLTextAreaElement, settings?: Tagify.Settings<NoInfer<T>>)

    /** The tags. Each has Tagify's internal properties too (their names start with `__`): `getCleanValue()` leaves those out */
    value: T[]

    /** The suggestions. Change them here, not on `settings.whitelist`. `null` empties the list */
    get whitelist(): Array<string | number | T>
    set whitelist(list: Array<string | number | T> | null | undefined)

    /** Whether the user may type, paste and edit tags (the `userInput` setting, changeable after creation) */
    userInput: boolean

    /** The settings in use: the given ones merged with the defaults */
    settings: Tagify.ResolvedSettings<T>

    DOM: {
        /** The element Tagify renders (`<tags>`), which holds the tags */
        scope: HTMLElement
        /** The `contenteditable` element the user types in. In mix mode the tags are inside it */
        input: HTMLElement
        /** The field that was given to the constructor. Its `value` is the value of the tags */
        originalInput: HTMLInputElement | HTMLTextAreaElement
        /** The element of the suggestions list. It is in the document only while the list is shown */
        dropdown: HTMLElement
    }

    state: {
        /** The text typed into the input that is not a tag yet */
        inputText: string
        /** `false`, or the tag that is being edited */
        editing: false | { scope: HTMLElement; input: HTMLElement | null }
        /** The place of the caret that was saved last. `addMixTags()` and `injectAtCaret()` insert there when the caret is not in the field */
        selection?: { anchorOffset?: number; anchorNode?: Node; range?: Range } | null
    }

    /** The reasons shown as the `title` of a refused tag */
    TEXTS: Tagify.Texts

    helpers: {
        /** Escapes text for HTML. For a template that prints text as it was typed, such as `dropdownItemNoMatch` */
        escapeHTML(text: string): string
    }

    /** The items of the suggestions list. A listener of "dropdown:noMatch" may assign its own, e.g. `[{ value: "default" }]` */
    suggestedListItems: Array<string | number | T>

    /** The suggestions list */
    dropdown: {
        /** Shows the list, filtered by `value`. Without an argument, by the text typed in the input */
        show(value?: string): void
        /** Hides the list. With `dropdown.position: "manual"` only when `overrideManual` is `true` */
        hide(overrideManual?: boolean): Tagify<T> | undefined
        /** Hides a shown list and shows a hidden one. `show: true` always shows */
        toggle(show?: boolean): void
        /** Adds every suggestion as a tag and closes the list */
        selectAll(): Tagify<T>
    }

    /**
     * Listens to a Tagify event, or to several: `"add remove"`.
     * The listener gets a `CustomEvent`. Its `detail` holds the data of the event and `detail.tagify`, the instance
     */
    on<K extends Tagify.EventName>(event: K, callback: (e: Tagify.TagifyEvent<K, T>) => void): this
    on<Names extends string>(events: Names & Tagify.OnlyEventNames<Names>, callback: (e: Tagify.TagifyEvent<Tagify.SplitNames<Names> & Tagify.EventName, T>) => void): this

    /** Stops listening. Without `callback`, removes every listener of the event(s) */
    off<K extends Tagify.EventName>(event: K, callback?: (e: Tagify.TagifyEvent<K, T>) => void): this
    off<Names extends string>(events: Names & Tagify.OnlyEventNames<Names>, callback?: (e: Tagify.TagifyEvent<Tagify.SplitNames<Names> & Tagify.EventName, T>) => void): this

    /** Removes Tagify from the page and gives the original field back */
    destroy(): void

    /** Removes all the tags and empties the original field */
    removeAllTags(opts?: { withoutChangeEvent?: boolean }): void

    /**
     * Adds tags.
     * @param tagsItems a string (one value, or several with a delimiter between them), a tag data object, or an array of either
     * @param clearInput empties the typed text afterwards
     * @param skipInvalid does not show a refused tag for a moment before removing it
     * @returns the elements of the added tags. In mix mode: what `addMixTags()` returns
     */
    addTags(tagsItems: Tagify.TagsInput<T>, clearInput?: boolean, skipInvalid?: boolean): HTMLElement[] | HTMLCollection | HTMLElement

    /**
     * Mix mode: adds tags at the caret in the field, or else at its last saved place (`state.selection`), or else at the end of the text
     * @returns the element of the tag, for one tag with a `prefix` or while the user types a tag; otherwise a collection that is empty by then, or an empty array when no tag was given
     */
    addMixTags(tagsData: Tagify.TagsInput<T>): HTMLElement[] | HTMLCollection | HTMLElement

    /**
     * Removes tags. Without arguments: the last tag
     * @param tagElms a tag element, a tag's value, or an array of these
     * @param silent removes the element only: the value of the field stays as it is
     * @param tranDuration the length of the hide transition, in milliseconds
     * @returns a promise that settles once the `beforeRemoveTag` hook has allowed or refused it; `undefined` when there was nothing to remove
     */
    removeTags(tagElms?: HTMLElement | string | Array<HTMLElement | string> | null, silent?: boolean, tranDuration?: number): Promise<void> | undefined

    /** Adds an empty tag, with `initialData` if given, and starts editing it */
    addEmptyTag(initialData?: Partial<T>): void

    /** Replaces the tags by those of `value`: text as the original field holds it, or an array (not in mix mode, where it throws). Without an argument, the value of the original field */
    loadOriginalValues(value?: string | Array<string | number | T>): void

    /** The indices of the tags that have this value */
    getTagIndexByValue(value: string | number): number[]

    /** The element of the first tag that has this value */
    getTagElmByValue(value: string | number): HTMLElement | undefined

    /** How many tags have this value */
    isTagDuplicate(value: string | number, caseSensitive?: boolean): number

    /** Mix mode: makes `s` (`"[[foo]] and [[bar]] are.."`) the content of the field and returns its HTML */
    parseMixTags(s: string): string

    /** The elements of the tags, in order. With class names: only the tags that have all of them */
    getTagElms(...classNames: string[]): HTMLElement[]

    /** The tag element directly before the input, if there is one */
    getTagElmBeforeInput(): HTMLElement | undefined

    /**
     * Moves the input among the tags, or back after the last tag (`"reset"`). Does nothing in mix mode
     * @param options `focus`: whether to focus the input after a move (the default is `true`, and `false` for `"reset"`)
     * @returns `true` when the input moved
     */
    repositionScopeInput(direction: 'left' | 'right' | 'ArrowLeft' | 'ArrowRight' | 'reset', options?: { focus?: boolean }): boolean

    /** Gets the data of a tag element. With `data`: merges it into the tag's data first */
    getSetTagData(tagElm: HTMLElement, data?: Partial<T>): T

    /** Starts editing a tag. Without an argument: the last tag */
    editTag(tagElm?: HTMLElement): this | undefined

    /** The element inside a tag that holds its text */
    getTagTextNode(tagElm: HTMLElement): HTMLElement | null

    /** Sets the text a tag shows. The data of the tag stays as it is */
    setTagTextNode(tagElm: HTMLElement, text: string): void

    /**
     * Replaces a tag by a new one made from `tagData`, and updates the value. Without `tagData` the tag is made again from its own data
     * @returns the new tag element
     */
    replaceTag(tagElm: HTMLElement, tagData?: T): HTMLElement

    /** Turns the loading state of the field on or off */
    loading(isLoading: boolean): this

    /** Turns the loading state of one tag on or off */
    tagLoading(tagElm: HTMLElement, isLoading: boolean): this

    /** Makes a tag element from tag data, without adding it to the field */
    createTagElem(tagData: T): HTMLElement

    /** Inserts text or a node at `range` (nothing when that is outside the field). Without it, at the place where `addMixTags()` adds tags */
    injectAtCaret(injectedNode: Node | string, range?: Range): this

    placeCaretAfterNode(node: Node): void

    /**
     * Places the caret inside `node`
     * @param start `true`: at its start, `false`: at its end
     */
    setRangeAtStartEnd(start: boolean, node: Node): void

    /**
     * Inserts a node, or text, directly after a tag. Without `newNode`: the `mixMode.insertAfterTag` setting
     * @returns the inserted node
     */
    insertAfterTag(tagElm: HTMLElement, newNode?: Node | string): Node | undefined

    /** Toggles a class on `DOM.scope` */
    toggleClass(className: string, force?: boolean): void

    /** Rebuilds `value` from the tag elements. Call it after the elements were reordered */
    updateValueByDOMTags(): void

    /**
     * Calls a template and returns its HTML as an element
     * @param template the name of a template of `settings.templates`, or a function that returns HTML
     * @param data the arguments for the template
     */
    parseTemplate(template: keyof Tagify.Templates<T> | ((...args: any[]) => string), data: any[]): HTMLElement | null

    setReadonly(isReadonly: boolean): void

    setDisabled(isDisabled: boolean): void

    /** Reads what was stored under `key` for this instance (see the `id` setting) */
    getPersistedData(key: string): any

    /** Stores `data` under `key` for this instance, in `localStorage` (see the `id` setting) */
    setPersistedData(data: any, key: string): void

    /** Removes what is stored under `key` for this instance. Without `key`: everything stored for it */
    clearPersistedData(key?: string): void

    setPlaceholder(text: string): void

    /** `value` (or the given tags) without Tagify's internal properties */
    getCleanValue(tags?: T[]): T[]

    /** The properties of a tag as HTML attributes, for a template: ` name="value" other="value"` */
    getAttributes(tagData: T): string
}

declare namespace Tagify {
    /** The data of a tag, and of a whitelist item that is an object */
    interface TagData {
        /** What identifies the tag, and what the original field gets. Tagify stores the value of an added tag as a string */
        value: string | number
        /** Class names for the tag's element */
        class?: string
        title?: string
        /** `false`: this tag cannot be edited */
        editable?: boolean
        /** `true`: this tag cannot be removed or edited */
        readonly?: boolean
        /** More text to find a whitelist item by */
        searchBy?: string
        /** `true`, or the reason the tag was refused */
        __isValid?: boolean | string
        [property: string]: any
    }

    /** What `addTags()` accepts: a string (one value, or several with a delimiter between them), a tag data object, or an array of either */
    type TagsInput<T extends TagData = TagData> = string | number | T | Array<string | number | T>

    type Mode = 'select' | 'mix'

    /** The settings of `new Tagify(input, settings)` */
    interface Settings<T extends TagData = TagData> {
        /** Needed for persisted data: a name that is unique among the Tagify fields of the site */
        id?: string
        /** `"select"`: one value, chosen like in a `<select>`. `"mix"`: tags inside free text */
        mode?: Mode | null
        /** The property of the tag data that a tag shows as its text */
        tagTextProp?: string
        placeholder?: string
        /** A RegExp, or the source of one, that splits typed and given text into tags. The default is `","` */
        delimiters?: string | RegExp | null
        /** What a tag's value must match. In mix mode: the character(s) that start a tag (the default is `/@/`) */
        pattern?: string | RegExp | null
        /** Mix mode: what encloses a tag in the value of the field. The default is `['[[', ']]']` */
        mixTagsInterpolator?: [string, string]
        /** Mix mode: the characters next to which a tag may start or end. `null` allows every character */
        mixTagsAllowedAfter?: RegExp | null
        duplicates?: boolean
        trim?: boolean
        enforceWhitelist?: boolean
        userInput?: boolean
        readonly?: boolean
        /** Marks the field as required, as the `required` attribute does */
        required?: boolean
        focusable?: boolean
        focusInputOnRemove?: boolean
        /** `true` or `false` is short for `{ enabled: true }` or `{ enabled: false }` */
        autoComplete?: boolean | AutoCompleteSettings
        whitelist?: Array<string | number | T>
        blacklist?: Array<string | number>
        addTagOnBlur?: boolean
        addTagOn?: Array<'blur' | 'tab' | 'enter'>
        onChangeAfterBlur?: boolean
        pasteAsTags?: boolean
        /** Listeners by event name. Each is bound as `tagify.on(name, callback)` binds it */
        callbacks?: { [K in EventName]?: (e: TagifyEvent<K, T>) => void }
        maxTags?: number
        /** `false`: tags cannot be edited. A number: the clicks that start an edit (1, or 2) */
        editTags?: false | number | { clicks?: number; keepInvalid?: boolean }
        /** The class names to use in place of the default ones. Tagify's own styles do not apply to a replaced name */
        classNames?: Partial<ClassNames>
        templates?: Partial<Templates<T>>
        texts?: Partial<Texts>
        /** Returns `true` for a valid tag; `false`, or the reason as a string, for a refused one. With `tagTextProp`, the data has no `value` while a tag is being edited */
        validate?: (tagData: T) => boolean | string
        /** Changes the data of a tag before it is validated and created: mutate `tagData`. `originalData` is given for an edited tag */
        transformTag?: (this: Tagify<T>, tagData: T, originalData?: T) => void
        keepInvalidTags?: boolean
        createInvalidTags?: boolean
        skipInvalid?: boolean
        /** What Backspace does in an empty input: `true` removes the tag before it, `"edit"` edits that tag, `false` nothing */
        backspace?: boolean | 'edit'
        allowCaretBetweenTags?: boolean
        /**
         * Returns what the original field holds as its value.
         * It gets all the tags, as an array. In mix mode it is called for each tag instead, with the data of that tag.
         * Which of the two it gets depends on `mode` alone, so the parameter is typed as both: write the function for your mode
         */
        originalInputValueFormat?: (value: T[] & T) => string
        mixMode?: MixModeSettings
        a11y?: A11ySettings
        dropdown?: DropdownSettings<T>
        hooks?: Hooks<T>
    }

    interface AutoCompleteSettings {
        enabled?: boolean
        rightKey?: boolean
        tabKey?: boolean
    }

    interface MixModeSettings {
        /** What is inserted after an added tag: text, or a node, which each tag gets a copy of. The default is a non-breaking space */
        insertAfterTag?: string | Node
    }

    interface A11ySettings {
        focusableTags?: boolean
        inputAriaLabel?: string
    }

    /** The `dropdown` setting: the suggestions list */
    interface DropdownSettings<T extends TagData = TagData> {
        /** How many typed characters show the list. `0`: it shows on focus. `false`: never */
        enabled?: number | false
        caseSensitive?: boolean
        maxItems?: number
        classname?: string
        fuzzySearch?: boolean
        /** `"startsWith"`, or a function that gets the filtered items and the typed text (in lower case, unless `caseSensitive`; without accents, if `accentedSearch`) and returns the items in the wanted order */
        sortby?: 'startsWith' | ((list: Array<string | number | T>, query?: string) => Array<string | number | T>)
        accentedSearch?: boolean
        /** Unless given, the same as the `duplicates` setting. Always `true` in select mode */
        includeSelectedTags?: boolean
        escapeHTML?: boolean
        position?: 'all' | 'text' | 'input' | 'manual'
        RTL?: boolean
        highlightFirst?: boolean
        closeOnSelect?: boolean
        clearOnSelect?: boolean
        /** What a suggestion shows: the name of a property of the item, or a function that returns the text */
        mapValueTo?: string | ((tagData: T) => string)
        searchKeys?: string[]
        /** The element the list is appended to, or a function that returns it. The default is the closest dialog, popover or fullscreen element around the field, or else `document.body` */
        appendTarget?: HTMLElement | ShadowRoot | (() => HTMLElement | ShadowRoot)
        placeAbove?: boolean
    }

    /** The settings as `tagify.settings` holds them: the given ones merged with the defaults */
    interface ResolvedSettings<T extends TagData = TagData> extends Required<Omit<Settings<T>, SettingsWithoutDefault | 'delimiters' | 'autoComplete' | 'mixMode' | 'a11y' | 'classNames' | 'templates' | 'dropdown' | 'hooks'>>, Pick<Settings<T>, SettingsWithoutDefault> {
        /** A RegExp made of the given setting */
        delimiters: RegExp | string | null
        autoComplete: Required<AutoCompleteSettings>
        mixMode: Required<MixModeSettings>
        a11y: Required<A11ySettings>
        templates: Templates<T>
        dropdown: Required<Omit<DropdownSettings<T>, OptionalDropdownSettings>> & Pick<DropdownSettings<T>, OptionalDropdownSettings>
        hooks: Required<Hooks<T>>
        classNames: ClassNames
    }

    /** The settings that have no default */
    type SettingsWithoutDefault = 'id' | 'mode' | 'texts' | 'validate' | 'originalInputValueFormat'

    /** The `dropdown` settings that have no default */
    type OptionalDropdownSettings = 'sortby' | 'mapValueTo' | 'RTL' | 'placeAbove' | 'appendTarget'

    /** The `classNames` setting: the class names Tagify gives its elements */
    interface ClassNames {
        namespace: string
        mixMode: string
        selectMode: string
        input: string
        focus: string
        tagNoAnimation: string
        tagInvalid: string
        tagNotAllowed: string
        scopeLoading: string
        hasMaxTags: string
        hasNoTags: string
        empty: string
        inputInvalid: string
        dropdown: string
        dropdownWrapper: string
        dropdownHeader: string
        dropdownFooter: string
        dropdownItem: string
        dropdownItemActive: string
        dropdownItemHidden: string
        dropdownItemSelected: string
        dropdownInital: string
        tag: string
        tagText: string
        tagX: string
        tagLoading: string
        tagEditing: string
        tagFlash: string
        tagHide: string
    }

    /** The reasons shown as the `title` of a refused tag */
    interface Texts {
        empty: string
        exceed: string
        pattern: string
        duplicate: string
        notAllowed: string
    }

    /** The `templates` setting. Each function returns HTML, and is called with `this` being the Tagify instance */
    interface Templates<T extends TagData = TagData> {
        wrapper(this: Tagify<T>, input: HTMLInputElement | HTMLTextAreaElement, settings: ResolvedSettings<T>): string
        input(this: Tagify<T>): string
        tag(this: Tagify<T>, tagData: T, tagify: Tagify<T>): string
        dropdown(this: Tagify<T>, settings: ResolvedSettings<T>): string
        /** @param HTMLContent the HTML of the suggestions */
        dropdownContent(this: Tagify<T>, HTMLContent: string): string
        /** @param item the data of the suggestion. `mappedValue` is the text to show, as the `dropdown.mapValueTo` setting gives it */
        dropdownItem(this: Tagify<T>, item: T & { mappedValue?: string | number }, tagify: Tagify<T>): string
        /** @param suggestions all the suggestions that match, also those that `dropdown.maxItems` leaves out of the list */
        dropdownHeader(this: Tagify<T>, suggestions: Array<string | number | T>): string
        /** @param suggestions as for `dropdownHeader` */
        dropdownFooter(this: Tagify<T>, suggestions: Array<string | number | T>): string
        /** Rendered in place of the suggestions when none matches the typed text (`data.value`). There is none by default */
        dropdownItemNoMatch: ((this: Tagify<T>, data: { value: string }) => string) | null
    }

    /**
     * The `hooks` setting. Each hook returns a promise: Tagify goes on when it resolves, and cancels the action when it rejects.
     * The hooks get the browser's own event, not a copy
     */
    interface Hooks<T extends TagData = TagData> {
        /** Before tags are removed. `idx` is the index of the tag in `tagify.value` */
        beforeRemoveTag?: (tags: Array<{ node: HTMLElement; idx: number; data: T }>, details: { tagify: Tagify<T> }) => Promise<unknown>
        /** Before a suggestion is chosen, with a click or a key */
        suggestionClick?: (event: MouseEvent | KeyboardEvent, details: { tagify: Tagify<T>; tagData: T | undefined; suggestionElm: HTMLElement | null }) => Promise<unknown>
        /** Before pasted text is added. Resolve with a string to paste that instead */
        beforePaste?: (event: ClipboardEvent, details: { tagify: Tagify<T>; pastedText: string; clipboardData: DataTransfer }) => Promise<string | undefined | void>
        /** On a keydown in the input, after the "keydown" event of Tagify. In an edited tag only in mix mode, or while the suggestions list is open: "edit:keydown" tells of every key there. While the list is open, one key may call the hook twice */
        beforeKeyDown?: (event: KeyboardEvent, details: { tagify: Tagify<T> }) => Promise<unknown>
    }

    /**
     * `detail.event` of a Tagify event: a plain copy of the browser's event. Its values can be read.
     * Its methods (`preventDefault()` and the rest) are left out, because calling one on a copy throws
     */
    type EventCopy<E extends Event> = { [K in keyof E as E[K] extends (...args: any[]) => any ? never : K]: E[K] }

    /** `detail` of an event that is about one tag */
    interface TagEventDetail<T extends TagData = TagData> {
        tag: HTMLElement
        /** The position of the tag element among its siblings */
        index: number
        data: T
    }

    /** `detail` of each event, without `detail.tagify`, which every event has */
    interface EventDetails<T extends TagData = TagData> {
        /** `value`: the value of the original field */
        change: { value: string }
        /** One event for each tag. `index` is missing in select mode */
        add: { tag: HTMLElement; index?: number; data: T }
        /** `tag` is missing when the browser removed the tag from a mix-mode text, with a deleted selection for example. `data` is missing when the removed tag is a refused one that was kept (`keepInvalidTags`). `removeAllTags()` fires the event once, with none of the three */
        remove: { tag?: HTMLElement; index?: number; data?: T }
        /**
         * `message`: the reason the value was refused. `index` is missing when the tag was refused at the end of an edit.
         * Both `tag` and `index` are missing when no tag is shown for the value: with `createInvalidTags: false`, for a value the user gives in select mode while another is selected, or for a pasted tag beyond `maxTags` in mix mode
         */
        invalid: { tag?: HTMLElement; index?: number; data: T; message: string | boolean }
        /**
         * Normal and select mode give `value`, `inputElm` and `isValid` (`true`, or the reason the typed text would be refused as a tag).
         * Mix mode gives `textContent`, the text of the whole field, and while a tag is being typed its `prefix` and `value`
         */
        input: { value?: string; inputElm?: HTMLElement; isValid?: boolean | string; textContent?: string; prefix?: string }
        /** `tagsElems`: the tags the pasted text became, when it became tags. Not in mix mode */
        paste: { event: EventCopy<ClipboardEvent>; pastedText: string; tagsElems?: HTMLElement[] }
        click: TagEventDetail<T> & { event: EventCopy<MouseEvent> }
        dblclick: TagEventDetail<T>
        keydown: { event: EventCopy<KeyboardEvent> }
        focus: { relatedTarget: EventTarget | null }
        blur: { relatedTarget?: EventTarget | null }
        /** `data.newValue`: the text typed so far. The rest of `data` is missing for a tag that is not in `value`, such as that of `addEmptyTag()` */
        'edit:input': Omit<TagEventDetail<T>, 'data'> & { data: Partial<T> & { newValue: string }; event: EventCopy<Event> }
        /** `data` is the new data, and may be changed by the listener: what it holds is what gets saved */
        'edit:beforeUpdate': TagEventDetail<T> & { previousData: T }
        'edit:updated': TagEventDetail<T> & { previousData: T }
        'edit:start': TagEventDetail<T> & { isValid: boolean }
        'edit:keydown': { event: EventCopy<KeyboardEvent> }
        /** The element of the list is `detail.tagify.DOM.dropdown` */
        'dropdown:show': {}
        'dropdown:hide': {}
        /** `data`: the chosen item, `undefined` for the "no match" item. `elm`: its element in the list */
        'dropdown:select': { data: T | undefined; elm: HTMLElement; event: EventCopy<MouseEvent | KeyboardEvent> }
        /** `percentage`: how far the list is scrolled, 0 to 100 */
        'dropdown:scroll': { percentage: number }
        /** `value`: the typed text that no suggestion matches */
        'dropdown:noMatch': { value: string }
        'dropdown:updated': {}
    }

    type EventName = keyof EventDetails

    /** What a listener of the event `K` gets */
    type TagifyEvent<K extends EventName = EventName, T extends TagData = TagData> = CustomEvent<EventDetails<T>[K] & { tagify: Tagify<T> }>

    /** The names in a string of event names with spaces between them: `"add remove"` gives `"add" | "remove"` */
    type SplitNames<Names extends string> = Names extends `${infer Name} ${infer Rest}` ? Name | SplitNames<Rest> : Names

    /** Accepts a string of event names only when each of them is the name of a Tagify event */
    type OnlyEventNames<Names extends string> = SplitNames<Names> extends EventName ? unknown : never
}

declare global {
    interface Window {
        /** `false` turns off the warnings Tagify logs to the console */
        TAGIFY_DEBUG?: boolean
    }
}
