import { test, expect, sel } from './support/fixtures'

const FIELD = '<input value="tag1,tag2">'

// an `init` that records the `pastedText` of every "paste" event in `window.pasted` (t.events() does not keep it)
const recordPastes = (el, settings) => {
    window.pasted = []

    return new Tagify(el, settings).on('paste', event => window.pasted.push(event.detail.pastedText))
}

const pastedTexts = t => t.page.evaluate(() => window.pasted)

// the text of the field, without the spaces Tagify may add around it
const fieldText = t => t.original.inputValue().then(value => value.trim())

// dispatches on Tagify's input (or on `target`) a cancelable paste event whose clipboard holds `data` ({ type: text }),
// and returns whether it was prevented. Firefox reads only the `dataType` and `data` of the event: there it carries the
// text/plain part
async function dispatchPaste(t, data, target = t.input) {
    await target.focus()

    return target.evaluate((node, data) => {
        const clipboardData = new DataTransfer()

        for (const [type, text] of Object.entries(data)) clipboardData.setData(type, text)

        const event = new ClipboardEvent('paste', { clipboardData, dataType: 'text/plain', data: data['text/plain'], bubbles: true, cancelable: true })

        node.dispatchEvent(event)

        return event.defaultPrevented
    }, data)
}

// selects the characters from `start` to `end` of the text typed in Tagify's input. The same number twice puts the caret there
const selectText = (t, start, end) => t.run((tagify, [start, end]) => {
    getSelection().setBaseAndExtent(tagify.DOM.input.firstChild, start, tagify.DOM.input.firstChild, end)
}, [start, end])

// the class of a field without a tag and without text
const isEmpty = new RegExp(`(^| )${sel.empty.slice(1)}( |$)`)

// an `init` that creates Tagify inside the shadow root of `<div id="host">`
const inShadowRoot = (el, settings) => {
    const root = document.querySelector('#host').attachShadow({ mode: 'open' })
    const field = document.createElement(settings?.mode == 'mix' ? 'textarea' : 'input')

    // the styles of the page do not reach into a shadow root
    root.append(document.querySelector('link[rel=stylesheet]').cloneNode(), field)

    return new Tagify(field, settings)
}

test('pasting text with delimiters adds one tag per part and fires "paste" once', async ({ mount }) => {
    const t = await mount(FIELD)

    await t.paste('foo, bar')

    await t.expectTags('tag1', 'tag2', 'foo', 'bar')
    expect(await t.events('paste')).toHaveLength(1)
})

test('pasting several lines adds one tag per line', async ({ mount }) => {
    const t = await mount(FIELD)

    await t.paste('one\ntwo\nthree')

    await t.expectTags('tag1', 'tag2', 'one', 'two', 'three')
})

// each row: the lines, the text typed before the paste, what is pasted, and the tags it gives in an empty field
for (const [lines, typed, pasted, tags] of [
    ['with the line breaks of Windows and of old Macs', '', 'a\r\nb\rc', ['a', 'b', 'c']],
    ['with empty and blank lines', '', '\na\n\n  \nb\n', ['a', 'b']],
    ['that also hold delimiters', '', 'a, b\nc', ['a', 'b', 'c']],
    ['after typed text, which joins the first line', 'x', 'a\nb', ['xa', 'b']],
])
    test(`pasting lines ${lines} adds one tag per line, with one "paste" event`, async ({ mount }) => {
        const t = await mount('<input>', recordPastes)

        if (typed) await t.type(typed)
        await t.paste(pasted)

        await t.expectTags(...tags)
        expect(await pastedTexts(t)).toEqual([pasted])
    })

test('with `pasteAsTags: false` the pasted text stays in the input', async ({ mount }) => {
    const t = await mount(FIELD, el => new Tagify(el, { pasteAsTags: false }))

    await t.paste('foo')

    await expect(t.input).toHaveText('foo')
    await t.expectTags('tag1', 'tag2')
})

test('`hooks.beforePaste` gets the event and the pasted text, and what it resolves with is pasted instead', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, {
        hooks: {
            beforePaste(event, data) {
                window.hookSaw = [event.type, Object.keys(data).sort().join()]

                return Promise.resolve(data.pastedText.toUpperCase())
            },
        },
    }))

    await t.paste('foo')

    await t.expectTags('tag1', 'tag2', 'FOO')
    expect(await page.evaluate(() => window.hookSaw)).toEqual(['paste', 'clipboardData,pastedText,tagify'])
})

test('pasted values are validated like typed ones', async ({ mount }) => {
    const t = await mount(FIELD, el => new Tagify(el, { blacklist: ['bad'] }))

    await t.paste('tag1, bad, ok')

    await t.expectTags('tag1', 'tag2', 'ok')
    expect((await t.events('invalid')).map(event => [event.data.value, event.message])).toEqual([['tag1', 'already exists'], ['bad', 'not allowed']])
})

test.describe('pasting as tags', () => {
    test('#535 pasted text with delimiters becomes tags at once, and "paste" gives the pasted text', async ({ mount }) => {
        const t = await mount('<input>', recordPastes)

        await t.paste('a, b, c')

        await t.expectTags('a', 'b', 'c')
        await expect(t.input).toHaveText('')
        expect(await t.events('paste')).toHaveLength(1)
        expect(await pastedTexts(t)).toEqual(['a, b, c'])
    })

    test('pasting a value next to an existing tag adds it, and fires "add" and "paste" once', async ({ mount }) => {
        const t = await mount('<input value="a">', recordPastes)

        await t.paste('foo')

        await t.expectTags('a', 'foo')
        expect(await t.events('add')).toHaveLength(1)
        expect(await t.events('paste')).toHaveLength(1)
        expect(await pastedTexts(t)).toEqual(['foo'])
    })

    test('pasting three lines into an empty field adds one tag per line', async ({ mount }) => {
        const t = await mount('<input>')

        await t.paste('a\nb\nc')

        await t.expectTags('a', 'b', 'c')
    })

    test('#267 pasted lines of e-mail addresses become one tag each, and a repeated one is refused', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { delimiters: ',| |:', keepInvalidTags: true, duplicates: false }))

        await t.paste('example@fake.com\nexample2@fake.com\nexample@fake.com\nexample3@fake.com')

        await t.expectTags('example@fake.com', 'example2@fake.com', 'example3@fake.com')
        await expect(t.invalidTags).toHaveText(['example@fake.com'])
        await expect(t.tags).toHaveCount(4)
    })

    test('#160 with line breaks among the `delimiters`, pasted lines become one tag each', async ({ mount }) => {
        // the RegExp source [,\n\r]
        const t = await mount('<input>', recordPastes, { delimiters: '[,\\n\\r]' })

        await t.paste('a\nb\r\nc')

        await t.expectTags('a', 'b', 'c')
        expect(await t.events('paste')).toHaveLength(1)
    })

    test('#668 text typed before a paste joins the pasted text in one tag', async ({ mount }) => {
        const t = await mount('<input>')

        await t.type('ABC')
        await t.paste('123456789')

        await t.expectTags('ABC123456789')
        await expect(t.input).toHaveText('')
        expect(await t.events('add')).toHaveLength(1)
    })

    // each row: where the text is pasted, the text typed before it, the part of it that is selected, what is pasted, and the tags
    for (const [where, typed, [start, end], pasted, tags] of [
        ['between two typed characters', 'ab', [1, 1], 'X', ['aXb']],
        ['over a selected character', 'abc', [1, 2], 'X', ['aXc']],
        ['in two lines between two typed characters', 'ab', [1, 1], 'X\nY', ['aX', 'Yb']],
    ])
        test(`#1562 text pasted ${where} stays where it was pasted`, async ({ mount }) => {
            const t = await mount('<input>')

            await t.type(typed)
            await selectText(t, start, end)
            await t.paste(pasted)

            await t.expectTags(...tags)
        })

    test('#1562 text is pasted as a tag when the focus moves to another field before `hooks.beforePaste` answers', async ({ mount, page }) => {
        const t = await mount('<input><input id="other">', el => new Tagify(el, {
            hooks: { beforePaste: () => new Promise(resolve => { window.answer = resolve }) },
        }))

        await t.paste('X')
        await page.locator('#other').click()
        await page.evaluate(() => { window.answer() })

        await t.expectTags('X')
    })

    test('#1562 in a shadow root, text typed and then pasted becomes one tag', async ({ mount }) => {
        const t = await mount('<div id="host"></div>', inShadowRoot)

        await t.type('ab')
        await t.paste('X')

        await t.expectTags('abX')
    })

    test('#376 an HTML paste becomes a tag of its plain text, with no markup', async ({ mount }) => {
        const t = await mount('<input>')

        await dispatchPaste(t, { 'text/html': '<b>bold</b>', 'text/plain': 'bold' })

        await t.expectTags('bold')
        await expect(t.scope.locator('b')).toHaveCount(0)
    })

    test('#804 a paste is prevented, and what `hooks.beforePaste` resolves with becomes the tags', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { hooks: { beforePaste: (event, { pastedText }) => Promise.resolve(pastedText.toUpperCase()) } }))

        expect(await dispatchPaste(t, { 'text/plain': 'a,b' })).toBe(true)

        await t.expectTags('A', 'B')
        await expect(t.input).toHaveText('')
        expect(await t.events('paste')).toHaveLength(1)
    })

    test('#804 a paste is prevented, and when `hooks.beforePaste` rejects nothing is pasted', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { hooks: { beforePaste: () => Promise.reject() } }))

        expect(await dispatchPaste(t, { 'text/plain': 'a,b' })).toBe(true)

        await t.expectTags()
        await expect(t.input).toHaveText('')
        expect(await t.events('paste')).toEqual([])
    })

    test('`hooks.beforePaste` is called once with the event and an object of `tagify`, `pastedText` and `clipboardData`', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            window.hookCalls = []

            return new Tagify(el, {
                hooks: {
                    beforePaste(...args) {
                        const [event, data] = args

                        window.hookCalls.push({ count: args.length, type: event.type, keys: Object.keys(data).sort(), isTheInstance: data.tagify === window.tagify, pastedText: data.pastedText })

                        return Promise.resolve()
                    },
                },
            })
        })

        await t.paste('x')

        await t.expectTags('x')
        await t.events()
        expect(await page.evaluate(() => window.hookCalls)).toEqual([
            { count: 2, type: 'paste', keys: ['clipboardData', 'pastedText', 'tagify'], isTheInstance: true, pastedText: 'x' },
        ])
    })
})

test.describe('with `pasteAsTags: false`', () => {
    test('#826 a paste with a delimiter adds no tag, and the input stays editable', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { pasteAsTags: false }))

        await t.paste('a,b')

        await expect(t.input).toHaveText('a,b')
        await t.expectTags()
        expect(await t.events('add')).toEqual([])
        await expect(t.input).toBeEditable()

        await t.press('Enter')
        await t.expectTags('a', 'b')
    })

    test('text pasted into an empty field takes away its class "empty"', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { pasteAsTags: false }))

        await expect(t.scope).toHaveClass(isEmpty)
        await t.paste('X')

        await expect(t.scope).not.toHaveClass(isEmpty)
    })

    // each case: how it is said in the title, and the `dropdown` setting (none: the default `enabled: 2`)
    const dropdowns = [
        ['`dropdown.enabled: 1`', { enabled: 1 }],
        ['the default `dropdown.enabled`', null],
    ]

    for (const [name, dropdown] of dropdowns)
        test(`#1266 pasted text opens the matching suggestions, with ${name}`, async ({ mount }) => {
            const t = await mount('<input>', recordPastes, { pasteAsTags: false, whitelist: ['apple', 'apricot'], ...(dropdown && { dropdown }) })

            await t.paste('ap')

            await expect(t.suggestions).toHaveText(['apple', 'apricot'])
            await expect(t.input).toHaveText('ap')
            await t.expectTags()
            expect(await t.events('paste')).toHaveLength(1)
        })

    // each row: where the text is pasted, the text typed before it, the part of it that is selected, and the tag after "Z" is typed
    for (const [where, typed, [start, end], tag] of [
        ['after the typed text', 'ab', [2, 2], 'abXZ'],
        ['before the typed text', 'ab', [0, 0], 'XZab'],
        ['over a selected character', 'abc', [1, 2], 'aXZc'],
    ])
        test(`#1562 typing goes on after text pasted ${where}, and it all becomes one tag`, async ({ mount, page }) => {
            const t = await mount('<input>', el => new Tagify(el, { pasteAsTags: false }))

            await t.type(typed)
            await selectText(t, start, end)
            await t.paste('X')
            await t.events()                // let Tagify finish with the paste before the next key
            await page.keyboard.type('Z')

            await expect(t.input).toHaveText(tag)
            await t.press('Enter')
            await t.expectTags(tag)
        })

    test('#1562 the suggestions match the typed text together with the pasted text', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { pasteAsTags: false, whitelist: ['apple', 'pear'] }))

        await t.type('ap')
        await t.paste('p')

        await expect(t.suggestions).toHaveText(['apple'])
    })

    test('#141 an HTML paste puts only its plain text in the input', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { pasteAsTags: false }))

        await dispatchPaste(t, { 'text/plain': 'duplicates', 'text/html': '<span style="background:yellow">duplicates</span>' })

        await expect(t.input).toHaveText('duplicates')
        await expect(t.input.locator('*')).toHaveCount(0)

        await t.press('Enter')
        await t.expectTags('duplicates')
    })
})

test.describe('in mix mode', () => {
    test('#631 #589 a paste without a whitelisted value is inserted as text, without an error', async ({ mount }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', pattern: /@|#/, whitelist: ['a'] }))

        await t.paste('User auth')

        await expect(t.input).toHaveText('User auth')
        await expect.poll(() => fieldText(t)).toBe('User auth')
        expect(await t.events('paste')).toHaveLength(1)
    })

    test('#505 pasted text joins the text typed before it', async ({ mount }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.type('abc')
        await t.paste('def')

        await expect.poll(() => fieldText(t)).toBe('abcdef')
    })

    // each case: how it is said in the title, the extra settings, the tags, and the field afterwards
    const mentions = [
        ['become tags with `pasteAsTags`', { pasteAsTags: true }, ['cartman', 'kyle'],
            'Hello [[{"value":"cartman","prefix":"@"}]] and [[{"value":"kyle","prefix":"@"}]], but not @invalid'],
        ['stay text without `pasteAsTags`', {}, [], 'Hello @cartman and @kyle, but not @invalid'],
    ]

    for (const [name, settings, tags, field] of mentions)
        test(`#1486 pasted mentions of whitelisted values ${name}`, async ({ mount }) => {
            const t = await mount('<textarea></textarea>', (el, settings) => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['cartman', 'kyle'], ...settings }), settings)

            await t.input.click()
            await t.paste('Hello @cartman and @kyle, but not @invalid')

            await t.expectTags(...tags)
            expect(await t.run(tagify => tagify.value.map(tag => tag.prefix))).toEqual(tags.map(() => '@'))
            await expect.poll(() => fieldText(t)).toBe(field)
        })

    // each row: where the caret is, how it gets there, and the values of the tags and the field afterwards
    for (const [where, caret, tags, field] of [
        ['before the other tags', 'start', ['bb', 'aa', 'cc'],
            '[[{"value":"bb","prefix":"@"}]] x [[{"value":"aa"}]] y [[{"value":"cc"}]] z'],
        ['between two tags', { text: ' y ' }, ['aa', 'bb', 'cc'],
            'x [[{"value":"aa"}]] y [[{"value":"bb","prefix":"@"}]] [[{"value":"cc"}]] z'],
        ['after the other tags', 'end', ['aa', 'cc', 'bb'],
            'x [[{"value":"aa"}]] y [[{"value":"cc"}]] z [[{"value":"bb","prefix":"@"}]]'],
    ])
        test(`a mention pasted ${where} with \`pasteAsTags\` becomes a tag there, and the other tags keep their values`, async ({ mount }) => {
            const t = await mount('<textarea>x [[{"value":"aa"}]] y [[{"value":"cc"}]] z </textarea>',
                el => new Tagify(el, { mode: 'mix', pasteAsTags: true, pattern: /@/, whitelist: ['aa', 'bb', 'cc'] }))

            await t.caret(caret)
            await t.paste('@bb ')

            await t.expectTags(...tags)
            // without the zero-width characters kept around the tags for the caret
            await expect.poll(() => fieldText(t).then(value => value.replace(/\u200B/g, ''))).toBe(field)
            expect(await t.events('remove')).toEqual([])
        })

    const [aa, bb] = ['aa', 'bb'].map(value => `[[{"value":"${value}","prefix":"@"}]]`)

    // each row: where the mention is pasted, the field, the key pressed first, the pasted text, and the field after a typed "Z"
    for (const [where, html, key, pasted, field] of [
        ['into an empty field', '', 'End', '@aa', `${aa}Z`],
        ['into an empty field, after pasted text', '', 'End', 'hi @aa', `hi ${aa}Z`],
        ['right before another tag', '[[cc]]', 'Home', '@aa', `${aa}Z[[{"value":"cc"}]]`],
        ['before the text of a new line', 'hi yo', 'Enter', '@aa', `hi \n${aa}Zyo`],
    ])
        test(`#1723 text typed after a mention pasted ${where} goes on right after its tag`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${html}</textarea>`, el => new Tagify(el, { mode: 'mix', pasteAsTags: true, pattern: /@/, whitelist: ['aa'] }))

            await t.caret(key == 'Enter' ? { text: 'hi ' } : 'end')
            await page.keyboard.press(key)
            await t.settled(() => {}) // Enter saves the field from a timer
            await t.paste(pasted)
            await page.keyboard.type('Z')

            await expect.poll(() => fieldText(t).then(value => value.replace(/\u200B/g, ''))).toBe(field)
        })

    // each row: what is pasted, the field, the caret in it, the pasted text, the tags, the field afterwards, the refused
    // values, and extra settings. `maxTags` is 1
    const limited = [
        ['a mention in a full field stays text', 'x [[aa]] ', 'end', 'hi @bb ', ['aa'], 'x [[{"value":"aa"}]] hi @bb', ['bb']],
        ['of three mentions the first becomes a tag', '', 'end', '@aa @BB @cc ', ['aa'], `${aa} @BB @cc`, ['bb', 'cc']],
        ['a mention replaces the selected tag', '[[aa]]', 'all', '@bb ', ['bb'], bb, []],
        ['a refused mention that holds another is refused once', '[[aa]] ', 'end', '@bb @cc ', ['aa'], '[[{"value":"aa"}]] @bb @cc', ['bb @cc'], { whitelist: ['bb @cc', 'cc'] }],
        ['a tag in its source form stays text in a full field', 'x [[aa]] ', 'end', '[[bb]] ', ['aa'], 'x [[{"value":"aa"}]] [[bb]]', []],
        ['with `skipInvalid` a refused mention stays text, without an event', 'x [[aa]] ', 'end', '@bb ', ['aa'], 'x [[{"value":"aa"}]] @bb', [], { skipInvalid: true }],
        ['of a tag in its source form and a mention, with room for one, the mention stays text', '[[aa]] ', 'end', '[[bb]] @cc ', ['aa', 'bb'], '[[{"value":"aa"}]] [[{"value":"bb"}]] @cc', ['cc'], { maxTags: 2 }],
    ]

    // the same, without a limit, and with the whole title
    const unlimited = [
        ['#1648 a pasted mention matches the whitelist by case with `dropdown.caseSensitive`', '', 'end', '@AA ', ['AA'], '[[{"value":"AA","id":2,"prefix":"@"}]]', [],
            { dropdown: { caseSensitive: true }, whitelist: [{ value: 'aa', id: 1 }, { value: 'AA', id: 2 }] }],
        ['#1648 with `dropdown.caseSensitive`, a mention in a case that the whitelist does not have stays text', '', 'end', '@AA ', [], '@AA', [],
            { dropdown: { caseSensitive: true }, whitelist: ['aa'] }],
        ['#1629 a mention repeated in one paste stays as it was pasted', '', 'end', '@aa @AA ', ['aa'], `${aa} @AA`, []],
        ['#1630 a mention pasted over the same selected tag becomes a tag', 'x [[aa]] y', 'all', 'x @aa y', ['aa'], `x ${aa} y`, []],
        ['the text after a pasted mention is kept when it holds the end of a source form', '', 'end', '@aa b]] c', ['aa'], `${aa} b]] c`, []],
        ['a mention pasted between brackets becomes a tag between them', '', 'end', 'x [@aa] y', ['aa'], `x [${aa}] y`, [], { mixTagsAllowedAfter: null }],
        ['a pasted mention keeps whitelist data that holds nested arrays', '', 'end', '@dd ', ['dd'], '[[{"value":"dd","area":[[0,0],[5,5]],"prefix":"@"}]]', [], { whitelist: [{ value: 'dd', area: [[0, 0], [5, 5]] }] }],
        ['#1646 the source of a tag with nested arrays becomes the tag with its data', '', 'end', 'x [[{"value":"dd","area":[[0,0],[5,5]]}]] y', ['dd'], 'x [[{"value":"dd","area":[[0,0],[5,5]]}]] y', []],
        ['#1657 the source of a tag "null" becomes that tag', '', 'end', 'x [[null]] y', ['null'], 'x [[{"value":"null"}]] y', []],
        ['an empty `[[]]` in the pasted text stays', '', 'end', '@aa array[[]] y', ['aa'], `${aa} array[[]] y`, []],
        ['#1647 a `[[` at the end of the pasted text stays', '', 'end', '@aa array[[', ['aa'], `${aa} array[[`, []],
    ].map(([title, html, caret, text, tags, field, refused, settings]) => [title, html, caret, text, tags, field, refused, { maxTags: Infinity, ...settings }])

    for (const [title, html, caret, text, tags, field, refused, settings] of [
        ...limited.map(([what, ...row]) => [`#1619 pasted with \`pasteAsTags\` and \`maxTags\`: ${what}`, ...row]),
        ...unlimited,
    ])
        test(title, async ({ mount, page }) => {
            const t = await mount(`<textarea>${html}</textarea>`,
                (el, settings) => new Tagify(el, { mode: 'mix', pasteAsTags: true, pattern: /@/, whitelist: ['aa', 'bb', 'cc'], maxTags: 1, ...settings }), settings)

            if (caret == 'all') {
                await t.caret('end')
                await page.keyboard.press('ControlOrMeta+a')
            }
            else
                await t.caret(caret)

            await t.paste(text)

            await t.expectTags(...tags)
            await expect.poll(() => fieldText(t).then(value => value.replace(/\u200B/g, '').trim())).toBe(field)
            expect((await t.events('invalid')).map(({ data, message }) => [data, message]))
                .toEqual(refused.map(value => [{ value, prefix: '@' }, 'number of tags exceeded']))
        })

    test('a mention pasted without other text leaves no empty text node around its tag', async ({ mount }) => {
        const t = await mount('<textarea>x </textarea>', el => new Tagify(el, { mode: 'mix', pasteAsTags: true, whitelist: ['aa'] }))

        await t.caret('end')
        await t.paste('@aa')

        await t.expectTags('aa')
        expect(await t.run(tagify => [...tagify.DOM.input.childNodes].map(node => node.data ?? node.nodeName))).toEqual(['x ', 'TAG', 'BR'])
    })

    test('a `transformTag` that changes nested data of a pasted mention leaves the whitelist as it is', async ({ mount }) => {
        const t = await mount('<textarea></textarea>', el => new Tagify(el, {
            mode: 'mix', pasteAsTags: true, whitelist: [{ value: 'aa', meta: { n: 0 } }], transformTag: data => { data.meta && data.meta.n++ }
        }))

        await t.paste('@aa ')

        await t.expectTags('aa')
        expect(await t.run(tagify => [tagify.value[0].meta.n, tagify.settings.whitelist[0].meta.n])).toEqual([1, 0])
    })

    test('when `transformTag` throws for the second of two pasted mentions, the selected text and tags stay, also in the value', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[aa]] y</textarea>', el => new Tagify(el, {
            mode: 'mix', pasteAsTags: true, whitelist: ['bb', 'cc'], transformTag: data => { if (data.value == 'cc') throw Error('no') }
        }))

        await t.caret('end')
        await page.keyboard.press('ControlOrMeta+a')
        await t.paste('@bb @cc ')
        await t.events()

        await t.expectTags('aa')
        await expect(t.input).toContainText(/x\s*aa\s*y/)
        await expect.poll(() => fieldText(t)).toBe('x [[{"value":"aa"}]] y')
    })

    test('#1619 pasted with `pasteAsTags` over a part of a tag, which stays: a mention beyond `maxTags` stays text', async ({ mount }) => {
        const t = await mount('<textarea>x [[aa]] </textarea>', el => new Tagify(el, { mode: 'mix', pasteAsTags: true, whitelist: ['aa', 'bb'], maxTags: 1 }))

        await t.input.focus()
        await t.run(tagify => {
            const text = tagify.getTagTextNode(tagify.getTagElms()[0]).firstChild

            getSelection().setBaseAndExtent(tagify.DOM.input.firstChild, 2, text, 1)
        })
        await t.paste('@bb ')

        expect((await t.events('invalid')).map(({ data }) => data.value)).toEqual(['bb'])
        expect(await t.run(tagify => tagify.value.map(({ value }) => value))).toEqual(['aa'])
        await expect(t.input).toContainText('@bb')
    })

    test('text pasted into a tag being edited is inserted once, and only in the tag', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[{"value":"ab"}]] y</textarea>', (el, settings) => new Tagify(el, settings), { mode: 'mix' })
        // the text of the only tag, whatever it reads
        const text = t.tags.locator(sel.tagText)

        await t.tag('ab').dblclick()
        await expect(text).toBeFocused()
        await t.paste('X', text)
        await expect(text).toHaveText('abX')
        await page.keyboard.press('Enter')

        await t.expectTags('abX')
        await expect.poll(() => fieldText(t)).toBe('x [[{"value":"abX"}]] y')
    })
})

test.describe('refused pastes', () => {
    test('a pasted duplicate is refused with "already exists", and the rest is added', async ({ mount }) => {
        const t = await mount('<input value="a">')

        await t.paste('a, ok')

        await t.expectTags('a', 'ok')
        expect((await t.events('invalid')).map(event => [event.data.value, event.message])).toEqual([['a', 'already exists']])
    })

    test('a pasted blacklisted value is refused with "not allowed", and the rest is added', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { blacklist: ['bad'] }))

        await t.paste('bad, ok')

        await t.expectTags('a', 'ok')
        expect((await t.events('invalid')).map(event => [event.data.value, event.message])).toEqual([['bad', 'not allowed']])
    })

    test('with `userInput: false` a paste is prevented and changes nothing', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { userInput: false, whitelist: ['a', 'b'] }))

        expect(await dispatchPaste(t, { 'text/plain': 'foo' })).toBe(true)

        await t.expectTags('a')
        await expect(t.input).toHaveText('')
        expect(await t.events('paste', 'add', 'invalid')).toEqual([])
    })

    // each case: how it is said in the title, the field, the settings, and whether the test calls setReadonly(true)
    const readonly = [
        ['with the `readonly` attribute', '<input value="a" readonly>', {}, false],
        ['after `setReadonly(true)`', '<input value="a">', { dropdown: { enabled: 2 } }, true],
    ]

    for (const [name, html, settings, setReadonly] of readonly)
        test(`a paste into a read-only field changes nothing, ${name}`, async ({ mount }) => {
            const t = await mount(html, (el, settings) => new Tagify(el, settings), settings)

            if (setReadonly) await t.run(tagify => { tagify.setReadonly(true) })

            // the event is prevented only after setReadonly(): with the attribute no listener is bound
            await t.paste('foo')

            await t.expectTags('a')
            await expect(t.input).toHaveText('')
            expect(await t.events('paste', 'add', 'invalid')).toEqual([])
        })

    test('#895 a drop on the input is prevented and changes nothing', async ({ mount }) => {
        const t = await mount('<input value="a">')

        const prevented = await t.input.evaluate(node => {
            const dataTransfer = new DataTransfer()

            dataTransfer.setData('text/html', '<b>dropped</b>')
            dataTransfer.setData('text/plain', 'dropped')

            const event = new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true })

            node.dispatchEvent(event)

            return event.defaultPrevented
        })

        expect(prevented).toBe(true)
        await expect(t.input).toHaveText('')
        await t.expectTags('a')
    })
})

test('#1167 text pasted into a new empty tag is kept when the focus leaves it', async ({ mount, page }) => {
    const t = await mount('<input><button>outside</button>')

    await t.run(tagify => { tagify.addEmptyTag() })
    await t.paste('hello', t.tags.first().locator(sel.tagText))
    await page.getByRole('button', { name: 'outside' }).click()

    await t.expectTags('hello')
})

test('#1131 text and markup pasted into a tag being edited are inserted as plain text, and the tag keeps one value', async ({ mount, page }) => {
    const t = await mount('<input value="a">')
    // the text of the only tag, whatever it reads
    const text = t.tags.locator(sel.tagText)

    await t.tag('a').dblclick()
    await expect(text).toBeFocused()
    await dispatchPaste(t, { 'text/plain': 'bold', 'text/html': '<b>bold</b>' }, text)

    await expect(text).toHaveText('abold')
    expect(await text.evaluate(node => node.children.length)).toBe(0)

    await page.keyboard.press('Enter')

    await t.expectTags('abold')
})

test('#1429 in select mode, a pasted whitelisted value becomes the selected tag, and "paste" fires once', async ({ mount }) => {
    const t = await mount('<input>', recordPastes, { mode: 'select', enforceWhitelist: true, whitelist: ['foo', 'bar'] })

    await t.input.click()
    await t.paste('foo')

    await t.expectTags('foo')
    expect(await t.events('paste')).toHaveLength(1)
    expect(await pastedTexts(t)).toEqual(['foo'])
})

test.describe('in a shadow root', () => {
    // each row: how it is said in the title, the settings, the keys pressed after "ab" is typed, and the text after "X" is
    // pasted and "Z" is typed
    for (const [name, settings, keys, text] of [
        ['after the typed text, with `pasteAsTags: false`', { pasteAsTags: false }, [], 'abXZ'],
        ['between two typed characters, with `pasteAsTags: false`', { pasteAsTags: false }, ['ArrowLeft'], 'aXZb'],
        ['over a selected character, with `pasteAsTags: false`', { pasteAsTags: false }, ['Shift+ArrowLeft'], 'aXZ'],
        ['between two typed characters in mix mode', { mode: 'mix' }, ['ArrowLeft'], 'aXZb'],
    ])
        test(`#1591 text pasted ${name} is inserted there, and typing goes on after it`, async ({ mount, page }) => {
            const t = await mount('<div id="host"></div>', inShadowRoot, settings)

            await t.type('ab')
            for (const key of keys) await page.keyboard.press(key)
            await t.paste('X')
            await t.events()                // let Tagify finish with the paste before the next key
            await page.keyboard.type('Z')

            await expect(t.input).toHaveText(text)
        })

    test('#1591 text pasted between two typed characters becomes one tag with them', async ({ mount, page }) => {
        const t = await mount('<div id="host"></div>', inShadowRoot)

        await t.type('ab')
        await page.keyboard.press('ArrowLeft')
        await t.paste('X')

        await t.expectTags('aXb')
    })

    test('#1591 in mix mode, a mention pasted with `pasteAsTags` becomes a tag after a space, and stays text after a letter', async ({ mount, page }) => {
        const t = await mount('<div id="host"></div>', inShadowRoot, { mode: 'mix', pasteAsTags: true, whitelist: ['bb'] })

        await t.type('a')
        await t.paste('@bb')
        await t.events()                // let Tagify finish with the paste before the next key
        await expect(t.input).toHaveText('a@bb')
        await t.expectTags()

        await page.keyboard.type(' ')
        await t.paste('@bb')
        await t.expectTags('bb')
    })

    test('#1591 text pasted into a tag being edited stays in the tag', async ({ mount, page }) => {
        const t = await mount('<div id="host"></div>', inShadowRoot)
        // the text of the only tag, whatever it reads
        const text = t.tags.locator(sel.tagText)

        await t.type('ab')
        await t.press('Enter')
        await t.tag('ab').dblclick()
        await expect(text).toBeFocused()
        await page.keyboard.press('End')
        await page.keyboard.press('ArrowLeft')
        await t.paste('X', text)

        await expect(text).toHaveText('aXb')
        await text.blur()
        await t.expectTags('aXb')
    })
})

test.describe('when `hooks.beforePaste` answers late', () => {
    // an `init` that creates a field, in the page or in a shadow root, whose hook waits for `window.answer()`
    const waitingField = (el, { inShadowRoot, settings }) => {
        if (inShadowRoot) {
            const root = document.querySelector('#host').attachShadow({ mode: 'open' })

            // the styles of the page do not reach into a shadow root
            root.append(document.querySelector('link[rel=stylesheet]').cloneNode(), el)
        }

        return new Tagify(el, { ...settings, hooks: { beforePaste: () => new Promise(resolve => { window.answer = resolve }) } })
    }

    const answer = page => page.evaluate(() => { window.answer() })

    // each row: how it is said in the title, the settings, what is pasted between "a" and "b", and the tags, the text of the
    // input and (in mix mode) the field afterwards. Outside mix mode the blur has made the tag "ab" of the typed text
    const modes = [
        ['becomes a tag', {}, 'X', ['ab', 'X'], ''],
        ['stays in the input with `pasteAsTags: false`', { pasteAsTags: false }, 'X', ['ab'], 'X'],
        ['goes to the caret in mix mode', { mode: 'mix' }, 'X', [], 'aXb', 'aXb'],
        ['becomes a tag at the caret in mix mode with `pasteAsTags`', { mode: 'mix', pasteAsTags: true, mixTagsAllowedAfter: null, whitelist: ['bb'] }, '@bb', ['bb'], 'abbb', 'a[[{"value":"bb","prefix":"@"}]]b'],
    ]

    for (const inShadowRoot of [false, true])
        for (const other of ['button', 'text field'])
            for (const [what, settings, pasted, tags, text, field] of modes)
                test(`the text ${what}, and a ${other} keeps the focus it took meanwhile, ${inShadowRoot ? 'with the field in a shadow root' : 'in the page'}`, async ({ mount, page }) => {
                    const t = await mount(`${settings.mode == 'mix' ? '<textarea></textarea>' : '<input>'}<div id="host"></div><button id="button">button</button><input id="text">`,
                        waitingField, { inShadowRoot, settings })
                    const taker = page.locator(other == 'button' ? '#button' : '#text')

                    await t.type('ab')
                    await page.keyboard.press('ArrowLeft')
                    await t.paste(pasted)
                    await taker.focus()
                    await t.events()            // let Tagify finish with the blur
                    await answer(page)

                    await expect(t.input).toHaveText(text)
                    await t.expectTags(...tags)
                    if (field) await expect.poll(() => fieldText(t)).toBe(field)
                    await expect(taker).toBeFocused()
                })

    test('while the focus stays, the text goes to the caret, and typing goes on after it', async ({ mount, page }) => {
        const t = await mount('<input>', waitingField, { settings: { pasteAsTags: false } })

        await t.type('ab')
        await t.paste('X')
        await page.keyboard.type('c')
        await answer(page)
        await t.events()                // let Tagify finish with the paste before the next key
        await page.keyboard.type('d')

        await expect(t.input).toHaveText('abcXd')
    })

    // each row: the settings, and the tags and the text of the input afterwards
    for (const [settings, tags, text] of [
        [{ pasteAsTags: false }, ['tag'], 'X'],
        [{ pasteAsTags: true }, ['tag', 'X'], ''],
    ])
        test(`a tag that is being edited meanwhile keeps the caret, with \`pasteAsTags: ${settings.pasteAsTags}\``, async ({ mount, page }) => {
            const t = await mount('<input value="tag">', waitingField, { settings })
            const edited = t.tags.first().locator(sel.tagText)

            await t.paste('X')
            await t.tag('tag').dblclick()
            await expect(edited).toBeFocused()
            await page.keyboard.press('End')
            await answer(page)
            await expect(t.input).toHaveText(text)
            await t.expectTags(...tags)
            await page.keyboard.type('Z')

            await expect(edited).toHaveText('tagZ')
            await expect(edited).toBeFocused()
        })

    test('with `createInvalidTags: false`, a refused text goes back to the input, and a button keeps the focus', async ({ mount, page }) => {
        const t = await mount('<input value="a"><button id="button">button</button>', waitingField, { settings: { createInvalidTags: false } })

        await t.paste('a')
        await page.locator('#button').focus()
        await answer(page)

        await expect(t.input).toHaveText('a')
        await t.expectTags('a')
        await expect(page.locator('#button')).toBeFocused()
    })

    test('text that lands in an empty field without the focus replaces the placeholder', async ({ mount, page }) => {
        const t = await mount('<input placeholder="Add a tag"><button id="button">button</button>', waitingField, { settings: { pasteAsTags: false } })

        await t.paste('X')
        await page.locator('#button').focus()
        await expect(t.scope).toHaveClass(isEmpty)
        await answer(page)

        await expect(t.input).toHaveText('X')
        await expect(t.scope).not.toHaveClass(isEmpty)
    })

    test('in mix mode without the focus, a mention before the pasted text opens no list', async ({ mount, page }) => {
        const t = await mount('<textarea>hi @bb</textarea><button id="button">button</button>', waitingField, { settings: { mode: 'mix', whitelist: ['bb', 'bbb'], dropdown: { enabled: 0 } } })

        await t.caret({ text: '@bb' })
        await t.paste('X')
        await page.locator('#button').focus()
        await answer(page)

        await expect(t.input).toHaveText('hi @bbX')
        await t.events()
        await expect(t.suggestions).toHaveCount(0)
        expect(await t.events('dropdown:show')).toEqual([])
    })
})
