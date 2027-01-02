import { test, expect, sel, UNDO, REDO, ALL_UNDO_KEYS } from './support/fixtures'

// a textarea in mix mode: text with tags in it. Typing "@" opens the suggestions.
// The field does not hold a JSON array in this mode, so tests assert it with expect(t.original).toHaveValue(…)
const mix = (el, settings) => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['kenny', 'kyle', 'stan'], dropdown: { enabled: 0 }, ...settings })

const active = new RegExp(sel.dropdownItemActive.slice(1))
const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// the field holds exactly `text`, except that with `zws` a U+200B may be at the start (when the content starts with a tag).
// A tag that Tagify inserts (a chosen suggestion, addTags()) is followed by a no-break space: " " in the expected text
const fieldValue = (text, { zws = false } = {}) => new RegExp(`^${zws ? '​?' : ''}${escapeRegExp(text)}$`)

// an `init` that creates a mix-mode field inside the shadow root of `<div id="host">`
const mixInShadowRoot = (el, settings) => {
    const style = document.createElement('style')

    // without the styles the browser joins the spaces around a tag, and moves the caret
    style.textContent = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules]).map(rule => rule.cssText).join('')
    document.querySelector('#host').attachShadow({ mode: 'open' }).append(style, el)
    return new Tagify(el, { mode: 'mix', ...settings })
}

// a readonly tag, as the field holds it
const RO = '[[{"value":"ro","readonly":true}]]'

// the field holds `text` somewhere
const containing = text => new RegExp(escapeRegExp(text))

// waits until the caret is after the tag with this text, inside the focused input, and Tagify has finished handling the
// chosen suggestion. Tagify moves the caret there from a timer after it made a tag of a suggestion, and a click on a
// suggestion takes the focus (and the selection) out of the input for a moment: a key pressed before all of that is
// over lands in front of the tag, or nowhere
const caretAfterTag = (t, text) => expect.poll(() => t.page.evaluate(text => {
    const tag = window.tagify.getTagElms().find(tag => tag.querySelector('.' + window.tagify.settings.classNames.tagText)?.textContent == text)
    const selection = getSelection()
    const input = window.tagify.DOM.input

    if (!tag || !selection.rangeCount) return false
    if (document.activeElement != input || !input.contains(selection.anchorNode) || window.tagify.state.actions.selectOption) return false

    const afterTag = document.createRange()

    afterTag.setStartAfter(tag)

    return selection.getRangeAt(0).compareBoundaryPoints(Range.START_TO_START, afterTag) >= 0
}, text)).toBe(true)

// waits until the list has been shown `count` times since mount(). The list is drawn, and its first item highlighted,
// before the listeners that choose an item are bound from a timer, which Firefox may run late: a key or a click in
// between is not a choice (and, in Firefox, waiting on the list's elements then sometimes crashes the page).
// "dropdown:show" fires after the binding, so after this the list can be used
const listShown = (t, count = 1) => expect.poll(() => t.run(tagify => tagify.testEvents.filter(event => event.type == 'dropdown:show').length)).toBeGreaterThanOrEqual(count)

// the text of the highlighted suggestion, read in the page (a locator assertion on the open list can crash Firefox's page).
// Only once the list is in the page: it is filled before it is put there, and its keys are bound before that
const activeSuggestion = t => t.run((tagify, active) => tagify.DOM.dropdown.isConnected ? tagify.DOM.dropdown.querySelector(active)?.textContent.trim() : null, sel.dropdownItemActive)

// waits until the suggestions are closed, e.g. before the pattern character is typed again
const listClosed = t => expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)

// clicks on a piece of plain text of the input (not on a tag, not on the empty space after the text)
async function clickText(t, text) {
    const box = await t.page.evaluate(text => {
        const node = [...window.tagify.DOM.input.childNodes].find(node => node.nodeType == Node.TEXT_NODE && node.data.includes(text))
        const range = document.createRange()

        range.setStart(node, node.data.indexOf(text))
        range.setEnd(node, node.data.indexOf(text) + text.length)

        const { x, y, width, height } = range.getBoundingClientRect()

        return { x, y, width, height }
    }, text)

    await t.page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
}

test('text with [[tags]] in it becomes text and tags, in the same order', async ({ mount }) => {
    const t = await mount('<textarea>hello [[kenny]] and [[{"value":"stan","id":7}]] end</textarea>', mix)

    await t.expectTags('kenny', 'stan')
    await expect(t.input).toHaveText('hello kenny and stan end')
    await expect(t.tag('stan')).toHaveAttribute('id', '7')
})

test('typing the pattern character opens the suggestions, and the chosen one becomes a tag at the caret', async ({ mount, page }) => {
    const t = await mount('<textarea>hello </textarea>', mix)

    await t.caret('end')
    await page.keyboard.type('@k')
    await t.suggestion('kyle').click()

    await t.expectTags('kyle')
    await expect(t.input).toHaveText(/^hello kyle/)
    await expect(t.original).toHaveValue(/^hello \[\[\{"value":"kyle","prefix":"@"\}\]\]/)
    expect(await t.events('add')).toHaveLength(1)
})

test('text typed before, between and after tags is kept in the field', async ({ mount, page }) => {
    const t = await mount('<textarea>hello [[kenny]] world</textarea>', mix)

    await t.caret({ text: 'world', offset: 0 })
    await page.keyboard.type('big ')
    await t.caret('start')
    await page.keyboard.type('>')
    await t.caret('end')
    await page.keyboard.type('<')

    await t.expectTags('kenny')
    await expect(t.original).toHaveValue(/^>hello \[\[\{"value":"kenny"\}\]\] big world<\s*$/)
})

test('the remove button of a tag removes it from the text and fires "remove" once', async ({ mount }) => {
    const t = await mount('<textarea>hello [[kenny]] world</textarea>', mix)

    await t.tag('kenny').locator(sel.tagX).click()

    await t.expectTags()
    await expect(t.original).toHaveValue(/^hello  world\s*$/)
    expect(await t.events('remove')).toHaveLength(1)
})

test('#422 #335 Backspace directly after a tag removes it and fires "remove" once', async ({ mount, page }) => {
    const t = await mount('<textarea>hello [[kenny]] and [[stan]] end</textarea>', mix)

    await t.caret({ after: 'kenny' })
    await page.keyboard.press('Backspace')

    await t.expectTags('stan')
    await expect(t.original).toHaveValue(/^hello  and \[\[\{"value":"stan"\}\]\] end\s*$/)
    expect(await t.events('remove')).toHaveLength(1)
})

test('the pattern character opens the suggestions only after a character of `mixTagsAllowedAfter`', async ({ mount, page }) => {
    const t = await mount('<textarea></textarea>', mix)

    await t.caret('end')
    await page.keyboard.type('a@')
    expect(await t.events('dropdown:show')).toEqual([])

    await page.keyboard.type(' @')
    await expect(t.suggestions).toHaveCount(3)
})

test.describe('the initial value', () => {
    test('#292 tags given as values and as JSON objects become tags in their order, and no "change" fires', async ({ mount }) => {
        const t = await mount('<textarea>Hi [[kenny]] and [[{"value":"Frank White","id":1}]] end</textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: [{ value: 'Frank White', id: 1 }] }))

        await t.expectTags('kenny', 'Frank White')
        await expect(t.input).toHaveText('Hi kenny and Frank White end')
        expect(await t.run(tagify => tagify.value[1].id)).toBe(1)
        await expect(t.tag('Frank White')).toHaveAttribute('id', '1')
        await expect(t.original).toHaveValue('Hi [[{"value":"kenny"}]] and [[{"value":"Frank White","id":1}]] end')
        await expect(t.scope).toHaveClass(new RegExp(sel.mixMode.slice(1)))
        expect(await t.changes()).toEqual([])
    })

    test('#237 a tag with a space in its value is one tag, after its text', async ({ mount }) => {
        const t = await mount('<textarea>This is [[My label]]</textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, enforceWhitelist: true, whitelist: ['My label'] }))

        await t.expectTags('My label')
        expect(await t.run(tagify => {
            const before = tagify.getTagElms()[0].previousSibling

            return before.nodeType == Node.TEXT_NODE && before.data
        })).toBe('This is ')
        await expect(t.original).toHaveValue(containing('This is [[{"value":"My label"}]]'))
    })

    test('#378 a tag with an id and a prefix loads without an error and keeps its data', async ({ mount }) => {
        const t = await mount('<textarea>[[{"id":717,"value":"Test","prefix":"@"}]]</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/ }))

        await t.expectTags('Test')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ id: 717, value: 'Test', prefix: '@' }])
        await expect(t.original).toHaveValue(containing('[[{"id":717,"value":"Test","prefix":"@"}]]'))
    })

    test('#385 text without tags stays as it is', async ({ mount }) => {
        const t = await mount('<textarea>1+2</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.expectTags()
        expect(await t.run(tagify => tagify.DOM.input.textContent)).toBe('1+2')
        await expect(t.original).toHaveValue(fieldValue('1+2'))
    })

    test('#392 tags on two lines keep the line break', async ({ mount }) => {
        const t = await mount('<textarea>[[a]] one\n[[b]] two</textarea>', el => new Tagify(el, { mode: 'mix', whitelist: ['a', 'b'] }))

        await t.expectTags('a', 'b')
        await expect(t.original).toHaveValue(fieldValue('[[{"value":"a"}]] one\n[[{"value":"b"}]] two'))
    })

    test('#896 repeated tags on three lines stay, and text typed at the end lands there', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] one\n[[a]] two\n[[b]] three</textarea>', el => new Tagify(el, { mode: 'mix', duplicates: true, whitelist: ['a', 'b'] }))

        await t.expectTags('a', 'a', 'b')

        await t.caret('end')
        await page.keyboard.type('x')

        await t.expectTags('a', 'a', 'b')
        await expect(t.original).toHaveValue(fieldValue('[[{"value":"a"}]] one\n\u200B[[{"value":"a"}]] two\n\u200B[[{"value":"b"}]] threex', { zws: true }))
    })

    test('#621 with `mixTagsInterpolator` "{{ }}", values in it become tags, numbers too', async ({ mount }) => {
        const t = await mount('<textarea>issue {{101}} and {{test}}</textarea>', el => new Tagify(el, {
            mode: 'mix', pattern: /{{/, mixTagsInterpolator: ['{{', '}}'], enforceWhitelist: true, duplicates: true, whitelist: ['test', '101'],
        }))

        await t.expectTags('101', 'test')
        await expect(t.original).toHaveValue(containing('{{{"value":"101"}}}'))
        await expect(t.original).toHaveValue(containing('{{{"value":"test"}}}'))
    })

    test('#707 #279 with `mixTagsInterpolator` "{{ }}", the field is written with it', async ({ mount }) => {
        const t = await mount('<textarea>Hi {{homer}} there</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, mixTagsInterpolator: ['{{', '}}'], whitelist: ['homer'] }))

        await t.expectTags('homer')
        expect(await t.run(tagify => {
            const tag = tagify.getTagElms()[0]

            return [tag.previousSibling.data, tag.nextSibling.data]
        })).toEqual(['Hi ', ' there'])
        expect(await t.run(tagify => tagify.settings.mixTagsInterpolator)).toEqual(['{{', '}}'])
        await expect(t.original).toHaveValue(fieldValue('Hi {{{"value":"homer"}}} there'))
        await expect(t.original).not.toHaveValue(containing('[['))
    })

    // the child nodes of the input, as text: the data of a text node, `<tag:value>` for a tag, `<BR>` for a line break
    const childNodes = t => t.run(tagify => [...tagify.DOM.input.childNodes].map(node => {
        const { tag, tagText } = tagify.settings.classNames

        if (node.nodeType == Node.TEXT_NODE) return node.data

        return node.matches('.' + tag) ? `<tag:${node.querySelector('.' + tagText).textContent}>` : `<${node.nodeName}>`
    }))

    test('#1137 the space after a tag at the start is kept as a text node', async ({ mount }) => {
        const t = await mount('<textarea>[[{"value":"a"}]] </textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.expectTags('a')
        expect(await childNodes(t)).toEqual(['​', '<tag:a>', ' ', '<BR>'])
        await expect(t.original).toHaveValue(containing('[[{"value":"a"}]]'))
    })

    test('#982 the spaces at both ends of the text are kept', async ({ mount }) => {
        const t = await mount('<textarea> hello [[a]] world </textarea>', el => new Tagify(el, { mode: 'mix', trim: false }))

        await t.expectTags('a')
        expect(await t.run(tagify => {
            const tag = tagify.getTagElms()[0]

            return [tag.previousSibling.data, tag.nextSibling.data]
        })).toEqual([' hello ', ' world '])
        await expect(t.original).toHaveValue(' hello [[{"value":"a"}]] world ')
    })

    test('#1231 two adjacent tags have a U+200B before each, so the caret can go between them', async ({ mount }) => {
        const t = await mount('<textarea>[[{"value":"a"}]][[{"value":"b"}]]</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.expectTags('a', 'b')
        expect(await childNodes(t)).toEqual(['​', '<tag:a>', '​', '<tag:b>', '<BR>'])
        await expect(t.original).toHaveValue(containing('[[{"value":"a"}]]'))
        await expect(t.original).toHaveValue(containing('[[{"value":"b"}]]'))
    })

    test('`originalInputValueFormat` gets each tag and writes what it returns', async ({ mount }) => {
        const t = await mount('<textarea>[[a]] text</textarea>', el => new Tagify(el, { mode: 'mix', originalInputValueFormat: tag => tag.value }))

        await t.expectTags('a')
        await expect(t.original).toHaveValue(fieldValue('[[a]] text'))
    })
})

test.describe('methods', () => {
    test('loadOriginalValues() replaces the content, and fires no "change"', async ({ mount }) => {
        const t = await mount('<textarea>old [[x]] text</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.run(tagify => { tagify.loadOriginalValues('[[a]] and [[b]]') })

        await t.expectTags('a', 'b')
        await expect(t.input).toHaveText(/^​?a and b$/)
        await expect(t.original).toHaveValue(fieldValue('[[{"value":"a"}]] and [[{"value":"b"}]]'))
        expect(await t.changes()).toEqual([])
    })

    // each row: what the array holds, the array, and the data of the tags it becomes
    const arrays = [
        ['strings, one of them already in the field and one not in the whitelist,', ['a', '', null, 'y, z[0]'], [{ value: 'a', id: 1 }, { value: 'y, z[0]' }]],
        ['objects, one of them with the value of a whitelist item,', [{ value: 0, area: [[0, 0]] }, { value: 'c' }], [{ value: 0, area: [[0, 0]] }, { value: 'c' }]],
        ['nothing', [], []],
    ]

    for (const [what, array, tags] of arrays)
        test(`#1817 loadOriginalValues() with an array of ${what} replaces the content with its tags, and fires no "change"`, async ({ mount }) => {
            const t = await mount('<textarea>old [[a]] text</textarea>', el => new Tagify(el, { mode: 'mix', delimiters: ',', whitelist: [{ value: 'a', id: 1 }, { value: 0, id: 2 }] }))

            await t.run((tagify, array) => { tagify.loadOriginalValues(array) }, array)

            await expect(t.tags).toHaveText(tags.map(tag => String(tag.value)))
            await expect(t.original).toHaveValue(tags.map(tag => `[[${JSON.stringify(tag)}]]`).join(''))
            expect(await t.changes()).toEqual([])
        })

    test('parseMixTags() and getMixedTagsAsString() are inverse', async ({ mount }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix' }))
        const s = 'one [[{"value":"a"}]] two [[{"value":"b"}]] three]] four'

        expect(await t.run((tagify, s) => { tagify.parseMixTags(s); return tagify.getMixedTagsAsString() }, s)).toBe(s)

        await t.expectTags('a', 'b')
        await expect(t.original).toHaveValue(fieldValue(s))
    })

    // each row: the textarea, the settings, how many times parseMixTags() is called, the text it gets, and the tags and
    // the text of the input afterwards
    const reparsed = [
        ['a textarea that holds other tags', 'old [[x]] text', {}, 1, 'new [[{"value":"a"}]] text', ['a'], 'new a text'],
        ['an empty textarea, twice', '', {}, 2, '[[{"value":"a"}]] and [[{"value":"b"}]]', ['a', 'b'], 'a and b'],
        ['a textarea that holds the same text, with `duplicates: true`', '[[a]] and [[b]]', { duplicates: true }, 1, '[[{"value":"a"}]] and [[{"value":"b"}]]', ['a', 'b'], 'a and b'],
        ['a textarea, with values that differ only in case and `dropdown.caseSensitive`,', '', { dropdown: { caseSensitive: true } }, 1, '[[{"value":"a"}]] and [[{"value":"A"}]]', ['a', 'A'], 'a and A'],
        ['a textarea, with the text "null",', 'old', {}, 1, 'null', [], 'null'],
    ]

    for (const [textarea, html, settings, times, s, tags, text] of reparsed)
        test(`parseMixTags() on ${textarea} replaces the content, and fires no "add", "remove" or "change"`, async ({ mount }) => {
            const t = await mount(`<textarea>${html}</textarea>`, (el, settings) => new Tagify(el, { mode: 'mix', ...settings }), settings)

            await t.run((tagify, [s, times]) => { for (let i = 0; i < times; i++) tagify.parseMixTags(s) }, [s, times])

            await t.expectTags(...tags)
            await expect(t.input).toHaveText(new RegExp(`^\u200b?${text}$`))
            await expect(t.original).toHaveValue(fieldValue(s, { zws: true }))
            expect(await t.events('add', 'remove')).toEqual([])
            expect(await t.changes()).toEqual([])
        })

    // each row: what the saved text holds, the interpolators, the text, and the values of its tags
    const saved = [
        ['nested arrays in the data of a tag', ['[[', ']]'], 'x [[{"value":"bb","area":[[0,0],[5,5]]}]] y', ['bb']],
        ['the interpolators, quotes and braces in a value', ['[[', ']]'], '[[{"value":"a]] \\"}[[b\\\\"}]] y', ['a]] "}[[b\\']],
        ['a tag between brackets', ['[[', ']]'], 'x [[[{"value":"aa"}]]] y', ['aa']],
        ['tags between "{{" and "}}", one of them between braces,', ['{{', '}}'], '{{{"value":"aa"}}} x {{{{"value":"bb","o":{"p":{}}}}}} y', ['aa', 'bb']],
        ['a tag inside the broken data of another', ['[[', ']]'], '[[{"value":"aa", [[{"value":"bb"}]] , more}]] y', ['bb']],
        ['a tag after an unfinished one', ['[[', ']]'], '[[{"value":"aa"} x [[{"value":"bb"}]] y', ['bb']],
    ]

    for (const [what, mixTagsInterpolator, s, tags] of saved)
        test(`#1646 a saved text with ${what} is loaded as it was`, async ({ mount }) => {
            const t = await mount(`<textarea>${s}</textarea>`, (el, mixTagsInterpolator) => new Tagify(el, { mode: 'mix', mixTagsInterpolator }), mixTagsInterpolator)

            await t.expectTags(...tags)
            await expect(t.original).toHaveValue(fieldValue(s, { zws: true }))
        })

    // each row: what is text, and the saved text, whose only tag is "aa"
    const textAround = [
        ['#1654 a `]]` before the first tag', 'see array[0]] here [[{"value":"aa"}]] y'],
        ['#1647 a `[[` right before a tag, and at the end,', 'x [[[[{"value":"aa"}]] array[['],
        ['an empty `[[]]`, also with a space in it,', 'array[[]] [[{"value":"aa"}]] [[ ]] y'],
    ]

    for (const [what, s] of textAround)
        test(`${what} stays text when the value is loaded`, async ({ mount }) => {
            const t = await mount(`<textarea>${s}</textarea>`, el => new Tagify(el, { mode: 'mix' }))

            await t.expectTags('aa')
            await expect(t.original).toHaveValue(fieldValue(s, { zws: true }))
        })

    // each row: the interpolators, the text, the values of its tags, and the field afterwards. The delimiter "," does not cut a tag
    const noTagData = [
        [['[[', ']]'], 'a [[null]] [[true]] [["homer"]] [[1]] b', ['null', 'true', '"homer"', '1'],
            'a [[{"value":"null","id":7}]] [[{"value":"true"}]] [[{"value":"\\"homer\\""}]] [[{"value":"1"}]] b'],
        [['{{', '}}'], '{{[1,2]}} {{a, b}} c', ['[1,2]', 'a, b'], '{{{"value":"[1,2]"}}} {{{"value":"a, b"}}} c'],
    ]

    for (const [mixTagsInterpolator, s, tags, field] of noTagData)
        test(`#1657 the text "${s}" is loaded with tags of the same text`, async ({ mount }) => {
            const t = await mount(`<textarea>${s}</textarea>`,
                (el, mixTagsInterpolator) => new Tagify(el, { mode: 'mix', mixTagsInterpolator, delimiters: ',', whitelist: [{ value: 'null', id: 7 }] }), mixTagsInterpolator)

            await t.expectTags(...tags)
            await expect(t.original).toHaveValue(fieldValue(field, { zws: true }))
        })

    test('removeAllTags() clears the text too, and fires one "change"', async ({ mount }) => {
        const t = await mount('<textarea>hello [[a]] and [[b]] end</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.run(tagify => { tagify.removeAllTags() })

        await t.expectTags()
        await expect(t.input).toHaveText('')
        await expect(t.original).toHaveValue('')
        expect(await t.changes()).toEqual([''])
    })

    // each row: what the app calls right after the key, what the field then holds, and the events
    const afterKey = [
        ['removeAllTags()', tagify => { tagify.removeAllTags() }, /^$/, ['change', 'remove']],
        ['addTags()', tagify => { tagify.addTags(['b']) }, /"a".* wX.*"b"/, ['add', 'change']],
        ['loadOriginalValues()', tagify => { tagify.loadOriginalValues('[[q]] z') }, /^\[\[\{"value":"q"\}\]\] z$/, []],
    ]

    for (const [title, call, field, events] of afterKey)
        test(`#1644 ${title} right after a key press saves the field and fires its events as at any other time`, async ({ mount, page }) => {
            const t = await mount('<textarea>[[a]] w</textarea>', el => new Tagify(el, { mode: 'mix' }))

            await t.caret('end')
            await t.run((tagify, call) => {
                // Tagify's own listener of this event came first, and has set the timer that saves the key
                tagify.DOM.input.addEventListener('input', () => new Function(`return (${call})`)()(tagify), { once: true })
            }, call.toString())
            await page.keyboard.type('X')

            await expect.poll(async () => (await t.events('input')).length).toBe(1) // fires from that timer
            await expect(t.original).toHaveValue(field)
            expect((await t.events('add', 'change', 'remove')).map(event => event.type)).toEqual(events)
        })

    // each row: what the app calls right before the key, the field after both, and the events before the blur
    const beforeKey = [
        ['removeAllTags() right before a key press fires "change" and "remove"', tagify => { tagify.removeAllTags() }, ['change', 'remove']],
        ['loadOriginalValues("") right before a key press stays silent', tagify => { tagify.loadOriginalValues('') }, []],
    ]

    for (const [title, call, events] of beforeKey)
        test(`#1665 ${title}, and the key is saved`, async ({ mount, page }) => {
            const t = await mount('<textarea>[[a]] w</textarea>', el => new Tagify(el, { mode: 'mix' }))

            await t.caret('end')
            await t.run(call)
            await t.caret('end') // WebKit would type after the <br> of the emptied input
            await page.keyboard.type('X') // well within the 100 ms; on a slower machine the test passes without proving it

            await expect(t.original).toHaveValue(fieldValue('X'))
            expect((await t.events('change', 'remove')).map(event => event.type)).toEqual(events)

            // the next key has no call to report
            await page.keyboard.type('Y')
            await expect(t.original).toHaveValue(fieldValue('XY'))
            expect(await t.events('change', 'remove')).toHaveLength(events.length)
        })

    test('pasted text fires "change" on the blur, as typed text does', async ({ mount }) => {
        const t = await mount('<textarea>[[a]] w</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('end')
        await t.paste('zz')

        await expect(t.original).toHaveValue(/ wzz\n?$/)
        expect(await t.changes()).toEqual([])

        await t.input.blur()
        expect(await t.changes()).toEqual([expect.stringMatching(/ wzz\n?$/)])
    })

    test('#1411 loadOriginalValues() keeps angle brackets in the text as text', async ({ mount }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: /\$/ }))

        await t.run(tagify => { tagify.loadOriginalValues('here <not-here> also here') })

        expect(await t.run(tagify => ({ text: tagify.DOM.input.textContent, elements: tagify.DOM.input.querySelectorAll('not-here').length })))
            .toEqual({ text: expect.stringMatching(/^here <not-here> also here\n?$/), elements: 0 })
        await expect(t.original).toHaveValue(fieldValue('here <not-here> also here'))
    })

    // each row: where the value comes from
    const sources = [
        ['the field', '<textarea>hi &lt;img src=x onerror="window.__xss=1"&gt; [[a]] &lt;b&gt;bold&lt;/b&gt;</textarea>', null],
        ['loadOriginalValues()', '<textarea></textarea>', 'hi <img src=x onerror="window.__xss=1"> [[a]] <b>bold</b>'],
    ]

    for (const [source, html, value] of sources)
        test(`#1411 markup in the value given by ${source} stays text and does not run`, async ({ mount, page }) => {
            const t = await mount(html, el => new Tagify(el, { mode: 'mix', pattern: /@/ }))

            if (value) await t.run((tagify, value) => { tagify.loadOriginalValues(value) }, value)

            await t.expectTags('a')
            await expect(t.input).toContainText('hi <img src=x onerror="window.__xss=1">')
            await expect(t.input).toContainText('<b>bold</b>')
            await expect(t.input.locator('img, b')).toHaveCount(0)
            // an image that fails to load reports it from a task: by the time the field was written back, it has
            expect(await t.settled(() => window.__xss)).toBeUndefined()
            await expect(t.original).toHaveValue(containing('hi <img src=x onerror="window.__xss=1"> [[{"value":"a"}]] <b>bold</b>'))
        })

    test('insertAfterTag() puts a text node right after the tag', async ({ mount }) => {
        const t = await mount('<textarea>[[a]]</textarea>', el => new Tagify(el, { mode: 'mix' }))

        const result = await t.run(tagify => {
            const tag = tagify.getTagElms()[0]
            const n1 = tagify.insertAfterTag(tag, 'zz')
            const first = { text: n1.nodeType == Node.TEXT_NODE, data: n1.data, next: tag.nextSibling == n1 }
            const n2 = tagify.insertAfterTag(tag)

            return [first, { text: n2.nodeType == Node.TEXT_NODE, data: n2.data, next: tag.nextSibling == n2, setting: tagify.settings.mixMode.insertAfterTag }]
        })

        expect(result).toEqual([
            { text: true, data: 'zz', next: true },
            // the default `mixMode.insertAfterTag` is a no-break space
            { text: true, data: ' ', next: true, setting: ' ' },
        ])
        await t.expectTags('a')
        await expect(t.original).toHaveValue(containing('[[{"value":"a"}]]'))
    })
})

test.describe('settings', () => {
    test('without `pattern`, "@" opens the suggestions', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', whitelist: ['a', 'b'], dropdown: { enabled: 0 } }))

        await t.caret('end')
        await page.keyboard.type('@')
        await listShown(t)

        await expect(t.suggestions).toHaveText(['a', 'b'])
        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('@'))
    })

    test('a `pattern` given as a string works like the regular expression', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: '@', whitelist: ['abc', 'b'], dropdown: { enabled: 1 } }))

        await t.caret('end')
        await page.keyboard.type('@a')
        await listShown(t)
        await t.suggestion('abc').click()

        await t.expectTags('abc')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'abc', prefix: '@' }])
        await expect(t.original).toHaveValue(containing('[[{"value":"abc","prefix":"@"}]]'))
    })

    // each case: `mixMode.insertAfterTag`, the text before, how the caret gets to the end, and the field afterwards
    const inserted = [
        [' -- ', 'go ', 'go [[{"value":"abc","prefix":"@"}]] -- x', async t => { await t.input.click(); await t.page.keyboard.press('Control+End') }],
        ['', '', '[[{"value":"abc","prefix":"@"}]]x', t => t.caret('end')],
    ]

    for (const [insertAfterTag, text, field, putCaret] of inserted)
        test(`\`mixMode.insertAfterTag: '${insertAfterTag}'\` is what follows a tag made of a suggestion`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${text}</textarea>`,
                (el, insertAfterTag) => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['abc'], dropdown: { enabled: 1 }, mixMode: { insertAfterTag } }), insertAfterTag)

            await putCaret(t)
            await page.keyboard.type('@a')
            await listShown(t)
            await t.suggestion('abc').click()
            await caretAfterTag(t, 'abc')
            await page.keyboard.type('x')

            await t.expectTags('abc')
            await expect(t.original).toHaveValue(fieldValue(field, { zws: !text }))
        })

    test('`mixMode.insertAfterTag` given as a Node is what follows a tag made of a suggestion', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['abc'], dropdown: { enabled: 1 }, mixMode: { insertAfterTag: document.createTextNode('--') } }))

        await t.caret('end')
        await page.keyboard.type('@a')
        await listShown(t)
        await t.suggestion('abc').click()

        await expect.poll(() => t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['abc'])
        expect(await t.events('add')).toHaveLength(1)

        await caretAfterTag(t, 'abc')
        await page.keyboard.type('x')

        await t.expectTags('abc')
        await expect(t.original).toHaveValue(fieldValue('[[{"value":"abc","prefix":"@"}]]--x', { zws: true }))
    })

    // each row: the tags given to addTags(), and the field afterwards
    const followedByNode = [
        ['each of two tags', ['x', 'y'], 'hello[[{"value":"x"}]]--[[{"value":"y"}]]--'],
        ['a tag given with a `prefix`', [{ value: 'x', prefix: '@' }], 'hello[[{"value":"x","prefix":"@"}]]--'],
    ]

    for (const [given, tags, field] of followedByNode)
        test(`\`mixMode.insertAfterTag\` given as a Node follows ${given} added with addTags()`, async ({ mount }) => {
            const t = await mount('<textarea>hello</textarea>',
                el => new Tagify(el, { mode: 'mix', pattern: /@/, mixMode: { insertAfterTag: document.createTextNode('--') } }))

            await t.run((tagify, tags) => { tagify.addTags(tags) }, tags)

            await t.expectTags(...tags.map(tag => tag.value ?? tag))
            await expect(t.original).toHaveValue(fieldValue(field))
        })

    test('insertAfterTag() inserts the very node it is given after the tag, not a copy, and returns it', async ({ mount }) => {
        const t = await mount('<textarea>hello [[a]]</textarea>',
            el => new Tagify(el, { mode: 'mix', mixMode: { insertAfterTag: document.createTextNode('--') } }))

        expect(await t.run(tagify => {
            const given = document.createTextNode('!')
            const tag = tagify.getTagElms()[0]

            return tagify.insertAfterTag(tag, given) === given && tag.nextSibling === given
        })).toBe(true)
    })
})

test.describe('choosing a suggestion', () => {
    test('#114 #170 #728 #588 #453 #328 Enter replaces the typed pattern by the tag, and the text typed next lands after it', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['Homer'], enforceWhitelist: true }))

        await t.caret('end')
        await page.keyboard.type('Hello world @Ho')
        await listShown(t)
        await expect(t.suggestion('Homer')).toHaveClass(active)
        await page.keyboard.press('Enter')
        await caretAfterTag(t, 'Homer')
        await page.keyboard.type('how are you')

        await t.expectTags('Homer')
        await expect(t.original).toHaveValue(fieldValue('Hello world [[{"value":"Homer","prefix":"@"}]] how are you'))
        expect(await t.events('add')).toHaveLength(1)
    })

    // each row: how the item is chosen, `enforceWhitelist`
    for (const [how, enforceWhitelist] of [['click', false], ['Enter', false], ['click', true], ['Enter', true]])
        test(`#1741 the item of \`dropdownItemNoMatch\` chosen with ${how} makes a tag of the typed mention alone, ${enforceWhitelist ? 'a refused one ' : ''}with \`enforceWhitelist: ${enforceWhitelist}\``, async ({ mount, page }) => {
            const t = await mount('<textarea>Hello dear  bye</textarea>', (el, enforceWhitelist) => new Tagify(el, {
                mode: 'mix', whitelist: ['banana'], enforceWhitelist, keepInvalidTags: true, dropdown: { enabled: 1 },
                templates: { dropdownItemNoMatch: () => '<div class="tagify__dropdown__item" value="noMatch">No match</div>' },
            }), enforceWhitelist)

            await t.caret('end')
            for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft')
            await page.keyboard.type('@zzz')
            await listShown(t)
            await expect(t.suggestion('No match')).toHaveClass(active)
            await (how == 'click' ? t.suggestion('No match').click() : page.keyboard.press('Enter'))

            await expect(t.tags).toHaveText(['zzz'])
            await expect(t.invalidTags).toHaveCount(enforceWhitelist ? 1 : 0)
            await expect.poll(() => t.run(tagify => tagify.DOM.input.textContent.replace(/[\s\u200B]+/g, ' ').trim())).toBe('Hello dear zzz bye')
            if (!enforceWhitelist) await expect(t.original).toHaveValue(/^Hello dear \[\[\{"value":"zzz","prefix":"@"\}\]\]\s+bye\s*$/)
        })

    test('#1741 the item of `dropdownItemNoMatch` leaves the text as it is when no mention is typed', async ({ mount }) => {
        const t = await mount('<textarea>Hello dear</textarea>', el => new Tagify(el, {
            mode: 'mix', whitelist: ['banana'], dropdown: { enabled: 1 },
            templates: { dropdownItemNoMatch: () => '<div class="tagify__dropdown__item" value="noMatch">No match</div>' },
        }))

        await t.caret('end')
        await t.run(tagify => { tagify.dropdown.show('zzz') })
        await t.listReady()
        await t.suggestion('No match').click()

        await listClosed(t)
        await expect(t.tags).toHaveCount(0)
        await expect(t.original).toHaveValue(/^Hello dear\s*$/)
    })

    test('#812 #332 a click on a suggestion closes the list and keeps the focus in the input', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['alice', 'bob'], enforceWhitelist: true, dropdown: { enabled: 1, closeOnSelect: true } }))

        await t.caret('end')
        await page.keyboard.type('hello @al')
        await listShown(t)
        await t.suggestion('alice').click()

        await expect(t.dropdown).toBeHidden()
        await expect(t.input).toBeFocused()
        await caretAfterTag(t, 'alice')
        await page.keyboard.type('x')

        await t.expectTags('alice')
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"alice","prefix":"@"}]] x'))
    })

    // each way to choose the highlighted suggestion
    const choices = [
        ['Enter', t => t.page.keyboard.press('Enter')],
        ['a click', t => t.suggestion('kenny').first().click()],
    ]

    for (const [how, choose] of choices)
        test(`#1169 #1109 a suggestion chosen in the middle of the text with ${how} leaves the caret after the new tag`, async ({ mount, page }) => {
            const t = await mount('<textarea>aaa bbb</textarea>',
                el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['kenny'], dropdown: { enabled: 1, position: 'text', highlightFirst: true } }))

            await t.caret({ text: 'aaa ' })
            await page.keyboard.type('@kenny')
            await listShown(t)
            await expect(t.suggestions.first()).toHaveClass(active)
            await choose(t)
            await caretAfterTag(t, 'kenny')
            await page.keyboard.type('X')

            await t.expectTags('kenny')
            await expect(t.original).toHaveValue(fieldValue('aaa [[{"value":"kenny","prefix":"@"}]] Xbbb'))
        })
})

test.describe('line breaks', () => {
    test('#317 Enter makes one line break, and the input grows', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('end')
        await page.keyboard.type('a')
        await expect(t.input).toHaveText('a')

        const oneLine = (await t.input.boundingBox()).height

        await page.keyboard.press('Enter')
        await page.keyboard.type('b')

        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('a\nb'))
        await expect.poll(async () => (await t.input.boundingBox()).height).toBeGreaterThan(oneLine)
    })

    test('Enter in the text between two tags makes one line break there', async ({ mount, page }) => {
        const t = await mount('<textarea>hello [[kenny]] big world [[stan]] end</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'big ' })
        await page.keyboard.press('Enter')
        await page.keyboard.type('X')

        await t.expectTags('kenny', 'stan')
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"kenny"}]] big \nXworld [[{"value":"stan"}]] end'))
    })

    // each row: what is typed, the settings, and the text after the tag, with the caret before its `w`
    for (const [what, key, settings, text] of [['text typed once `maxTags` is reached', 'Y', { maxTags: 1 }, ' Yw'], ['the line break of Enter', 'Enter', {}, ' \nw']])
        test(`#1664 ${what} is saved, and "change" fires on the blur`, async ({ mount, page }) => {
            const t = await mount('<textarea>[[a]] w</textarea>', (el, settings) => new Tagify(el, { mode: 'mix', ...settings }), settings)
            const field = fieldValue('[[{"value":"a"}]]' + text, { zws: true })

            await t.caret({ text: 'w', offset: 0 })
            await page.keyboard.press(key)

            await expect(t.original).toHaveValue(field)
            expect(await t.changes()).toEqual([])

            await t.input.blur()
            expect(await t.changes()).toEqual([expect.stringMatching(field)])
        })

    test('what an `input` listener of the program makes of the typed text is saved', async ({ mount, page }) => {
        const t = await mount('<textarea>hi </textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('end')
        await t.run(({ DOM }) => { DOM.input.addEventListener('input', () => { DOM.input.firstChild.data = 'hi smile' }) })
        await page.keyboard.type(':')

        await expect(t.input).toHaveText('hi smile')
        await t.settled(() => {})
        await expect(t.original).toHaveValue(fieldValue('hi smile'))
    })

    test('text typed in a tag is not saved when Escape ends the edit, also with a custom `contenteditable` element before the text', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] w</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.run(tagify => { tagify.getTagElms()[0].insertAdjacentHTML('afterbegin', '<i contenteditable="false">*</i>') })

        await t.tag('a').locator(sel.tagText).dblclick()
        await page.keyboard.type('Q')
        await expect(t.tags).toHaveText(/Q/)
        await t.settled(() => {})
        await page.keyboard.press('Escape')

        await t.expectTags('a')
        await t.settled(() => {})
        await expect(t.original).toHaveValue(/^.?\[\[\{"value":"a"\}\]\] w\n?$/)
        await t.input.blur()
        expect((await t.changes()).join()).not.toContain('Q')
    })

    // each row: the data of the tag, its text, the property that holds it, and the issue
    for (const [data, text, tagTextProp, issue] of [
        ['{"value":0}', '0', 'value', '#1708'],
        ['{"name":"Ann"}', 'Ann', 'name', '#1708'],
        ['{"value":"","name":"Ann"}', 'Ann', 'name', '#1745'],
    ])
        test(`${issue} Escape during the edit of the tag ${data} keeps the tag`, async ({ mount, page }) => {
            const t = await mount(`<textarea>[[${data}]] w</textarea>`, (el, tagTextProp) => new Tagify(el, { mode: 'mix', tagTextProp }), tagTextProp)

            await t.tag(text).dblclick()
            await page.keyboard.type('Q')
            await expect(t.tags).toHaveText(/Q/)
            await page.keyboard.press('Escape')

            await expect(t.tag(text)).toHaveCount(1)
            await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)

            // the next key saves the field again, from the tags it shows
            await t.caret('end')
            await page.keyboard.type('x')
            await expect(t.original).toHaveValue(fieldValue(`[[${data}]] wx`, { zws: true }))
        })

    // each row: the key or the click that chooses
    for (const choice of ['Enter', 'click']) {
        test(`#1670 a suggestion chosen with ${choice} for typed text makes a tag of it, and leaves a tag whose refused edit is still open`, async ({ mount, page }) => {
            const t = await mount('<textarea>[[a]] w</textarea>', (el) => new Tagify(el, {
                mode: 'mix', pattern: /@/, whitelist: ['kenny'], dropdown: { enabled: 0 }, validate: data => data.value != 'a!',
            }))

            await t.tag('a').dblclick()
            await page.keyboard.type('!')
            await page.keyboard.press('Enter')
            await expect.poll(() => t.run(tagify => tagify.testEvents.filter(event => event.type == 'invalid').length)).toBe(1)

            await t.caret('end')
            await t.forgetEvents()
            await page.keyboard.type(' @ke')
            await expect.poll(() => activeSuggestion(t)).toBe('ke')
            await listShown(t)
            choice == 'click' ? await t.suggestion('kenny').click() : await page.keyboard.press('Enter')

            await expect(t.tags).toHaveText(['a!', choice == 'click' ? 'kenny' : 'ke'])
            await expect(t.original).toHaveValue(containing(choice == 'click' ? '"value":"kenny"' : '"value":"ke"'))
            await expect(t.original).toHaveValue(containing('"value":"a"'))
            expect(await t.events('edit:updated')).toEqual([])
        })
    }

    // Firefox leaves the caret in the tag when the input gets the focus without a click
    test('#1670 text typed after the input took the focus from a refused edit goes beside the tag, and a suggestion makes a tag of it', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]]</textarea>', (el) => new Tagify(el, {
            mode: 'mix', pattern: /@/, whitelist: ['kenny'], dropdown: { enabled: 0 }, validate: data => data.value != 'a!',
        }))

        await t.tag('a').dblclick()
        await page.keyboard.type('!')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await t.input.focus()
        await t.forgetEvents()
        await page.keyboard.type(' @kenny')
        // the list of the whole word, not that of the "@", which also starts with "kenny"
        await expect.poll(() => t.run(tagify => tagify.state.dropdown.query)).toBe('kenny')
        await listShown(t)
        await page.keyboard.press('Enter')

        await expect(t.tag('kenny')).toHaveCount(1)
        await expect(t.tag('a!')).toHaveCount(1)
        await expect(t.original).toHaveValue(containing('"value":"kenny"'))
        await expect(t.original).toHaveValue(containing('"value":"a"'))
    })

    test('#1670 a caret placed in the text before the input takes the focus from a refused edit stays there', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] word</textarea>', el => new Tagify(el, { mode: 'mix', validate: data => data.value != 'a!' }))

        await t.tag('a').dblclick()
        await page.keyboard.type('!')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await t.run(tagify => {
            getSelection().collapse([...tagify.DOM.input.childNodes].find(node => node.data?.includes('word')), 3)
            tagify.DOM.input.focus()
        })
        await page.keyboard.type('X')

        await expect(t.original).toHaveValue(fieldValue('[[{"value":"a"}]] woXrd', { zws: true }))
    })

    test('#1670 a Backspace pressed in an edited tag edits no other tag when `beforeKeyDown` answers after the caret moved', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] w [[b]] z</textarea>', el => new Tagify(el, {
            mode: 'mix', backspace: 'edit', validate: data => data.value != 'a!',
            hooks: { beforeKeyDown: e => e.key == 'Backspace' ? new Promise(resolve => { window.answer = resolve }) : Promise.resolve() },
        }))

        await t.tag('a').dblclick()
        await page.keyboard.type('!!')
        await page.keyboard.press('Backspace')
        await t.caret({ after: 'b' })
        await t.forgetEvents()
        await page.evaluate(() => window.answer())

        expect(await t.events('edit:start')).toEqual([])
        await expect(t.input).toBeFocused()
    })

    test("#1687 with `backspace: 'edit'`, Backspace right after an edit edits that tag again, not the last one", async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] w [[b]] z</textarea>', el => new Tagify(el, { mode: 'mix', backspace: 'edit' }))

        await t.tag('a').dblclick()
        await page.keyboard.type('c')
        await page.keyboard.press('Enter')
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        await page.keyboard.press('Backspace')
        await expect(t.tag('ac').locator(sel.tagText)).toBeFocused()
        await page.keyboard.type('d')
        await page.keyboard.press('Enter')

        await t.expectTags('acd', 'b')
    })

    // each row: a key that has no tag to edit before the caret, the field, where the caret is, and the field after the key
    for (const { what, field = '[[a]] w [[b]] z', caret, keys, expected } of [
        { what: 'Delete right after a tag deletes the next character', caret: { after: 'a' }, keys: ['Delete'], expected: containing('[[{"value":"a"}]]w [[{"value":"b"}]] z') },
        { what: 'Backspace deletes the selected text after a tag', caret: { text: ' w', offset: 0 }, keys: ['Shift+ArrowRight', 'Shift+ArrowRight', 'Backspace'], expected: containing('[[{"value":"a"}]] [[{"value":"b"}]] z') },
        { what: 'Backspace deletes the last character of the text', caret: 'end', keys: ['Backspace'], expected: /\]\] \n?$/ },
        { what: 'Backspace keeps a readonly tag', field: '[[{"value":"a","readonly":true}]] w', caret: { after: 'a' }, keys: ['Backspace'], expected: containing('[[{"value":"a","readonly":true}]] w') },
    ])
        test(`#1687 with \`backspace: 'edit'\`, ${what} and edits no tag`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${field}</textarea>`, el => new Tagify(el, { mode: 'mix', backspace: 'edit' }))

            await t.caret(caret)
            for (const key of keys) await page.keyboard.press(key)

            expect(await t.events('keydown')).not.toEqual([])
            expect(await t.events('edit:start')).toEqual([])
            await expect(t.original).toHaveValue(expected)
        })

    // each row: how a program puts the caret at the end of the field, which holds a <br> after the last tag
    for (const [how, toEnd] of [
        ['setRangeAtStartEnd()', tagify => tagify.setRangeAtStartEnd(false, tagify.DOM.input)],
        ['a selection in the <br>', tagify => getSelection().collapse(tagify.DOM.input.lastChild, 0)],
        ['selectAllChildren() and collapseToEnd()', tagify => { getSelection().selectAllChildren(tagify.DOM.input); getSelection().collapseToEnd() }],
    ])
        test(`#1687 with \`backspace: 'edit'\`, Backspace edits the last tag when ${how} put the caret at the end`, async ({ mount, page }) => {
            const t = await mount('<textarea>[[a]] w [[b]]</textarea>', el => new Tagify(el, { mode: 'mix', backspace: 'edit' }))

            await t.input.focus()
            await t.run(toEnd)
            await page.keyboard.press('Backspace')

            await expect(t.tag('b').locator(sel.tagText)).toBeFocused()
            await t.expectTags('a', 'b')
        })

    test("#1687 with `backspace: 'edit'` and a `beforeKeyDown` hook that answers later, Backspace after the space that follows a tag edits no tag", async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] w</textarea>', el => new Tagify(el, {
            mode: 'mix', backspace: 'edit',
            hooks: { beforeKeyDown: () => new Promise(resolve => { window.answer = resolve }) },
        }))

        await t.caret({ text: ' w', offset: 1 })
        await page.keyboard.press('Backspace')
        await expect(t.input).toHaveText(/aw$/)
        await page.evaluate(() => window.answer())

        expect(await t.events('edit:start')).toEqual([])
    })

    test("#1687 with `backspace: 'edit'` in a shadow root, Backspace right after a tag edits it", async ({ mount, page }) => {
        const t = await mount('<p>x</p> <div id="host"></div><textarea>[[a]] w [[b]] z</textarea>', el => {
            const root = document.querySelector('#host').attachShadow({ mode: 'open' })

            root.append(el)
            return new Tagify(el, { mode: 'mix', backspace: 'edit' })
        })

        await t.tag('a').dblclick()
        await page.keyboard.type('c')
        await page.keyboard.press('Enter')
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        await page.keyboard.press('Backspace')

        await expect(t.tag('ac').locator(sel.tagText)).toBeFocused()
        await t.expectTags('ac', 'b')
    })

    test('#1641 a tag corrected after two refused edits holds the typed text, without spaces', async ({ mount, page }) => {
        const t = await mount('<textarea>[[Ann]] and</textarea>', el => new Tagify(el, { mode: 'mix', blacklist: ['Annz', 'Annzz'] }))

        await t.tag('Ann').dblclick()
        await page.keyboard.type('z')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)

        await t.tags.locator(sel.tagText).click()
        await page.keyboard.press('End')
        await page.keyboard.type('z')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(2)

        await t.tags.locator(sel.tagText).click()
        await page.keyboard.press('End')
        await page.keyboard.type('y')
        await page.keyboard.press('Enter')

        await expect(t.tags).toHaveText(['Annzzy'])
        await expect(t.original).toHaveValue(fieldValue('[[{"value":"Annzzy"}]] and', { zws: true }))
    })

    test('#1670 Backspace directly after a tag whose refused edit is still open removes that tag alone, and fires "remove"', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] w [[b]] z</textarea>', el => new Tagify(el, { mode: 'mix', validate: data => data.value != 'a!' }))

        await t.tag('a').dblclick()
        await page.keyboard.type('!')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await t.caret({ after: 'a!' })
        await page.keyboard.press('Backspace')

        await expect(t.tags).toHaveText(['b'])
        await expect(t.original).toHaveValue(fieldValue(' w [[{"value":"b"}]] z', { zws: true }))
        await expect.poll(async () => (await t.events('remove')).length).toBe(1)
    })

    test('text typed around a tag whose refused edit is still open is saved', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] w</textarea>', el => new Tagify(el, { mode: 'mix', validate: data => data.value != 'a!' }))

        await t.tag('a').dblclick()
        await page.keyboard.type('!')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await t.caret({ text: 'w', offset: 0 })
        await page.keyboard.type('Y')

        await expect(t.original).toHaveValue(fieldValue('[[{"value":"a"}]] Yw', { zws: true }))
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(1)
    })

    test('data that a program sets while the user types in a field of its own inside a tag is saved, also while a refused edit of the tag is open', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] w</textarea>', el => new Tagify(el, { mode: 'mix', validate: data => data.value != 'a!' }))

        await t.run(tagify => {
            const tag = tagify.getTagElms()[0], field = document.createElement('input')

            field.addEventListener('input', () => tagify.getSetTagData(tag, { qty: field.value }))
            tag.append(field)
        })
        await t.tags.locator('input').click()
        await page.keyboard.type('7')
        await expect(t.original).toHaveValue(/"qty":"7"/)

        await t.tag('a').locator(sel.tagText).dblclick()
        await page.keyboard.type('!')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await t.tags.locator('input').click()
        await page.keyboard.press('End')
        await page.keyboard.type('8')
        await expect(t.original).toHaveValue(/"qty":"78"/)
    })

    test('#906 #805 Enter twice makes two line breaks', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('end')
        await page.keyboard.type('test')
        await page.keyboard.press('Enter')
        await page.keyboard.press('Enter')
        await page.keyboard.type('test')

        await t.expectTags()
        await expect.poll(async () => (await t.original.inputValue()).trim()).toBe('test\n\ntest')
    })

    test('Enter after a pattern character that became no tag makes a line break', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['homer'], enforceWhitelist: true }))

        await t.input.click()
        await page.keyboard.type('mail a@b.com now')
        await page.keyboard.press('Enter')
        await page.keyboard.type('x')

        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('mail a@b.com now\nx'))
    })
})

test.describe('removing tags', () => {
    for (const key of ['Backspace', 'Delete'])
        test(`#1753 in a shadow root, ${key} on the whole field keeps its readonly tag`, async ({ mount, page }) => {
            const t = await mount(`<div id="host"></div><textarea>x [[a]] ${RO} z</textarea>`, mixInShadowRoot)

            await t.input.focus()
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.press(key)

            await expect(t.original).toHaveValue(fieldValue(RO, { zws: true }))
            await t.expectTags('ro')
            expect((await t.events('remove')).map(({ data }) => data.value)).toEqual(['a'])
        })

    test('#1753 in a shadow root, a readonly tag in deleted text stays between the texts around it, also after undo', async ({ mount, page }) => {
        const t = await mount(`<div id="host"></div><textarea>x ${RO} z</textarea>`, mixInShadowRoot)

        await t.input.focus()
        await t.run(({ DOM: { input } }) => { getSelection().setBaseAndExtent(input.childNodes[0], 1, input.childNodes[2], 1) })
        await page.keyboard.press('Backspace')
        await expect(t.original).toHaveValue(fieldValue(`x${RO}z`))

        await page.keyboard.type('|')
        await expect(t.original).toHaveValue(fieldValue(`x|${RO}z`))
        await page.keyboard.press(UNDO)
        await page.keyboard.press(UNDO)
        await t.expectTags('ro') // not twice
    })

    for (const key of ['Backspace', 'Delete'])
        test(`#1760 after ${key} on the whole field, which keeps its readonly tag, typing the pattern opens the list`, async ({ mount, page }) => {
            const t = await mount(`<textarea>x ${RO} z</textarea>`, el => new Tagify(el, { mode: 'mix', whitelist: ['kenny'], dropdown: { enabled: 0 } }))

            await t.input.focus()
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.press(key)
            await page.keyboard.type('@k')

            await listShown(t)
            await expect(t.original).toHaveValue(fieldValue(`@k${RO}`, { zws: true }))
            await t.expectTags('ro')
        })

    // each row: what is done with the selected text around the readonly tag, and the text before the tag after it
    for (const { what, keys, before } of [
        { what: 'was deleted', keys: ['Backspace'], before: 'xy' },
        { what: 'was typed over', keys: ['q'], before: 'xyq' },
    ])
        test(`#1760 when text around a readonly tag ${what}, Backspace deletes on before the tag`, async ({ mount, page }) => {
            const t = await mount(`<textarea>xy ${RO} z</textarea>`, el => new Tagify(el, { mode: 'mix' }))

            await t.input.focus()
            await t.run(({ DOM: { input } }) => { getSelection().setBaseAndExtent(input.childNodes[0], 2, input.childNodes[2], 1) })
            for (const key of keys) await page.keyboard.press(key)
            await expect(t.original).toHaveValue(fieldValue(`${before}${RO}z`))

            await page.keyboard.press('Backspace')
            await expect(t.original).toHaveValue(fieldValue(`${before.slice(0, -1)}${RO}z`))
        })

    test('#1760 typing after the deletion of a line that holds a readonly tag stays on that line', async ({ mount, page }) => {
        const t = await mount(`<textarea>ab ${RO} z</textarea>`, el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'a' })
        await page.keyboard.press('Enter')
        await page.keyboard.press('Shift+ControlOrMeta+End')
        await page.keyboard.press('Backspace')
        await page.keyboard.type('q')

        await expect(t.original).toHaveValue(new RegExp(`^a\\r?\\n\\u200b?q${escapeRegExp(RO)}\\n?$`))
    })

    // each row: keys after which the undo step of the browser holds the deletion of the readonly tag, and the engine that does so
    for (const { engine, keys } of [
        { engine: 'Firefox', keys: ['q', 'w', UNDO] },
        { engine: 'WebKit', keys: ['ControlOrMeta+x', UNDO, 'q', 'w', UNDO] },
    ])
        test(`#1760 undo of ${keys.join(' ')} on a selection with a readonly tag does not add the tag twice (${engine})`, async ({ mount, page }) => {
            const t = await mount(`<textarea>x ${RO} z</textarea>`, el => new Tagify(el, { mode: 'mix' }))

            await t.input.focus()
            await t.run(tagify => { tagify.readonlyTag = tagify.getTagElms()[0] })
            await page.keyboard.press('ControlOrMeta+a')
            for (const key of keys) await page.keyboard.press(key)

            await expect(t.input).not.toHaveText(/qw/) // the undo did something
            await t.expectTags('ro')
            expect(await t.run(tagify => tagify.readonlyTag.isConnected)).toBe(true)
        })

    // each row: how the field holds the two tags. In the second, both come from the same item of the whitelist
    for (const { what, tag } of [
        { what: 'saved with their data', tag: RO },
        { what: 'found in the whitelist', tag: '[[ro]]' },
    ])
        test(`#1779 Backspace on a selection with one of two equal readonly tags, ${what}, keeps both`, async ({ mount, page }) => {
            const t = await mount(`<textarea>x ${tag} y ${tag} z</textarea>`, el => new Tagify(el, { mode: 'mix', duplicates: true, whitelist: [{ value: 'ro', readonly: true }] }))

            await t.input.focus()
            await t.run(({ DOM: { input } }) => { getSelection().setBaseAndExtent(input.childNodes[2], 2, input.childNodes[4], 0) }) // " " and the second tag
            await page.keyboard.press('Backspace')

            await expect(t.original).toHaveValue(fieldValue(`x ${RO} y${RO} z`))
            await t.expectTags('ro', 'ro')
            expect(await t.events('remove')).toEqual([])
        })

    // where no caret is found in a shadow root, as in Safari before 17, the tag is lost
    test('#1753 in a shadow root, without `getComposedRanges()`, a deleted readonly tag does not land outside the field', async ({ mount, page }) => {
        await page.addInitScript(() => { delete Selection.prototype.getComposedRanges })
        const t = await mount(`<div id="host"></div><textarea>x ${RO} z</textarea>`, mixInShadowRoot)

        await t.input.focus()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('Backspace')
        await page.keyboard.type('y')

        await expect(t.original).toHaveValue(/y/) // the caret is still in the field
        await expect(page.locator('#host ~ tag, tag:has(~ #host)')).toHaveCount(0)
    })

    test('#1038 #851 #1055 the remove button updates the field at once, and fires "remove" and "change" once', async ({ mount }) => {
        const t = await mount('<textarea>ABC [[DEF]] end</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['DEF'] }))

        await t.tag('DEF').locator(sel.tagX).click()

        // right away, before the transition that hides the tag ends
        const rightAway = await t.run(tagify => ({ field: tagify.DOM.originalInput.value, value: tagify.value }))

        expect(rightAway.field).toMatch(fieldValue('ABC  end'))
        expect(rightAway.value).toEqual([])

        await expect(t.tag('DEF')).toHaveCount(0)
        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('ABC  end'))
        expect((await t.events('remove')).map(event => event.data)).toEqual([{ value: 'DEF' }])

        const field = await t.original.inputValue()

        expect((await t.events('change')).map(event => event.value)).toEqual([field])
        expect(await t.changes()).toEqual([field])
    })

    test('#266 #411 the remove button of the second of two tags with ids leaves the first and its text', async ({ mount }) => {
        const t = await mount('<textarea>[[{"id":101,"value":"cartman","prefix":"@"}]] and [[{"id":500,"value":"kyle","prefix":"@"}]]</textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/ }))

        await t.tag('kyle').locator(sel.tagX).click()

        await t.expectTags('cartman')
        await expect(t.original).toHaveValue(fieldValue('[[{"id":101,"value":"cartman","prefix":"@"}]] and ', { zws: true }))
        await expect(t.original).not.toHaveValue(/kyle|undefined/)
        expect(await t.events('remove')).toHaveLength(1)
    })

    test('Delete directly before a tag removes it and fires "remove" once', async ({ mount, page }) => {
        const t = await mount('<textarea>hello [[kenny]] and [[stan]] end</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/ }))

        await t.caret({ before: 'stan' })
        await page.keyboard.press('Delete')

        await t.expectTags('kenny')
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"kenny"}]] and  end'))
        expect(await t.events('remove')).toHaveLength(1)
    })

    test('#1366 a "remove" listener can put the value of a tag removed with Backspace in its place', async ({ mount, page }) => {
        const t = await mount('<textarea>some text [[{"value":"Dave"}]] and more</textarea>', el => {
            const tagify = new Tagify(el, { mode: 'mix' })

            tagify.on('remove', e => tagify.injectAtCaret(e.detail.data.value))

            return tagify
        })

        await t.caret({ after: 'Dave' })
        await page.keyboard.press('Backspace')

        await expect(t.input).toHaveText('some text Dave and more')
        await t.expectTags()
        await expect(t.original).toHaveValue(containing('some text Dave and more'))
    })

    test('Backspace on a selection across two tags removes both tags and the text between', async ({ mount, page }) => {
        const t = await mount('<textarea>one [[a]] two [[b]] three [[c]] four</textarea>', el => new Tagify(el, { mode: 'mix' }))

        // from offset 2 of the text "one " to offset 3 of the text " three "
        await t.run(tagify => {
            const input = tagify.DOM.input
            const text = part => [...input.childNodes].find(node => node.nodeType == Node.TEXT_NODE && node.data.includes(part))
            const range = document.createRange()

            input.focus()
            range.setStart(text('one'), 2)
            range.setEnd(text('three'), 3)
            getSelection().removeAllRanges()
            getSelection().addRange(range)
        })
        await page.keyboard.press('Backspace')

        await t.expectTags('c')
        await expect(t.original).toHaveValue(fieldValue('onree [[{"value":"c"}]] four'))
    })

    test('Backspace on a selection across two tags fires "remove" for each of them', async ({ mount, page }) => {
        const t = await mount('<textarea>one [[a]] two [[b]] three [[c]] four</textarea>', el => new Tagify(el, { mode: 'mix' }))

        // from offset 2 of the text "one " to offset 3 of the text " three "
        await t.run(tagify => {
            const input = tagify.DOM.input
            const text = part => [...input.childNodes].find(node => node.nodeType == Node.TEXT_NODE && node.data.includes(part))
            const range = document.createRange()

            input.focus()
            range.setStart(text('one'), 2)
            range.setEnd(text('three'), 3)
            getSelection().removeAllRanges()
            getSelection().addRange(range)
        })
        await page.keyboard.press('Backspace')

        await t.expectTags('c')
        expect((await t.events('remove')).map(event => event.data.value)).toEqual(['a', 'b'])
    })

    test('typing while a removed tag is still hiding fires "remove" once', async ({ mount, page }) => {
        // the tag is hidden for 300 ms before it leaves the input: the clock keeps the key inside that time
        await page.clock.install()

        const t = await mount('<textarea>ABC [[DEF]] end</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/ }))

        await t.pauseClock()
        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })
        await t.caret('end')
        await page.keyboard.type('x')
        await page.clock.runFor(1000)
        await page.keyboard.type('y')
        await t.resumeClock()

        await t.expectTags()
        expect(await t.events('remove')).toHaveLength(1)
    })

    // each row: the start and the end of the selection, as a child of the input ("x " is 0, " zabcdef " after the tag is 2) with an offset
    for (const { where, from, to, field } of [
        { where: 'the caret in the text after the tag', from: [2, 3], to: [2, 3], field: 'x  zaQbcdef [[{"value":"b"}]] w' },
        { where: 'text selected from before the tag to after it', from: [0, 1], to: [2, 3], field: 'xQbcdef [[{"value":"b"}]] w' },
    ])
        test(`#1776 removeTags() leaves the selection where it is: ${where}`, async ({ mount, page }) => {
            const t = await mount('<textarea>x [[a]] zabcdef [[b]] w</textarea>', mix)

            await t.input.focus()
            await t.run(({ DOM: { input } }, [from, to]) => {
                getSelection().setBaseAndExtent(input.childNodes[from[0]], from[1], input.childNodes[to[0]], to[1])
            }, [from, to])
            await t.run(tagify => { tagify.removeTags('a') })
            await t.expectTags('b')
            await page.keyboard.type('Q')

            await expect(t.original).toHaveValue(fieldValue(field))
        })

    test('#1776 text typed after Backspace removed a tag goes where the tag was', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]] z</textarea>', mix)

        await t.caret({ after: 'a' })
        await page.keyboard.press('Backspace')
        await t.expectTags()
        await page.keyboard.type('Q')

        await expect(t.original).toHaveValue(fieldValue('x Q z'))
    })

    // each row: the typed text, the keys pressed before the tag is removed, and the list, whose highlighted suggestion Enter chooses
    for (const { typed, keys = [], list, chosen } of [
        { typed: 'ke', list: ['ke', 'kenny'], chosen: 'ke' },
        { typed: 'ke', keys: ['ArrowDown'], list: ['ke', 'kenny'], chosen: 'kenny' },
        { typed: 'zz', list: ['zz'], chosen: 'zz' },
    ])
        test(`#1800 removeTags() while @${typed} is typed leaves "${chosen}" highlighted in the list, and Enter makes a tag of it`, async ({ mount, page }) => {
            const t = await mount('<textarea>x [[a]] hello </textarea>', mix, { dropdown: { enabled: 1 } })

            await t.caret('end')
            await page.keyboard.type('@' + typed)
            await listShown(t, typed.length)
            for (const key of keys) await page.keyboard.press(key)
            await expect.poll(() => activeSuggestion(t)).toBe(chosen)
            await t.run(tagify => { tagify.removeTags('a') })
            await t.expectTags()

            await expect(t.suggestions).toHaveText(list)
            expect(await activeSuggestion(t)).toBe(chosen)
            await page.keyboard.press('Enter')

            await t.expectTags(chosen)
            await expect(t.original).toHaveValue(new RegExp(`^x  hello \\[\\[\\{"value":"${chosen}","prefix":"@"\\}\\]\\]\\s*$`))
        })

    test('a tag removed while another is typed is listed again from the next letter on', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[kyle]] hello </textarea>', mix, { dropdown: { enabled: 1 } })

        await t.caret('end')
        await page.keyboard.type('@k')
        await expect(t.suggestions).toHaveText(['k', 'kenny'])
        await t.run(tagify => { tagify.removeTags('kyle') })
        await t.expectTags()
        await page.keyboard.type('y')

        await expect(t.suggestions).toHaveText(['ky', 'kyle'])
    })

    test('removeTags() after Escape closed the list of a typed tag still fires "dropdown:updated"', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]] hello </textarea>', mix, { dropdown: { enabled: 1 } })

        await t.caret('end')
        await page.keyboard.type('@k')
        await listShown(t)
        await page.keyboard.press('Escape')
        await listClosed(t)
        await t.forgetEvents()
        await t.run(tagify => { tagify.removeTags('a') })

        await t.expectTags()
        expect(await t.events('dropdown:updated')).toHaveLength(1)
    })

    test('#1482 Backspace on a new line after a tag on its own line removes the line break and then the tag', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['kenny', 'stan'], dropdown: { enabled: 1, position: 'text', highlightFirst: true } }))

        await t.caret('end')
        await page.keyboard.type('@kenny')
        await listShown(t)
        // read in the page: on GitHub's runner a locator assertion on this open list crashed Firefox's page
        await expect.poll(() => activeSuggestion(t)).toBe('kenny')
        await page.keyboard.press('Enter')
        await listClosed(t)
        await caretAfterTag(t, 'kenny')
        await page.keyboard.press('Enter')
        await page.keyboard.type('@stan')
        await listShown(t, 2)
        // read in the page: on GitHub's runner a locator assertion on this open list crashed Firefox's page
        await expect.poll(() => activeSuggestion(t)).toBe('stan')
        await page.keyboard.press('Enter')
        await listClosed(t)
        await caretAfterTag(t, 'stan')
        await page.keyboard.press('Enter')
        // the line break, the no-break space after the tag, the tag
        for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')

        await expect(t.tag('stan')).toHaveCount(0)
        await expect.poll(() => t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['kenny'])
        await expect(t.original).not.toHaveValue(containing('stan'))
    })

    test('#1482 Backspace right after a tag removes it when the last tag is readonly', async ({ mount, page }) => {
        const t = await mount('<textarea>[[b]] and [[{"value":"sig","readonly":true}]]</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/ }))

        await t.caret({ after: 'b' })
        await page.keyboard.press('Backspace')

        await t.expectTags('sig')
    })

    test('Delete right after a readonly tag deletes what follows the caret', async ({ mount, page }) => {
        const t = await mount('<textarea>[[{"value":"ro","readonly":true}]] and [[x]]</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/ }))

        await t.caret({ after: 'ro' })
        await page.keyboard.press('Delete')

        await t.expectTags('ro', 'x')
        await expect(t.original).toHaveValue(containing(']]and [['))
    })

    // each row: the field, where the caret is, and the field after Delete and then "|", which shows where the caret was left
    for (const { what, field = `x ${RO} z`, caret, expected } of [
        { what: 'right after a tag, with a readonly tag later,', field: `x [[a]] w ${RO} z`, caret: { after: 'a' }, expected: `x [[{"value":"a"}]]|w ${RO} z` },
        { what: 'right after the last tag, a readonly one,', caret: { after: 'ro' }, expected: `x ${RO}|z` },
        { what: 'at the start of the text after a readonly tag', caret: { text: ' z', offset: 0 }, expected: `x ${RO}|z` },
        { what: 'at the start of the field, with a readonly tag later,', caret: 'start', expected: `| ${RO} z` },
    ])
        test(`#1690 Delete ${what} deletes the next character`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${field}</textarea>`, el => new Tagify(el, { mode: 'mix' }))

            await t.caret(caret)
            await page.keyboard.press('Delete')
            await page.keyboard.type('|')

            await expect(t.original).toHaveValue(fieldValue(expected))
        })

    // each row: what is before the readonly tag. Between two tags Tagify puts a zero-width space
    for (const [what, before, saved] of [['text', 'x ', 'x '], ['another tag', 'x [[a]]', 'x [[{"value":"a"}]]']])
        test(`#1690 Delete right before a readonly tag, after ${what}, changes nothing`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${before}${RO} z</textarea>`, el => new Tagify(el, { mode: 'mix' }))

            await t.run(tagify => { tagify.readonlyTag = tagify.getTagElms().at(-1) })
            await t.caret(what == 'text' ? { text: 'x ' } : { after: 'a' })
            await page.keyboard.press('Delete')
            await page.keyboard.type('|')

            await expect.poll(async () => (await t.original.inputValue()).replaceAll('\u200B', '')).toMatch(fieldValue(`${saved}|${RO} z`))
            expect(await t.run(tagify => tagify.readonlyTag.isConnected)).toBe(true) // it was not replaced by a new element
        })

    // each row: where the selection ends in the text after the tag (it starts right before the tag), and the field after Delete
    for (const [what, end, expected] of [
        ['right before a readonly tag leaves the tag', null, fieldValue(`x ${RO} z`)],
        ['deletes the selected text after a readonly tag', 2, /^x [^z]*$/],
    ])
        test(`#1690 in a shadow root, Delete ${what}`, async ({ mount, page }) => {
            const t = await mount(`<div id="host"></div><textarea>x ${RO} z</textarea>`, mixInShadowRoot)

            await t.input.focus()
            // not t.caret(), which places no caret in a shadow root in WebKit
            await t.run(({ DOM: { input } }, end) => { getSelection().setBaseAndExtent(input, 1, end ? input.childNodes[2] : input, end ?? 1) }, end)
            await page.keyboard.press('Delete')
            expect(await t.events('keydown')).toHaveLength(1)

            await expect(t.original).toHaveValue(expected)
        })

    // the field without the zero-width spaces, which Tagify keeps where the caret needs them
    const visibleField = async t => (await t.original.inputValue()).replaceAll('\u200B', '')
    const [A, B] = ['[[{"value":"a"}]]', '[[{"value":"b"}]]']

    // each row: the caret, which has only a zero-width space between it and the tag, and what is left after Delete
    for (const [what, field, caret, expected, removed, key = 'Delete'] of [
        ['between two tags removes the second', '[[a]][[b]] z', { after: 'a' }, `${A} z`, 'b'],
        ['at the start of the field removes a first tag', '[[a]] z', 'start', ' z', 'a'],
        ['with Control at the start of the field removes a first tag', '[[a]] z', 'start', ' z', 'a', 'Control+Delete'],
        ['before the zero-width space, in its text, removes the tag', '[[a]] z', { text: '\u200B', offset: 0 }, ' z', 'a'],
    ])
        test(`#1751 Delete ${what}, and fires "remove" once`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${field}</textarea>`, el => new Tagify(el, { mode: 'mix' }))

            await t.caret(caret)
            await page.keyboard.press(key)

            expect((await t.events('remove')).map(({ data }) => data.value)).toEqual([removed])
            await expect.poll(() => visibleField(t)).toMatch(fieldValue(expected))
        })

    // an `init` with a `beforeRemoveTag` hook that notes the tags it gets, and answers at once, or when the test calls `answer()`
    const asking = (el, { agrees, isLate, ...settings }) => new Tagify(el, {
        mode: 'mix',
        hooks: {
            beforeRemoveTag: tags => new Promise((resolve, reject) => {
                (window.askedFor ??= []).push(tags.map(({ data }) => data.value).join())
                window.answer = agrees ? resolve : reject
                isLate || window.answer()
            }),
        },
        ...settings,
    })

    const askedFor = page => page.evaluate(() => window.askedFor ?? [])

    // selects from the first character of the field's first text to the last text, without its last character
    const selectAcross = t => t.run(({ DOM: { input } }) => {
        const texts = [...input.childNodes].filter(node => node.nodeType == Node.TEXT_NODE)
        getSelection().setBaseAndExtent(texts[0], 1, texts.at(-1), texts.at(-1).length - 1)
    })

    // each row: the field, the caret (without one, a selection from after "x" to before "z"), and what is left when the hook agrees
    for (const [what, field, caret, key, asked, left] of [
        ['Delete right before a tag', 'x [[a]] z', { text: 'x ' }, 'Delete', 'a', 'x  z'],
        ['Delete between two tags', '[[a]][[b]] z', { after: 'a' }, 'Delete', 'b', `${A} z`],
        ['Backspace at the start of the text after a tag', 'x [[a]] z', { text: ' z', offset: 0 }, 'Backspace', 'a', 'x  z'],
        ['Delete on a selection', 'x [[a]] y [[b]] z', null, 'Delete', 'a,b', 'xz'],
        ['a cut selection', 'x [[a]] y [[b]] z', null, 'ControlOrMeta+x', 'a,b', 'xz'],
        ['Delete on a selection with a readonly tag', `x ${RO} y [[b]] z`, null, 'Delete', 'b', `x${RO}z`],
        ['Enter on a selection (#1805)', 'x [[a]] y [[b]] z', null, 'Enter', 'a,b', 'x\nz'],
    ])
        for (const agrees of [true, false])
            test(`#1766 ${what} asks \`beforeRemoveTag\`, and ${agrees ? 'deletes when it resolves' : 'changes nothing when it rejects'}`, async ({ mount, page }) => {
                const t = await mount(`<textarea>${field}</textarea>`, asking, { agrees })
                const before = await t.original.inputValue()

                await t.input.focus()
                await (caret ? t.caret(caret) : selectAcross(t))
                await page.keyboard.press(key)

                expect((await t.events('remove')).map(({ data }) => data.value).join()).toBe(agrees ? asked : '')
                expect(await askedFor(page)).toEqual([asked])
                if (agrees) await expect.poll(() => visibleField(t)).toMatch(fieldValue(left))
                else await expect(t.original).toHaveValue(before)
            })

    test('#1766 in a shadow root, Delete right before a tag asks `beforeRemoveTag`', async ({ mount, page }) => {
        const t = await mount('<div id="host"></div><textarea>x [[a]] z</textarea>', mixInShadowRoot)

        await t.run(tagify => { tagify.settings.hooks.beforeRemoveTag = () => { window.askedFor = ['a']; return Promise.reject() } })
        await t.input.focus()
        await t.run(({ DOM: { input } }) => { getSelection().setBaseAndExtent(input, 1, input, 1) }) // see #1690 above
        await page.keyboard.press('Delete')

        await t.expectTags('a')
        expect(await askedFor(page)).toEqual(['a'])
    })

    test('#1766 text typed before `beforeRemoveTag` resolves stays, and the tag goes', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]] z</textarea>', asking, { agrees: true, isLate: true })

        await t.input.focus()
        await t.caret({ text: 'x ' })
        await page.keyboard.press('Delete')
        await page.keyboard.type('q')
        await page.evaluate(() => window.answer())
        await page.keyboard.type('w') // the caret is still after the "q"

        await expect(t.original).toHaveValue(fieldValue('x qw z'))
        expect(await t.events('remove')).toHaveLength(1)
    })

    test('#1766 a caret that moved before `beforeRemoveTag` resolves stays where it is', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]] z [[b]] w</textarea>', asking, { agrees: true, isLate: true })

        await t.caret({ text: 'x ' })
        await page.keyboard.press('Delete')
        await t.caret({ text: ' w' }) // not in the text next to the tag: WebKit loses that caret when Tagify joins the texts
        await page.evaluate(() => window.answer())
        await page.keyboard.type('q')

        await expect(t.original).toHaveValue(fieldValue(`x  z ${B} wq`))
    })

    test('#1766 when `beforeRemoveTag` resolves after a button took the focus, the selection is deleted, "change" fires, and the focus and a readonly tag stay', async ({ mount, page }) => {
        const t = await mount(`<textarea>x [[a]] y ${RO} w [[b]] z</textarea><button id="next">next</button>`, asking, { agrees: true, isLate: true })

        await t.input.focus()
        await selectAcross(t)
        await page.keyboard.press('Delete')
        await page.locator('#next').focus()
        await t.forgetEvents()
        await page.evaluate(() => window.answer())

        await expect(t.original).toHaveValue(fieldValue(`x${RO}z`))
        await expect(t.tag('ro')).toHaveCount(1) // with its text
        await expect(page.locator('#next')).toBeFocused()
        expect(await t.events('remove')).toHaveLength(2)
        expect(await t.events('change')).toHaveLength(1)
    })

    // each row: the field, what is selected (the text nodes and offsets, or `null` for the inside of the tag `a`), the key, and the
    // field once `y` is typed after it
    for (const [what, field, [start, from, end, to], key, expected] of [
        ['Enter replaces selected text', 'one two', [0, 2, 0, 5], 'Enter', 'on\nywo'],
        ['Enter replaces selected text and a tag', 'one [[a]] two', [0, 2, 1, 2], 'Enter', 'on\nywo'],
        ['Enter replaces the text up to a tag', 'one [[a]] two', [0, 2, 0, 4], 'Enter', `on\ny${A} two`],
        ['Enter leaves a tag that the selection ends in', 'one [[a]] two', [0, 2, null, 1], 'Enter', `on\ny${A} two`],
        ['Enter leaves a selected readonly tag, after the line break', `one ${RO} two`, [0, 2, 1, 2], 'Enter', `on\ny${RO}wo`],
        ['after Delete left only a readonly tag on a line, text is typed on that line', `on\ne ${RO} two`, [0, 3, 1, 4], 'Delete', `on\ny${RO}`],
    ])
        for (const isInShadowRoot of [false, true])
            test(`#1805 ${isInShadowRoot ? 'in a shadow root, ' : ''}${what}`, async ({ mount, page }) => {
                const t = await mount(`<div id="host"></div><textarea>${field}</textarea>`, isInShadowRoot ? mixInShadowRoot : el => new Tagify(el, { mode: 'mix' }))

                await t.input.focus()
                await t.run(({ DOM: { input } }, [start, from, end, to]) => {
                    const texts = [...input.childNodes].filter(node => node.nodeType == Node.TEXT_NODE)
                    const node = index => texts[index] ?? input.querySelector('.tagify__tag-text').firstChild
                    getSelection().setBaseAndExtent(node(start), from, node(end), to)
                }, [start, from, end, to])
                await page.keyboard.press(key)
                await page.keyboard.type('y')

                await expect.poll(() => visibleField(t)).toMatch(fieldValue(expected))
            })

    // each row: the field, the caret, the keys pressed, and the field afterwards
    for (const [what, field, caret, keys, expected] of [
        ['a letter typed before the first tag of a loaded line goes on that line', 'one\n[[a]] two', { before: 'a' }, ['y'], `one\ny${A} two`],
        ['a letter typed after ArrowLeft from after the first tag of a line goes on that line', 'one\n[[a]] two', { text: ' two', offset: 0 }, ['ArrowLeft', 'y'], `one\ny${A} two`],
        ['a letter typed after Enter before a tag goes on the new line', 'one [[a]] two', { before: 'a' }, ['Enter', 'y'], `one \ny${A} two`],
        ['a letter typed after Enter at the end of the text before a tag goes on the new line', 'one [[a]] two', { text: 'one ' }, ['Enter', 'y'], `one \ny${A} two`],
        ['Backspace after Enter before a tag takes back the line break alone', 'one [[a]] two', { before: 'a' }, ['Enter', 'Backspace'], `one ${A} two`],
    ])
        test(`#1809 ${what}`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${field}</textarea>`, el => new Tagify(el, { mode: 'mix' }))

            await t.caret(caret)
            for (const key of keys) await page.keyboard.press(key)

            await expect.poll(() => visibleField(t)).toMatch(fieldValue(expected))
        })

    // each row: the key pressed after the paste, and the field afterwards
    for (const [key, expected] of [['y', `one x\ny${A} two`], ['Backspace', `one x${A} two`]])
        test(`#1809 after a line break is pasted before a tag, ${key} acts on the new line`, async ({ mount, page }) => {
            const t = await mount('<textarea>one [[a]] two</textarea>', el => new Tagify(el, { mode: 'mix' }))

            await t.caret({ text: 'one ' })
            await t.paste('x\n')
            await page.keyboard.press(key)

            await expect.poll(() => visibleField(t)).toMatch(fieldValue(expected))
        })

    test('#1809 a letter typed before a tag that was chosen from the list on a loaded line goes on that line', async ({ mount, page }) => {
        const t = await mount('<textarea>one\n</textarea>', el => new Tagify(el, { mode: 'mix', whitelist: ['a'], dropdown: { enabled: 0 } }))

        await t.input.focus()
        await t.caret('end')
        await page.keyboard.type('@')
        await t.listReady()
        await t.suggestion('a').click()
        await t.expectTags('a')
        await t.caret({ before: 'a' })
        await page.keyboard.type('y')

        await expect.poll(() => visibleField(t)).toMatch(/^one\ny\[\[/)
    })

    // each row: the value loaded, and the field once `y` is typed
    for (const [value, expected] of [['one\n[[a]] two', `yone\n${A} two`], ['[[a]][[b]] two', `y${A}${B} two`]])
        test(`#1809 the value ${JSON.stringify(value)}, loaded while the field has the focus, leaves the caret at the start`, async ({ mount, page }) => {
            const t = await mount('<textarea>x</textarea>', el => new Tagify(el, { mode: 'mix' }))

            await t.input.focus()
            await t.run((tagify, value) => { tagify.loadOriginalValues(value) }, value)
            await page.keyboard.type('y')

            await expect.poll(() => visibleField(t)).toMatch(fieldValue(expected))
        })

    test('#1805 Enter leaves a tag that a mouse selection from the text after it ends in', async ({ mount, page }) => {
        const t = await mount('<textarea>one [[abcdef]] two three</textarea>', el => new Tagify(el, { mode: 'mix' }))
        const { x, y, width, height } = await t.tag('abcdef').boundingBox()

        await page.mouse.move(x + width + 25, y + height / 2)
        await page.mouse.down()
        await page.mouse.move(x + width / 2, y + height / 2, { steps: 8 })
        await page.mouse.up()
        await page.keyboard.press('Enter')
        await page.keyboard.type('|')

        // the fonts decide how much of the text was selected
        await expect(t.original).toHaveValue(/^one \[\[\{"value":"abcdef"\}\]\]\n\|(?! two three)[a-z ]*three\n?$/)
    })

    test('#1805 Enter with everything selected leaves an empty line, and typing goes on below it', async ({ mount, page }) => {
        const t = await mount('<textarea>one [[a]] two</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.input.focus()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('Enter')
        await page.keyboard.type('y')

        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('\ny'))
        expect(await t.events('remove')).toHaveLength(1)
    })

    test('#1805 when `beforeRemoveTag` resolves after a button took the focus, Enter only deletes the selection, and the focus stays', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]] z</textarea><button id="next">next</button>', asking, { agrees: true, isLate: true })

        await t.input.focus()
        await selectAcross(t)
        await page.keyboard.press('Enter')
        await page.locator('#next').focus()
        await page.evaluate(() => window.answer())

        await expect(t.original).toHaveValue(fieldValue('xz'))
        await expect(page.locator('#next')).toBeFocused()
    })

    for (const key of ['Control+Enter', 'Meta+Enter'])
        test(`#1805 ${key}, with which many programs send the text, deletes no selected text`, async ({ mount, page }) => {
            const t = await mount('<textarea>one two</textarea>', el => new Tagify(el, { mode: 'mix' }))

            await t.input.focus()
            await t.run(({ DOM: { input } }) => { getSelection().setBaseAndExtent(input.firstChild, 2, input.firstChild, 5) })
            await page.keyboard.press(key)

            await expect(t.original).toHaveValue(fieldValue('on\ne two')) // the line break is older
        })

    test('#1805 text selected after Enter was pressed at a caret, before a late `beforeKeyDown` hook resolves, stays', async ({ mount, page }) => {
        const t = await mount('<textarea>one two</textarea>', el => new Tagify(el, {
            mode: 'mix', hooks: { beforeKeyDown: () => new Promise(resolve => { window.answer = resolve }) },
        }))

        await t.caret('end')
        await page.keyboard.press('Enter')
        await t.run(({ DOM: { input } }) => { getSelection().setBaseAndExtent(input.firstChild, 4, input.firstChild, 7) })
        await page.evaluate(() => window.answer())

        await expect(t.original).toHaveValue(fieldValue('one \ntwo'))
    })

    test('#1805 Enter from a button of the page, an event that cannot be cancelled, asks `beforeRemoveTag` too', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]] z</textarea>', asking, { agrees: false })

        await t.input.focus()
        await selectAcross(t)
        await t.run(({ DOM: { input } }) => { input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })) })
        await t.settled(() => {})

        await t.expectTags('a')
        expect(await askedFor(page)).toEqual(['a'])
    })

    test('#1805 text typed over the selection before `beforeRemoveTag` resolves stays, without a line break', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]] z</textarea>', asking, { agrees: true, isLate: true })

        await t.input.focus()
        await selectAcross(t)
        await page.keyboard.press('Enter')
        await page.keyboard.type('q')
        await page.evaluate(() => window.answer())
        await t.settled(() => {})

        await expect(t.original).toHaveValue(fieldValue('xqz'))
    })

    // each row: what happens to the tag while the hook has not answered
    for (const [what, act] of [
        ['replaced by another', t => t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0], { value: 'c' }) })],
        ['edited without a change', t => t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0]) })],
        ['being edited', async t => { await t.tag('a').dblclick(); await t.page.keyboard.type('c') }],
    ])
        test(`#1766 a tag that is ${what} when \`beforeRemoveTag\` resolves is removed too, and Backspace works on`, async ({ mount, page }) => {
            const t = await mount('<textarea>x [[a]] z</textarea>', asking, { agrees: true, isLate: true })

            await t.caret({ text: 'x ' })
            await page.keyboard.press('Delete')
            await act(t)
            await page.evaluate(() => window.answer())

            await t.expectTags()
            await expect(t.original).toHaveValue(fieldValue('x  z'))
            expect(await t.run(tagify => !!tagify.state.editing)).toBe(false)
        })

    // each row: the `backspace` setting, how often the hook is asked, and what is left after it agrees
    for (const [backspace, asked, left] of [[true, ['a'], []], ['edit', [], ['a']], [false, [], ['a']]])
        test(`#1766 with a late \`beforeKeyDown\` hook, Backspace right after a tag does what \`backspace: ${backspace}\` says`, async ({ mount, page }) => {
            const t = await mount('<textarea>x [[a]] z</textarea>', asking, { agrees: true, backspace })

            await t.run(tagify => { tagify.settings.hooks.beforeKeyDown = () => new Promise(resolve => { window.answerKey = resolve }) })
            await t.caret({ after: 'a' })
            await page.keyboard.press('Backspace')
            await t.settled(() => {})
            await t.expectTags('a')
            await page.evaluate(() => window.answerKey())

            await t.expectTags(...left)
            expect(await askedFor(page)).toEqual(asked)
            await expect.poll(() => t.run(tagify => !!tagify.state.editing)).toBe(backspace == 'edit')
        })

    // each row: whether the `beforeKeyDown` hook answers after the browser announced the deletion
    for (const isLate of [false, true])
        test(`#1766 after a refused Backspace${isLate ? ' with a late `beforeKeyDown` hook' : ''}, a deletion without a key asks \`beforeRemoveTag\` again`, async ({ mount, page, browserName }) => {
            test.skip(browserName != 'chromium', 'only Chromium makes an event with target ranges')

            const t = await mount('<textarea>x [[a]] z</textarea>', asking, { agrees: false })

            if (isLate) await t.run(tagify => { tagify.settings.hooks.beforeKeyDown = () => new Promise((_, reject) => { window.refuseKey = reject }) })
            await t.caret({ after: 'a' })
            await page.keyboard.press('Backspace')
            if (isLate) await page.evaluate(() => window.refuseKey())
            // as from a menu, or dictation: only the event shows it here
            await t.run(({ DOM: { input } }) => {
                const range = new StaticRange({ startContainer: input, startOffset: 1, endContainer: input, endOffset: 2 })
                input.dispatchEvent(new InputEvent('beforeinput', { inputType: 'deleteContentBackward', cancelable: true, targetRanges: [range], bubbles: true }))
            })

            expect(await askedFor(page)).toEqual(isLate ? ['a'] : ['a', 'a'])
        })

    test('#1766 a late answer deletes a selected line break', async ({ mount, page }) => {
        const t = await mount('<textarea>x\ny [[a]] z</textarea><button id="next">next</button>', asking, { agrees: true, isLate: true })

        await t.input.focus()
        // the loaded line break is a character of the text, one made with Enter is a <br>
        await t.caret({ text: 'y ' })
        await page.keyboard.press('Enter')
        await selectAcross(t)
        await page.keyboard.press('Delete')
        await page.locator('#next').focus()
        await page.evaluate(() => window.answer())

        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('xz'))
    })

    test('#1766 a late answer deletes only the selected part of bold text', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]] z</textarea><button id="next">next</button>', asking, { agrees: true, isLate: true })

        await t.input.focus()
        await t.run(({ DOM: { input } }) => {
            input.firstChild.replaceWith(Object.assign(document.createElement('b'), { textContent: 'hello world' }))
            getSelection().setBaseAndExtent(input.firstChild.firstChild, 5, input.lastChild.nodeName == 'BR' ? input.lastChild.previousSibling : input.lastChild, 1)
        })
        await page.keyboard.press('Delete')
        await page.locator('#next').focus()
        await page.evaluate(() => window.answer())

        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('helloz'))
    })

    test('#1766 a refused tag corrected before `beforeRemoveTag` resolves for another tag fires no "remove"', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]] z</textarea>', asking, { agrees: true, isLate: true, keepInvalidTags: true, blacklist: ['bad'] })

        await t.caret({ text: ' z' })
        await t.run(tagify => { tagify.addTags('bad') })
        await expect(t.invalidTags).toHaveCount(1)
        await t.caret({ text: 'x ' })
        await t.forgetEvents()
        await page.keyboard.press('Delete')
        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[1], { value: 'good' }) })
        await t.caret({ text: 'x ' })
        await page.evaluate(() => window.answer())

        await t.expectTags('good')
        expect((await t.events('remove')).map(({ data }) => data.value)).toEqual(['a'])
    })

    test('#1766 a tag removed by a script while `beforeRemoveTag` is asked about a selection with it still fires its "remove"', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]] y [[b]] z</textarea>', asking, { agrees: true, isLate: true })

        await t.input.focus()
        await selectAcross(t)
        await page.keyboard.press('Delete')
        // the tag is still hiding when the hook agrees to the deletion
        await t.run(async tagify => {
            const answerToDelete = window.answer
            const removing = tagify.removeTags('a')
            window.answer()
            await removing
            answerToDelete()
        })

        await t.expectTags()
        expect((await t.events('remove')).map(({ data }) => data.value).sort()).toEqual(['a', 'b'])
    })

    test('#1766 Delete before a tag that is already hiding does not ask `beforeRemoveTag` again', async ({ mount, page }) => {
        await page.clock.install() // the key comes in the 300 ms in which the tag hides

        const t = await mount('<textarea>x [[a]] z</textarea>', asking, { agrees: true })

        await t.pauseClock()
        await t.run(tagify => { tagify.removeTags('a') })
        await t.caret({ text: 'x ' })
        await page.keyboard.press('Delete')
        await t.resumeClock()

        await t.expectTags()
        expect(await askedFor(page)).toEqual(['a'])
    })

    // each row: what is typed before the hook answers. After "q" is deleted again, all is as it was
    for (const keys of [['q'], ['q', 'Backspace']])
        test(`#1766 a refused tag kept by \`keepInvalidTags\`, removed with Delete, asks \`beforeRemoveTag\` and fires "remove" once, with ${keys.join(' and ')} pressed meanwhile`, async ({ mount, page }) => {
            const t = await mount('<textarea>x z</textarea>', asking, { agrees: true, isLate: true, keepInvalidTags: true, blacklist: ['bad'] })

            await t.caret({ text: 'x ' })
            await t.run(tagify => { tagify.addTags('bad') })
            await expect(t.invalidTags).toHaveCount(1)
            await t.caret({ text: 'x ' })
            await t.forgetEvents()
            await page.keyboard.press('Delete')
            for (const key of keys) await page.keyboard.press(key)
            await page.evaluate(() => window.answer())

            await expect(t.invalidTags).toHaveCount(0)
            expect(await askedFor(page)).toEqual(['bad'])
            expect(await t.events('remove')).toHaveLength(1)
        })

    test('#1766 a selection deleted up to the next tag, once `beforeRemoveTag` agrees, leaves no line break', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]]w[[b]] z</textarea>', asking, { agrees: true })

        await t.input.focus()
        await t.run(({ DOM: { input } }) => getSelection().setBaseAndExtent(input, 0, [...input.childNodes].find(node => node.data == 'w'), 1))
        await page.keyboard.press('Delete')

        await t.expectTags('b')
        await expect.poll(() => visibleField(t)).toMatch(fieldValue(`${B} z`))
    })

    // each row: a deletion that must not wait for the hook. Only its event shows it here
    for (const [what, inputType, cancelable, settings] of [
        ['a selection dragged to another place', 'deleteByDrag', true],
        ['a deletion that cannot be cancelled', 'deleteContentBackward', false],
        ['without such a hook, Delete', 'deleteContentForward', true, { hooks: {} }],
    ])
        test(`#1766 ${what} is left to the browser, not to \`beforeRemoveTag\``, async ({ mount, page, browserName }) => {
            test.skip(browserName != 'chromium', 'only Chromium makes an event with target ranges')

            const t = await mount('<textarea>x [[a]] z</textarea>', asking, { agrees: false, ...settings })

            expect(await t.run(({ DOM: { input } }, init) => {
                const range = new StaticRange({ startContainer: input, startOffset: 1, endContainer: input, endOffset: 2 })
                return input.dispatchEvent(new InputEvent('beforeinput', { ...init, targetRanges: [range], bubbles: true }))
            }, { inputType, cancelable })).toBe(true)
            expect(await askedFor(page)).toEqual([])
        })

    for (const [key, caret] of [['Backspace', { after: 'a' }], ['Delete', 'start']])
        test(`#1767 a field whose only tag was removed with ${key} is empty, and shows its placeholder`, async ({ mount, page }) => {
            const t = await mount('<textarea placeholder="write">[[a]]</textarea>', el => new Tagify(el, { mode: 'mix' }))

            await t.caret(caret)
            await page.keyboard.press(key)

            await t.expectTags()
            await expect(t.original).toHaveValue('')
            await expect(t.scope).toHaveClass(new RegExp(sel.empty.slice(1)))
            await t.input.blur()
            await expect.poll(() => t.input.evaluate(input => getComputedStyle(input, '::before').opacity)).toBe('1')
        })

    test('#1767 a field whose only tag was added and then removed with its × shows its placeholder', async ({ mount }) => {
        const t = await mount('<textarea></textarea>', mix)

        await t.run(tagify => { tagify.addTags('kenny') }) // a no-break space follows it
        await t.expectTags('kenny')
        await t.tag('kenny').locator(sel.tagX).click()

        await t.expectTags()
        await expect(t.scope).toHaveClass(new RegExp(sel.empty.slice(1)))
    })

    test('#1767 in integrated mix mode, a field whose only tag was removed is empty', async ({ mount, page }) => {
        // mount() makes Tagify on an <input> only: the integrated one is made here, on an element of its own
        await mount('<input><div contenteditable>[[a]]</div>')

        const isEmpty = await page.evaluate(() => {
            const tagify = new Tagify(document.querySelector('div'), { mode: 'mix', mixMode: { integrated: true } })
            const isEmpty = () => { tagify.postUpdate(); return tagify.DOM.scope.classList.contains(tagify.settings.classNames.empty) }
            const before = isEmpty()

            tagify.getTagElms()[0].before('\u200B')
            tagify.getTagElms()[0].remove()

            const result = [before, isEmpty()]
            try { tagify.destroy() } catch (error) {} // it stops an interval that throws, and then throws itself (#1068)
            return result
        })

        expect(isEmpty).toEqual([false, true])
    })

    test('#1751 Delete on a selection that starts between two tags deletes all of it', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]][[b]] z</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ after: 'a' })
        await t.run(({ DOM: { input } }) => getSelection().extend(input, input.childNodes.length - 1))
        await page.keyboard.press('Delete')

        await expect.poll(() => visibleField(t)).toMatch(fieldValue(A))
        await t.expectTags('a')
    })

    // each row: the keys that delete the last text before the tag "b"
    for (const [what, field, caret, keys, expected] of [
        ['Delete, between two tags,', '[[a]]w[[b]]', { after: 'a' }, ['Delete'], A + B],
        ['Backspace, between two tags,', '[[a]]w[[b]]', { text: 'w' }, ['Backspace'], A + B],
        ['Backspace on selected text, between two tags,', '[[a]]w[[b]]', { text: 'w' }, ['Shift+ArrowLeft', 'Backspace'], A + B],
        ['Backspace, at the start of the field,', 'w[[b]]', { text: 'w' }, ['Backspace'], B],
        ['Backspace, at the start of a line,', 'x\nw[[b]]', { text: 'w' }, ['Backspace'], `x\n${B}`],
    ])
        test(`#1751 ${what} adds no line break when it deletes the last text before a tag`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${field}</textarea>`, el => new Tagify(el, { mode: 'mix' }))

            await t.caret(caret)
            for (const key of keys) await page.keyboard.press(key)

            expect(await t.events('remove')).toEqual([])
            await expect.poll(() => visibleField(t)).toMatch(fieldValue(expected))
        })

    test('#1751 deleting a character before a tag adds no zero-width space while other text is left there', async ({ mount, page }) => {
        const t = await mount('<textarea>x yw[[b]]</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'w' })
        await page.keyboard.press('Backspace')

        await expect(t.original).toHaveValue(fieldValue(`x y${B}`))
    })

    test('#1751 the last text deleted between two tags comes back with undo, and redo adds no line break', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]]w[[b]]</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'w' })
        await page.keyboard.press('Backspace')
        await expect.poll(() => visibleField(t)).toMatch(fieldValue(A + B))
        await page.keyboard.press(UNDO)
        await expect.poll(() => visibleField(t)).toMatch(fieldValue(`${A}w${B}`))
        await page.keyboard.press(REDO[0].key)
        await expect.poll(() => visibleField(t)).toMatch(fieldValue(A + B))
    })

    test('#1751 with a `beforeKeyDown` hook that answers later, Delete before the last character between two tags leaves the next tag', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]]w[[b]]</textarea>', el => new Tagify(el, {
            mode: 'mix',
            hooks: { beforeKeyDown: () => new Promise(resolve => { window.answer = resolve }) },
        }))

        await t.caret({ after: 'a' })
        await page.keyboard.press('Delete')
        await expect.poll(() => visibleField(t)).toMatch(fieldValue(A + B))
        await page.evaluate(() => window.answer())

        await t.expectTags('a', 'b')
    })

    // each row: a tag that Delete must leave
    for (const [what, second, settings] of [
        ['with `backspace: false`', '[[b]]', { backspace: false }],
        ['before a readonly tag', '[[{"value":"b","readonly":true}]]', {}],
    ])
        test(`#1751 with a \`beforeKeyDown\` hook that answers later, Delete between two tags ${what} leaves the tag`, async ({ mount, page }) => {
            const t = await mount(`<textarea>[[a]]${second}</textarea>`, (el, settings) => new Tagify(el, {
                mode: 'mix', ...settings,
                hooks: { beforeKeyDown: () => new Promise(resolve => { window.answer = resolve }) },
            }), settings)

            await t.run(tagify => { tagify.second = tagify.getTagElms()[1] })
            await t.caret({ after: 'a' })
            await page.keyboard.press('Delete')
            await page.evaluate(() => window.answer())

            await t.expectTags('a', 'b')
            expect(await t.run(tagify => tagify.second.isConnected)).toBe(true) // it was not replaced by a new element
        })

    test('#1751 Delete on a focused tag removes that tag, not the one after the caret', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]][[b]] x [[c]]</textarea>', el => new Tagify(el, { mode: 'mix', a11y: { focusableTags: true } }))

        await t.caret({ after: 'a' })
        await t.run(tagify => tagify.getTagElms()[2].focus())
        await page.keyboard.press('Delete')

        await t.expectTags('a', 'b')
    })

    test('#1751 Delete before a tag that is still hiding fires its "remove"', async ({ mount, page }) => {
        // the tag is hidden for 300 ms before it leaves the input: the clock keeps the key inside that time
        await page.clock.install()

        const t = await mount('<textarea>[[a]][[b]] z</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.pauseClock()
        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[1]) })
        await t.caret({ after: 'a' })
        await page.keyboard.press('Delete')
        await t.resumeClock()

        await t.expectTags('a')
        expect(await t.events('remove')).toHaveLength(1)
    })

    test('#1751 text typed on after Delete removed a tag has no zero-width space in it', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]][[b]]</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ after: 'a' })
        await page.keyboard.type('foo')
        await page.keyboard.press('Delete')
        await page.keyboard.type('bar')

        await expect(t.original).toHaveValue(containing(`${A}foobar`))
    })

    for (const type of ['keydown', 'beforeinput'])
        test(`#1751 Delete between two tags, whose "${type}" the page cancels, changes nothing and leaves the caret in its place`, async ({ mount, page }) => {
            const t = await mount('<textarea>[[a]][[b]]</textarea>', (el, type) => {
                document.addEventListener(type, e => (e.key == 'Delete' || e.inputType?.startsWith('delete')) && e.preventDefault(), true)
                return new Tagify(el, { mode: 'mix' })
            }, type)

            await t.caret({ after: 'a' })
            await page.keyboard.type('foo')
            await page.keyboard.press('Delete')
            await page.keyboard.type('bar')

            await expect(t.original).toHaveValue(containing(`${A}foobar`))
            await t.expectTags('a', 'b')
        })

    // each row: with a zero-width space between the typed text and the tag, and without
    for (const field of ['[[a]][[b]]', 'x [[b]]'])
        test(`#1751 in "${field}", a suggestion can be chosen after Delete removed the tag right after the typed text`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${field}</textarea>`, mix)
            const before = field.includes('[[a]]') ? ['a'] : []

            await t.caret(before.length ? { after: 'a' } : { before: 'b' })
            await page.keyboard.type('@ke')
            await listShown(t)
            await page.keyboard.press('Delete')
            await expect.poll(() => t.run(tagify => tagify.value.length)).toBe(before.length)
            await page.keyboard.press('ArrowDown')
            await page.keyboard.press('Enter')

            await t.expectTags(...before, 'kenny')
        })

    test('#1752 Delete on the last text after the last tag keeps the tag in the field', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[a]]z</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ after: 'a' })
        await page.keyboard.press('Delete')
        await expect(t.original).toHaveValue(fieldValue(`x ${A}`))
        expect(await t.run(tagify => tagify.DOM.input.lastChild.nodeName)).toBe('BR') // without it Chrome draws no caret after the tag
        await page.keyboard.type('|')

        await expect(t.original).toHaveValue(fieldValue(`x ${A}|`))
        await t.expectTags('a')
        expect(await t.events('remove')).toEqual([])
    })

    test('Backspace right after a tag that is still hiding does not remove it a second time', async ({ mount, page }) => {
        // the tag is hidden for 300 ms before it leaves the input: the clock keeps the key inside that time
        await page.clock.install()

        const t = await mount('<textarea>ABC [[DEF]] end</textarea>', el => {
            const tagify = new Tagify(el, { mode: 'mix', pattern: /@/ })

            // the recorded events do not keep the index
            tagify.removedIndexes = []
            tagify.on('remove', e => tagify.removedIndexes.push(e.detail.index))

            return tagify
        })

        await t.pauseClock()
        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })
        await t.caret({ after: 'DEF' })
        await page.keyboard.press('Backspace')
        await t.resumeClock()

        await t.expectTags()
        expect(await t.run(tagify => tagify.removedIndexes)).toEqual([0])
    })

    test('with a `beforeKeyDown` hook that answers later, Backspace after the space that follows a tag removes only the space', async ({ mount, page }) => {
        const t = await mount('<textarea>ABC [[DEF]]&nbsp;</textarea>', el => new Tagify(el, {
            mode: 'mix', pattern: /@/,
            // the key's own action is over before Tagify handles the key; `answered` counts the keys handed on to Tagify
            hooks: { beforeKeyDown: () => new Promise(resolve => setTimeout(() => { window.answered = (window.answered || 0) + 1; resolve() }, 50)) },
        }))

        await t.caret({ text: ' ' })
        await page.keyboard.press('Backspace')
        await expect.poll(() => page.evaluate(() => window.answered)).toBe(1)

        await t.expectTags('DEF')
    })

    test('#470 #362 #330 Backspace deletes a tag just made of a suggestion, and the caret stays in the input', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@|#/, whitelist: ['a', 'b'], dropdown: { enabled: 1, highlightFirst: true } }))

        await t.caret('end')
        await page.keyboard.type('#a')
        await listShown(t)
        await expect(t.suggestion('a')).toHaveClass(active)
        await page.keyboard.press('Enter')
        await listClosed(t)
        await caretAfterTag(t, 'a')
        // the no-break space after the tag, then the tag
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Backspace')
        await page.keyboard.type('z')

        await t.expectTags()
        await expect(t.input).toContainText('z')
        await expect(t.original).toHaveValue(containing('z'))
        await expect(t.original).not.toHaveValue(containing('[['))
    })

    test('#430 #384 Backspace after the second of two adjacent tags removes only it, and the next presses the first', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]][[b]]</textarea>', el => new Tagify(el, { mode: 'mix', whitelist: ['a', 'b'] }))

        await t.caret({ after: 'b' })
        await page.keyboard.press('Backspace')

        await t.expectTags('a')
        await expect(t.input).toContainText('a')
        await expect(t.original).toHaveValue(containing('[[{"value":"a"}]]'))
        await expect(t.original).not.toHaveValue(containing('"b"'))

        // the U+200B between the tags goes first
        for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')

        await t.expectTags()
        await expect(t.original).not.toHaveValue(containing('[['))
    })

    test('#516 after Backspace deleted a tag with a space, a suggestion chosen next becomes a tag', async ({ mount, page }) => {
        const t = await mount('<textarea>foo [[Homer simpson]] bar</textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@|#/, whitelist: ['Homer simpson', 'Lisa'], dropdown: { enabled: 1 } }))

        await t.caret('end')
        // " bar" and the tag
        for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace')

        await t.expectTags()

        await page.keyboard.type('#Li')
        await listShown(t)
        await t.suggestion('Lisa').click()

        await t.expectTags('Lisa')
        await expect(t.original).toHaveValue(containing('[[{"value":"Lisa","prefix":"#"}]]'))
        await expect(t.original).not.toHaveValue(containing('#Li'))
    })

    test('#329 Backspace deletes only the characters typed after a tag and its text', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['homer', 'bart'], dropdown: { enabled: 1, highlightFirst: true } }))

        await t.caret('end')
        await page.keyboard.type('@homer')
        await listShown(t)
        await expect(t.suggestions.first()).toHaveClass(active)
        await page.keyboard.press('Enter')
        await listClosed(t)
        await caretAfterTag(t, 'homer')
        await page.keyboard.type(' hello @ba')
        for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')

        await t.expectTags('homer')
        await expect(t.input).toContainText('hello')
        await expect(t.original).toHaveValue(/^​?\[\[\{"value":"homer","prefix":"@"\}\]\]\s+hello\s*$/)
    })

    test('#837 Backspace at the end of the last line leaves the earlier lines untouched', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('end')
        await page.keyboard.type('aaa')
        await page.keyboard.press('Enter')
        await page.keyboard.type('bbb')
        await page.keyboard.press('Enter')
        await page.keyboard.type('c')
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Backspace')

        await t.expectTags()
        await expect(t.scope.locator(sel.tagHide)).toHaveCount(0)
        await expect.poll(async () => (await t.original.inputValue()).trim()).toBe('aaa\nbbb')
    })

    test('#713 #658 Backspace at the start of the input changes nothing', async ({ mount, page }) => {
        const t = await mount('<textarea>hello [[a]] world\nsecond [[b]]</textarea>', el => new Tagify(el, { mode: 'mix', whitelist: ['a', 'b'] }))

        await clickText(t, 'hello')
        await page.keyboard.press('Control+Home')
        for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')

        await t.expectTags('a', 'b')
        expect(await t.events('remove')).toEqual([])
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"a"}]] world\nsecond [[{"value":"b"}]]'))
    })

    test('#778 #678 typing and deleting fast after the text never removes a tag', async ({ mount, page }) => {
        const t = await mount('<textarea>hello [[a]] world</textarea>', el => new Tagify(el, { mode: 'mix', whitelist: ['a'] }))

        await t.caret('end')
        for (let i = 0; i < 10; i++) {
            await page.keyboard.type(' ')
            await page.keyboard.press('Backspace')
            await page.keyboard.type('x')
            await page.keyboard.press('Backspace')
        }

        await t.expectTags('a')
        expect(await t.events('remove')).toEqual([])
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"a"}]] world'))
    })

    test('#762 Delete at the end of the input deletes nothing', async ({ mount, page }) => {
        const t = await mount('<textarea>hello [[a]] world</textarea>', el => new Tagify(el, { mode: 'mix', whitelist: ['a'] }))

        await t.caret('end')
        for (let i = 0; i < 5; i++) await page.keyboard.press('Delete')

        await t.expectTags('a')
        expect(await t.events('remove')).toEqual([])
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"a"}]] world'))
    })

    test('#475 with `backspace: false`, Backspace after a tag does not remove it', async ({ mount, page }) => {
        const t = await mount('<textarea>hello [[a]]</textarea>', el => new Tagify(el, { mode: 'mix', backspace: false, whitelist: ['a'] }))

        await t.caret({ after: 'a' })
        for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')

        await expect(t.tags).toHaveCount(1)
        await t.expectTags('a')
        await expect(t.original).toHaveValue(containing('hello [[{"value":"a"}]]'))
    })

    test('#234 after deleting all the content, the suggestions are offered again', async ({ mount, page }) => {
        const t = await mount('<textarea>[[Homer simpson]] hello</textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@|#/, whitelist: ['Homer simpson', 'Milhouse'], dropdown: { enabled: 1 } }))

        await t.input.focus()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('Delete')

        await t.expectTags()

        await page.keyboard.type('#hom')
        await listShown(t)
        await expect(t.suggestion('Homer simpson')).toBeVisible()
        await expect(t.original).toHaveValue(containing('#hom'))
        await expect(t.original).not.toHaveValue(containing('[['))
    })
})

test.describe('addTags()', () => {
    test('adds the tag at the caret of the focused field, and fires "add" once', async ({ mount }) => {
        const t = await mount('<textarea>hello world</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'hello ' })

        // the message differs per engine, the name does not
        const thrown = await t.run(tagify => { try { tagify.addTags(['x']) } catch (error) { return error.name } })

        expect(thrown).toBeUndefined()
        await t.expectTags('x')
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"x"}]]\u00a0world'))
        expect(await t.events('add')).toHaveLength(1)
    })

    // each row: the method, the text, the caret in the focused field (which never lost the focus), and the field after a
    // tag `x` and then a typed `Z`
    const atCaret = [
        ['addTags()', 'hello world', 'start', '[[{"value":"x"}]]\u00a0Zhello world'],
        ['addTags()', 'hello world', 'end', 'hello world[[{"value":"x"}]]\u00a0Z'],
        ['addTags()', '[[a]] hello world', { text: 'hello ' }, '[[{"value":"a"}]] hello [[{"value":"x"}]]\u00a0Zworld'],
        ['addMixTags()', 'hello world', { text: 'hello ' }, 'hello [[{"value":"x"}]]\u00a0Zworld'],
    ]

    for (const [method, text, caret, field] of atCaret)
        test(`${method} adds the tag at the caret of the focused field (${JSON.stringify(caret)} of "${text}"), and the typing goes on after it`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${text}</textarea>`, el => new Tagify(el, { mode: 'mix' }))

            await t.caret(caret)
            const thrown = await t.run((tagify, method) => { try { tagify[method](['x']) } catch (error) { return error.name } }, method.slice(0, -2))
            await page.keyboard.type('Z')

            expect(thrown).toBeUndefined()
            await t.expectTags(...text.includes('[[a]]') ? ['a', 'x'] : ['x'])
            await expect(t.original).toHaveValue(fieldValue(field, { zws: true }))
            expect(await t.events('add')).toHaveLength(1)
        })

    test('#1723 text typed after addTags() on an empty field without the focus goes on after the tag, also when `insertAfterTag` is an empty text node', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', mixMode: { insertAfterTag: document.createTextNode('') } }))

        await t.run(tagify => { tagify.addTags(['x']) })
        await expect(t.original).toHaveValue('[[{"value":"x"}]]') // without a line break at the end
        await page.keyboard.type('Z')

        await expect(t.original).toHaveValue(fieldValue('[[{"value":"x"}]]Z', { zws: true }))
    })

    // each row: the field, what the <div> holds (`#` is a tag), and the field once `Z` was typed after it
    const divs = [
        { field: 'hi ', content: ['text ', '#'], saved: 'hi \ntext #Z' },
        { field: '', content: ['text ', '#'], saved: 'text #Z' },
        { field: '', content: ['#'], saved: '#Z' },
        { field: 'hi ', content: ['#', ' end'], saved: 'hi # endZ' },
        { field: 'hi ', content: ['#', 'BR'], saved: 'hi #Z' },
        { field: 'hi', at: { text: 'hi', offset: 0 }, content: ['text ', '#'], saved: 'text #Zhi' },
    ]

    for (const { field, at = 'end', content, saved } of divs)
        test(`#1732 injectAtCaret() of a <div> with ${JSON.stringify(content)} ${at == 'end' ? 'into' : 'before'} ${JSON.stringify(field)} keeps all of it, and the typing goes on after it`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${field}</textarea>`, el => new Tagify(el, { mode: 'mix' }))
            const value = text => fieldValue(text.replace('#', '[[{"value":"x"}]]'), { zws: true })

            await t.caret(at)
            await t.run((tagify, content) => {
                const div = document.createElement('div')

                div.append(...content.map(part => part == '#' ? tagify.createTagElem({ value: 'x' }) : part == 'BR' ? document.createElement('br') : part))
                tagify.injectAtCaret(div)
            }, content)

            await t.expectTags('x')
            await expect(t.original).toHaveValue(value(saved.replace('Z', '')))
            await page.keyboard.insertText('Z')
            await expect(t.original).toHaveValue(value(saved))
        })

    test('addTags() saves no line break in a field that is not in the document yet', async ({ mount }) => {
        const t = await mount('<textarea></textarea>', el => {
            document.createElement('div').append(el)
            return new Tagify(el, { mode: 'mix', mixMode: { insertAfterTag: '' } })
        })

        expect(await t.run(tagify => {
            tagify.addTags(['x'])
            return tagify.DOM.originalInput.value
        })).toBe('[[{"value":"x"}]]')
    })

    test('addTags() adds the tag to an empty field that was created readonly', async ({ mount }) => {
        const t = await mount('<textarea readonly></textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.run(tagify => { tagify.addTags(['x']) })

        await t.expectTags('x')
    })

    test('injectAtCaret() in normal mode adds the text to the input, no line break, and nothing around the tags', async ({ mount }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el))
        const countNodes = () => t.scope.evaluate(scope => scope.childNodes.length)
        const count = await countNodes()

        await t.input.focus()
        await t.run(tagify => { tagify.injectAtCaret('foo') })

        expect(await t.input.evaluate(input => input.innerHTML)).toBe('foo')
        expect(await countNodes()).toBe(count)
    })

    // each row: the method, and the field after it added `x` at one caret and then `y` at another
    const twoCarets = [
        ['addTags', 'hello [[{"value":"x"}]]\u00a0wor[[{"value":"y"}]]\u00a0ld'],
        ['injectAtCaret', 'hello [[{"value":"x"}]]wor[[{"value":"y"}]]ld'],
    ]

    for (const [method, field] of twoCarets)
        test(`${method}() adds at the caret of the moment in the focused field, also after an earlier add saved another caret`, async ({ mount }) => {
            const t = await mount('<textarea>hello world</textarea>', el => new Tagify(el, { mode: 'mix' }))
            const add = value => t.run((tagify, [method, value]) => {
                method == 'addTags' ? tagify.addTags([value]) : tagify.injectAtCaret(tagify.createTagElem({ value }))
            }, [method, value])

            await t.caret({ text: 'hello ' })
            await add('x')
            await t.caret({ text: 'wor' })
            await add('y')

            await t.expectTags('x', 'y')
            await expect(t.original).toHaveValue(fieldValue(field))
        })

    // each row: the edit, its settings, and what is typed in the tag before addTags(). With the list shown, Tagify saves
    // the caret inside the text of the tag
    const whileEditing = [
        ['', {}, ''],
        [', after the suggestions were shown for it', { whitelist: ['ab', 'abc'], dropdown: { enabled: 0 } }, 'b'],
    ]

    for (const [edit, settings, typed] of whileEditing)
        test(`addTags() while a tag is being edited${edit} adds the tag outside that tag`, async ({ mount, page }) => {
            const t = await mount('<textarea>hello [[a]] world</textarea>', (el, settings) => new Tagify(el, { mode: 'mix', ...settings }), settings)

            await t.run(tagify => { tagify.editTag(tagify.getTagElms()[0]) })
            if (typed) {
                await page.keyboard.type(typed)
                await t.listReady()
            }
            await t.run(tagify => { tagify.addTags(['x']) })

            await expect.poll(() => t.run(tagify => tagify.value.map(tag => tag.value))).toContain('x')
            expect(await t.run(tagify => tagify.getTagElms().map(tag => tag.parentNode == tagify.DOM.input))).toEqual([true, true])
        })

    test('injectAtCaret() with a caret saved outside the field puts the node at the end of the text', async ({ mount, page }) => {
        const t = await mount('<textarea>hello</textarea><p>other text</p>', el => new Tagify(el, { mode: 'mix' }))

        await page.evaluate(() => getSelection().collapse(document.querySelector('p').firstChild, 2))
        await t.run(tagify => {
            tagify.setStateSelection()
            tagify.injectAtCaret(tagify.createTagElem({ value: 'x' }))
        })

        await t.expectTags('x')
        await expect(t.original).toHaveValue(fieldValue('hello[[{"value":"x"}]]'))
        await expect(page.locator('p')).toHaveText('other text')
    })

    test('adds the tag where the caret was when the field lost the focus', async ({ mount, page }) => {
        const t = await mount('<textarea>hello world</textarea><button>outside</button>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'hello ' })
        await page.getByRole('button', { name: 'outside' }).click()
        await t.run(tagify => { tagify.addTags(['x']) })

        await t.expectTags('x')
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"x"}]] world'))
        expect(await t.events('add')).toHaveLength(1)
    })

    test('#709 adds a tag at the end of a field that never had the focus', async ({ mount }) => {
        const t = await mount('<textarea>hello</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.run(tagify => { tagify.addTags([{ id: 'query.aa', title: 'query.aa', value: 'query.aa' }]) })

        await expect(t.input.locator(sel.tag)).toHaveCount(1)
        await t.expectTags('query.aa')
        // decision 47: right after the text, on the same line
        await expect(t.original).toHaveValue(fieldValue('hello[[{"id":"query.aa","title":"query.aa","value":"query.aa"}]]\u00a0'))
        expect(await t.events('add')).toHaveLength(1)
    })

    // each row: the tags given to addTags(), what is typed next, and the field afterwards. A tag given with a `prefix`
    // does not move the focus into the field, so nothing is typed after it
    const neverFocused = [
        ['two tags', ['x', 'y'], 'Z', 'hello[[{"value":"x"}]]\u00a0[[{"value":"y"}]]\u00a0Z'],
        ['a tag given with a `prefix`', [{ value: 'x', prefix: '@' }], '', 'hello[[{"value":"x","prefix":"@"}]]\u00a0'],
    ]

    for (const [given, tags, typed, field] of neverFocused)
        test(`adds ${given} right after the text of a field that never had the focus${typed ? ', and the typing goes on after them' : ''}`, async ({ mount, page }) => {
            const t = await mount('<textarea>hello</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/ }))

            await t.run((tagify, tags) => { tagify.addTags(tags) }, tags)
            if (typed) await page.keyboard.type(typed)

            await t.expectTags(...tags.map(tag => tag.value ?? tag))
            await expect(t.original).toHaveValue(fieldValue(field))
            expect(await t.events('add')).toHaveLength(tags.length)
        })

    // each row: the state of the field when addTags() is called, the prefix given with the tag, and how to get there
    for (const [state, prefix, prepare] of [
        ['a field that never had the focus', '@', () => {}],
        ['a field that never had the focus, with the second pattern character', '#', () => {}],
        ['a field in which plain text was just typed', '@', async (t, page) => { await t.caret('end'); await page.keyboard.type(' abc ') }],
    ]) {
        test(`adds a tag that is given with a \`prefix\` to ${state}`, async ({ mount, page }) => {
            const t = await mount('<textarea>hello</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@|#/ }))

            await prepare(t, page)
            await t.run((tagify, prefix) => { tagify.addTags([{ value: 'x', prefix }]) }, prefix)

            await expect(t.input.locator(sel.tag)).toHaveCount(1)
            await t.expectTags('x')
            expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'x', prefix }])
            // where the tag lands is the subject of #709 above: the field is checked for the tag only
            await expect(t.original).toHaveValue(containing(`[[{"value":"x","prefix":"${prefix}"}]]`))
            expect(await t.events('add')).toHaveLength(1)
        })
    }

    test('#1036 injectAtCaret() puts a tag at the end of a field that never had the focus', async ({ mount }) => {
        const t = await mount('<textarea>hello</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.run(tagify => { tagify.injectAtCaret(tagify.createTagElem({ value: 'x' })) })

        await expect(t.input.locator(sel.tag)).toHaveCount(1)
        await t.expectTags('x')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'x' }])
        await expect(t.original).toHaveValue(containing('[[{"value":"x"}]]'))
    })

    test('injectAtCaret() puts a tag at the caret of the focused field, and fires no "add"', async ({ mount }) => {
        const t = await mount('<textarea>hello world</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'hello ' })

        // the message differs per engine, the name does not
        const thrown = await t.run(tagify => { try { tagify.injectAtCaret(tagify.createTagElem({ value: 'x' })) } catch (error) { return error.name } })

        expect(thrown).toBeUndefined()
        await t.expectTags('x')
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"x"}]]world'))
        expect(await t.events('add')).toEqual([])
    })

    test('#1301 #1148 addMixTags() and then addTags() add both tags in that order', async ({ mount }) => {
        const t = await mount('<textarea>hello </textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/ }))

        await t.run(tagify => { tagify.addMixTags([{ value: 'foo' }]) })
        await t.run(tagify => { tagify.addTags([{ value: 'bar' }]) })

        await t.expectTags('foo', 'bar')
        await expect(t.original).toHaveValue(containing('[[{"value":"foo"}]] [[{"value":"bar"}]]'))
        expect(await t.events('add')).toHaveLength(2)
    })
})

test.describe('the suggestions', () => {
    test('#1372 open again for the pattern character typed right after a tag', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['aaa', 'bbb', 'ccc'], dropdown: { enabled: 0, position: 'text', highlightFirst: true } }))

        await t.caret('end')
        await page.keyboard.type('@')
        await listShown(t)
        await expect(t.suggestion('aaa')).toHaveClass(active)
        await page.keyboard.press('Enter')
        await t.expectTags('aaa')
        await listClosed(t)

        await page.keyboard.type('@')
        await listShown(t, 2)
        await expect(t.suggestions).toHaveText(['bbb', 'ccc'])
        await expect(t.suggestion('bbb')).toHaveClass(active)
        await page.keyboard.press('Enter')

        await expect.poll(() => t.run(tagify => tagify.value.length)).toBe(2)
        await t.expectTags('aaa', 'bbb')
        await expect(t.original).toHaveValue(containing('[[{"value":"bbb","prefix":"@"}]]'))
    })

    test('#874 a click on a suggestion replaces the pattern character "#" by the tag', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: /#/, whitelist: ['a', 'b'], dropdown: { enabled: 0 } }))

        await t.caret('end')
        await page.keyboard.type('#')
        await listShown(t)
        await expect(t.suggestions).toHaveText(['a', 'b'])
        await t.suggestion('a').click()

        await expect(t.dropdown).toBeHidden()
        await t.expectTags('a')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'a', prefix: '#' }])
        await expect(t.original).toHaveValue(containing('[[{"value":"a","prefix":"#"}]]'))
        await expect(t.original).not.toHaveValue(containing('#[['))
    })

    test('a pattern of two characters opens the list for each, and each tag keeps its own prefix', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@|#/, whitelist: ['kenny', 'kyle'], dropdown: { enabled: 0 } }))

        await t.caret('end')
        await page.keyboard.type('@')
        await listShown(t)
        await expect(t.suggestions).toHaveText(['kenny', 'kyle'])
        await t.suggestion('kenny').click()
        await listClosed(t)

        await page.keyboard.type('#')
        await listShown(t, 2)
        await expect(t.suggestions).toHaveText(['kyle'])
        await t.suggestion('kyle').click()

        await t.expectTags('kenny', 'kyle')
        // the no-break space after the last tag reaches the field with the next edit only
        await expect(t.original).toHaveValue(/^​?\[\[\{"value":"kenny","prefix":"@"\}\]\] \[\[\{"value":"kyle","prefix":"#"\}\]\] ?\n?$/)
    })

    // each case: what is typed in a fresh field, and the prefix and value the last "input" event reports
    const typed = [
        ['#ab', ['#', 'ab']],
        ['@x', ['@', 'x']],
    ]

    for (const [text, reported] of typed)
        test(`#134 the "input" event reports the prefix and the value typed after it: ${text}`, async ({ mount, page }) => {
            const t = await mount('<textarea></textarea>', el => {
                const tagify = new Tagify(el, { mode: 'mix', pattern: /@|#/, whitelist: ['a'] })

                window.inputs = []
                tagify.on('input', e => window.inputs.push([e.detail.prefix, e.detail.value]))

                return tagify
            })

            await t.caret('end')
            await page.keyboard.type(text)

            await expect.poll(() => page.evaluate(() => window.inputs.at(-1))).toEqual(reported)
            await t.expectTags()
            await expect(t.original).toHaveValue(fieldValue(text))
        })

    test('#186 without `enforceWhitelist`, the typed text is offered and Enter makes a tag of it', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['homer'], enforceWhitelist: false }))

        await t.caret('end')
        await page.keyboard.type('@zzz')
        await listShown(t)
        await expect(t.suggestions).toHaveText(['zzz'])
        await expect(t.suggestion('zzz')).toHaveClass(active)
        await page.keyboard.press('Enter')

        await t.expectTags('zzz')
        expect((await t.events('add')).map(event => event.data)).toEqual([{ value: 'zzz', prefix: '@' }])
        await expect(t.original).toHaveValue(containing('[[{"value":"zzz","prefix":"@"}]]'))
    })

    test('#429 with an empty whitelist and `duplicates`, the typed text is offered and Enter makes a tag of it', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, {
            mode: 'mix', pattern: /#/, whitelist: [], enforceWhitelist: false, duplicates: true, dropdown: { enabled: 2, position: 'text', highlightFirst: true },
        }))

        await t.caret('end')
        await page.keyboard.type('#foo')
        await listShown(t)
        await expect(t.suggestion('foo')).toHaveClass(active)
        await page.keyboard.press('Enter')

        await t.expectTags('foo')
        expect(await t.events('add')).toHaveLength(1)
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'foo', prefix: '#' }])
        await expect(t.original).toHaveValue(containing('[[{"value":"foo","prefix":"#"}]]'))
    })

    test('#444 the typed text comes first and highlighted, so Enter makes a tag of it and not of a longer match', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /#/, whitelist: ['testing'], enforceWhitelist: false, dropdown: { enabled: 1, highlightFirst: true } }))

        await t.caret('end')
        await page.keyboard.type('#test')
        await listShown(t)
        await expect(t.suggestions).toHaveText(['test', 'testing'])
        await expect(t.suggestions.first()).toHaveClass(active)
        await page.keyboard.press('Enter')

        await t.expectTags('test')
        await expect(t.original).toHaveValue(containing('[[{"value":"test","prefix":"#"}]]'))
    })

    test('#1480 Enter on a suggestion makes the tag and no line break', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['kenny'], dropdown: { enabled: 1, position: 'text', highlightFirst: true } }))

        await t.caret('end')
        await page.keyboard.type('hi @kenny')
        await listShown(t)
        await expect(t.suggestions.first()).toHaveClass(active)
        await page.keyboard.press('Enter')

        await t.expectTags('kenny')
        await expect(t.original).toHaveValue(containing('[[{"value":"kenny","prefix":"@"}]]'))
        await expect(t.original).not.toHaveValue(/\n[^]/)
        // the only <br> is the one Tagify keeps at the end
        expect(await t.run(tagify => {
            const breaks = tagify.DOM.input.querySelectorAll('br')

            return breaks.length == 1 && breaks[0] == tagify.DOM.input.lastChild
        })).toBe(true)
    })
})

test.describe('pasting', () => {
    // each case: the pasted text, the tags it makes, and the field afterwards
    const pasted = [
        ['hi @kenny, bye', ['kenny'], 'hi [[{"value":"kenny","prefix":"@"}]], bye'],
        ['hi @kennyX bye', [], 'hi @kennyX bye'],
        ['@kenny @zzz @Stan.', ['kenny', 'stan'], '[[{"value":"kenny","prefix":"@"}]] @zzz [[{"value":"stan","prefix":"@"}]].'],
    ]

    for (const [text, tags, field] of pasted)
        test(`with \`pasteAsTags\`, a whitelisted value after the pattern character becomes a tag: ${text}`, async ({ mount }) => {
            const t = await mount('<textarea></textarea>',
                el => new Tagify(el, { mode: 'mix', pattern: /@/, pasteAsTags: true, whitelist: ['kenny', 'kyle', 'stan'], dropdown: { enabled: 0 } }))

            await t.caret('end')
            await t.paste(text)

            await t.expectTags(...tags)
            await expect(t.original).toHaveValue(fieldValue(field, { zws: true }))
        })

    test('without `pasteAsTags` (the default in mix mode), the pasted text is inserted as it is at the caret', async ({ mount }) => {
        const t = await mount('<textarea>start </textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['kenny', 'kyle', 'stan'], dropdown: { enabled: 0 } }))

        await t.caret('end')
        await t.paste('hi @kenny, bye')

        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('start hi @kenny, bye'))
        expect(await t.events('paste')).toHaveLength(1)
    })

    test('with `pasteAsTags`, a pattern character that directly follows a letter makes no tag', async ({ mount }) => {
        const t = await mount('<textarea></textarea>', mix, { pasteAsTags: true })

        await t.caret('end')
        await t.paste('hi a@kenny bye')

        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('hi a@kenny bye'))
    })

    test('with `pasteAsTags` and a `pattern` given as a string, a whitelisted value after the pattern character becomes a tag', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: '@', pasteAsTags: true, whitelist: ['kenny'] }))

        await t.caret('end')

        // the page froze here once (the search for the pattern never ended). Should that come back, the test must
        // not wait until it times out: it waits 3 s and fails by assertion
        const pasted = (async () => {
            await t.paste('hi @kenny, bye')

            return t.run(tagify => tagify.getCleanValue())
        })().catch(error => `the page is gone: ${error.message}`)
        const frozen = new Promise(resolve => setTimeout(resolve, 3000, 'the page did not answer within 3 s'))

        expect(await Promise.race([pasted, frozen])).toEqual([{ value: 'kenny', prefix: '@' }])
        await expect(t.original).toHaveValue(containing('hi [[{"value":"kenny","prefix":"@"}]], bye'))
    })
})

test.describe('typing after the pattern character', () => {
    test('#425 a value with a space becomes one tag', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: /#/, whitelist: [], dropdown: { enabled: 1, highlightFirst: true } }))

        await t.caret('end')
        await page.keyboard.type('#Tagify js')
        await listShown(t)
        await expect(t.suggestion('Tagify js')).toHaveClass(active)
        await page.keyboard.press('Enter')

        await t.expectTags('Tagify js')
        await expect(t.original).toHaveValue(containing('[[{"value":"Tagify js","prefix":"#"}]]'))
    })

    test('#324 with the default `dropdown.enabled`, the list opens only after two characters', async ({ mount, page }) => {
        const t = await mount('<textarea>some text</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@|#/, whitelist: ['homer', 'bart'] }))

        await t.input.click()
        expect(await t.events('dropdown:show')).toEqual([])

        await page.keyboard.press('Control+End')
        await page.keyboard.type(' @')
        expect(await t.events('dropdown:show')).toEqual([])

        await page.keyboard.type('h')
        expect(await t.events('dropdown:show')).toEqual([])

        await page.keyboard.type('o')
        await listShown(t)
        await expect(t.suggestions).toHaveText(['ho', 'homer'])

        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('some text @ho'))
    })

    test('#687 a value that is the start of a whitelisted one opens the list without an error', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['jimmy', 'homer'] }))

        await t.caret('end')
        await page.keyboard.type('@jimm')

        await listShown(t)
        await expect(t.suggestions).toHaveText(['jimm', 'jimmy'])
        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('@jimm'))
    })

    test('#404 a suggestion clicked after the caret was moved back into the typed text still replaces it', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['homer', 'bart'], dropdown: { enabled: 1 } }))

        await t.caret('end')
        await page.keyboard.type('hello @ho')
        await listShown(t)
        await expect(t.suggestion('homer')).toBeVisible()
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.press('ArrowLeft')
        await t.suggestion('homer').click()

        await t.expectTags('homer')
        await expect(t.original).toHaveValue(containing('[[{"value":"homer","prefix":"@"}]]'))
        await expect(t.original).not.toHaveValue(containing('@ho'))
    })

    test('#1334 ArrowDown without the pattern character opens no list', async ({ mount, page }) => {
        const t = await mount('<textarea>hello</textarea>', el => new Tagify(el, { mode: 'mix', whitelist: ['a', 'b'] }))

        await t.caret('end')
        await page.keyboard.press('ArrowDown')

        expect(await t.events('dropdown:show')).toEqual([])
        await expect(t.dropdown).toHaveCount(0)
        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('hello'))
    })

    test('#1329 Enter at the end of the text makes a line break and edits no tag', async ({ mount, page }) => {
        const t = await mount('<textarea>[[{"value":"a"}]] hello</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await clickText(t, 'hello')
        await page.keyboard.press('Control+End')
        await page.keyboard.press('Enter')
        await page.keyboard.type('x')

        await t.expectTags('a')
        // not the exact value: in Firefox Enter makes two line breaks
        await expect(t.original).toHaveValue(/hello\n+x/)
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        expect(await t.events('edit:start')).toEqual([])
    })

    test('#185 with `duplicates: false`, a whitelisted value that is a tag already is not offered', async ({ mount, page }) => {
        const t = await mount('<textarea>[[Homer]] and </textarea>', el => new Tagify(el, {
            mode: 'mix', pattern: /@|#/, whitelist: ['Homer', 'Bart'], enforceWhitelist: true, duplicates: false, dropdown: { enabled: 1 },
        }))

        await t.caret('end')
        await page.keyboard.type('#Ho')

        expect(await t.events('dropdown:show')).toEqual([])
        await t.expectTags('Homer')
        await expect(t.original).toHaveValue(containing('#Ho'))
    })

    // the row types "#Ba" after two Backspaces in the field of the test above; in a fresh field it does not depend on timing
    test('#185 with `duplicates: false`, a whitelisted value that is no tag yet is offered alone', async ({ mount, page }) => {
        const t = await mount('<textarea>[[Homer]] and </textarea>', el => new Tagify(el, {
            mode: 'mix', pattern: /@|#/, whitelist: ['Homer', 'Bart'], enforceWhitelist: true, duplicates: false, dropdown: { enabled: 1 },
        }))

        await t.caret('end')
        await page.keyboard.type('#Ba')

        await listShown(t)
        await expect(t.suggestions).toHaveText(['Bart'])
        await t.expectTags('Homer')
        await expect(t.original).toHaveValue(containing('#Ba'))
    })

    test('#366 with `duplicates: true`, a whitelisted value that is a tag already is still offered', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] </textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, duplicates: true, whitelist: ['a', 'b'], dropdown: { enabled: 0 } }))

        await t.caret('end')
        await page.keyboard.type('@')
        await listShown(t)

        await expect(t.suggestions).toHaveText(['a', 'b'])
    })

    test('with `enforceWhitelist`, a value outside the whitelist opens no list and becomes no tag', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['homer'], enforceWhitelist: true }))

        await t.caret('end')
        await page.keyboard.type('@zzz')

        expect(await t.events('dropdown:show')).toEqual([])
        await t.expectTags()
        await expect(t.input).toHaveText('@zzz')
        await expect(t.original).toHaveValue(fieldValue('@zzz'))
    })

    test('#258 `transformTag` changes the tag made of a suggestion', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, {
            mode: 'mix', pattern: /@/, whitelist: ['homer'], enforceWhitelist: true, transformTag: d => { d.value = d.value.toUpperCase() },
        }))

        await t.caret('end')
        await page.keyboard.type('@ho')
        await listShown(t)
        await expect(t.suggestion('homer')).toHaveClass(active)
        await page.keyboard.press('Enter')

        await t.expectTags('HOMER')
        await expect(t.original).toHaveValue(containing('"value":"HOMER"'))
    })

    test('#487 tags made before and after the text keep the order of the text', async ({ mount, page }) => {
        const t = await mount('<textarea>is greater than</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /#/, whitelist: ['a', 'b'], dropdown: { enabled: 1, highlightFirst: true } }))

        await t.input.click()
        await page.keyboard.press('End')
        await page.keyboard.type(' #b')
        await listShown(t)
        await expect(t.suggestions.first()).toHaveClass(active)
        await page.keyboard.press('Enter')
        await listClosed(t)

        await page.keyboard.press('Home')
        await page.keyboard.type('#a')
        await listShown(t, 2)
        await expect(t.suggestions.first()).toHaveClass(active)
        await page.keyboard.press('Enter')

        // not t.expectTags(): `tagify.value` keeps the order of insertion, which is not decided
        await expect(t.tags).toHaveText(['a', 'b'])
        await expect(t.original).toHaveValue(/\[\[\{"value":"a","prefix":"#"\}\]\][^]*is greater than[^]*\[\[\{"value":"b","prefix":"#"\}\]\]/)
    })

    // each way to put the caret after the last tag
    const ways = [
        ['a click on the text and Control+End', async t => { await clickText(t, 'some text'); await t.page.keyboard.press('Control+End') }],
        ['a click at the right end of the input', async t => {
            const box = await t.input.boundingBox()

            await t.input.click({ position: { x: box.width - 2, y: box.height / 2 } })
        }],
    ]

    for (const [how, putCaret] of ways)
        test(`#532 #451 after ${how}, the text typed lands after the last tag`, async ({ mount, page }) => {
            const t = await mount('<textarea>some text [[a]]</textarea>', el => new Tagify(el, { mode: 'mix', whitelist: ['a'] }))

            await putCaret(t)
            await page.keyboard.type('xyz')

            await t.expectTags('a')
            await expect(t.original).toHaveValue(fieldValue('some text [[{"value":"a"}]]xyz'))
        })
})

test.describe('#1780 in a shadow root', () => {
    const settings = { whitelist: ['kenny', 'kyle'], dropdown: { enabled: 0 } }

    // the caret after the first `offset` characters of the text. Not t.caret(), which places none in a shadow root in WebKit
    const caretAt = (t, offset) => t.run(({ DOM: { input } }, offset) => {
        input.focus()
        getSelection().collapse(input.firstChild, offset)
    }, offset)

    // each row: how the suggestion is chosen
    for (const [how, choose] of [
        ['Enter', t => t.page.keyboard.press('Enter')],
        ['a click', t => t.suggestion('kenny').click()],
    ])
        test(`typing the pattern opens the list at the caret, and ${how} puts the tag in the place of the typed text`, async ({ mount, page }) => {
            const t = await mount('<div id="host"></div><textarea>one two</textarea>', mixInShadowRoot, { ...settings, enforceWhitelist: true })

            await caretAt(t, 4)
            await page.keyboard.type('@k')
            await listShown(t)
            await expect.poll(() => activeSuggestion(t)).toBe('kenny')
            expect(await t.run(({ DOM }) => DOM.dropdown.getAttribute('position'))).toBe('text')
            await choose(t)

            await t.expectTags('kenny')
            await expect(t.original).toHaveValue(/^one \[\[\{"value":"kenny","prefix":"@"\}\]\]\s?two\s*$/)
        })

    test('after a click in the field, the keys choose from the list', async ({ mount, page }) => {
        const t = await mount('<div id="host"></div><textarea>one </textarea>', mixInShadowRoot, { ...settings, enforceWhitelist: true })

        await t.input.click()
        await page.keyboard.type('@k')
        await listShown(t)
        await expect.poll(() => activeSuggestion(t)).toBe('kenny')
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')

        await t.expectTags('kyle')
        await expect(t.original).toHaveValue(/^one \[\[\{"value":"kyle","prefix":"@"\}\]\]\s*$/)
    })

    // each row: what leaves the list closed, settings, what the user does after typing the value
    for (const [what, more, act] of [
        ['with the list turned off', { dropdown: { enabled: false } }, () => {}],
        ['after Escape closed the list', {}, async t => { await listShown(t); await t.settled(() => {}); await t.page.keyboard.press('Escape'); await listClosed(t) }],
    ])
        test(`${what}, addTags() puts the tag in the place of the typed text`, async ({ mount, page }) => {
            const t = await mount('<div id="host"></div><textarea>one two</textarea>', mixInShadowRoot, { ...settings, ...more })

            await caretAt(t, 4)
            await page.keyboard.type('@ke')
            await act(t)
            await t.settled(tagify => { tagify.addTags(['kenny']) })

            await t.expectTags('kenny')
            await expect(t.original).toHaveValue(/^one \[\[\{"value":"kenny","prefix":"@"\}\]\]\s?two\s*$/)
        })

    test('a delimiter typed after a value makes it a tag in its place', async ({ mount, page }) => {
        const t = await mount('<div id="host"></div><textarea>one two</textarea>', mixInShadowRoot, { ...settings, delimiters: ',' })

        await caretAt(t, 4)
        await page.keyboard.type('@foo,')

        await t.expectTags('foo')
        await expect(t.original).toHaveValue(fieldValue('one [[{"value":"foo","prefix":"@"}]],two'))
    })

    test('after Escape closed the list, typing on keeps it closed', async ({ mount, page }) => {
        const t = await mount('<div id="host"></div><textarea>one two</textarea>', mixInShadowRoot, settings)

        await caretAt(t, 4)
        await page.keyboard.type('@k')
        await listShown(t)
        await t.settled(() => {})
        await page.keyboard.press('Escape')
        await t.forgetEvents()
        await page.keyboard.type('e')

        expect(await t.events('input')).toHaveLength(1)
        expect(await t.events('dropdown:show')).toEqual([])
    })

    test('addTags() adds the tag at the caret, also when it moved since the last tag was added', async ({ mount }) => {
        const t = await mount('<div id="host"></div><textarea>one two</textarea>', mixInShadowRoot, settings)

        await caretAt(t, 7)
        await t.run(tagify => { tagify.addTags(['a']) })
        await caretAt(t, 4)
        await t.run(tagify => { tagify.addTags(['b']) })

        await expect(t.original).toHaveValue(/^one \[\[\{"value":"b"\}\]\]\s?two\[\[\{"value":"a"\}\]\]\s*$/)
    })

    // each row: where the caret is, the text, how it gets there, and the field after Enter and "y"
    for (const [where, text, placeCaret, field] of [
        ['after typed text', 'one two', async t => { await caretAt(t, 4); await t.page.keyboard.type('x') }, 'one x\nytwo'],
        ['right after a tag', 'one [[a]] two', t => t.run(({ DOM: { input } }) => { input.focus(); getSelection().collapse(input, 2) }), 'one [[{"value":"a"}]]\ny two'],
    ])
        test(`#1795 Enter ${where} makes a line break in the field, not in the page`, async ({ mount, page }) => {
            const t = await mount(`<div id="host"></div><textarea>${text}</textarea>`, mixInShadowRoot, settings)

            await placeCaret(t)
            await page.keyboard.press('Enter')
            await page.keyboard.type('y')

            await expect(t.original).toHaveValue(fieldValue(field))
            await expect(page.locator('body > br')).toHaveCount(0)
        })
})

test.describe('the initial value and the whitelist', () => {
    // each case: the setting, the tags, the text of the input and the field
    const duplicates = [
        [true, ['a', 'a'], 'a and a', '[[{"value":"a"}]] and [[{"value":"a"}]]'],
        [false, ['a'], 'a and [[a]]', '[[{"value":"a"}]] and [[a]]'],
    ]

    for (const [setting, tags, text, field] of duplicates)
        test(`#339 with \`duplicates: ${setting}\`, a repeated tag in the initial value`, async ({ mount }) => {
            const t = await mount('<textarea>[[a]] and [[a]]</textarea>', (el, duplicates) => new Tagify(el, { mode: 'mix', whitelist: ['a'], duplicates }), setting)

            await t.expectTags(...tags)
            await expect(t.input).toHaveText(text)
            await expect(t.original).toHaveValue(field)
        })

    // each case: whether `enforceWhitelist` is set, the tags, and the field
    const enforced = [
        [false, ['a', 'zzz'], '[[{"value":"a"}]] [[{"value":"zzz"}]]'],
        [true, ['a'], '[[{"value":"a"}]] [[zzz]]'],
    ]

    for (const [enforce, tags, field] of enforced)
        test(`a value outside the whitelist in the initial value, with \`enforceWhitelist: ${enforce}\``, async ({ mount }) => {
            const t = await mount('<textarea>[[a]] [[zzz]]</textarea>',
                (el, enforce) => new Tagify(el, { mode: 'mix', whitelist: ['a'], ...(enforce ? { enforceWhitelist: true } : {}) }), enforce)

            await t.expectTags(...tags)
            await expect(t.original).toHaveValue(field)
        })

    test('a tag whose text differs from its value shows the text, also when chosen from the suggestions', async ({ mount, page }) => {
        const t = await mount('<textarea>hi [[{"value":"1","text":"Kenny"}]] </textarea>', el => new Tagify(el, {
            mode: 'mix', pattern: /@/, tagTextProp: 'text', whitelist: [{ value: '1', text: 'Kenny' }, { value: '2', text: 'Kyle' }], dropdown: { enabled: 1, mapValueTo: 'text' },
        }))

        await expect(t.tags).toHaveText(['Kenny'])

        await t.caret('end')
        await page.keyboard.type('@ky')
        await listShown(t)
        await t.suggestion('Kyle').click()

        // not t.expectTags(): it compares the text of the tags with their values
        await expect(t.tags).toHaveText(['Kenny', 'Kyle'])
        await expect.poll(() => t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '1', text: 'Kenny' }, { value: '2', text: 'Kyle', prefix: '@' }])
        await expect(t.original).toHaveValue(containing('[[{"value":"1","text":"Kenny"}]]'))
        await expect(t.original).toHaveValue(containing('"text":"Kyle"'))
    })
})

test('#1214 an edited tag of a mix field is accepted', async ({ mount, page }) => {
    const t = await mount('<textarea>hi [[{"value":"homer"}]]</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/ }))

    await t.tag('homer').dblclick()
    await expect(t.scope.locator(sel.tagEditing)).toHaveCount(1)
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')

    await t.expectTags('homerx')
    await expect(t.invalidTags).toHaveCount(0)
    expect(await t.events('invalid')).toEqual([])
    await expect(t.original).toHaveValue(containing('"value":"homerx"'))
})

test('#434 a space and Backspace after two tags with a prefix in their template keep the tags and open no list', async ({ mount, page }) => {
    const t = await mount('<textarea></textarea>', el => new Tagify(el, {
        mode: 'mix', pattern: /#/, whitelist: ['a', 'b'], dropdown: { enabled: 1 },
        templates: {
            // the default template, with the prefix printed before the value
            tag(tagData, { settings: _s }) {
                return `<tag title="${tagData.value}" contenteditable='false' tabIndex="-1" class="${_s.classNames.tag} ${tagData.class || ''}" ${this.getAttributes(tagData)}>
                    <x title='' tabIndex="-1" class="${_s.classNames.tagX}" role='button' aria-label='remove tag'></x>
                    <div><span class="${_s.classNames.tagText}">${tagData.prefix || ''}${tagData.value}</span></div>
                </tag>`
            },
        },
    }))

    await t.caret('end')
    await page.keyboard.type('#a')
    await listShown(t)
    await expect(t.suggestions.first()).toHaveClass(active)
    await page.keyboard.press('Enter')
    await listClosed(t)
    await caretAfterTag(t, '#a')

    await page.keyboard.type('#b')
    await listShown(t, 2)
    await expect(t.suggestions.first()).toHaveClass(active)
    await page.keyboard.press('Enter')
    await listClosed(t)
    await caretAfterTag(t, '#b')
    await t.forgetEvents()

    await page.keyboard.type(' ')
    await page.keyboard.press('Backspace')

    // not t.expectTags(): the text of the tags has the prefix, their values do not
    await expect(t.tags).toHaveText(['#a', '#b'])
    expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['a', 'b'])
    expect(await t.events('dropdown:show')).toEqual([])
    await expect(t.original).toHaveValue(containing('[[{"value":"a","prefix":"#"}]]'))
    await expect(t.original).toHaveValue(containing('[[{"value":"b","prefix":"#"}]]'))
})

test('#1000 content wrapped in an element by the browser stays in the field', async ({ mount }) => {
    const t = await mount('<textarea>hello world</textarea>', el => new Tagify(el, { mode: 'mix' }))

    // what the browser's "Writing Direction" menu makes of the content
    await t.run(tagify => {
        tagify.DOM.input.innerHTML = '<div style="direction: rtl;">hello world</div>'
        tagify.DOM.input.firstChild.dispatchEvent(new Event('input', { bubbles: true }))
    })

    // after Tagify's delayed update
    expect(await t.settled(tagify => tagify.DOM.originalInput.value)).toContain('hello world')
    await t.expectTags()
    await expect(t.original).toHaveValue(containing('hello world'))
})

// each row: the keys pressed at the end of "abc", and what the field then holds
for (const [keys, value] of [[['d'], 'abcd'], [['Enter'], 'abc\n'], [['Enter', 'd'], 'abc\nd']])
    test(`#1471 #983 ${keys.join(' and ')} at the end of "abc" saves ${JSON.stringify(value)}, without a line break of Tagify`, async ({ mount, page }) => {
        const t = await mount('<textarea>abc</textarea>', mix)

        await t.caret('end')
        for (const key of keys) await page.keyboard.press(key)

        expect(await t.settled(tagify => tagify.DOM.originalInput.value)).toBe(value)
    })

test('#1471 a field that is loaded from its own value and changed, twice, gets no empty line', async ({ mount }) => {
    const t = await mount('<textarea>hi [[a]]</textarea>', mix)

    for (const value of ['b', 'c'])
        await t.run((tagify, value) => {
            tagify.loadOriginalValues(tagify.DOM.originalInput.value)
            tagify.replaceTag(tagify.getTagElms()[0], { value })
        }, value)

    expect(await t.settled(tagify => tagify.DOM.originalInput.value)).toBe('hi [[{"value":"c"}]]')
})

test('#1471 text that is typed and deleted again fires no "change" on the blur', async ({ mount, page }) => {
    const t = await mount('<textarea>abc</textarea><button>outside</button>', mix)

    await t.caret('end')
    await page.keyboard.type('d')
    // each key is saved 10 ms later
    await expect(t.original).toHaveValue(/^abcd/)
    await page.keyboard.press('Backspace')
    await expect(t.original).toHaveValue(/^abc\n?$/)
    await page.locator('button').focus()

    expect(await t.changes()).toEqual([])
})

// each row: where the tag is, and the text. Tagify puts a zero-width space before such a tag
for (const [where, text] of [['starts the field', '[[a]] x'], ['starts a line', 'hi\n[[a]] x'], ['follows another tag', 'hi [[a]][[b]] x']])
    test(`text that is typed and deleted again in a field where a tag ${where} fires no "change" on the blur`, async ({ mount, page }) => {
        const t = await mount(`<textarea>${text}</textarea><button>outside</button>`, mix)

        await t.caret('end')
        await page.keyboard.type('d')
        await expect(t.original).toHaveValue(/ xd$/)
        await page.keyboard.press('Backspace')
        await expect(t.original).toHaveValue(/ x$/)
        await page.locator('button').focus()

        expect(await t.changes()).toEqual([])

        // a letter that stays does fire it
        await t.caret('end')
        await page.keyboard.type('d')
        await expect(t.original).toHaveValue(/ xd$/)
        await page.locator('button').focus()

        expect(await t.changes()).toEqual([await t.original.inputValue()])
    })

test('text before a tag that is deleted and typed again fires no "change" on the blur', async ({ mount, page }) => {
    const t = await mount('<textarea>h [[a]]</textarea><button>outside</button>', mix)

    await t.caret('start')
    await page.keyboard.press('Delete')
    await page.keyboard.press('Delete')
    await expect(t.original).toHaveValue(/^\u200B?\[\[/)
    await page.keyboard.type('h ')
    await expect(t.original).toHaveValue(/^h \u200B?\[\[/)
    await page.locator('button').focus()

    expect(await t.changes()).toEqual([])
})

test('#986 bold and italic keys add no markup to the field and lose no text', async ({ mount, page }) => {
    const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix' }))

    await t.caret('end')
    await page.keyboard.type('hello world')
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('ControlOrMeta+b')
    await page.keyboard.press('ControlOrMeta+i')
    await page.keyboard.press('End')
    await page.keyboard.type('!')

    await t.expectTags()
    await expect.poll(async () => (await t.original.inputValue()).trim()).toBe('hello world!')
})

test.describe('Chrome on Android', () => {
    test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36' })

    test('#1154 Backspace on all the selected text deletes it without an error', async ({ mount, page, browserName }) => {
        test.skip(browserName != 'chromium', 'the code path needs a Chrome-on-Android user agent, so the test is for chromium only')

        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('end')
        await page.keyboard.type('abc')
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('Backspace')

        await expect(t.input).toHaveText('')
        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue(''))
    })

    test('#1687 Backspace on the first character of a line keeps the line break', async ({ mount, page, browserName }) => {
        test.skip(browserName != 'chromium', 'the code path needs a Chrome-on-Android user agent, so the test is for chromium only')

        const t = await mount('<textarea>a</textarea>', el => new Tagify(el, { mode: 'mix', backspace: 'edit' }))

        await t.caret('end')
        await page.keyboard.press('Enter')
        await page.keyboard.type('xy')
        await t.caret({ text: 'xy', offset: 1 })
        await page.keyboard.press('Backspace')
        await t.settled(() => {})

        await expect(t.original).toHaveValue(fieldValue('a\ny'))
    })

    // each row: the keys pressed with the caret right after the tag
    for (const keys of [['Delete'], ['Shift+ArrowRight', 'Backspace']])
        test(`#1687 with \`backspace: 'edit'\`, ${keys.join(' and ')} right after a tag keeps the tag`, async ({ mount, page, browserName }) => {
            test.skip(browserName != 'chromium', 'the code path needs a Chrome-on-Android user agent, so the test is for chromium only')

            const t = await mount('<textarea>[[a]] xy</textarea>', el => new Tagify(el, { mode: 'mix', backspace: 'edit' }))

            await t.caret({ text: ' xy', offset: 0 })
            for (const key of keys) await page.keyboard.press(key)

            await expect(t.original).toHaveValue(containing('[[{"value":"a"}]]xy'))
            await t.expectTags('a')
        })

    // the keyboard on the screen: Chrome deletes, but does not say which key was pressed
    const screenBackspace = async page => {
        const cdp = await page.context().newCDPSession(page)
        await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Unidentified', windowsVirtualKeyCode: 229, commands: ['deleteBackward'] })
        await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Unidentified', windowsVirtualKeyCode: 229 })
    }

    // the same, but Chrome deletes nothing, as it does on a phone right after a tag (#628). Only the events show it here
    const screenBackspaceInVain = page => page.evaluate(() => ['beforeinput', 'input'].forEach(type =>
        document.activeElement.dispatchEvent(new InputEvent(type, { inputType: 'deleteContentBackward', bubbles: true }))))

    test('#1692 Backspace on the character after a tag keeps the tag', async ({ mount, page, browserName }) => {
        test.skip(browserName != 'chromium', 'the code path needs a Chrome-on-Android user agent, so the test is for chromium only')

        const t = await mount('<textarea>z [[a]][[b]]x w</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'x', offset: 1 })
        await screenBackspace(page)

        await expect(t.original).toHaveValue(containing(']] w'))
        await t.expectTags('a', 'b')
        expect(await t.events('remove')).toEqual([])
    })

    test('#1692 right after a tag, Backspace of a keyboard that reports its keys removes the tag and no text', async ({ mount, page, browserName }) => {
        test.skip(browserName != 'chromium', 'the code path needs a Chrome-on-Android user agent, so the test is for chromium only')

        const t = await mount('<textarea>z [[a]]x</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'x', offset: 0 })
        await page.keyboard.press('Backspace')

        await expect(t.original).toHaveValue(fieldValue('z x'))
        await t.expectTags()
        expect((await t.events('remove')).map(({ data }) => data.value)).toEqual(['a'])
    })

    test('#1692 a character that a program deletes after a tag leaves the tag', async ({ mount, page, browserName }) => {
        test.skip(browserName != 'chromium', 'the code path needs a Chrome-on-Android user agent, so the test is for chromium only')

        const t = await mount('<textarea>z [[a]] w</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: ' w', offset: 0 })
        await page.keyboard.type('x')
        await page.evaluate(() => document.execCommand('delete')) // Chrome fires no "beforeinput" for it

        await expect(t.original).toHaveValue(fieldValue('z [[{"value":"a"}]] w'))
        await t.expectTags('a')
    })

    test("#1692 with `backspace: 'edit'`, Backspace on the character after a tag edits no tag", async ({ mount, page, browserName }) => {
        test.skip(browserName != 'chromium', 'the code path needs a Chrome-on-Android user agent, so the test is for chromium only')

        const t = await mount('<textarea>[[a]]x w</textarea>', el => new Tagify(el, { mode: 'mix', backspace: 'edit' }))

        await t.caret({ text: 'x', offset: 1 })
        await screenBackspace(page)

        await expect(t.original).toHaveValue(containing(']] w'))
        expect(await t.events('edit:start')).toEqual([])
    })

    test('#1692 `backspace: false` keeps the tag before the caret, with a keyboard that reports its keys', async ({ mount, page, browserName }) => {
        test.skip(browserName != 'chromium', 'the code path needs a Chrome-on-Android user agent, so the test is for chromium only')

        const t = await mount('<textarea>z [[a]]x</textarea>', el => new Tagify(el, { mode: 'mix', backspace: false }))

        await t.caret({ text: 'x', offset: 0 })
        await page.keyboard.press('Backspace')

        expect(await t.events('keydown')).toHaveLength(1)
        await t.expectTags('a')
    })

    test.describe('when Chrome deletes nothing right after a tag', () => {
        test.beforeEach(({ browserName }) => {
            test.skip(browserName != 'chromium', 'the code path needs a Chrome-on-Android user agent, so the test is for chromium only')
        })

        test('#628 #1692 the tag is removed, with one "remove", and the caret goes to its place', async ({ mount, page }) => {
            const t = await mount('<textarea>z [[a]]x</textarea>', el => new Tagify(el, { mode: 'mix' }))

            await t.caret({ text: 'x', offset: 0 })
            await screenBackspaceInVain(page)

            await t.expectTags()
            expect((await t.events('remove')).map(({ data }) => data.value)).toEqual(['a'])

            await page.keyboard.type('k')
            await expect(t.original).toHaveValue(fieldValue('z kx'))
        })

        test('a readonly tag stays, and the caret goes before it', async ({ mount, page }) => {
            const t = await mount('<textarea>z [[{"value":"a","readonly":true}]]x</textarea>', el => new Tagify(el, { mode: 'mix' }))

            await t.caret({ text: 'x', offset: 0 })
            await screenBackspaceInVain(page)
            await t.settled(() => {})
            await page.keyboard.type('k')

            await expect(t.original).toHaveValue(containing('z k[['))
        })

        test("with `backspace: 'edit'` the tag is edited", async ({ mount, page }) => {
            const t = await mount('<textarea>z [[a]]x</textarea>', el => new Tagify(el, { mode: 'mix', backspace: 'edit' }))

            await t.caret({ text: 'x', offset: 0 })
            await screenBackspaceInVain(page)

            expect(await t.events('edit:start')).toHaveLength(1)
            await t.expectTags('a')
        })

        test('#1692 with `backspace: false` the tag stays', async ({ mount, page }) => {
            const t = await mount('<textarea>z [[a]]x</textarea>', el => new Tagify(el, { mode: 'mix', backspace: false }))

            await t.caret({ text: 'x', offset: 0 })
            await screenBackspaceInVain(page)

            expect(await t.events('keydown')).toHaveLength(1)
            await t.expectTags('a')
        })

        // each row: what the user does before the hook answers
        for (const { action, backspace, act, expected } of [
            { action: 'text typed', backspace: false, act: page => page.keyboard.type('k'), expected: 'z [[{"value":"a"}]]kx' },
            { action: 'a click on another field', backspace: true, act: page => page.locator('#next').click(), expected: 'z x' },
        ])
            test(`#1692 with \`backspace: ${backspace}\`, and ${action} before \`beforeKeyDown\` answers, the setting and the focus hold`, async ({ mount, page }) => {
                const t = await mount('<textarea>z [[a]]x</textarea><input id="next">', (el, backspace) => new Tagify(el, {
                    mode: 'mix',
                    backspace,
                    hooks: { beforeKeyDown: () => new Promise(resolve => { window.answers = [...(window.answers || []), resolve] }) },
                }), backspace)

                await t.caret({ text: 'x', offset: 0 })
                await screenBackspaceInVain(page)
                await act(page)
                const focused = await page.evaluate(() => document.activeElement.id)
                await page.evaluate(() => window.answers.forEach(answer => answer()))
                await t.settled(() => {})

                await expect(t.original).toHaveValue(fieldValue(expected))
                expect(await page.evaluate(() => document.activeElement.id)).toBe(focused)
            })

        test('#1692 a dialog of `beforeRemoveTag` keeps the focus, and the tag stays when the hook rejects', async ({ mount, page }) => {
            const t = await mount('<textarea>z [[a]]x</textarea><button id="keep">', el => new Tagify(el, {
                mode: 'mix',
                hooks: {
                    beforeRemoveTag: () => new Promise((_, reject) => {
                        const button = document.querySelector('#keep')
                        button.focus()
                        button.onclick = () => { button.remove(); reject() }
                    })
                },
            }))

            await t.caret({ text: 'x', offset: 0 })
            await screenBackspaceInVain(page)
            await t.settled(() => {})
            await expect(page.locator('#keep')).toBeFocused()

            await page.locator('#keep').click()
            await t.caret({ text: 'x', offset: 0 })
            await page.keyboard.type('k')

            await expect(t.original).toHaveValue(fieldValue('z [[{"value":"a"}]]kx'))
        })

        test('#1692 for a tag that is already being removed, `beforeRemoveTag` is not asked again', async ({ mount, page }) => {
            const t = await mount('<textarea>z [[a]]x</textarea>', el => new Tagify(el, {
                mode: 'mix',
                hooks: { beforeRemoveTag: () => { window.timesAsked = (window.timesAsked || 0) + 1; return Promise.resolve() } },
            }))

            await t.caret({ text: 'x', offset: 0 })
            await t.run(tagify => { tagify.removeTags('a') })
            await screenBackspaceInVain(page)

            await t.expectTags()
            expect(await t.events('remove')).toHaveLength(1)
            expect(await page.evaluate(() => window.timesAsked)).toBe(1)
        })

        test('#1766 right after a tag, Backspace asks `beforeRemoveTag` once', async ({ mount, page }) => {
            const t = await mount('<textarea>z [[a]]x</textarea>', el => new Tagify(el, {
                mode: 'mix',
                hooks: { beforeRemoveTag: () => { window.timesAsked = (window.timesAsked || 0) + 1; return Promise.resolve() } },
            }))

            await t.caret({ text: 'x', offset: 0 })
            // as `screenBackspaceInVain()`, with what Chrome says it will delete
            const goesOn = await t.run(({ DOM: { input } }) => {
                const range = new StaticRange({ startContainer: input, startOffset: 1, endContainer: input, endOffset: 2 })
                const init = { inputType: 'deleteContentBackward', bubbles: true, cancelable: true }
                const goesOn = input.dispatchEvent(new InputEvent('beforeinput', { ...init, targetRanges: [range] }))
                goesOn && input.dispatchEvent(new InputEvent('input', init))
                return goesOn
            })

            expect(goesOn).toBe(true) // the keyboard on the screen is brought back only after an "input" event
            await t.expectTags()
            expect(await page.evaluate(() => window.timesAsked)).toBe(1)
        })

        test('#1692 a "remove" listener that moves the focus to another field keeps it there', async ({ mount, page }) => {
            const t = await mount('<textarea>z [[a]]x</textarea><input id="next">', el => new Tagify(el, {
                mode: 'mix',
                callbacks: { remove: () => document.querySelector('#next').focus() },
            }))

            await t.caret({ text: 'x', offset: 0 })
            await screenBackspaceInVain(page)

            await t.expectTags()
            await t.settled(() => {})
            await expect(page.locator('#next')).toBeFocused()
        })
    })
})

test.describe('a refused tag', () => {
    test('with `duplicates: false`, a second tag with the same value is refused and stays out of the field', async ({ mount, page }) => {
        // the refused tag is shown for a second: the clock lets that time pass at once
        await page.clock.install()

        const t = await mount('<textarea>[[a]] and </textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['a', 'b'], dropdown: { enabled: 1 } }))

        await t.caret('end')
        await page.keyboard.type('@a')
        await listShown(t)
        await expect(t.suggestions.first()).toHaveText('a')
        await page.keyboard.press('Enter')
        await page.clock.runFor(1500)

        await t.expectTags('a')
        expect((await t.events('invalid')).map(event => event.message)).toEqual(['already exists'])
        // the refused tag is shown for a moment, so "add" fires for it too (decision 55). In mix mode "invalid" comes first
        expect((await t.events('add', 'invalid')).map(event => event.type)).toEqual(['invalid', 'add'])
        expect((await t.original.inputValue()).split('[[')).toHaveLength(2)
        expect(await t.original.inputValue()).not.toContain('@a') // nor as text (#1682)
    })

    test('typing while the refused tag is shown fires no "remove" for it', async ({ mount, page }) => {
        // the refused tag is shown for a second: the clock keeps the first key inside it and the second after it
        await page.clock.install()

        const t = await mount('<textarea>[[a]] and </textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['a', 'b'], dropdown: { enabled: 1 } }))

        await t.caret('end')
        await page.keyboard.type('@a')
        await listShown(t)
        await expect(t.suggestions.first()).toHaveText('a')
        await t.pauseClock()
        await page.keyboard.press('Enter')
        await page.clock.runFor(100)
        await page.keyboard.type('x')
        await page.clock.runFor(1500)
        await page.keyboard.type('y')
        await t.resumeClock()

        await t.expectTags('a')
        expect(await t.events('remove')).toEqual([])
    })

    test('with `keepInvalidTags`, Backspace directly after the kept tag removes it and fires "remove" once', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] and </textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['a', 'b'], keepInvalidTags: true, dropdown: { enabled: 1 } }))

        await t.caret('end')
        await page.keyboard.type('@a')
        await listShown(t)
        await expect(t.suggestions.first()).toHaveText('a')
        await page.keyboard.press('Enter')
        await listClosed(t)
        await caretAfterTag(t, 'a')
        await expect(t.invalidTags).toHaveCount(1)
        await t.forgetEvents()
        // at the start of the no-break space after the kept tag, so that the browser removes the tag itself
        await t.caret({ text: '\u00a0', offset: 0 })
        await page.keyboard.press('Backspace')

        await expect(t.invalidTags).toHaveCount(0)
        await t.expectTags('a')
        expect(await t.events('remove')).toHaveLength(1)
    })

    test('#1682 a kept refused tag is saved as plain text, and is not a tag after a reload', async ({ mount, page }) => {
        const t = await mount('<textarea>Ask </textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['bad'], blacklist: ['bad'], keepInvalidTags: true, dropdown: { enabled: 1 } }))

        await t.caret('end')
        await page.keyboard.type('@bad')
        await listShown(t)
        await page.keyboard.press('Enter')
        await expect(t.invalidTags).toHaveCount(1)
        await caretAfterTag(t, 'bad')
        await page.keyboard.type('now')

        await expect(t.original).toHaveValue(fieldValue('Ask @bad\u00a0now'))

        await t.run(tagify => { tagify.loadOriginalValues(tagify.DOM.originalInput.value) })

        await t.expectTags()
        await expect(t.input).toHaveText('Ask @bad now')
    })

    test('#1682 with `duplicates: false`, a kept duplicate is saved as plain text, and as a tag once the first one is gone', async ({ mount }) => {
        const t = await mount('<textarea>[[a]] and </textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, tagTextProp: 'name', keepInvalidTags: true }))

        await t.run(tagify => { tagify.addTags([{ value: 'a', name: 'Ann', prefix: '@' }]) })
        await expect(t.invalidTags).toHaveCount(1)
        await expect(t.original).toHaveValue(containing(' and @Ann'))

        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })

        await expect(t.invalidTags).toHaveCount(0)
        await expect(t.original).toHaveValue(containing(' and [[{"value":"a","name":"Ann","prefix":"@"}]]'))
    })

    test('#1682 an allowed tag stays a tag in the field while its refused edit is open, and is plain text once the refused edit is kept', async ({ mount, page }) => {
        const t = await mount('<textarea>Hi [[{"value":"ann","prefix":"@"}]] bye</textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, blacklist: ['bad'], keepInvalidTags: true }))
        const editTo = async text => {
            await t.run(tagify => {
                tagify.editTag(tagify.getTagElms()[0])
                getSelection().selectAllChildren(tagify.getTagTextNode(tagify.getTagElms()[0]))
            })
            await page.keyboard.type(text)
            await page.keyboard.press('Enter')
        }

        await editTo('bad')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await t.run(tagify => { tagify.update() })
        await expect(t.original).toHaveValue(fieldValue('Hi [[{"value":"ann","prefix":"@"}]] bye'))

        await page.keyboard.press('Escape')
        await t.run(tagify => { tagify.settings.editTags.keepInvalid = false })
        await editTo('bad')

        await expect(t.invalidTags).toHaveCount(1)
        await expect(t.original).toHaveValue(fieldValue('Hi @bad bye'))
    })

    test('#1682 a tag that the app refuses with `replaceTag()` is saved as plain text', async ({ mount }) => {
        const t = await mount('<textarea>Hi [[{"value":"ann","prefix":"@"}]] bye</textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, keepInvalidTags: true }))

        await t.run(tagify => {
            const tagElm = tagify.getTagElms()[0]
            tagify.replaceTag(tagElm, { ...tagify.getSetTagData(tagElm), __isValid: 'no such user' })
        })

        await expect(t.invalidTags).toHaveCount(1)
        await expect(t.original).toHaveValue(fieldValue('Hi @ann bye'))
    })

    test('#1682 a loaded tag whose refused edit ends with `replaceTag()` stays allowed, and a tag with its data in the field', async ({ mount, page }) => {
        const t = await mount('<textarea>Hi [[{"value":"ann","id":7}]] bye</textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, blacklist: ['bad'], keepInvalidTags: true }))

        await t.run(tagify => {
            tagify.editTag(tagify.getTagElms()[0])
            getSelection().selectAllChildren(tagify.getTagTextNode(tagify.getTagElms()[0]))
        })
        await page.keyboard.type('bad')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0]) })

        await expect(t.invalidTags).toHaveCount(0)
        await expect(t.original).toHaveValue(fieldValue('Hi [[{"value":"ann","id":7}]] bye'))
    })

    test('#1682 with a `tag` template that leaves out `class`, a kept duplicate is a tag in the field once the first one is gone', async ({ mount }) => {
        const t = await mount('<textarea>[[a]] and </textarea>', el => new Tagify(el, {
            mode: 'mix', pattern: /@/, keepInvalidTags: true,
            templates: { tag: ({ value }) => `<tag contenteditable="false" class="tagify__tag"><div><span class="tagify__tag-text">${value}</span></div></tag>` },
        }))

        await t.run(tagify => { tagify.addTags([{ value: 'a', id: 7 }]) })
        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })

        await expect(t.tags).toHaveCount(1)
        await expect(t.original).toHaveValue(containing(' and [[{"value":"a","id":7}]]'))
    })

    // each row: what makes the class of a refused tag say something else than its data
    for (const [what, settings, saved] of [
        ['a `tag` template that leaves out `class`', { withoutClass: true }, 'Hi @bad bye'],
        ['an allowed tag that has the class `tagNotAllowed` as its own `class`', { classNames: { tagNotAllowed: 'red' }, edit: false }, 'Hi [[{"value":"ann","class":"red","prefix":"@"}]] bye'],
        ['the same classes for `tagInvalid` and `tagNotAllowed`, while a refused edit is open', { classNames: { tagNotAllowed: 'ring red', tagInvalid: 'ring red' }, keepInvalid: true }, 'Hi [[{"value":"ann","class":"red","prefix":"@"}]] bye'],
    ])
        test(`#1682 the field holds a refused tag as text, and an allowed one as a tag, with ${what}`, async ({ mount, page }) => {
            const t = await mount('<textarea>Hi [[{"value":"ann","class":"red","prefix":"@"}]] bye</textarea>', (el, { classNames = {}, keepInvalid = false, withoutClass }) => new Tagify(el, {
                mode: 'mix', pattern: /@/, blacklist: ['bad'], keepInvalidTags: true, classNames, editTags: { clicks: 2, keepInvalid },
                templates: withoutClass ? { tag: ({ value }) => `<tag contenteditable="false" class="tagify__tag"><div><span class="tagify__tag-text">${value}</span></div></tag>` } : {},
            }), settings)

            if (settings.edit !== false) {
                await t.run(tagify => {
                    tagify.editTag(tagify.getTagElms()[0])
                    getSelection().selectAllChildren(tagify.getTagTextNode(tagify.getTagElms()[0]))
                })
                await page.keyboard.type('bad')
                await page.keyboard.press('Enter')
                await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
            }

            await expect(t.original).toHaveValue(fieldValue(saved))
        })

    // puts the caret right after the first tag
    const caretAfterFirstTag = async t => {
        await t.run(tagify => {
            const tagElm = tagify.getTagElms()[0], range = document.createRange()
            tagify.DOM.input.focus()
            range.setStart(tagElm.nextSibling, 0)
            getSelection().removeAllRanges()
            getSelection().addRange(range)
        })
    }

    // each row: the keys that delete the first tag, the settings, the field's value, the tag that is refused, and the field at the end
    for (const [what, keys, settings, value, refused, saved] of [
        ['Backspace, a kept duplicate', ['Backspace'], {}, 'x [[ann]] and ', { value: 'ann', id: 7 }, ' and [[{"value":"ann","id":7}]]'],
        ['Delete, a kept duplicate', ['ArrowLeft', 'Delete'], {}, 'x [[ann]] and ', { value: 'ann', id: 7 }, ' and [[{"value":"ann","id":7}]]'],
        ['Backspace, a tag refused by `maxTags`', ['Backspace'], { maxTags: 1 }, 'x [[ann]] and ', { value: 'bob', id: 8 }, ' and [[{"value":"bob","id":8}]]'],
    ])
        test(`#1842 after ${what} is allowed, and saved with its data`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${value}</textarea>`, (el, settings) => new Tagify(el, { mode: 'mix', pattern: /@/, keepInvalidTags: true, ...settings }), settings)

            await t.run((tagify, refused) => { tagify.addTags([refused]) }, refused)
            await expect(t.invalidTags).toHaveCount(1)
            await caretAfterFirstTag(t)
            await t.forgetEvents()
            for (const key of keys) await page.keyboard.press(key)

            await expect(t.tags).toHaveCount(1)
            await expect(t.invalidTags).toHaveCount(0)
            await expect(t.original).toHaveValue(containing(saved))
            expect(await t.run(tagify => tagify.value.map(({ value, id }) => ({ value, id })))).toEqual([refused])
            expect(await t.events('remove')).toHaveLength(1)
            expect(await t.changes()).toEqual([]) // only on the blur, as for other deletions
        })

    test('#1842 a refused text typed in the first tag leaves the kept duplicate refused, with the same classes for `tagInvalid` and `tagNotAllowed`', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[ann]] and </textarea>', el => new Tagify(el, {
            mode: 'mix', pattern: /@/, blacklist: ['bad'], keepInvalidTags: true, classNames: { tagNotAllowed: 'red', tagInvalid: 'red' },
        }))

        await t.run(tagify => {
            tagify.addTags([{ value: 'ann', id: 7 }])
            tagify.editTag(tagify.getTagElms()[0])
            getSelection().selectAllChildren(tagify.getTagTextNode(tagify.getTagElms()[0]))
        })
        await page.keyboard.type('bad')
        await expect(t.tags).toHaveText(['bad', 'ann'])
        await page.keyboard.press('Escape')

        await expect(t.tags).toHaveText(['ann', 'ann'])
        await expect(t.original).toHaveValue(containing('x [[{"value":"ann"}]] and ann'))
    })

    for (const hasFocus of [true, false])
        test(`#1842 a paste over the first tag, with the focus ${hasFocus ? 'in' : 'outside'} the field, allows the kept duplicate`, async ({ mount }) => {
            const t = await mount('<textarea>x [[ann]] and </textarea><button>other</button>', (el, hasFocus) => new Tagify(el, {
                mode: 'mix', pattern: /@/, keepInvalidTags: true,
                hooks: { beforePaste: async () => { hasFocus || document.querySelector('button').focus() } },
            }), hasFocus)

            await t.run(tagify => { tagify.addTags([{ value: 'ann', id: 7 }]) })
            await t.run(tagify => {
                const range = document.createRange(), clipboardData = new DataTransfer()
                tagify.DOM.input.focus()
                range.setStart(tagify.getTagElms()[0].previousSibling, 1)
                range.setEnd(tagify.getTagElms()[0].nextSibling, 1)
                getSelection().removeAllRanges()
                getSelection().addRange(range)
                clipboardData.setData('text', 'PASTED')
                const event = new Event('paste', { bubbles: true, cancelable: true })
                event.clipboardData = clipboardData
                tagify.DOM.input.dispatchEvent(event)
            })

            await expect(t.original).toHaveValue(containing('xPASTEDand [[{"value":"ann","id":7}]]'))
            await expect(t.invalidTags).toHaveCount(0)
            expect(await t.run(tagify => tagify.value.map(({ id }) => id))).toEqual([7])
        })

    // with the same classes for both, a tag whose refused edit is open looks like a refused tag
    test('#1842 Backspace after another tag leaves a refused edit open, with the same classes for `tagInvalid` and `tagNotAllowed`', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[ann]] and [[bob]] end</textarea>', el => new Tagify(el, {
            mode: 'mix', pattern: /@/, blacklist: ['bad'], keepInvalidTags: true, classNames: { tagNotAllowed: 'red', tagInvalid: 'red' },
        }))

        await t.run(tagify => {
            tagify.editTag(tagify.getTagElms()[1])
            getSelection().selectAllChildren(tagify.getTagTextNode(tagify.getTagElms()[1]))
        })
        await page.keyboard.type('bad')
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await caretAfterFirstTag(t)
        await page.keyboard.press('Backspace')

        await expect(t.tags).toHaveText(['bad'])
        await expect(t.original).toHaveValue(containing(' and [[{"value":"bob"}]] end'))
        await expect(t.tags).toHaveClass(new RegExp(sel.tagEditing.slice(1)))
    })

    test('#1842 Delete before a tag while "@ke" is typed leaves the open list as it is, and Enter adds the suggestion', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[ann]] and </textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['kenny', 'kent', 'ann'], keepInvalidTags: true, dropdown: { enabled: 1 } }))

        await t.run(tagify => {
            tagify.addTags([{ value: 'ann', id: 7 }])
            tagify.getTagElms()[0].previousSibling.data = 'x '
            getSelection().collapse(tagify.getTagElms()[0].previousSibling, 2)
        })
        await page.keyboard.type('@ke')
        await listShown(t)
        const highlighted = await activeSuggestion(t)
        await page.keyboard.press('Delete')
        await expect(t.invalidTags).toHaveCount(0)
        expect(await activeSuggestion(t)).toBe(highlighted)
        await page.keyboard.press('Enter')

        await expect(t.tags).toHaveText([highlighted, 'ann'])
    })

    test('with `keepInvalidTags`, the remove button of the kept tag takes it out of the field, and fires "change"', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] and </textarea>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['a', 'b'], keepInvalidTags: true, dropdown: { enabled: 1 } }))

        await t.caret('end')
        await page.keyboard.type('@a')
        await listShown(t)
        await expect(t.suggestions.first()).toHaveText('a')
        await page.keyboard.press('Enter')
        await expect(t.invalidTags).toHaveCount(1)
        await t.forgetEvents()
        await t.invalidTags.locator(sel.tagX).click()

        await expect(t.invalidTags).toHaveCount(0)
        await t.expectTags('a')

        const field = await t.original.inputValue()

        expect(field.split('[[')).toHaveLength(2)
        expect(field).not.toContain('@a') // nor as text (#1682)
        expect(await t.changes()).toEqual([field])
    })

    test('with `enforceWhitelist`, addTags() with a value outside the whitelist adds nothing, and leaves the field without it', async ({ mount, page }) => {
        const t = await mount('<textarea>hi </textarea><button>outside</button>',
            el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['a', 'b'], enforceWhitelist: true }))

        await t.run(tagify => { tagify.addTags(['zzz']) })
        await expect(t.tags).toHaveCount(0)
        await page.getByRole('button', { name: 'outside' }).click()

        await t.expectTags()
        expect((await t.events('invalid')).map(event => event.message)).toEqual(['not allowed'])
        // the refused tag is shown for a moment, so "add" fires for it too (decision 55). In mix mode "invalid" comes first
        expect((await t.events('add', 'invalid')).map(event => event.type)).toEqual(['invalid', 'add'])
        await expect(t.original).not.toHaveValue(containing('zzz'))
    })
})

test('a list shown within 100 ms after the previous one closed can still choose a suggestion', async ({ mount, page }) => {
    // the row found this deterministic in Chromium only, with a clock that kept running; with the clock paused it
    // fails the same way in the three engines (in Firefox, Enter then makes a line break and closes the list)
    await page.clock.install()

    const t = await mount('<textarea></textarea>',
        el => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['aaa', 'bbb', 'ccc'], dropdown: { enabled: 0, position: 'text', highlightFirst: true } }))

    // `dropdown.hide()` counts the list as closed only 100 ms later: the clock moves only by runFor(), so that the
    // second list is shown within that time on any machine
    await t.pauseClock()
    await t.caret('end')
    await page.keyboard.type('@')
    await page.clock.runFor(50)
    await page.keyboard.press('Enter')
    await page.clock.runFor(50)
    await page.keyboard.type('@')
    await page.clock.runFor(50)
    await page.keyboard.press('Enter')
    await page.clock.runFor(1000)

    await t.expectTags('aaa', 'bbb')
})

test.describe('where a tag may start', () => {
    const all = ['kenny', 'kyle', 'stan']

    // Tagify keeps a U+200B before a tag that starts the field or follows another: the caret "before" it is after that character.
    // each row: where the pattern character is typed, the field, the caret in it, the typed text, settings, and what the
    // list offers then (none: it never opens). Without `enforceWhitelist` the typed value itself comes first
    const typed = [
        ['after a digit', '', 'end', '7@', {}],
        ['after a letter that is not Latin', '', 'end', 'é@', {}],
        ['after a hyphen', '', 'end', '-@', {}],
        ['after another pattern character', '', 'end', '@@', { enforceWhitelist: true }],
        ['after a comma, which the default `mixTagsAllowedAfter` allows', '', 'end', 'a,@', {}, all],
        ['after a period, which the default `mixTagsAllowedAfter` allows', '', 'end', 'a.@', {}, all],
        ['after a colon, which the default `mixTagsAllowedAfter` allows', '', 'end', 'a:@', {}, all],
        ['after the no-break space that follows a tag', '[[kenny]] ', 'end', '@', {}, ['kyle', 'stan']],
        ['inside a word', 'onetwo', { text: 'one' }, '@', {}],
        ['inside an e-mail address (#1345)', '', 'end', 'mail test@test.com now', {}],
        ['after a letter, with a `pattern` of two characters', '', 'end', 'a{{', { pattern: /{{/ }],
        ['after a letter, with a `pattern` given as a string', '', 'end', 'a@', { pattern: '@' }],
        ['after a space, which a custom `mixTagsAllowedAfter` leaves out', '', 'end', 'a @', { mixTagsAllowedAfter: /\(/ }],
        ['after a bracket, which a custom `mixTagsAllowedAfter` allows', '', 'end', 'a(@', { mixTagsAllowedAfter: /\(/ }, all],
        ['after a space, with the flag "g" in `mixTagsAllowedAfter`', '', 'end', 'a @ky', { mixTagsAllowedAfter: /\s/g }, ['ky', 'kyle']],
        ['after a letter, with `mixTagsAllowedAfter: null`', '', 'end', 'a@', { mixTagsAllowedAfter: null }, all],
        ['before a tag that starts the field', '[[kenny]]', { before: 'kenny' }, '@', {}, ['kyle', 'stan']],
        ['between two tags', '[[kenny]][[kyle]]', { before: 'kyle' }, '@', {}, ['stan']],
        ['after an e-mail address and a space', '', 'end', 'a@b.com @', {}, all],
        ['after an e-mail address and a space, as the other character of the `pattern`', '', 'end', 'a@b.com #', { pattern: /@|#/ }, all],
        ['after an unfinished value, as the other character of the `pattern`', '', 'end', '@zzz #', { pattern: /@|#/, enforceWhitelist: true }, all],
        ['inside a typed value that is an e-mail address', '', 'end', '@bob@x', { whitelist: ['bob@x.com', 'amy@x.com'], enforceWhitelist: true }, ['bob@x.com']],
        ['after a space that the `pattern` matches too', '', 'end', 'hi @ky', { pattern: /(^|\s)@/ }, ['ky', 'kyle']],
        ['in the other case, with the flag "i" in the `pattern`', '', 'end', 'hi Xky', { pattern: /x/i }, ['ky', 'kyle']],
        ['as "$", given as a string', '', 'end', 'hi $ky', { pattern: '$' }, ['ky', 'kyle']],
        ['as "+", given as a string', '', 'end', 'hi +ky', { pattern: '+' }, ['ky', 'kyle']],
        ['after a space inside a value, as the other character of the `pattern`', '', 'end', '@issue #fi', { pattern: /@|#/, whitelist: ['issue', 'five'], enforceWhitelist: true }, ['five']],
    ]

    for (const [where, field, caret, text, settings, offered] of typed)
        test(`typed ${where}, the pattern character ${offered ? 'opens the list' : 'opens no list'}`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${field}</textarea>`, mix, settings)

            await t.caret(caret)
            await page.keyboard.type(text)

            // a pattern character that may start a tag can open the list for a moment before the next key closes it ("@@")
            if (!offered) return expect(await t.settled(tagify => tagify.DOM.dropdown.isConnected)).toBe(false)

            await listShown(t)
            expect(await t.settled(tagify => tagify.DOM.dropdown.isConnected && tagify.dropdown.getAllSuggestionsRefs().map(item => item.getAttribute('value')))).toEqual(offered)
        })

    test('typed where a tag was removed between two letters, the pattern character opens no list', async ({ mount, page }) => {
        const t = await mount('<textarea>a[[kenny]]b</textarea>', mix)

        await t.caret({ after: 'kenny' })
        await page.keyboard.press('Backspace')
        await t.expectTags()
        await page.keyboard.type('@')

        expect(await t.events('dropdown:show')).toEqual([])
    })

    test('typed at the start of a line made with Enter, the pattern character opens the list', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix)

        await t.caret('end')
        await page.keyboard.type('abc')
        await page.keyboard.press('Enter')
        await page.keyboard.type('@')

        await listShown(t)
        expect(await t.settled(tagify => tagify.dropdown.getAllSuggestionsRefs().map(item => item.getAttribute('value')))).toEqual(all)
    })

    test('#1345 an e-mail address is plain text: no prefix in "input", no tag from a delimiter or Enter', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => {
            const tagify = new Tagify(el, { mode: 'mix', pattern: /@/, delimiters: ',', whitelist: ['kenny'], dropdown: { enabled: 0 } })

            tagify.on('input', e => tagify.testPrefix = e.detail.prefix)

            return tagify
        })

        await t.caret('end')
        await page.keyboard.type('a@b.com')
        expect(await t.settled(tagify => tagify.testPrefix)).toBe(undefined)

        await page.keyboard.type(',')
        await page.keyboard.press('Enter')
        await page.keyboard.type('x')

        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('a@b.com,\nx'))
    })

    const kenny = '[[{"value":"kenny","prefix":"@"}]]'
    const stan = '[[{"value":"stan","prefix":"@"}]]'

    // each row: what is pasted with `pasteAsTags`, the field, the caret in it, the pasted text, the tags, the field afterwards, settings
    const pasted = [
        ['an e-mail address with a whitelisted domain', '', 'end', 'me@stan.com', [], 'me@stan.com'],
        ['a value after a letter of the field', 'abc', 'end', '@kenny', [], 'abc@kenny'],
        ['a value after a letter inside the text', 'one two', { text: 'one' }, '@kenny', [], 'one@kenny two'],
        ['a value after a space of the field', 'abc ', 'end', '@kenny', ['kenny'], `abc ${kenny}`],
        ['a value directly after a tag', 'a [[stan]]', { after: 'stan' }, '@kenny', ['stan', 'kenny'], `a [[{"value":"stan"}]]​${kenny}`],
        ['a value on the second line', '', 'end', 'a\n@kenny', ['kenny'], `a\n\u200B${kenny}`],
        ['two values without a space between', '', 'end', '@kenny@stan', [], '@kenny@stan'],
        ['a value after a letter and one after a space', '', 'end', 'a@kenny @stan', ['stan'], `a@kenny ${stan}`],
        ['two values, with the flag "g" in `mixTagsAllowedAfter`', '', 'end', 'a @kenny b @stan c', ['kenny', 'stan'], `a ${kenny} b ${stan} c`, { mixTagsAllowedAfter: /\s/g }],
        ['a value after a space, with `mixTagsAllowedAfter: null`', '', 'end', 'a @kenny b', ['kenny'], `a ${kenny} b`, { mixTagsAllowedAfter: null }],
        ['a whitelisted value that holds the pattern', '', 'end', '@kenny @stan', ['kenny @stan'], '[[{"value":"kenny @stan","prefix":"@"}]]', { whitelist: ['kenny', 'stan', 'kenny @stan'] }],
    ]

    for (const [what, html, caret, text, tags, field, settings] of pasted)
        test(`pasted: ${what} makes ${tags.length ? `the tag ${tags.at(-1)}` : 'no tag'}`, async ({ mount }) => {
            const t = await mount(`<textarea>${html}</textarea>`, mix, { pasteAsTags: true, ...settings })

            await t.caret(caret)
            await t.paste(text)

            await t.settled(() => {})
            await t.expectTags(...tags)
            await expect(t.original).toHaveValue(fieldValue(field, { zws: true }))
        })

    test('pasted over a letter selected after a letter: a value makes no tag', async ({ mount, page }) => {
        const t = await mount('<textarea>ab</textarea>', mix, { pasteAsTags: true })

        await t.caret('end')
        await page.keyboard.press('Shift+ArrowLeft')
        await t.paste('@kenny')

        await t.settled(() => {})
        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('a@kenny'))
    })

    const ro = '[[{"value":"ro","prefix":"@","readonly":true}]]'

    // each row: what is selected (the text nodes and offsets, or `null` for the inside of the readonly tag), the field, the pasted
    // text, the field once "y" is typed after it, settings
    for (const [what, field, [start, from, end, to], text, expected, settings] of [
        ['everything', `one ${ro} two`, [0, 0, 1, 4], 'new', `newy${ro}`],
        ['a part of the text with two readonly tags and another one', `one ${ro} [[a]] ${ro} two`, [0, 2, 3, 2], 'new', `onnewy${ro}​${ro}wo`, { duplicates: true }],
        ['text up to the inside of a readonly tag, as with the mouse', `one ${ro} two`, [0, 2, null, 1], 'new', `onnewy${ro} two`],
        ['everything, with a line break at its end', `one ${ro} two`, [0, 0, 1, 4], 'new\n', `new\ny\u200b${ro}`],
        ['everything, with `pasteAsTags`', `one ${ro} two`, [0, 0, 1, 4], '@stan b', `${stan} by${ro}`, { pasteAsTags: true }],
        ['a readonly tag, with `pasteAsTags` and its own value', `one ${ro} two`, [0, 4, 1, 0], '@ro', `one @roy${ro} two`, { pasteAsTags: true, whitelist: ['ro'] }],
    ])
        test(`#1797 text pasted over ${what} leaves the readonly tags, after the text`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${field}</textarea>`, mix, settings)

            await t.input.focus()
            await t.run(({ DOM: { input } }, [start, from, end, to]) => {
                const texts = [...input.childNodes].filter(node => node.nodeType == Node.TEXT_NODE)
                const node = index => texts[index] ?? input.querySelector('.tagify__tag-text').firstChild
                getSelection().setBaseAndExtent(node(start), from, node(end), to)
            }, [start, from, end, to])
            await t.paste(text)
            await page.keyboard.type('y')

            await expect(t.original).toHaveValue(fieldValue(expected, { zws: true }))
            await expect(t.tag('ro').first()).toHaveText('ro')
            expect((await t.events('remove')).map(({ data }) => data.value)).not.toContain('ro')
        })

    test('#1797 text pasted over a selection that starts inside a tag goes beside the tag, which keeps its text', async ({ mount, page }) => {
        const t = await mount('<textarea>one [[abc]] two</textarea>', mix)

        await t.input.focus()
        await t.run(({ DOM: { input } }) => getSelection().setBaseAndExtent(input.querySelector('.tagify__tag-text').firstChild, 1, input.querySelector('.tagify__tag').nextSibling, 2))
        await t.paste('new')
        await page.keyboard.type('y')

        // WebKit selects nothing from inside a tag: the caret is before it
        await expect(t.original).toHaveValue(/^one (\[\[{"value":"abc"}]]newywo|newy\[\[{"value":"abc"}]] two)\n?$/)
        await expect(t.tag('abc')).toHaveText('abc')
    })

    test('#1797 text pasted over a refused readonly tag deletes it, as typing does', async ({ mount, page }) => {
        const t = await mount(`<textarea>one ${ro} two</textarea>`, mix)

        await t.run(tagify => { tagify.addTags([{ value: 'ro', readonly: true }]) })
        await t.input.focus()
        await page.keyboard.press('ControlOrMeta+a')
        await t.paste('new')

        await expect(t.original).toHaveValue(fieldValue(`new${ro}`))
        await expect(t.tags).toHaveCount(1)
    })

    // each row: the text before the tag, the tag, settings. Backspace deletes the last pasted character
    for (const [what, before, tag, settings] of [
        ['a tag', 'one ', '[[{"value":"b"}]]'],
        ['a readonly tag', 'one ', ro],
        ['a tag at the start', '', '[[{"value":"b"}]]'],
        ['a tag, with `backspace: false`,', 'one ', '[[{"value":"b"}]]', { backspace: false }],
        ["a tag, with `backspace: 'edit'`,", 'one ', '[[{"value":"b"}]]', { backspace: 'edit' }],
    ])
        test(`#1828 Backspace after a paste right before ${what} deletes the last pasted character`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${before}${tag} two</textarea>`, mix, settings)

            await t.caret({ before: tag == ro ? 'ro' : 'b' })
            await t.paste('new')
            await page.keyboard.press('Backspace')

            await expect(t.original).toHaveValue(fieldValue(`${before}ne${tag} two`, { zws: true }))
            await expect(t.tags).toHaveCount(1)
        })

    // Chromium and WebKit say there that the caret is next to the host: after the text "page"
    test('#1828 Backspace in a shadow root deletes in the field, not in the text before the shadow root', async ({ mount, page }) => {
        const t = await mount('<div>page<div id="host"></div></div><textarea>one [[b]] two</textarea>', mixInShadowRoot)

        await t.input.focus()
        await t.run(({ DOM: { input } }) => getSelection().collapse(input.firstChild, 3))
        await page.keyboard.type('xy')
        await page.keyboard.press('Backspace')
        await page.keyboard.type('z')

        await expect(t.original).toHaveValue(fieldValue('onexz [[{"value":"b"}]] two'))
    })

    // each row: the text node and the offset the caret starts at, the keys, the field after them
    for (const [what, caret, keys, expected] of [
        ['Backspace deletes the character before the caret', [0, 1], ['ArrowRight', 'Backspace'], `oze [[{"value":"b"}]] two`],
        ['Delete deletes the character after the caret', [0, 0], ['ArrowRight', 'Delete'], `oze [[{"value":"b"}]] two`],
        ['Backspace right after a tag leaves the tag', [2, 1], ['ArrowLeft', 'Backspace'], `one [[{"value":"b"}]]z two`],
        ['Delete right before a tag leaves the tag', [0, 3], ['ArrowRight', 'Delete'], `one z[[{"value":"b"}]] two`],
    ])
        test(`#1831 in a shadow root with \`backspace: false\`, ${what}`, async ({ mount, page }) => {
            const t = await mount('<div id="host"></div><textarea>one [[b]] two</textarea>', mixInShadowRoot, { backspace: false })

            await t.input.focus()
            await t.run(({ DOM: { input } }, [idx, offset]) => getSelection().collapse(input.childNodes[idx], offset), caret)
            // an arrow key first: after it Chromium says that the caret is at the host, as for a user, and not after a script
            for (const key of keys) await page.keyboard.press(key)
            await page.keyboard.type('z')

            await expect(t.original).toHaveValue(fieldValue(expected))
        })

    test('#1831 in a shadow root with `backspace: false`, Backspace after a paste right before a tag deletes the last pasted character', async ({ mount, page }) => {
        const t = await mount('<div id="host"></div><textarea>one [[b]] two</textarea>', mixInShadowRoot, { backspace: false })

        await t.input.focus()
        await t.run(({ DOM: { input } }) => getSelection().collapse(input.firstChild, 4))
        await t.paste('new')
        await page.keyboard.press('Backspace')

        await expect(t.original).toHaveValue(fieldValue('one ne[[{"value":"b"}]] two'))
    })

    test('with `backspace: false`, Backspace deletes text that was selected backwards up to a tag', async ({ mount, page }) => {
        const t = await mount('<textarea>one [[b]] two</textarea>', mix, { backspace: false })

        await t.caret({ text: ' two', offset: 2 })
        for (const key of ['Shift+ArrowLeft', 'Shift+ArrowLeft', 'Backspace']) await page.keyboard.press(key)

        await expect(t.original).toHaveValue(fieldValue('one [[{"value":"b"}]]wo'))
    })

    test('#1831 in a shadow root, Backspace with a late `beforeKeyDown` hook removes the tag, also when another field has the focus by then', async ({ mount, page }) => {
        const t = await mount('<div id="host"></div><textarea>one [[b]]</textarea><input id="other">', mixInShadowRoot)

        await t.run(({ settings: { hooks }, DOM: { input } }) => {
            hooks.beforeKeyDown = () => new Promise(resolve => { window.answerKey = resolve })
            hooks.beforeRemoveTag = () => Promise.resolve() // so that the browser does not delete the tag itself
            input.focus()
            getSelection().collapse(input, 2)
        })
        await page.keyboard.press('Backspace')
        await page.locator('#other').click()
        await t.run(() => window.answerKey())

        await expect(t.tags).toHaveCount(0)
        await expect(t.original).toHaveValue(fieldValue('one '))
    })

    test('#1828 Backspace in a field inside a tag, right after a text of the template, deletes in that field', async ({ mount, page }) => {
        const t = await mount('<textarea>one [[b]] two</textarea>', el => new Tagify(el, {
            mode: 'mix',
            templates: { tag(data) { return `<span class="${this.settings.classNames.tag}" contenteditable="false">Qty <input class="qty" value="abc"></span>` } },
        }))

        await page.locator('.qty').click()
        await page.keyboard.press('End')
        await page.keyboard.press('Backspace')
        await page.keyboard.type('z')

        await expect(page.locator('.qty')).toHaveValue('abz')
        await expect(t.original).toHaveValue(fieldValue('one [[{"value":"b"}]] two'))
    })

    test('#1828 Backspace on a tag that got the focus after a paste right before it removes the tag, not the pasted text', async ({ mount, page }) => {
        const t = await mount('<textarea>one [[b]] two</textarea>', mix)

        await t.caret({ before: 'b' })
        await t.paste('new')
        await t.tag('b').focus()
        await page.keyboard.press('Backspace')

        await expect(t.original).toHaveValue(fieldValue('one new two'))
    })

    test('#1797 text pasted over a readonly tag leaves it, also when the focus moves before `beforePaste` resolves', async ({ mount, page }) => {
        const t = await mount(`<textarea>one ${ro} two</textarea><button id="next"></button>`, el => new Tagify(el, {
            mode: 'mix',
            hooks: { beforePaste: () => new Promise(resolve => { window.answer = resolve }) },
        }))

        await t.input.focus()
        await page.keyboard.press('ControlOrMeta+a')
        await t.paste('new')
        await page.locator('#next').focus()
        await page.evaluate(() => window.answer())

        await expect(t.original).toHaveValue(fieldValue(`new${ro}`))
        await expect(page.locator('#next')).toBeFocused()
    })
})

test.describe('Enter after a typed value', () => {
    // presses Enter, and checks with an "x" typed after it where the caret went
    async function enter(t, field) {
        await t.page.keyboard.press('Enter')
        await t.page.keyboard.type('x')
        await t.settled(() => {})

        await expect(t.original).toHaveValue(fieldValue(field))
    }

    // each row: why no suggestion can be chosen, the typed text, the keys pressed next, settings, the text before the line break
    const closed = [
        ['nothing in the whitelist matches', 'meet @ noon', [], { enforceWhitelist: true }, 'meet @ noon'],
        ['the value is shorter than `dropdown.enabled`', 'hi @k', [], { dropdown: { enabled: 3 } }, 'hi @k'],
        ['Escape closed the list', 'hi @ke', ['Escape'], {}, 'hi @ke'],
        ['Escape closed the list, and the typing went on', 'hi @ke', ['Escape', 'n'], {}, 'hi @ken'],
        ['the pattern character was deleted', 'hi @', ['Backspace'], {}, 'hi '],
    ]

    for (const [why, text, keys, settings, before] of closed)
        test(`makes a line break when ${why}`, async ({ mount, page }) => {
            const t = await mount('<textarea></textarea>', mix, settings)

            await t.caret('end')
            await page.keyboard.type(text)

            for (const key of keys) {
                await t.settled(() => {})
                await page.keyboard.press(key)
            }

            await t.settled(() => {})
            await enter(t, before + '\nx')
            await t.expectTags()
        })

    test('makes a line break after two unfinished values, and the pattern character on the new line opens the list', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix, { enforceWhitelist: true })

        await t.caret('end')
        await page.keyboard.type('@zzz @yyy')
        await t.settled(() => {})
        await page.keyboard.press('Enter')
        await page.keyboard.type('@')

        await listShown(t)
        await expect(t.original).toHaveValue(fieldValue('@zzz @yyy\n@'))
    })

    test('with the list turned off, leaves Enter to the program, whose addTags() replaces the typed value', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix, { dropdown: { enabled: false } })

        await t.caret('end')
        await page.keyboard.type('hi @ke')
        await t.settled(() => {})
        await page.keyboard.press('Enter')
        await t.settled(tagify => { tagify.addTags(['kenny']) })

        await t.expectTags('kenny')
        await expect(t.original).toHaveValue(fieldValue('hi [[{"value":"kenny","prefix":"@"}]]\u00a0'))
    })

    test('makes a line break each time it is pressed', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix, { enforceWhitelist: true })

        await t.caret('end')
        await page.keyboard.type('@zzz')
        await t.settled(() => {})
        await page.keyboard.press('Enter')
        await enter(t, '@zzz\n\nx')
    })

    test('makes a line break where the caret was moved to', async ({ mount, page }) => {
        const t = await mount('<textarea>one\ntwo</textarea>', mix, { enforceWhitelist: true })

        await t.caret('end')
        await page.keyboard.type(' @zz')
        await t.settled(() => {})
        await t.caret({ text: 'one' })
        await enter(t, 'one\nx\ntwo @zz')
    })

    test('with `highlightFirst: false`, closes the list, and makes a line break when pressed again', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix, { dropdown: { enabled: 0, highlightFirst: false } })

        await t.caret('end')
        await page.keyboard.type('hi @ke')
        await listShown(t)
        await t.settled(() => {}) // each letter shows the list again from a timer
        await page.keyboard.press('Enter')
        expect(await t.settled(tagify => tagify.DOM.dropdown.isConnected)).toBe(false)
        await enter(t, 'hi @ke\nx')
    })

    // each row: the text before Enter, when the hook answers, the field after Enter and "x"
    for (const [text, answer, field] of [['hi', 'later', 'hi\nx'], ['hi @zzz', 'later', 'hi @zzz\nx'], ['hi', 'never', 'hix']])
        test(`with a \`beforeKeyDown\` hook that ${answer == 'never' ? 'rejects it, makes no line break' : `answers later, makes one line break: ${text}`}`, async ({ mount, page }) => {
            const t = await mount('<textarea></textarea>', (el, answer) => new Tagify(el, {
                mode: 'mix', pattern: /@/, whitelist: ['kenny'], enforceWhitelist: true,
                hooks: { beforeKeyDown: e => e.key != 'Enter' ? Promise.resolve() : answer == 'never' ? Promise.reject() : new Promise(resolve => setTimeout(resolve, 50)) },
            }), answer)

            await t.caret('end')
            await page.keyboard.type(text)
            await t.settled(() => {})
            await page.keyboard.press('Enter')
            await t.settled(() => {})
            await page.keyboard.type('x')
            await t.settled(() => {})

            await expect(t.original).toHaveValue(fieldValue(field))
        })

    // each row: where the user clicks before the hook answers, and the page after Enter and "y"
    for (const [where, selector, after] of [
        ['another field', 'input[name=other]', { text: 'page', other: 'y' }],
        ['the text of the page', 'p', { text: 'page', other: '' }],
    ])
        test(`with a \`beforeKeyDown\` hook that answers once the user clicked ${where}, changes nothing there and leaves the focus`, async ({ mount, page }) => {
            const t = await mount('<textarea>one two</textarea><p>page</p><input name="other">', el => new Tagify(el, {
                mode: 'mix', hooks: { beforeKeyDown: e => e.key == 'Enter' ? new Promise(resolve => { window.answer = resolve }) : Promise.resolve() },
            }))

            await t.caret({ text: 'one ' })
            await page.keyboard.press('Enter')
            await page.locator(selector).click()
            await t.settled(() => { window.answer() })
            await page.keyboard.type('y')

            expect(await page.evaluate(() => ({ text: document.querySelector('p').innerHTML, other: document.querySelector('[name=other]').value }))).toEqual(after)
            await expect(t.input).not.toBeFocused()
        })

    test('with a `beforeKeyDown` hook that answers later, chooses the suggestion and makes no line break', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, {
            mode: 'mix', pattern: /@/, whitelist: ['kenny'],
            hooks: { beforeKeyDown: e => new Promise(resolve => setTimeout(resolve, e.key == 'Enter' ? 50 : 0)) },
        }))

        await t.caret('end')
        await page.keyboard.type('hi @kenny')
        await listShown(t)
        await t.settled(() => {}) // each letter draws the list again from a timer
        await page.keyboard.press('Enter')

        await t.expectTags('kenny')
        await caretAfterTag(t, 'kenny')
        await page.keyboard.type('x')
        await expect(t.original).toHaveValue(fieldValue('hi [[{"value":"kenny","prefix":"@"}]] x'))
    })

    test('makes no line break while the list is about to be drawn', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<textarea></textarea>', mix)

        await t.pauseClock()
        await t.caret('end')
        await page.keyboard.type('@ke')
        await page.keyboard.press('Enter')
        await t.resumeClock()

        await listShown(t)
        await expect(t.original).toHaveValue(fieldValue('@ke'))
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')
        await t.expectTags('kenny')
    })

    test('makes no line break while `loading()` waits for the suggestions', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix, { whitelist: [], enforceWhitelist: true })

        await t.caret('end')
        await page.keyboard.type('hi @ke')
        await t.settled(tagify => { tagify.loading(true) })
        await page.keyboard.press('Enter')
        await t.run(tagify => {
            tagify.whitelist = ['kenny', 'kyle']
            tagify.loading(false).dropdown.show('ke')
        })
        await listShown(t)
        await page.keyboard.press('Enter')

        await t.expectTags('kenny')
        await caretAfterTag(t, 'kenny')
        await page.keyboard.type('x')
        await expect(t.original).toHaveValue(fieldValue('hi [[{"value":"kenny","prefix":"@"}]] x'))
    })
})

test.describe('a value that is no longer typed', () => {
    test('after Escape closed its list, typing on keeps the list closed', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix)

        await t.caret('end')
        await page.keyboard.type('hi @ke')
        await listShown(t)
        await t.settled(() => {})
        await page.keyboard.press('Escape')
        await t.forgetEvents()
        await page.keyboard.type('n')

        expect(await t.events('dropdown:show')).toEqual([])
        expect(await t.settled(tagify => tagify.DOM.dropdown.isConnected)).toBe(false)
    })

    test('with the list turned off, addTags() replaces a value typed after the field got the focus again', async ({ mount, page }) => {
        const t = await mount('<textarea>one</textarea>', mix, { dropdown: { enabled: false } })

        await t.caret('start')
        await t.run(({ DOM }) => DOM.input.blur())
        await t.caret({ text: 'one' })
        await page.keyboard.type(' @ke')
        await t.settled(tagify => { tagify.addTags(['kenny']) })

        await t.expectTags('kenny')
        await expect(t.original).toHaveValue(/^one \[\[\{"value":"kenny","prefix":"@"\}\]\]\s*$/)
    })

    for (const inShadowRoot of [false, true])
        test(`${inShadowRoot ? '#1780 in a shadow root, ' : ''}after Escape closed its list, addTags() replaces the whole value, also when its last letter is selected backwards`, async ({ mount, page }) => {
            const settings = { whitelist: ['kenny'], dropdown: { enabled: 0 } }
            const t = await (inShadowRoot ? mount('<div id="host"></div><textarea></textarea>', mixInShadowRoot, settings) : mount('<textarea></textarea>', mix, settings))

            await t.input.focus()
            await page.keyboard.type('hi @ke')
            await listShown(t)
            await t.settled(() => {})
            await page.keyboard.press('Escape')
            await page.keyboard.press('Shift+ArrowLeft')
            // in a page also in a browser that does not tell the direction, as Chrome before 137
            if (!inShadowRoot) await t.run(() => { Object.defineProperty(Selection.prototype, 'direction', { value: undefined }) })
            await t.run(tagify => { tagify.addTags(['kenny']) })

            await t.expectTags('kenny')
            await expect(t.original).toHaveValue(/^hi \[\[\{"value":"kenny","prefix":"@"\}\]\]\s*$/)
        })

    // a field, and a button that adds the tag "stan", as an app may have. The button is above the field, where the list does not
    // cover it. A real click: when a script takes the focus out of the field, WebKit forgets the caret
    const mountWithButton = async (mount, settings) => {
        const t = await mount('<button>add</button><textarea></textarea>', mix, settings)

        await t.run(tagify => { document.querySelector('button').onclick = () => tagify.addMixTags([{ value: 'stan' }]) })
        await t.caret('end')

        return t
    }

    // each row: where the caret is, how many times ArrowLeft is pressed after "hi @ke", and the text before and after the tag
    for (const [place, moves, before, after] of [
        ['right after it', 0, 'hi ', ''],
        ['inside it', 1, 'hi ', ''],
        ['right after its pattern character', 2, 'hi ', ''],
        ['before it', 3, 'hi ', '@ke'],
        ['at the start of the field', 6, '', 'hi @ke'],
    ])
        // each row: how the tag is added. The click takes the focus, and Tagify has saved the caret; Escape forgets the saved one
        for (const [how, add] of [
            ['from a button', page => page.locator('button').click()],
            ['while the field has the focus', (page, t) => t.run(tagify => { tagify.addMixTags([{ value: 'stan' }]) })],
            ['after Escape closed the list', async (page, t) => { await page.keyboard.press('Escape'); await t.run(tagify => { tagify.addMixTags([{ value: 'stan' }]) }) }],
        ])
            test(`addMixTags() ${how} ${after ? 'adds the tag at the caret and leaves the typed value as text' : 'replaces the whole typed value'}, with the caret ${place}`, async ({ mount, page }) => {
                const t = await mountWithButton(mount)

                await page.keyboard.type('hi @ke')
                await listShown(t)
                for (let i = 0; i < moves; i++) await page.keyboard.press('ArrowLeft')
                await add(page, t)

                await expect(t.input.locator(sel.tag)).toHaveCount(1)
                await t.expectTags('stan')
                // without the spaces that Tagify puts around a tag
                expect((await t.original.inputValue()).replace(/[\u200b\u00a0]/g, '')).toBe(`${before}[[{"value":"stan"${after ? '' : ',"prefix":"@"'}}]]${after}`)
                expect(await t.events('add')).toHaveLength(1)
            })

    // each row: what is typed, where the caret is then, and the text before and after the tag
    for (const [what, typed, caret, before, after, settings] of [
        ['inside a value with spaces', 'hi @all, see you at noon', { text: 'see ' }, 'hi @all, see ', 'you at noon'],
        ['right after the first of two values', 'hi @ke @ke', { text: '@ke' }, 'hi @ke', ' @ke'],
        ['right after the `@` of an email address, when an `@` was typed last', 'bob@x.com and @', { text: 'bob@' }, 'bob@', 'x.com and @'],
        ['before the `@` of a value, when `pattern` matches the space too', 'hi @ke', { text: 'hi ' }, 'hi ', '@ke', { pattern: '(^|\\s)@' }],
    ])
        test(`addMixTags() adds the tag at the caret and keeps all the text, with the caret ${what}`, async ({ mount, page }) => {
            const t = await mount('<button>add</button><textarea></textarea>', (el, pattern) => {
                const tagify = new Tagify(el, { mode: 'mix', pattern: pattern ? new RegExp(pattern) : /@/, dropdown: { enabled: 0 } })

                document.querySelector('button').onclick = () => tagify.addMixTags([{ value: 'stan' }])

                return tagify
            }, settings?.pattern)

            await t.caret('end')
            await page.keyboard.type(typed)
            await t.settled(() => {})
            await t.caret(caret)
            await page.locator('button').click()

            await t.expectTags('stan')
            expect((await t.original.inputValue()).replace(/[\u200b\u00a0]/g, '')).toBe(`${before}[[{"value":"stan"}]]${after}`)
        })

    for (const [list, dropdown] of [['open', { enabled: 0 }], ['turned off', { enabled: false }], ['drawn by the program', { enabled: 0, position: 'manual' }]])
        test(`with the list ${list}, Enter breaks the line after addMixTags() added a tag away from the typed value`, async ({ mount, page }) => {
            const t = await mountWithButton(mount, { dropdown })

            await page.keyboard.type('hi @ke')
            await t.settled(() => {})
            for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft')
            await t.run(tagify => { tagify.addMixTags([{ value: 'stan' }]) })
            await t.expectTags('stan')
            await page.keyboard.press('Enter')

            await expect(t.original).toHaveValue(/^hi \[\[\{"value":"stan"\}\]\]\u00a0?\r?\n@ke$/)
            await t.expectTags('stan')
        })

    // each row: what is typed. With two values, the new tag splits the text, which then has one pattern character less
    for (const typed of ['hi @ke', 'hi @zz, @ke'])
        test(`after addMixTags() added a tag before the last value of "${typed}", typing on in that value opens the list for it`, async ({ mount, page }) => {
            const t = await mountWithButton(mount)

            await page.keyboard.type(typed)
            await listShown(t)
            for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft')
            await t.run(tagify => { tagify.addMixTags([{ value: 'stan' }]) })
            await t.expectTags('stan')
            await listClosed(t)
            await t.forgetEvents()
            await t.caret({ text: '@ke' })
            await page.keyboard.type('n')
            await listShown(t)
            await t.suggestion('kenny').click()

            await t.expectTags('stan', 'kenny')
        })

    test('addMixTags() shows its tag when the program took the typed value out of the field', async ({ mount, page }) => {
        const t = await mountWithButton(mount)

        await page.keyboard.type('hi @ke')
        await listShown(t)
        await t.settled(tagify => { tagify.loadOriginalValues('bye') })
        await t.run(tagify => { tagify.addMixTags([{ value: 'stan' }]) })

        await expect(t.input.locator(sel.tag)).toHaveCount(1)
        await t.expectTags('stan')
    })

    test('after Escape closed its list, another value that starts with the same letter opens the list', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix)

        await t.caret('end')
        await page.keyboard.type('hi @ke')
        await listShown(t)
        await t.settled(() => {})
        await page.keyboard.press('Escape')
        await page.keyboard.type(' and ')
        await t.settled(() => {})
        await t.forgetEvents()
        await page.keyboard.insertText('@ke')

        await listShown(t)
    })

    test('after "@zzz and @", Backspace opens no list for the first value', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix)

        await t.caret('end')
        await page.keyboard.type('@zzz and @')
        await t.settled(() => {})
        await page.keyboard.press('Backspace')

        expect(await t.settled(tagify => tagify.DOM.dropdown.isConnected)).toBe(false)
    })

    test('after the pattern character was deleted, "input" has no prefix', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => {
            const tagify = new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['kenny'], dropdown: { enabled: 0 } })

            tagify.on('input', e => tagify.testPrefix = e.detail.prefix)

            return tagify
        })

        await t.caret('end')
        await page.keyboard.type('@')
        await listShown(t)
        expect(await t.settled(tagify => tagify.testPrefix)).toBe('@')
        await page.keyboard.press('Backspace')

        expect(await t.settled(tagify => [tagify.testPrefix, tagify.DOM.dropdown.isConnected])).toEqual([undefined, false])
    })

    // each row: what is typed, the key that ends the value, the field before the tag
    for (const [text, key, before] of [['hi @', 'Backspace', /^hi /], ['@zzz', 'Enter', /^@zzz\n/]])
        test(`after "${text}" and ${key}, addTags() adds the tag at the caret`, async ({ mount, page }) => {
            const t = await mount('<textarea></textarea>', mix, { enforceWhitelist: true })

            await t.caret('end')
            await page.keyboard.type(text)
            await t.settled(() => {})
            await page.keyboard.press(key)
            await t.settled(() => {})
            await t.run(tagify => {
                tagify.setStateSelection()
                tagify.addTags(['stan'])
            })

            await t.expectTags('stan')
            await expect(t.original).toHaveValue(new RegExp(before.source + '\\[\\[\\{"value":"stan"\\}\\]\\]'))
        })
})

test.describe('#1249 a delimiter typed after a value', () => {
    // each row: the delimiter and the typed text, in which the delimiter comes right after the pattern character
    for (const [delimiters, text] of [[' ', 'hi @ joe'], [',', 'hi @, joe']])
        test(`"${delimiters}" typed right after the pattern character makes no tag of the word after it`, async ({ mount, page }) => {
            const t = await mount('<textarea></textarea>', mix, { delimiters })

            await t.caret('end')
            await page.keyboard.type(text)

            await expect(t.original).toHaveValue(text)
            await expect(t.input.locator(sel.tag)).toHaveCount(0)
            expect(await t.run(tagify => tagify.value)).toEqual([])
            expect(await t.events('add', 'remove')).toEqual([])
            expect((await t.events('input')).length).toBeGreaterThan(5)
        })

    test('a tag added after a delimiter was typed right after the pattern character goes to the caret', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix, { delimiters: ',' })

        await t.caret('end')
        await page.keyboard.type('hi @,')
        await t.settled(() => {})
        await t.caret('start')
        await t.run(tagify => { tagify.addMixTags([{ value: 'stan' }]) })

        await t.expectTags('stan')
        await expect(t.original).toHaveValue(/^\u200b?\[\[\{"value":"stan"\}\]\]\u00a0hi @,$/)
    })

    // each row: the state of the list, the field, the caret in it, settings, the field afterwards
    const rows = [
        ['with the list open', 'hi ', 'end', {}, 'hi TAG,x'],
        ['with the list turned off', 'hi ', 'end', { dropdown: { enabled: false } }, 'hi TAG,x'],
        ['in the middle of the text', 'one two', { text: 'one ' }, {}, 'one TAG,xtwo'],
    ]

    for (const [state, html, caret, settings, field] of rows)
        test(`${state}, makes a tag of it, and the caret stays after the delimiter`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${html}</textarea>`, mix, { delimiters: ',', ...settings })

            await t.caret(caret)
            await page.keyboard.type('@foo')
            await t.settled(() => {})
            await page.keyboard.type(',x')

            await t.expectTags('foo')
            await expect(t.original).toHaveValue(fieldValue(field.replace('TAG', '[[{"value":"foo","prefix":"@"}]]')))
        })

    test('without the setting `delimiters`, the text "null" typed after a value is no delimiter', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix)

        await t.caret('end')
        await page.keyboard.type('hi @annull')
        await t.settled(() => {})

        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('hi @annull'))
    })
})

test.describe('undo and redo', () => {
    const FIELD = '<textarea>hello [[kenny]] and [[{"value":"stan","id":7}]] end</textarea>'
    const RESTORED = 'hello [[{"value":"kenny"}]] and [[{"value":"stan","id":7}]] end'
    // a mark would fail the run whenever the defect does not show
    const UNDO_IN_WEBKIT = 'decision 52: in WebKit, about 1 run in 15, the undone tags are back in the page but not in `tagify.value`'

    test('#1751 undo of the last text deleted before a tag stops at what Tagify changed before it', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]]w[[b]] </textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('end')
        await page.keyboard.insertText('k')
        await t.run(tagify => tagify.injectAtCaret('!'))
        await t.caret({ text: 'w' })
        await page.keyboard.press('Backspace')
        await page.keyboard.press(UNDO)
        await page.keyboard.press(UNDO)
        await t.settled(() => {})

        expect((await t.original.inputValue()).replaceAll('\u200B', '')).toMatch(fieldValue('[[{"value":"a"}]]w[[{"value":"b"}]] k!'))
    })

    test('#1751 the only tag of the field, removed with Delete, comes back with undo', async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', UNDO_IN_WEBKIT)

        const t = await mount('<textarea>[[a]]</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('start')
        await page.keyboard.press('Delete')
        await t.expectTags()
        await page.keyboard.press(UNDO)

        await t.expectTags('a')
    })

    // each row: the caret has a zero-width space after it at the second Delete, after text and after a tag
    for (const [what, field, caret] of [['text', 'x [[b]][[c]]', { before: 'b' }], ['a tag', '[[a]][[b]][[c]]', { after: 'a' }]])
        test(`#1751 two tags after ${what}, removed with Delete, come back with undo`, async ({ mount, page, browserName }) => {
            test.skip(browserName == 'webkit', UNDO_IN_WEBKIT)

            const t = await mount(`<textarea>${field}</textarea>`, el => new Tagify(el, { mode: 'mix' }))
            const before = what == 'text' ? [] : ['a']

            await t.caret(caret)
            await page.keyboard.press('Delete')
            await t.expectTags(...before, 'c')
            await page.keyboard.press('Delete')
            await t.expectTags(...before)
            await page.keyboard.press(UNDO)
            await page.keyboard.press(UNDO)

            await t.expectTags(...before, 'b', 'c')
        })

    test('#1766 a tag that Delete removed after `beforeRemoveTag` agreed comes back with undo', async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', UNDO_IN_WEBKIT)

        const t = await mount('<textarea>x [[a]] z</textarea>', el => new Tagify(el, { mode: 'mix', hooks: { beforeRemoveTag: async () => {} } }))

        await t.caret({ text: 'x ' })
        await page.keyboard.press('Delete')
        await t.expectTags()
        await page.keyboard.press(UNDO)

        await t.expectTags('a')
    })

    test('#1805 text and a tag that Enter replaced come back with undo', async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', UNDO_IN_WEBKIT)

        const t = await mount('<textarea>one [[a]] two</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.input.focus()
        await t.run(({ DOM: { input } }) => { getSelection().setBaseAndExtent(input.firstChild, 2, input.childNodes[2], 2) })
        await page.keyboard.press('Enter')
        await expect(t.original).toHaveValue(fieldValue('on\nwo'))
        await page.keyboard.press(UNDO)

        await t.expectTags('a')
        await expect(t.original).toHaveValue(fieldValue('one [[{"value":"a"}]] two'))
    })

    test('a tag after text, removed with Delete, comes back with undo', async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', UNDO_IN_WEBKIT)

        const t = await mount('<textarea>x [[b]] z</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ before: 'b' })
        await page.keyboard.press('Delete')
        await t.expectTags()
        await page.keyboard.press(UNDO)

        await t.expectTags('b')
    })

    for (const { key, noRedoIn } of REDO) {
        test(`undo brings back the text and the tags of a deleted selection with their data, and redo with ${key} removes them again and fires "remove" for each`, async ({ mount, page, browserName }) => {
            test.skip(browserName == noRedoIn, `${key} redoes nothing in ${browserName}`)
            test.skip(browserName == 'webkit', UNDO_IN_WEBKIT)
            const t = await mount(FIELD, mix)

            await t.caret('end')
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.press('Delete')
            await t.expectTags()
            await t.forgetEvents()

            await page.keyboard.press(UNDO)
            await t.expectTags('kenny', 'stan')
            await expect(t.input).toHaveText('hello kenny and stan end')
            await expect(t.original).toHaveValue(fieldValue(RESTORED))
            expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'kenny' }, { value: 'stan', id: 7 }])

            await page.keyboard.press(key)
            await t.expectTags()
            await expect(t.original).toHaveValue(fieldValue(''))
            expect((await t.events('remove')).map(event => event.data)).toEqual([{ value: 'kenny' }, { value: 'stan', id: 7 }])
        })

        test(`#1731 undo, and redo with ${key}, of text typed after a tag change only that text`, async ({ mount, page, browserName }) => {
            test.skip(browserName == noRedoIn, `${key} redoes nothing in ${browserName}`)
            const t = await mount('<textarea>hello [[kenny]]</textarea>', mix)

            await t.caret('end')
            await page.keyboard.insertText(' world')
            await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"kenny"}]] world'))

            await page.keyboard.press(UNDO)
            await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"kenny"}]]'))

            await page.keyboard.press(key)
            await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"kenny"}]] world'))
            await t.expectTags('kenny')
        })

        test(`after a suggestion became a tag, undo and then redo with ${key} give back the text and the tag as they were`, async ({ mount, page, browserName }) => {
            test.skip(browserName == noRedoIn, `${key} redoes nothing in ${browserName}`)
            const t = await mount('<textarea></textarea>', mix)

            await t.caret('end')
            await page.keyboard.insertText('hi ')
            await page.keyboard.insertText('@k')
            await listShown(t)
            await t.suggestion('kenny').click()
            await caretAfterTag(t, 'kenny')
            await t.expectTags('kenny')
            await expect(t.input).toHaveText(/^hi kenny\s*$/)

            await page.keyboard.press(UNDO)
            await page.keyboard.press(key)

            await t.expectTags('kenny')
            await expect(t.input).toHaveText(/^hi kenny\s*$/)
            // the no-break space after the tag reaches the field only with its next update
            await expect(t.original).toHaveValue(new RegExp(`^${escapeRegExp('hi [[{"value":"kenny","prefix":"@"}]]')}\\s*$`))
        })
    }

    test('undo takes back text typed right after a chosen suggestion, also once Tagify has changed the classes of the tag', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix)

        await t.caret('end')
        await page.keyboard.insertText('hi @k')
        await listShown(t)
        await t.suggestion('kenny').click()
        await caretAfterTag(t, 'kenny')
        await expect(t.input).toHaveText(/^hi kenny\s*$/)
        // typed before the timer of the new tag adds a class to it
        await page.keyboard.insertText('is')
        await expect(t.tag('kenny')).toHaveClass(new RegExp(sel.tagNoAnimation.slice(1)))

        await page.keyboard.press(UNDO)

        await expect(t.input).toHaveText(/^hi kenny\s*$/)
        await t.expectTags('kenny')
    })

    test('#1731 undo takes back text typed after a tag that a suggestion just made at the end of the field, and stops there', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix, { mixMode: { insertAfterTag: '' } })

        await t.caret('end')
        await page.keyboard.insertText('hi @k')
        await listShown(t)
        await t.suggestion('kenny').click()
        await caretAfterTag(t, 'kenny')
        await page.keyboard.insertText(' Z')
        await expect(t.original).toHaveValue(fieldValue('hi [[{"value":"kenny","prefix":"@"}]] Z'))

        for (let i = 0; i < 3; i++) await page.keyboard.press(UNDO)

        await t.expectTags('kenny')
        await expect(t.original).toHaveValue(fieldValue('hi [[{"value":"kenny","prefix":"@"}]]'))
    })

    test('#1731 undo brings back a text with tags that was typed over', async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', UNDO_IN_WEBKIT)
        const t = await mount(FIELD, mix)

        await t.caret('end')
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.insertText('Q')
        await expect(t.original).toHaveValue(fieldValue('Q'))

        await page.keyboard.press(UNDO)

        await t.expectTags('kenny', 'stan')
        await expect(t.original).toHaveValue(fieldValue(RESTORED))
    })

    test('#1731 undo gives back text that was typed after a tag and deleted again, and then takes it away, also after a redo', async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', 'WebKit undoes the typing and the deleting in one step')
        const t = await mount('<textarea>hello [[kenny]]</textarea>', mix)

        await t.caret('end')
        await page.keyboard.insertText('Z')
        await page.keyboard.press('Backspace')
        await expect(t.input).toHaveText('hello kenny')

        await page.keyboard.press(UNDO)
        await expect(t.input).toHaveText('hello kennyZ')

        for (let i = 0; i < 2; i++) await page.keyboard.press(UNDO)
        await expect(t.input).toHaveText('hello kenny')
        await t.expectTags('kenny')

        for (let i = 0; i < 2; i++) await page.keyboard.press(REDO[0].key)
        await expect(t.input).toHaveText('hello kenny')
        await page.keyboard.press(UNDO)
        await expect(t.input).toHaveText('hello kennyZ')
    })

    test('#1739 #1731 undo takes back the first text typed in an empty field, and redo gives it back without a line break', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', mix)

        await t.caret('end')
        await page.keyboard.insertText('Z')
        await expect(t.original).toHaveValue(fieldValue('Z'))

        await page.keyboard.press(UNDO)
        await expect(t.input).toHaveText('')
        await expect(t.original).toHaveValue(fieldValue(''))

        await page.keyboard.press(REDO[0].key)
        await expect(t.input).toHaveText('Z')
        await t.events() // settled
        await expect(t.original).toHaveValue(fieldValue('Z'))
    })

    test('#1739 Delete in an empty field adds nothing to it, so the placeholder stays', async ({ mount, page }) => {
        const t = await mount('<textarea placeholder="write"></textarea>', mix)

        await t.caret('end')
        await page.keyboard.press('Delete')

        expect((await t.events('keydown')).length).toBe(1)
        expect(await t.run(tagify => tagify.DOM.input.innerHTML)).toBe('')
    })

    test('#1731 undo stops at a line break that Enter made after the text was changed further up', async ({ mount, page }) => {
        const t = await mount('<textarea>abc def</textarea>', mix)

        await t.caret({ text: 'abc' })
        await page.keyboard.insertText('X')
        await t.caret('end')
        await page.keyboard.press('Enter')
        await expect(t.original).toHaveValue(fieldValue('abcX def\n'))

        await page.keyboard.press(UNDO)

        await t.events() // settled
        await expect(t.original).toHaveValue(fieldValue('abcX def\n'))
    })

    test('#1731 undo after an edit that left a tag unchanged takes back nothing from before the edit', async ({ mount, page }) => {
        const t = await mount('<textarea>hello</textarea>', mix)

        await t.caret('end')
        await page.keyboard.insertText(' hi @k')
        await listShown(t)
        await t.suggestion('kenny').click()
        await caretAfterTag(t, 'kenny')
        await t.tag('kenny').dblclick()
        await expect(t.tag('kenny')).toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await page.keyboard.insertText('x')
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Enter')
        await expect(t.tag('kenny')).not.toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await t.caret({ after: 'kenny' })

        for (let i = 0; i < 3; i++) await page.keyboard.press(UNDO)

        await t.events() // settled
        await t.expectTags('kenny')
        await expect(t.input).toHaveText(/^hello hi kenny\s*$/)
    })

    test('#1697 undo after an edit that a click on a field inside the tag ended takes back nothing from before the edit', async ({ mount, page }) => {
        const t = await mount('<textarea>hello</textarea>', el => new Tagify(el, { mode: 'mix', pattern: '@', whitelist: ['kenny', 'stan'], dropdown: { enabled: 1 }, templates: {
            tag(data, { settings: { classNames } }) {
                return `<tag contenteditable="false" tabindex="-1" class="${classNames.tag}" ${this.getAttributes(data)}>
                    <div><span class="${classNames.tagText}">${data.value}</span></div><input class="field">
                </tag>`
            },
        } }))

        await t.caret('end')
        await page.keyboard.insertText(' hi @k')
        await listShown(t)
        await t.suggestion('kenny').click()
        await caretAfterTag(t, 'kenny')
        await t.tag('kenny').locator(sel.tagText).dblclick()
        await expect(t.tag('kenny')).toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await page.keyboard.insertText('x')
        await page.keyboard.press('Backspace')
        await page.locator('.field').click()
        await expect(page.locator('.field')).toBeFocused()
        await expect(t.tag('kenny')).not.toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await t.caret({ after: 'kenny' })

        for (let i = 0; i < 3; i++) await page.keyboard.press(UNDO)

        await t.events() // settled
        await t.expectTags('kenny')
        await expect(t.input).toHaveText(/^hello hi kenny\s*$/)
    })

    // each row: what ends the edit. A click on a field inside the tag keeps the tag element, Enter puts another in its place
    for (const { how, end } of [
        { how: 'Enter ended', end: page => page.keyboard.press('Enter') },
        { how: 'a click on a field inside the tag ended', end: page => page.locator('.field').click() },
        { how: 'a program ended with `replaceTag()`', end: page => page.evaluate(() => { tagify.replaceTag(tagify.getTagElms()[0]) }) },
    ]) {
        test(`#1764 undo and redo after an edit that changed a tag, and that ${how}, bring back nothing from before the edit`, async ({ mount, page }) => {
            const t = await mount('<textarea>hello</textarea>', el => new Tagify(el, { mode: 'mix', pattern: '@', whitelist: ['kenny', 'stan'], dropdown: { enabled: 1 }, templates: {
                tag(data, { settings: { classNames } }) {
                    return `<tag contenteditable="false" tabindex="-1" class="${classNames.tag}" ${this.getAttributes(data)}>
                        <div><span class="${classNames.tagText}">${data.value}</span></div><input class="field">
                    </tag>`
                },
            } }))

            await t.caret('end')
            await page.keyboard.insertText(' hi @k')
            await listShown(t)
            await t.suggestion('kenny').click()
            await caretAfterTag(t, 'kenny')
            await t.tag('kenny').locator(sel.tagText).dblclick()
            await expect(t.tag('kenny')).toHaveClass(new RegExp(sel.tagEditing.slice(1)))
            await page.keyboard.press('End')
            await page.keyboard.insertText('x')
            await end(page)
            await expect(t.tag('kennyx')).not.toHaveClass(new RegExp(sel.tagEditing.slice(1)))
            await t.caret({ after: 'kennyx' })

            for (let i = 0; i < 3; i++) await page.keyboard.press(UNDO)
            for (let i = 0; i < 3; i++) await page.keyboard.press(REDO[0].key)

            await t.events() // settled
            await expect(t.input).toHaveText(/^hello hi kennyx\s*$/)
            await expect(t.original).toHaveValue(/^hello hi \[\[\{"value":"kennyx","prefix":"@"\}\]\]\s*$/)

            // text typed after the edit can still be undone
            await page.keyboard.insertText('Z')
            await expect(t.input).toHaveText(/^hello hi kennyx\s*Z\s*$/)
            await page.keyboard.press(UNDO)
            await expect(t.input).toHaveText(/^hello hi kennyx\s*$/)
        })
    }

    test('#1764 text typed before a tag was opened and left unchanged can still be undone', async ({ mount, page }) => {
        const t = await mount('<textarea>hi [[kenny]]</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('end')
        await page.keyboard.insertText(' abc')
        await t.tag('kenny').dblclick()
        await expect(t.tag('kenny')).toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await page.keyboard.press('Enter')
        await expect(t.tag('kenny')).not.toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await t.caret('end')
        await expect(t.input).toHaveText('hi kenny abc')

        for (let i = 0; i < 2; i++) await page.keyboard.press(UNDO)

        await t.events() // settled
        await expect(t.input).toHaveText('hi kenny')
        await expect(t.original).toHaveValue(fieldValue('hi [[{"value":"kenny"}]]'))
    })

    test('#1764 undo stops right after a tag that a program replaced with the same text while the user was typing', async ({ mount, page }) => {
        const t = await mount('<textarea>hello</textarea>', mix)

        await t.caret('end')
        await page.keyboard.insertText(' hi @k')
        await listShown(t)
        await t.suggestion('kenny').click()
        await caretAfterTag(t, 'kenny')
        await page.keyboard.type('abc')
        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0], { value: 'kenny', prefix: '@', id: 1 }) }) // as after a request
        await page.keyboard.type('d')
        await expect(t.input).toHaveText(/^hello hi kenny\s*abcd\s*$/)

        for (let i = 0; i < 6; i++) await page.keyboard.press(UNDO)

        await t.events() // settled
        await expect(t.input).toHaveText(/^hello hi kenny\s*$/)
        await expect(t.original).toHaveValue(/^hello hi \[\[\{"value":"kenny","prefix":"@","id":1\}\]\]\s*$/)
    })

    // each row: who makes the tag right before the text. A program does both in one go. The caret comes after a suggestion's tag
    // only later, so a listener of "add" inserts the text before it
    for (const { who, tag, before = '', make } of [
        { who: 'a suggestion', tag: 'kenny', make: async (t, page) => {
            await page.keyboard.insertText(' hi @k')
            await listShown(t)
            await t.suggestion('kenny').click()
            await caretAfterTag(t, 'kenny')
            await t.run(() => { document.execCommand('insertText', false, 'E') })
        } },
        { who: 'addTags()', tag: 'stan', make: async (t, page) => {
            await page.keyboard.insertText(' hi ')
            await t.run(tagify => {
                tagify.addTags(['stan'])
                document.execCommand('insertText', false, 'E')
            })
        } },
        { who: 'a suggestion, from a listener of "add",', tag: 'kenny', before: 'E', make: async (t, page) => {
            await t.run(tagify => { tagify.on('add', () => document.execCommand('insertText', false, 'E')) })
            await page.keyboard.insertText(' hi @k')
            await listShown(t)
            await t.suggestion('kenny').click()
        } },
    ])
        test(`#1781 undo of text that a program inserted next to a tag made by ${who} takes back only that text, and redo gives it back`, async ({ mount, page, browserName }) => {
            test.skip(!!before && browserName == 'webkit', 'WebKit undoes the typed and the inserted text in one step')
            const t = await mount('<textarea>hello</textarea>', mix)
            const field = new RegExp(`^hello hi ${tag}\\s*$`)
            const withText = new RegExp(before ? `^hello hi E${tag}\\s*$` : `^hello hi ${tag}\\s*E\\s*$`)

            await t.caret('end')
            await make(t, page)
            await expect(t.input).toHaveText(withText)

            await page.keyboard.press(UNDO)
            await expect(t.input).toHaveText(field)
            await page.keyboard.press(REDO[0].key)
            await expect(t.input).toHaveText(withText)

            // further undo steps are those from before the tag, and redo would bring back the "@k"
            for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO)
            for (let i = 0; i < 5; i++) await page.keyboard.press(REDO[0].key)
            await t.events() // settled
            await expect(t.input).toHaveText(field)
            await t.expectTags(tag)
            expect(await t.original.inputValue()).not.toContain('@k')
        })

    test('#1781 undo of two texts that a program inserted shortly after each other stops at the tag before them', async ({ mount, page }) => {
        const t = await mount('<textarea>hello</textarea>', mix, { mixMode: { insertAfterTag: '' } })

        await t.caret('end')
        await page.keyboard.insertText(' hi ')
        await t.run(async tagify => {
            tagify.addTags(['stan'])
            document.execCommand('insertText', false, 'E')
            await null // Tagify puts back the last <br>, which Chromium took away
            document.execCommand('insertText', false, 'F')
        })
        await expect(t.input).toHaveText('hello hi stanEF')

        for (let i = 0; i < 5; i++) await page.keyboard.press(UNDO)

        await t.events() // settled
        await expect(t.input).toHaveText('hello hi stan')
    })

    test('#1781 undo stops at a tag also when another one was added and removed after the user typed', async ({ mount, page }) => {
        const t = await mount('<textarea>hello</textarea>', mix, { mixMode: { insertAfterTag: '' } })

        await t.caret('end')
        await page.keyboard.insertText(' hi @k')
        await listShown(t)
        await t.suggestion('kenny').click()
        await caretAfterTag(t, 'kenny')
        await page.keyboard.insertText(' abc')
        await t.run(tagify => { tagify.addTags(['stan']) })
        await t.tag('stan').locator(sel.tagX).click()
        await expect(t.tag('stan')).toHaveCount(0)
        await t.caret('end')

        for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO)

        await t.events() // settled
        await expect(t.input).toHaveText(/^hello hi kenny\s*$/)
        await t.expectTags('kenny')
    })

    // each row: when the program inserts the text
    for (const { when, isListener } of [{ when: 'after a tag was removed' }, { when: 'in a listener of "remove"', isListener: true }])
        test(`#1781 undo of text that a program inserted ${when} brings back nothing from before the removal, nor does redo`, async ({ mount, page }) => {
            const t = await mount('<textarea>hello [[kenny]]</textarea>', mix)

            await t.caret('end')
            await page.keyboard.insertText(' abc')
            if (isListener) await t.run(tagify => { tagify.on('remove', () => document.execCommand('insertText', false, 'E')) })
            await t.tag('kenny').locator(sel.tagX).click()
            await expect(t.tag('kenny')).toHaveCount(0)
            if (!isListener) {
                await t.caret('end')
                await t.run(() => { document.execCommand('insertText', false, 'E') })
            }
            await expect(t.input).toHaveText(/E/)

            for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO)
            for (let i = 0; i < 5; i++) await page.keyboard.press(REDO[0].key)

            await t.events() // settled
            await expect(t.input).toHaveText(/^hello\s+abc$/)
            await expect(t.original).toHaveValue(/^hello\s+abc\s*$/)
        })

    test('#1781 undo of text that a program inserted right after it loaded a value leaves that value', async ({ mount, page }) => {
        const t = await mount('<textarea>hello</textarea>', mix)

        await t.caret('end')
        await page.keyboard.insertText(' abc')
        await t.run(tagify => {
            tagify.loadOriginalValues('new')
            getSelection().collapse(tagify.DOM.input.firstChild, 3)
            document.execCommand('insertText', false, 'E')
        })
        await expect(t.input).toHaveText('newE')

        for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO)
        for (let i = 0; i < 5; i++) await page.keyboard.press(REDO[0].key)

        await t.events() // settled
        await expect(t.input).toHaveText('new')
    })

    test('#1781 undo of typed text stops at a tag also when the page changed the text in the tag', async ({ mount, page }) => {
        const t = await mount('<textarea>hello</textarea>', mix)

        await t.caret('end')
        await page.keyboard.insertText(' hi @k')
        await listShown(t)
        await t.suggestion('kenny').click()
        await caretAfterTag(t, 'kenny')
        await t.events() // settled
        await t.run(tagify => { tagify.getTagTextNode(tagify.getTagElms()[0]).textContent = 'Kenny M' })
        await page.keyboard.insertText('E')

        for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO)
        for (let i = 0; i < 5; i++) await page.keyboard.press(REDO[0].key)

        await t.events() // settled
        await expect(t.input).toHaveText(/^hello hi Kenny M\s*$/)
        await expect(t.original).toHaveValue(/^hello hi \[\[/)
    })

    test('#1781 undo of text that a program inserted after a tag at the start of a line stops at the tag', async ({ mount, page }) => {
        const t = await mount('<textarea>hello</textarea>', mix)

        await t.caret('end')
        await page.keyboard.insertText(' hi')
        await page.keyboard.press('Enter')
        await expect(t.original).toHaveValue(/^hello hi\n/)
        await t.run(tagify => { tagify.addTags(['stan']) })
        await t.expectTags('stan')
        await t.run(() => { document.execCommand('insertText', false, 'E') })
        await expect(t.input).toHaveText(/^hello hi[\s\u200B]*stan\s*E\s*$/)

        for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO)

        await t.events() // settled
        await expect(t.input).toHaveText(/^hello hi[\s\u200B]*stan\s*$/)
    })

    test('#1781 undo and redo of text typed after a tag change only that text, also when a listener of the page gets the "input" event first', async ({ mount, page }) => {
        const t = await mount('<textarea>hello</textarea>', mix, { mixMode: { insertAfterTag: '' } })
        const field = /^hello hi stan\s*$/
        const withText = /^hello hi stan\s*abc\s*$/

        await t.run(tagify => { tagify.DOM.scope.addEventListener('input', () => {}, true) })
        await t.caret('end')
        await page.keyboard.insertText(' hi ')
        await t.run(tagify => { tagify.addTags(['stan']) })
        await page.keyboard.insertText(' abc')
        await expect(t.input).toHaveText(withText)

        await page.keyboard.press(UNDO)
        await expect(t.input).toHaveText(field)
        await page.keyboard.press(REDO[0].key)
        await expect(t.input).toHaveText(withText)
        for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO)

        await t.events() // settled
        await expect(t.input).toHaveText(field)
        await t.expectTags('stan')
    })

    test('#1731 redo after an edit that left a tag unchanged loses no text', async ({ mount, page }) => {
        const t = await mount('<textarea>hi [[kenny]]</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('end')
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.insertText('Q')
        await expect(t.input).toHaveText('Q')
        await page.keyboard.press(UNDO)
        await expect(t.input).toHaveText('hi kenny')
        await t.tag('kenny').dblclick()
        await expect(t.tag('kenny')).toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await page.keyboard.press('Enter')
        await expect(t.tag('kenny')).not.toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await t.caret('end')

        await page.keyboard.press(REDO[0].key)

        await t.events() // settled
        await expect(t.input).toHaveText('hi kenny')
        await expect(t.original).toHaveValue(fieldValue('hi [[{"value":"kenny"}]]'))
    })

    test('#1731 undo after a program loaded the same value again leaves the text as it is', async ({ mount, page }) => {
        const t = await mount('<textarea>hi [[kenny]] yo</textarea>', mix)

        await t.caret('end')
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.insertText('Q')
        await expect(t.input).toHaveText('Q')
        await t.run(tagify => { tagify.loadOriginalValues('Q') })
        await t.caret('end')

        await page.keyboard.press(UNDO)

        await t.events() // settled
        await expect(t.input).toHaveText('Q')
        await t.expectTags()
    })

    test('#1731 a line break that a program moves stays where it was put, also when it takes the last <br> away', async ({ mount, page }) => {
        const t = await mount('<textarea>ab</textarea>', mix)

        await t.caret({ text: 'a' })
        await page.keyboard.press('Enter')
        await t.run(tagify => {
            const { input } = tagify.DOM

            input.lastChild.remove()
            input.prepend(input.querySelector('br'))
        })
        await t.run(tagify => { tagify.update() })

        await expect(t.original).toHaveValue(fieldValue('\nab'))
    })

    test('after undo brought tags back, a blur fires "change" with the restored field', async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', UNDO_IN_WEBKIT)
        const t = await mount(FIELD + '<button>outside</button>', mix)

        await t.caret('end')
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('Delete')
        await page.keyboard.press(UNDO)
        await t.expectTags('kenny', 'stan')
        await page.locator('button').focus()

        await expect(t.original).toHaveValue(fieldValue(RESTORED))
        expect(await t.changes()).toEqual([await t.original.inputValue()])
    })

    test('after undo brought tags back, a blur fires "change" also when the last one had the same text', async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', UNDO_IN_WEBKIT)
        const t = await mount(FIELD + '<button>outside</button>', mix)
        const outside = page.locator('button')

        await t.caret('end')
        await page.keyboard.type('x')
        await expect(t.original).toHaveValue(/x$/)
        await outside.focus()
        await t.caret('end')
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('Delete')
        await page.keyboard.press(UNDO)
        await t.expectTags('kenny', 'stan')
        await outside.focus()

        const value = await t.original.inputValue()
        expect(await t.changes()).toEqual([value, value])
    })

    test('undo and redo after Backspace removed the tag before the caret leave the text and the tags as they are', async ({ mount, page }) => {
        const t = await mount('<textarea>hello [[kenny]] end</textarea>', mix)

        await t.caret({ after: 'kenny' })
        await page.keyboard.press('Backspace')
        await t.expectTags()

        for (const key of ALL_UNDO_KEYS) await page.keyboard.press(key)

        await t.expectTags()
        await expect(t.original).toHaveValue(fieldValue('hello  end'))
    })

    // types text, chooses a suggestion, and puts a form field in its tag, as a custom template may. The browser still has undo
    // steps from before the choice, which Tagify never lets it replay
    const mountWithField = async (mount, page, html) => {
        const t = await mount('<textarea>hello</textarea>', mix)

        await t.caret('end')
        await page.keyboard.insertText(' hi ')
        await page.keyboard.insertText('@k')
        await listShown(t)
        await t.suggestion('kenny').click()
        await caretAfterTag(t, 'kenny')
        await t.run((tagify, html) => { tagify.getTagElms()[0].insertAdjacentHTML('beforeend', html) }, html)
        await t.tags.locator('.qty').click()

        return t
    }

    // the text and the tag of mountWithField(), unchanged
    const UNCHANGED = new RegExp(`^${escapeRegExp('hello hi [[{"value":"kenny","prefix":"@"}]]')}\\s*$`)

    for (const field of ['<input class="qty">', '<textarea class="qty"></textarea>']) {
        test(`#1672 text cut and pasted in ${field} inside a tag stays there, and undo takes the paste back`, async ({ mount, page }) => {
            const t = await mountWithField(mount, page, field), qty = t.tags.locator('.qty')

            await page.keyboard.insertText('12')
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.press('ControlOrMeta+x')
            await expect(qty).toHaveValue('')
            await page.keyboard.press('ControlOrMeta+v')

            await expect(qty).toHaveValue('12')
            await expect(qty).toBeFocused()
            await expect(t.original).toHaveValue(UNCHANGED)
            expect(await t.events('paste')).toEqual([])

            await page.keyboard.press(UNDO)
            await expect(qty).toHaveValue('')
        })

        for (const { key, noRedoIn } of REDO)
            test(`#1672 undo, and redo with ${key}, of text typed in ${field} inside a tag change only that text`, async ({ mount, page, browserName }) => {
                test.skip(browserName == noRedoIn, `${key} redoes nothing in ${browserName}`)
                const t = await mountWithField(mount, page, field), qty = t.tags.locator('.qty')

                await page.keyboard.insertText('12')
                await page.keyboard.press(UNDO)
                await expect(qty).toHaveValue('')

                await page.keyboard.press(key)
                await expect(qty).toHaveValue('12')

                for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO)
                await expect(qty).toHaveValue('')
                await t.events() // settled
                await expect(t.original).toHaveValue(UNCHANGED)
            })
    }

    // text pasted in an editable element stands in a <span> of its own in Chromium
    for (const html of ['<input class="qty">', '<div class="qty" contenteditable></div>'])
        test(`#1679 text cut and pasted in ${html} of a web component inside a tag stays there, and undo and redo change only that text`, async ({ mount, page }) => {
            const t = await mountWithField(mount, page, '<b class="qty">b</b>'), qty = t.tags.locator('x-field .qty'),
                content = () => qty.evaluate(field => field.value ?? field.textContent)

            await t.addWebComponent(html)
            await qty.focus()
            await page.keyboard.insertText('12')
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.press('ControlOrMeta+x')
            await expect.poll(content).toBe('')
            await page.keyboard.press('ControlOrMeta+v')

            await expect.poll(content).toBe('12')
            await expect(qty).toBeFocused()
            await expect(t.original).toHaveValue(UNCHANGED)
            expect(await t.events('paste')).toEqual([])

            await page.keyboard.press(UNDO)
            await expect.poll(content).toBe('')
            await page.keyboard.press(REDO[0].key)
            await expect.poll(content).toBe('12')
            await page.keyboard.press(UNDO)
            await expect.poll(content).toBe('')
            for (let i = 0; i < 5; i++) await page.keyboard.press(UNDO)
            await t.events() // settled
            await expect(t.original).toHaveValue(UNCHANGED)
        })

    test('#1679 text pasted in an editable element inside a tag, in no web component, loses its formatting', async ({ mount, page }) => {
        const t = await mountWithField(mount, page, '<b class="qty" contenteditable>12</b>'), qty = t.tags.locator('.qty')

        await qty.evaluate(elm => {
            const clipboardData = new DataTransfer()
            clipboardData.setData('text/plain', '7')
            clipboardData.setData('text/html', '<i>7</i>')
            window.isPrevented = !elm.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
        })

        expect(await page.evaluate(() => window.isPrevented)).toBe(true) // so the browser does not paste the <i>
    })

    test('#1672 undo after a click on a checkbox inside a tag brings back no step of the text from before the tag', async ({ mount, page }) => {
        const t = await mountWithField(mount, page, '<input type="checkbox" class="qty">')

        await expect(t.tags.locator('.qty')).toBeChecked()
        for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO)

        await t.events() // settled
        await expect(t.original).toHaveValue(UNCHANGED)
    })

    test('undo and redo with nothing to undo change nothing and fire no event', async ({ mount, page }) => {
        const t = await mount('<textarea>hello [[kenny]] end</textarea>', mix)

        await t.caret('end')
        for (const key of ALL_UNDO_KEYS) await page.keyboard.press(key)

        await t.expectTags('kenny')
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"kenny"}]] end'))
        expect((await t.events()).map(event => event.type).filter(type => type != 'keydown' && type != 'focus')).toEqual([])
        expect(await t.changes()).toEqual([])
    })
})
