import { test, expect, sel } from './support/fixtures'

// a textarea in mix mode: text with tags in it. Typing "@" opens the suggestions.
// The field does not hold a JSON array in this mode, so tests assert it with expect(t.original).toHaveValue(…)
const mix = (el, settings) => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['kenny', 'kyle', 'stan'], dropdown: { enabled: 0 }, ...settings })

const active = new RegExp(sel.dropdownItemActive.slice(1))
const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// the field holds exactly `text`, except that Tagify may add a "\n" at the end (it keeps a <br> at the end of the input
// after the first edit) and, with `zws`, a U+200B at the start (when the content starts with a tag).
// A tag that Tagify inserts (a chosen suggestion, addTags()) is followed by a no-break space: " " in the expected text
const fieldValue = (text, { zws = false } = {}) => new RegExp(`^${zws ? '​?' : ''}${escapeRegExp(text)}\n?$`)

// the field holds `text` somewhere
const containing = text => new RegExp(escapeRegExp(text))

// waits until the caret is after the tag with this text. Tagify moves it there from a timer after it made a tag of a
// suggestion: a key pressed before that lands in front of the tag
const caretAfterTag = (t, text) => expect.poll(() => t.page.evaluate(text => {
    const tag = window.tagify.getTagElms().find(tag => tag.querySelector('.' + window.tagify.settings.classNames.tagText)?.textContent == text)
    const selection = getSelection()

    if (!tag || !selection.rangeCount) return false

    const afterTag = document.createRange()

    afterTag.setStartAfter(tag)

    return selection.getRangeAt(0).compareBoundaryPoints(Range.START_TO_START, afterTag) >= 0
}, text)).toBe(true)

// waits until the list has been shown `count` times since mount(). The list is drawn, and its first item highlighted,
// before the listeners that choose an item are bound from a timer, which Firefox may run late: a key or a click in
// between is not a choice (and, in Firefox, waiting on the list's elements then sometimes crashes the page).
// "dropdown:show" fires after the binding, so after this the list can be used
const listShown = (t, count = 1) => expect.poll(() => t.run(tagify => tagify.testEvents.filter(event => event.type == 'dropdown:show').length)).toBeGreaterThanOrEqual(count)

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
    test.fail(true, 'the tag is removed and the field updated, but no `remove` fires')

    const t = await mount('<textarea>hello [[kenny]] and [[stan]] end</textarea>', mix)

    await t.caret({ after: 'kenny' })
    await page.keyboard.press('Backspace')

    await t.expectTags('stan')
    await expect(t.original).toHaveValue(/^hello  and \[\[\{"value":"stan"\}\]\] end\s*$/)
    expect(await t.events('remove')).toHaveLength(1)
})

test('the pattern character opens the suggestions only after a character of `mixTagsAllowedAfter`', async ({ mount, page }) => {
    test.fail(true, '`a@` opens the list')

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
    test('#317 Enter makes one line break, and the input grows', async ({ mount, page, browserName }) => {
        test.fail(browserName == 'firefox', 'the value is `a\\n\\nb`: Firefox inserts its own line break and Tagify adds a `<br>`')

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

    test('Enter in the text between two tags makes one line break there', async ({ mount, page, browserName }) => {
        test.fail(browserName == 'firefox', 'two line breaks (`big \\n\\nXworld`)')

        const t = await mount('<textarea>hello [[kenny]] big world [[stan]] end</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'big ' })
        await page.keyboard.press('Enter')
        await page.keyboard.type('X')

        await t.expectTags('kenny', 'stan')
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"kenny"}]] big \nXworld [[{"value":"stan"}]] end'))
    })

    test('#906 #805 Enter twice makes two line breaks', async ({ mount, page, browserName }) => {
        test.fail(browserName == 'firefox', 'four line breaks (`test\\n\\n\\n\\ntest`)')

        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('end')
        await page.keyboard.type('test')
        await page.keyboard.press('Enter')
        await page.keyboard.press('Enter')
        await page.keyboard.type('test')

        await t.expectTags()
        await expect.poll(async () => (await t.original.inputValue()).trim()).toBe('test\n\ntest')
    })
})

test.describe('removing tags', () => {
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
        test.fail(true, 'the tag is removed and the field updated, but no `remove` fires')

        const t = await mount('<textarea>hello [[kenny]] and [[stan]] end</textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@/ }))

        await t.caret({ before: 'stan' })
        await page.keyboard.press('Delete')

        await t.expectTags('kenny')
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"kenny"}]] and  end'))
        expect(await t.events('remove')).toHaveLength(1)
    })

    test('#1366 a "remove" listener can put the value of a tag removed with Backspace in its place', async ({ mount, page }) => {
        test.fail(true, 'the tag is removed, but no `remove` fires, so nothing is inserted (`some text  and more`)')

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
})

test.describe('addTags()', () => {
    test('adds the tag at the caret of the focused field, and fires "add" once', async ({ mount }) => {
        test.fail(true, '`addTags` throws `IndexSizeError` (`appendMixTags`, tagify.js:1694) and leaves `x` in `tagify.value` without a tag element')

        const t = await mount('<textarea>hello world</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'hello ' })

        // the message differs per engine, the name does not
        const thrown = await t.run(tagify => { try { tagify.addTags(['x']) } catch (error) { return error.name } })

        expect(thrown).toBeUndefined()
        await t.expectTags('x')
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"x"}]] world'))
        expect(await t.events('add')).toHaveLength(1)
    })

    test('adds the tag where the caret was when the field lost the focus', async ({ mount, page }) => {
        const t = await mount('<textarea>hello world</textarea><button>outside</button>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret({ text: 'hello ' })
        await page.getByRole('button', { name: 'outside' }).click()
        await t.run(tagify => { tagify.addTags(['x']) })

        await t.expectTags('x')
        await expect(t.original).toHaveValue(fieldValue('hello [[{"value":"x"}]] world'))
        // in mix mode addTags() fires it with `detail.tags`, so the recorded event has no `data`
        expect(await t.events('add')).toHaveLength(1)
    })

    test('#709 adds a tag at the end of a field that never had the focus', async ({ mount }) => {
        const t = await mount('<textarea>hello</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.run(tagify => { tagify.addTags([{ id: 'query.aa', title: 'query.aa', value: 'query.aa' }]) })

        await expect(t.input.locator(sel.tag)).toHaveCount(1)
        await t.expectTags('query.aa')
        // a line break precedes the tag today, which is not decided: so the field is checked for the tag only
        await expect(t.original).toHaveValue(containing('[[{"id":"query.aa","title":"query.aa","value":"query.aa"}]]'))
        expect(await t.events('add')).toHaveLength(1)
    })

    test('#1036 injectAtCaret() puts a tag at the end of a field that never had the focus', async ({ mount }) => {
        const t = await mount('<textarea>hello</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.run(tagify => { tagify.injectAtCaret(tagify.createTagElem({ value: 'x' })) })

        await expect(t.input.locator(sel.tag)).toHaveCount(1)
        await t.expectTags('x')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'x' }])
        await expect(t.original).toHaveValue(containing('[[{"value":"x"}]]'))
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
