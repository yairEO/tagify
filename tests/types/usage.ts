// Compiled by `pnpm run test:types`, never run: the documented ways of using Tagify must compile against
// src/tagify.d.ts, and each line under a "@ts-expect-error" comment must be refused.
// The examples follow README.md, in its order.

import Tagify from '@yaireo/tagify'
import type { Settings, TagData, TagifyEvent } from '@yaireo/tagify'
import FromMinFile from '@yaireo/tagify/dist/tagify.min.js'

const input = document.querySelector('input')!
const textarea = document.querySelector('textarea')!

/** fails to compile unless `value` can be used as an `Expected` */
declare function expectType<Expected>(value: Expected): void

// --- Basic usage: strings, numbers and objects in the whitelist
const tagify = new Tagify(input, {
    whitelist: ['foo', 'bar', 'and baz', 0, 1, 2, { value: 'foo', id: '123', email: 'foo@whatever.com' }, { value: 123456, nickname: 'foo' }],
})

const sameClass: typeof Tagify = FromMinFile
void sameClass

// @ts-expect-error a field is required
new Tagify()
// @ts-expect-error a <div> cannot be a Tagify field
new Tagify(document.createElement('div'))
// @ts-expect-error a setting that does not exist
new Tagify(input, { maxTag: 3 })
// @ts-expect-error a setting of the wrong type
new Tagify(input, { maxTags: '3' })

// --- Adding tags dynamically
tagify.addTags(['banana', 'orange', 'apple'])
tagify.addTags([{ value: 'banana', color: 'yellow' }, { value: 'apple', color: 'red' }])
tagify.addTags('a, b', true, true)
tagify.addTags({ value: 'a' })
// @ts-expect-error an object without `value` is not a tag
tagify.addTags([{ color: 'yellow' }])

// --- Output value
const values: Array<string | number> = tagify.value.map(tag => tag.value)
const clean: TagData[] = tagify.getCleanValue()
void values, clean

new Tagify(input, { originalInputValueFormat: valuesArr => valuesArr.map(item => item.value).join(',') })
new Tagify(input, { mode: 'select', originalInputValueFormat: valuesArr => valuesArr.map(item => item.value).join(',') })
// in mix mode the function gets one tag at a time
new Tagify(textarea, { mode: 'mix', originalInputValueFormat: tagData => String(tagData.value) })
new Tagify(textarea, { mode: 'mix', originalInputValueFormat: (tagData: TagData) => String(tagData.value) })
// @ts-expect-error the function returns a string
new Tagify(input, { originalInputValueFormat: valuesArr => valuesArr.map(item => item.value) })

// --- Ajax whitelist
tagify.on('input', e => {
    const value = e.detail.value

    tagify.whitelist = null
    tagify.loading(true)
    tagify.whitelist = ['a', 'b']
    tagify.loading(false).dropdown.show(value)
})

// --- Persisted data, Edit tags, Validations
new Tagify(input, { id: 'test1', enforceWhitelist: true })
new Tagify(input, { editTags: 1 })
new Tagify(input, { editTags: false })
new Tagify(input, { editTags: { clicks: 1, keepInvalid: false } })
new Tagify(input, { pattern: /^a/, validate: tagData => String(tagData.value).length < 10 || 'too long' })
new Tagify(input, { texts: { duplicate: 'Duplicates are not allowed' } })
tagify.TEXTS = { ...tagify.TEXTS, duplicate: 'Duplicates are not allowed' }
// @ts-expect-error `null` is not supported: only `false` turns editing off
new Tagify(input, { editTags: null })
// @ts-expect-error there is no such text
new Tagify(input, { texts: { duplicates: 'x' } })

new Tagify(input, { autoComplete: false, required: true })
new Tagify(input, { autoComplete: { tabKey: false } }).settings.autoComplete.tabKey.valueOf()

// --- Drag & Sort
const selector: string = '.' + tagify.settings.classNames.tag
const scope: HTMLElement = tagify.DOM.scope
tagify.updateValueByDOMTags()
void selector, scope

tagify.DOM.input.focus()
expectType<string>(new Tagify(input, { classNames: { tag: 'my-tag' } }).settings.classNames.tagX)
// @ts-expect-error there is no such class name
new Tagify(input, { classNames: { tags: 'my-tag' } })

// --- DOM Templates: `this` is the instance
new Tagify(input, {
    templates: {
        tag(tagData, instance) {
            return `<tag title="${tagData.title || tagData.value}"
                        tabIndex="${this.settings.a11y.focusableTags ? 0 : -1}"
                        class="${this.settings.classNames.tag} ${tagData.class ? tagData.class : ''}"
                        ${this.getAttributes(tagData)}>
                <x class="${instance.settings.classNames.tagX}"></x>
                <div><span class="${this.settings.classNames.tagText}">${tagData[this.settings.tagTextProp] || tagData.value}</span></div>
            </tag>`
        },
        dropdownFooter(suggestions) {
            const hasMore = suggestions.length - this.settings.dropdown.maxItems

            return hasMore > 0 ? `<footer class="${this.settings.classNames.dropdownFooter}">${hasMore} more items</footer>` : ''
        },
        dropdownItemNoMatch: data => `<div class='${tagify.settings.classNames.dropdownItem}' value="noMatch">No suggestion found for: <strong>${tagify.helpers.escapeHTML(data.value)}</strong></div>`,
    },
})
// @ts-expect-error there is no such template
new Tagify(input, { templates: { tags: () => '' } })

// --- Suggestions list
new Tagify(input, {
    whitelist: [{ value: 'Israel', code: 'IL', searchBy: 'holy land, desert, middle east' }],
    dropdown: {
        classname: 'color-blue',
        enabled: 0,
        maxItems: 5,
        position: 'text',
        closeOnSelect: false,
        highlightFirst: true,
        searchKeys: ['nickname', 'email'],
        sortby: 'startsWith',
        mapValueTo: data => 'To:' + data.email,
        appendTarget: () => document.body,
    },
})
new Tagify(input, { dropdown: { enabled: false, sortby: (list, query) => (query ? list.slice().reverse() : list), mapValueTo: 'email' } })
new Tagify(input, { dropdown: { appendTarget: scope.attachShadow({ mode: 'open' }) } })
// @ts-expect-error there is no such position
new Tagify(input, { dropdown: { position: 'top' } })

// --- Mixed content
const mix = new Tagify(textarea, { mode: 'mix', pattern: /@|#/, mixTagsInterpolator: ['{{', '}}'], dropdown: { position: 'text' } })
mix.addMixTags([{ value: 'cartman' }])
new Tagify(textarea, { mode: 'mix', mixTagsAllowedAfter: null, mixMode: { insertAfterTag: document.createElement('br') } })
// @ts-expect-error there is no such mode
new Tagify(textarea, { mode: 'mixed' })

// --- A type of one's own for the data of the tags
interface Person extends TagData {
    value: string
    email: string
}

const people = new Tagify<Person>(input, {
    whitelist: [{ value: 'a', email: 'a@a.com' }],
    transformTag(tagData) {
        tagData.email = tagData.email.toLowerCase()
    },
})
people.on('add', e => {
    const email: string = e.detail.data.email
    void email
})
const personValue: string = people.value[0].value
void personValue
// @ts-expect-error `email` is required for a Person
people.addTags([{ value: 'b' }])

// --- Methods
const added: HTMLElement[] | HTMLCollection | HTMLElement = tagify.addTags('a')
const removed: Promise<void> | undefined = tagify.removeTags()
tagify.removeTags('a', true, 0)
tagify.removeTags([tagify.getTagElms()[0], 'b'])
tagify.removeAllTags()
tagify.addEmptyTag({ color: 'red' })
tagify.loadOriginalValues('a,b')
tagify.loadOriginalValues(['a', { value: 'b' }])
void added, removed

const tagElm = tagify.getTagElmByValue('a')
const indices: number[] = tagify.getTagIndexByValue('a')
const count: number = tagify.isTagDuplicate('a')
const html: string = mix.parseMixTags('[[foo]] and [[bar]] are..')
const tagElms: HTMLElement[] = tagify.getTagElms()
const before: HTMLElement | undefined = tagify.getTagElmBeforeInput()
const moved: boolean = tagify.repositionScopeInput('left', { focus: false })
void indices, count, html, tagElms, before, moved
// @ts-expect-error there is no such direction
tagify.repositionScopeInput('up')

if( tagElm ){
    const data: TagData = tagify.getSetTagData(tagElm)
    tagify.getSetTagData(tagElm, { color: 'red' })
    tagify.editTag(tagElm)
    tagify.setTagTextNode(tagElm, 'text')
    const replaced: HTMLElement = tagify.replaceTag(tagElm, { ...data, __isValid: 'not allowed' })
    tagify.tagLoading(replaced, true).tagLoading(replaced, false)
    tagify.placeCaretAfterNode(replaced)
    tagify.setRangeAtStartEnd(false, tagify.getTagTextNode(replaced)!)
    tagify.insertAfterTag(replaced, ' ')
}
// @ts-expect-error the tag is given as its element, not as its value
tagify.editTag('a')

const newTag: HTMLElement = tagify.createTagElem({ value: 'x' })
tagify.injectAtCaret(newTag).injectAtCaret('text', document.createRange())
tagify.toggleClass('my-class', true)
tagify.dropdown.show('a')
tagify.dropdown.hide(true)
tagify.dropdown.toggle(true)
tagify.dropdown.selectAll()
const parsed: HTMLElement | null = tagify.parseTemplate('tag', [{ value: 'x' }, tagify])
tagify.parseTemplate(text => `<b>${text}</b>`, ['x'])
void parsed
// @ts-expect-error there is no such template
tagify.parseTemplate('tags', [])

tagify.setReadonly(true)
tagify.setDisabled(false)
tagify.setPersistedData(['a'], 'whitelist')
tagify.getPersistedData('whitelist')
tagify.clearPersistedData()
tagify.setPlaceholder('type something')
tagify.userInput = false
tagify.suggestedListItems = [{ value: 'default' }]
// @ts-expect-error not a method of Tagify
tagify.addTag('a')
// @ts-expect-error `loading()` takes a boolean
tagify.loading('yes')

// --- Events
function onInput(e: TagifyEvent<'input'>){
    void e.detail.tagify
}

tagify
    .on('input', onInput)
    .on('edit:input edit:updated edit:start edit:keydown', e => console.log(e.type, e.detail.tagify))
    .off('input', onInput)
    .off('add remove')
    .off('click')

tagify.on('change', e => expectType<string>(e.detail.value))
tagify.on('click', e => {
    expectType<HTMLElement>(e.detail.tag)
    expectType<number>(e.detail.index)
    expectType<TagData>(e.detail.data)
})
tagify.on('add', e => {
    expectType<HTMLElement>(e.detail.tag)
    expectType<number | undefined>(e.detail.index)
})
tagify.on('invalid', e => {
    expectType<string | boolean>(e.detail.message)
    // @ts-expect-error there is no tag when none is shown for the refused value
    e.detail.tag.remove()
})
tagify.on('edit:input', e => {
    expectType<string>(e.detail.data.newValue)
    expectType<string | number | undefined>(e.detail.data.value)
})
tagify.on('add remove', e => expectType<HTMLElement | undefined>(e.detail.tag))
tagify.on('dropdown:scroll', e => expectType<number>(e.detail.percentage))
tagify.on('dropdown:show', e => expectType<HTMLElement>(e.detail.tagify.DOM.dropdown))
tagify.on('dropdown:noMatch', e => {
    tagify.suggestedListItems = [{ value: e.detail.value }]
})
tagify.on('edit:beforeUpdate', e => {
    e.detail.data.value = String(e.detail.previousData.value).trim()
})

// FAQ: submit on Enter. `detail.event` is a copy of the browser's event
tagify.on('keydown', e => {
    if( e.detail.event.key == 'Enter' && !tagify.state.inputText && !tagify.state.editing )
        document.forms[0].submit()

    // @ts-expect-error the methods of the copy cannot be called
    e.detail.event.preventDefault()
})

// @ts-expect-error there is no such event
tagify.on('added', () => {})
// @ts-expect-error one of the names is not an event
tagify.on('add removed', () => {})
// @ts-expect-error "change" has no `tag`
tagify.on('change', e => e.detail.tag)

new Tagify(input, {
    callbacks: {
        change: e => console.log(e.detail.value),
        'dropdown:show': e => console.log(e.detail.tagify),
    },
})
// @ts-expect-error there is no such event
new Tagify(input, { callbacks: { added: () => {} } })

// --- Hooks: they get the browser's own event
new Tagify(input, {
    hooks: {
        beforeRemoveTag: tags => new Promise<void>((resolve, reject) => {
            confirm('Remove ' + tags[0].data.value + '?') ? resolve() : reject()
        }),
        suggestionClick: (e, { tagData }) => (e.type && tagData ? Promise.resolve() : Promise.reject()),
        beforePaste: (e, { pastedText }) => Promise.resolve(pastedText.trim()),
        beforeKeyDown: e => {
            e.preventDefault()
            return Promise.resolve()
        },
    },
})
// @ts-expect-error a hook returns a promise
new Tagify(input, { hooks: { beforeRemoveTag: () => true } })

// --- The settings as an object of its own
const settings: Settings = { mode: 'select', whitelist: ['a'], backspace: 'edit', addTagOn: ['blur', 'enter'], delimiters: ',| ', a11y: { focusableTags: true } }
new Tagify(input, settings)
