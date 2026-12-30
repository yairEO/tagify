'use client';

import {memo, useMemo, useEffect, useRef, useCallback, createElement, isValidElement} from 'react';
import {renderToStaticMarkup} from "react-dom/server"
import Tagify from "./tagify.js"

const noop = _ => _

const toText = x => typeof x == 'string' ? x : JSON.stringify(x)

// `children` may also hold what is not a value: {condition && 'text'}, or an element
const isValue = x => x != null && typeof x != 'boolean' && !isValidElement(x)

const isSame = (a, b) => toText(a) == toText(b)

// if the `value` prop is what the Tagify instance already holds
function isCurrentValue(tagify, value) {
    return isSame(value, tagify.getInputValue())
        // a String may get more data from a whitelist of Objects, which may have changed since: such a value is loaded again
        || Array.isArray(value) && (value.every(x => x instanceof Object) || !(tagify.settings.whitelist?.[0] instanceof Object))
            && isSame(tagify.getCleanValue(value.map(x => typeof x == 'object' ? x : { value: x + '' })), tagify.getCleanValue())
}

// a template may be a React component, which only its result tells. It is called while React renders, so it can use hooks,
// and as Tagify calls any template: with the same arguments and `this`. Tagify needs the output as a String
function templateToString(Template) {
    return function (...args) {
        let output
        const Component = () => {
            output = Template.apply(this, args)
            return isValidElement(output) ? output : null
        }
        const markup = renderToStaticMarkup(createElement(Component))

        return isValidElement(output) ? markup : output || ''
    }
}

// used for `className` prop changes
function compareStrings(str1, str2) {
    if(typeof str1 != 'string' || typeof str2 != 'string') return { added: [], removed: [] };
    const words1 = str1.split(' ');
    const words2 = str2.split(' ');

    const added = words2.filter(word => !words1.includes(word));
    const removed = words1.filter(word => !words2.includes(word));

    return { added, removed };
  }

const TagifyWrapper = ({
    name,
    value,
    loading = false,
    onInput = noop,
    onAdd = noop,
    onRemove = noop,
    onEditInput = noop,
    onEditBeforeUpdate = noop,
    onEditUpdated = noop,
    onEditStart = noop,
    onEditKeydown = noop,
    onInvalid = noop,
    onClick = noop,
    onKeydown = noop,
    onFocus = noop,
    onBlur = noop,
    onChange = noop,
    onDropdownShow = noop,
    onDropdownHide = noop,
    onDropdownSelect = noop,
    onDropdownScroll = noop,
    onDropdownNoMatch = noop,
    onDropdownUpdated = noop,
    readOnly,
    disabled,
    userInput,
    children,
    settings = {},
    InputMode = "input",
    autoFocus,
    className,
    whitelist,
    tagifyRef,
    placeholder = "",
    defaultValue,
    showDropdown
}) => {
    const mountedRef = useRef()
    const inputElmRef = useRef()
    const tagify = useRef()
    const lastClassNameRef = useRef()
    const lastValueRef = useRef(value)
    const lastTagsRef = useRef()
    const _className = className || ''
    const isMixMode = InputMode == "textarea" || settings.mode == "mix"
    const childrenList = [children].flat(Infinity).filter(isValue)
    // in mix-mode the children are pieces of one text: Hello {name}
    const _children = isMixMode ? childrenList.join('') : Array.isArray(children) ? childrenList : childrenList[0]
    const _value = defaultValue || (value ?? defaultValue ?? _children)
    // in mix-mode the text of the field cannot hold an Array: the mount effect loads its tags
    const isMixArray = isMixMode && Array.isArray(_value)
    const _userInput = userInput ?? settings.userInput ?? true

    const inputAttrs = useMemo(() => ({
        ref: inputElmRef,
        name,
        defaultValue: isMixArray ? '' : toText(_value),
        className: _className,
        readOnly,
        disabled,
        autoFocus,
        placeholder,
    }), [])

    const setFocus = useCallback(() => {
        autoFocus && tagify.current && tagify.current.DOM.input.focus()
    }, [tagify])

    useEffect(() => {
        // a copy, because other components may share the same settings object
        const _settings = { ...settings, userInput: _userInput }

        if (settings.templates) {
            _settings.templates = { ...settings.templates }

            for (const name in _settings.templates)
                if (typeof _settings.templates[name] == 'function')
                    _settings.templates[name] = templateToString(_settings.templates[name])
        }

        if (InputMode == "textarea")
            _settings.mode = "mix"

        // "whitelist" prop takes precedence
        if( whitelist && whitelist.length )
            _settings.whitelist = whitelist

        // React may run this again later on the same element (StrictMode, <Activity>), which has the props of the first render
        Object.assign(inputElmRef.current, {
            className: _className,
            placeholder: placeholder || '',
            readOnly: !!readOnly,
            disabled: !!disabled,
        })

        // the text of the field may lack some of the data of the tags, which "transformTag" has already changed
        const lastTags = lastTagsRef.current

        if (lastTags) {
            inputElmRef.current.value = lastTags.length ? JSON.stringify(lastTags) : ''
            _settings.transformTag = noop
        }

        const t = new Tagify(inputElmRef.current, _settings)

        if (lastTags)
            t.settings.transformTag = settings.transformTag || noop

        // only the first time ("lastTags" is false after a cleanup in mix-mode): later the field has the text of its tags,
        // with what the user changed. An empty Array counts as no text, so the text saved by the setting "id" stays
        if (isMixArray && _value.length && lastTags === undefined) {
            t.loadOriginalValues(_value)
            // a form reset brings back "defaultValue". React writes that of "inputAttrs" to the field on each render, so both are set
            inputElmRef.current.defaultValue = inputAttrs.defaultValue = inputElmRef.current.value
        }

        // Bridge Tagify instance with parent component
        if (tagifyRef) {
            tagifyRef.current = t
        }

        tagify.current = t

        loading && t.loading(true)
        setFocus()

        // cleanup
        return () => {
            // the next instance is a new one, which the effects below must not treat as updated
            mountedRef.current = false
            lastTagsRef.current = t.settings.mode != 'mix' && t.getCleanValue()
            t.destroy()
        }
    }, [])

    // event listeners updaters
    useEffect(() => { tagify.current.off('change').on('change' , onChange) }, [onChange])
    useEffect(() => { tagify.current.off('input').on('input' , onInput) }, [onInput])
    useEffect(() => { tagify.current.off('add').on('add' , onAdd) }, [onAdd])
    useEffect(() => { tagify.current.off('remove').on('remove' , onRemove) }, [onRemove])
    useEffect(() => { tagify.current.off('invalid').on('invalid' , onInvalid) }, [onInvalid])
    useEffect(() => { tagify.current.off('keydown').on('keydown' , onKeydown) }, [onKeydown])
    useEffect(() => { tagify.current.off('focus').on('focus' , onFocus) }, [onFocus])
    useEffect(() => { tagify.current.off('blur').on('blur' , onBlur) }, [onBlur])
    useEffect(() => { tagify.current.off('click').on('click' , onClick) }, [onClick])

    useEffect(() => { tagify.current.off('edit:input').on('edit:input' , onEditInput) }, [onEditInput])
    useEffect(() => { tagify.current.off('edit:beforeUpdate').on('edit:beforeUpdate' , onEditBeforeUpdate) }, [onEditBeforeUpdate])
    useEffect(() => { tagify.current.off('edit:updated').on('edit:updated' , onEditUpdated) }, [onEditUpdated])
    useEffect(() => { tagify.current.off('edit:start').on('edit:start' , onEditStart) }, [onEditStart])
    useEffect(() => { tagify.current.off('edit:keydown').on('edit:keydown' , onEditKeydown) }, [onEditKeydown])

    useEffect(() => { tagify.current.off('dropdown:show').on('dropdown:show' , onDropdownShow) }, [onDropdownShow])
    useEffect(() => { tagify.current.off('dropdown:hide').on('dropdown:hide' , onDropdownHide) }, [onDropdownHide])
    useEffect(() => { tagify.current.off('dropdown:select').on('dropdown:select' , onDropdownSelect) }, [onDropdownSelect])
    useEffect(() => { tagify.current.off('dropdown:scroll').on('dropdown:scroll' , onDropdownScroll) }, [onDropdownScroll])
    useEffect(() => { tagify.current.off('dropdown:noMatch').on('dropdown:noMatch' , onDropdownNoMatch) }, [onDropdownNoMatch])
    useEffect(() => { tagify.current.off('dropdown:updated').on('dropdown:updated' , onDropdownUpdated) }, [onDropdownUpdated])


    useEffect(() => {
        setFocus()
    }, [autoFocus])

    useEffect(() => {
        if (mountedRef.current) {
            tagify.current.settings.whitelist.length = 0

            // replace whitelist array items
            whitelist && whitelist.length && tagify.current.settings.whitelist.push(...whitelist)
        }
    }, [whitelist])

    useEffect(() => {
        inputElmRef.current.name = name || ''
    }, [name])

    useEffect(() => {
        // not "mountedRef": the prop may have changed while <Activity> kept the component hidden, without its effects
        if (value !== lastValueRef.current && !isCurrentValue(tagify.current, value)) {
            tagify.current.loadOriginalValues(value)
        }
        lastValueRef.current = value
    }, [value])

    useEffect(() => {
        if (mountedRef.current) {
            // compare last `className` prop with current `className` prop and find
            // which clases should be added and which should be removed:
            const { added, removed } = compareStrings(lastClassNameRef.current, _className);

            added.filter(String).forEach(cls => tagify.current.toggleClass(cls, true))
            removed.filter(String).forEach(cls => tagify.current.toggleClass(cls, false))

        }
        // save current `className` prop for next change iteration
        lastClassNameRef.current = _className
    }, [_className])

    useEffect(() => {
        if (mountedRef.current) {
            tagify.current.loading(loading)
        }
    }, [loading])

    useEffect(() => {
        if (mountedRef.current) {
            tagify.current.setReadonly(readOnly)
        }
    }, [readOnly])

    useEffect(() => {
        if (mountedRef.current) {
            tagify.current.setDisabled(disabled)
        }
    }, [disabled])

    useEffect(() => {
        if (mountedRef.current) {
            tagify.current.userInput = _userInput
        }
    }, [_userInput])

    useEffect(() => {
        if (mountedRef.current) {
            tagify.current.setPlaceholder(placeholder || '')
        }
    }, [placeholder])

    useEffect(() => {
        const t = tagify.current

        if (mountedRef.current) {
            if (showDropdown) {
                t.dropdown.show(showDropdown === true ? undefined : showDropdown) // without text, it takes what is typed in the field
                t.toggleFocusClass(true)
            } else {
                t.dropdown.hide.call(t)
            }
        }
    }, [showDropdown])

    useEffect(() => {
        mountedRef.current = true
    }, [])

    // a wrapper must be used because Tagify will appened inside it it's component,
    // keeping the virtual-DOM out of the way
    return createElement(
        'div',
        { className: "tags-input" },
        createElement(InputMode, inputAttrs)
    )
}

const Tags = memo(TagifyWrapper)
Tags.displayName = "Tags"


export const MixedTags = ({ children, ...rest }) =>
  createElement(Tags, { InputMode: "textarea", ...rest }, children)

export default Tags
