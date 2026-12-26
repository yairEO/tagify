import { test, expect, sel } from './support/fixtures'

const FIELD = '<input value="tag1,tag2"><button>outside</button>'

test('turns the `value` attribute into tags', async ({ mount }) => {
    const t = await mount(FIELD)

    await t.expectTags('tag1', 'tag2')
})

test.describe('typing', () => {
    test('adds a tag on Enter', async ({ mount }) => {
        const t = await mount(FIELD)

        await t.type('foo')
        await t.press('Enter')

        await t.expectTags('tag1', 'tag2', 'foo')
    })

    test('fires one "add" event for a tag added on Enter', async ({ mount }) => {
        const t = await mount(FIELD)

        await t.type('foo')
        await t.press('Enter')

        await t.expectTags('tag1', 'tag2', 'foo')
        expect(await t.events('add', 'invalid')).toEqual([{ type: 'add', data: { value: 'foo' } }])
    })

    test('adds a tag when a delimiter is typed', async ({ mount }) => {
        const t = await mount(FIELD)

        await t.type('foo,bar')
        await t.expectTags('tag1', 'tag2', 'foo')

        await t.press('Enter')
        await t.expectTags('tag1', 'tag2', 'foo', 'bar')
    })

    test('adds a tag when the field loses focus', async ({ mount, page }) => {
        const t = await mount(FIELD)

        await t.type('foo')
        await page.getByRole('button', { name: 'outside' }).click()

        await t.expectTags('tag1', 'tag2', 'foo')
    })

    test('trims the typed text', async ({ mount }) => {
        const t = await mount(FIELD)

        await t.type(' foo   ')
        await t.press('Enter')

        await t.expectTags('tag1', 'tag2', 'foo')
    })

    for (const text of [',', '   ,'])
        test(`adds nothing for "${text}"`, async ({ mount }) => {
            const t = await mount(FIELD)

            await t.type(text)
            await t.press('Enter')

            await t.expectTags('tag1', 'tag2')
        })
})

test.describe('addTags()', () => {
    // each row: a call that holds no value, and the mode
    for (const [input, mode] of [[' ', 'mix'], [[' '], 'mix'], [[null], 'mix'], [[{ value: ' ' }], 'mix'], [[null], null]])
        test(`#1562 addTags(${JSON.stringify(input)}) adds nothing and returns an empty list in ${mode || 'normal'} mode`, async ({ mount }) => {
            const t = await mount('<textarea></textarea>', (el, mode) => new Tagify(el, { mode }), mode)

            expect(await t.run((tagify, input) => tagify.addTags(input).length, input)).toBe(0)
            await t.expectTags()
            expect(await t.events('add', 'invalid')).toEqual([])
        })

    // each row: what is passed to addTags(), and the tags expected after "tag1" and "tag2"
    const cases = [
        ['a string', 'foo', ['foo']],
        ['an array of strings', ['foo', 'bar'], ['foo', 'bar']],
        ['an array of numbers', [1, 2], ['1', '2']],
        ['an array with an empty item', ['foo', null, 'bar'], ['foo', 'bar']],
        ['an array of objects (values are trimmed)', [{ value: '  foo' }, { value: 'bar   ' }], ['foo', 'bar']],
        ['objects with blank values', [{ value: '  ' }, { value: '' }], []],
    ]

    for (const [title, input, added] of cases)
        test(title, async ({ mount }) => {
            const t = await mount(FIELD)

            await t.run((tagify, input) => { tagify.addTags(input) }, input)

            await t.expectTags('tag1', 'tag2', ...added)
        })

    test('keeps surrounding spaces when `trim` is off, but still rejects blank values', async ({ mount }) => {
        const t = await mount(FIELD, el => new Tagify(el, { trim: false }))

        await t.run(tagify => { tagify.addTags([{ value: '  a' }, { value: '  ' }, { value: '' }, { value: 'b  ' }]) })

        await t.expectTags('tag1', 'tag2', '  a', 'b  ')
    })
})

test.describe('maxTags', () => {
    test('rejects tags beyond the maximum', async ({ mount }) => {
        const t = await mount(FIELD, el => new Tagify(el, { maxTags: 3 }))

        await t.run(tagify => { tagify.addTags(['foo', 'bar']) })

        await t.expectTags('tag1', 'tag2', 'foo')
    })

    test('applies to the initial value', async ({ mount }) => {
        const t = await mount('<input value="tag1, tag2, tag3, tag4">', el => new Tagify(el, { maxTags: 2 }))

        await t.expectTags('tag1', 'tag2')
    })
})

test.describe('initial value', () => {
    test('#605 keeps every digit of a long number', async ({ mount }) => {
        const t = await mount('<input value="12345678901234567890">')

        await t.expectTags('12345678901234567890')
    })

    test('#661 a value with a comma stays one tag when given as JSON', async ({ mount }) => {
        const t = await mount(`<input value='[{"value":"a, b"}]'>`)

        await t.expectTags('a, b')
    })
})

test.describe('reported bugs', () => {
    for (const [title, input] of [['a number', [0]], ['an object', [{ value: 0 }]]])
        test(`#1391 #1192 addTags() accepts 0 as ${title}`, async ({ mount }) => {
            const t = await mount('<input>')

            await t.run((tagify, input) => { tagify.addTags(input) }, input)

            await expect(t.tags).toHaveText(['0'])
            await expect(t.scope.locator(sel.tagNotAllowed)).toHaveCount(0)
        })

    test('#1343 typing a delimiter adds one tag, once', async ({ mount }) => {
        const t = await mount('<input>')

        await t.type(',')

        await expect(t.input).toHaveText('')
        await t.expectTags()
        expect(await t.events('add', 'invalid')).toEqual([])

        await t.type('a,')

        await t.expectTags('a')
        await expect(t.input).toHaveText('')
        expect(await t.events('add', 'invalid')).toEqual([{ type: 'add', data: { value: 'a' } }])
    })

    test('#391 the title of a tag holds an apostrophe unchanged', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags("it's") })

        await expect(t.tags).toHaveAttribute('title', "it's")
    })

    test('#56 each Enter empties the input', async ({ mount }) => {
        const t = await mount('<input>')

        await t.type('a')
        await t.press('Enter')
        await expect(t.input).toHaveText('')
        await t.expectTags('a')

        await t.type('b')
        await t.press('Enter')
        await expect(t.input).toHaveText('')
        await t.expectTags('a', 'b')
    })

    // each row: the `addTagOnBlur` setting (nothing for the default), whether the typed text becomes a tag on blur
    for (const [setting, adds] of [[{ addTagOnBlur: false }, false], [{}, true]])
        test(`#63 leaving the field ${adds ? 'adds' : 'does not add'} the typed text with ${JSON.stringify(setting)}`, async ({ mount, page }) => {
            const t = await mount('<input><button>outside</button>', (el, setting) => new Tagify(el, setting), setting)

            await t.type('abc')
            await page.getByRole('button', { name: 'outside' }).click()

            expect(await t.events('blur')).toHaveLength(1)

            if (adds) {
                await t.expectTags('abc')
                expect(await t.events('add')).toHaveLength(1)
            }
            else {
                await t.expectTags()
                expect(await t.events('add')).toEqual([])
                await expect(t.input).toHaveText('abc')
            }
        })

    test('#323 leaving the field while suggestions show adds the typed text once and closes the list', async ({ mount, page }) => {
        const t = await mount('<input><button>outside</button>', el => new Tagify(el, { whitelist: ['aaa', 'aaab'] }))

        await t.type('aaa')
        await expect(t.suggestions).toHaveCount(2)
        await t.listReady()
        await page.getByRole('button', { name: 'outside' }).click()

        await t.expectTags('aaa')
        expect(await t.events('add')).toHaveLength(1)
        await expect(t.suggestions).toHaveCount(0)
    })

    test('#1277 #75 with a space among the `delimiters`, a space adds the tag at once', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { delimiters: ',| ' }))

        await t.type('abc')
        await t.press('Space')

        await t.expectTags('abc')
        await expect(t.input).toHaveText('')
        expect(await t.events('add')).toHaveLength(1)

        await t.type('b')

        await expect(t.input).toHaveText('b')
        await t.expectTags('abc')
    })

    test('#1026 with a space as the only delimiter, a space adds the tag at once', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { delimiters: ' ' }))

        await t.type('abc')
        await t.press('Space')

        await t.expectTags('abc')
        await expect(t.input).toHaveText('')

        await t.type('d')

        await expect(t.input).toHaveText('d')
        await t.expectTags('abc')
        expect(await t.events('add')).toHaveLength(1)
    })

    test('#201 #10 text typed and deleted again adds no tag', async ({ mount }) => {
        const t = await mount('<input>')

        await t.watchTags()
        await t.type('progra')
        for (let i = 0; i < 6; i++) await t.press('Backspace')
        await t.type('s')

        await expect(t.input).toHaveText('s')
        expect(await t.events('add', 'invalid')).toEqual([])
        expect(await t.addedTags()).toEqual([])
        await t.expectTags()
    })

    test('#1309 focusing the border of the field and leaving it adds nothing', async ({ mount, page }) => {
        const t = await mount('<input value="a,b"><button>outside</button>')

        // the click on the border focuses the frame, which hands the focus on to the input (decision 34)
        await t.scope.click({ position: { x: 1, y: 1 } })
        await expect(t.input).toBeFocused()

        await page.getByRole('button', { name: 'outside' }).click()

        await t.expectTags('a', 'b')
        expect(await t.events('add', 'invalid')).toEqual([])
    })

    test('#1309 with `focusable: false`, the frame keeps the focus of a click on its border, and leaving it adds nothing', async ({ mount, page }) => {
        const t = await mount('<input value="a,b"><button>outside</button>', el => new Tagify(el, { focusable: false }))

        // the frame keeps the focus here, so its blur takes the path that #1309 was about
        await t.scope.click({ position: { x: 1, y: 1 } })
        await expect(t.scope).toBeFocused()

        await page.getByRole('button', { name: 'outside' }).click()

        await t.expectTags('a', 'b')
        expect(await t.events('add', 'invalid')).toEqual([])
    })

    test('#1391 addTags() with the numbers 0 and 1 adds the tags "0" and "1"', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags([0, 1]) })

        await expect(t.tags).toHaveText(['0', '1'])
        await t.expectTags('0', '1')
        await expect(t.invalidTags).toHaveCount(0)
    })

    test('#829 Enter adds the typed text once when no suggestion is highlighted', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['Java', 'JavaScript'], dropdown: { enabled: 1, highlightFirst: false } }))

        await t.type('Java')
        await expect(t.suggestions).toHaveCount(2)
        await expect(t.dropdown.locator(sel.dropdownItemActive)).toHaveCount(0)
        await t.listReady()
        await t.press('Enter')

        await t.expectTags('Java')
        await expect(t.input).toHaveText('')
        await expect(t.suggestions).toHaveCount(0)
    })

    test('#246 Enter while the suggestions are loading adds the typed text once', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            const tagify = new Tagify(el, { whitelist: [] })

            // a request for suggestions that is finished by the test, with window.finish()
            tagify.on('input', e => {
                tagify.whitelist = null
                tagify.loading(true)
                window.finish = () => {
                    tagify.whitelist = ['zzz']
                    tagify.loading(false).dropdown.show(e.detail.value)
                }
            })

            return tagify
        })

        await t.type('foo')
        await expect(t.scope).toHaveClass(new RegExp(sel.scopeLoading.slice(1)))
        await t.press('Enter')

        await t.expectTags('foo')
        await expect(t.input).toHaveText('')
        expect(await t.events('add')).toHaveLength(1)

        await page.evaluate(() => window.finish())

        await t.expectTags('foo')
        expect(await t.events('add')).toHaveLength(1)
    })

    test('#551 a whitelist item without a value breaks nothing', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: [{ value: '1', name: 'foo' }, { value: '2', name: 'bar' }, { foo: 'bar' }] }))

        await t.type('1')
        await t.press('Enter')
        await t.expectTags('1')

        await t.type('zzz')
        await t.press('Enter')

        await t.expectTags('1', 'zzz')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '1', name: 'foo' }, { value: 'zzz' }])
    })

    test('#724 with `tagTextProp`, a typed tag gets the text in that property too', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { tagTextProp: 'text' }))

        await t.type('123')
        await t.press('Enter')

        await t.expectTags('123')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '123', text: '123' }])
    })

    // each way: how the values "1", "101" and "201" arrive
    const ways = [
        ['given to addTags()', t => t.run(tagify => { tagify.addTags('1,101,201') })],
        ['typed', async t => {
            for (const [index, value] of ['1', '101', '201'].entries()) {
                await t.forgetEvents()
                await t.type(value)
                // two characters open the suggestions, and Enter then chooses the highlighted one
                if (value.length >= 2) await t.listReady()
                await t.press('Enter')
                await t.expectTags(...['1', '101', '201'].slice(0, index + 1))
            }
        }],
    ]

    for (const [way, arrive] of ways)
        test(`#685 values ${way} get their item of a long whitelist, also those beyond \`dropdown.maxItems\``, async ({ mount }) => {
            const t = await mount('<input>', el => new Tagify(el, { whitelist: Array.from({ length: 300 }, (_, i) => ({ value: String(i + 1), id: i + 1 })) }))

            await arrive(t)

            await t.expectTags('1', '101', '201')
            expect(await t.run(tagify => tagify.value.map(tag => tag.id))).toEqual([1, 101, 201])
        })
})

test('addTags() splits a string at the delimiters and trims the parts', async ({ mount }) => {
    const t = await mount('<input>')

    await t.run(tagify => { tagify.addTags('a, b ,c') })

    await t.expectTags('a', 'b', 'c')
})

test('#239 a delimiter of two spaces keeps the commas and single spaces inside the tags', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { delimiters: ' {2}' }))

    await t.run(tagify => { tagify.addTags('New York City, New York  Boston, Massachusetts  Los Angeles, California') })

    await t.expectTags('New York City, New York', 'Boston, Massachusetts', 'Los Angeles, California')
})

test.describe('the properties of a tag', () => {
    test('#868 with `duplicates` and `tagTextProp`, the same whitelist value added twice gives two tags with its item', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            duplicates: true,
            tagTextProp: 'name',
            whitelist: [{ value: '1', name: 'Foo' }, { value: '2', name: 'Bar' }],
        }))

        await t.run(tagify => { tagify.addTags('1,1') })

        // the tags show `name`, not `value`, so t.expectTags() cannot state them
        await expect(t.tags).toHaveText(['Foo', 'Foo'])
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '1', name: 'Foo' }, { value: '1', name: 'Foo' }])
    })

    test('#661 a chosen suggestion with a comma stays one tag, with its properties in the field', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: [{ value: 'Fever, unspecified', key: '1' }], dropdown: { enabled: 0 } }))

        await t.input.click()
        await t.listReady()
        await t.suggestion('Fever, unspecified').click()

        await t.expectTags('Fever, unspecified')
        await expect(t.original).toHaveValue('[{"value":"Fever, unspecified","key":"1"}]')
    })

    test('#93 a tag of the initial value gets the `class` of its whitelist item', async ({ mount }) => {
        const t = await mount('<input value="wip, feedback">', el => new Tagify(el, { whitelist: [{ value: 'feedback', class: 'magic-tag feedback' }] }))

        await t.expectTags('wip', 'feedback')
        await expect(t.tag('feedback')).toHaveClass(/(^|\s)magic-tag(\s|$)/)
        await expect(t.tag('feedback')).toHaveClass(/(^|\s)feedback(\s|$)/)
        await expect(t.tag('wip')).not.toHaveClass(/(^|\s)(magic-tag|feedback)(\s|$)/)
    })

    test('the `class` of a tag is set on its element and kept in the field', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags([{ value: 'a', class: 'color-green' }]) })

        await t.expectTags('a')
        await expect(t.tag('a')).toHaveClass(new RegExp(`(^|\\s)${sel.tag.slice(1)}(\\s|$)`))
        await expect(t.tag('a')).toHaveClass(/(^|\s)color-green(\s|$)/)
        await expect(t.original).toHaveValue('[{"value":"a","class":"color-green"}]')
    })
})

test('#877 with `userInput: false` only a suggestion adds a tag', async ({ mount, page }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { userInput: false, whitelist: ['a', 'b'] }))

    await t.input.click()
    await t.listReady()
    await expect(t.suggestions).toHaveText(['b'])
    expect(await t.input.evaluate(input => input.isContentEditable)).toBe(false)

    await page.keyboard.type('xyz')
    await t.paste('q')
    await t.tag('a').dblclick()

    await expect(t.input).toHaveText('')
    await t.expectTags('a')
    expect(await t.events('edit:start')).toEqual([])
    await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)

    // the double-click may have closed the list
    if (!await t.suggestion('b').isVisible()) {
        await t.forgetEvents()
        await t.input.click()
        await t.listReady()
    }
    await t.suggestion('b').click()

    await t.expectTags('a', 'b')
})

test('#998 new tags go before the input, and elements that others added to the field stay after it', async ({ mount }) => {
    const t = await mount('<input>')

    await t.run(tagify => { tagify.DOM.scope.append(document.createElement('grammarly-extension'), document.createElement('div')) })

    await t.type('a')
    await t.press('Enter')
    await t.expectTags('a')
    await t.run(tagify => { tagify.addTags('b') })
    await t.expectTags('a', 'b')

    expect(await t.run(tagify => [...tagify.DOM.scope.children].map(child =>
        child.classList.contains(tagify.settings.classNames.tag) ? 'tag ' + child.textContent.trim()
        : child == tagify.DOM.input ? '.' + tagify.settings.classNames.input
        : child.nodeName.toLowerCase()
    ))).toEqual(['tag a', 'tag b', '.tagify__input', 'grammarly-extension', 'div'])
})

test('#595 adding and removing tags leaves no non-breaking space in the field', async ({ mount }) => {
    const t = await mount('<input>')
    const hasNbsp = () => t.run(tagify => tagify.DOM.scope.textContent.includes(' '))

    await t.type('a')
    await t.press('Enter')
    await t.expectTags('a')
    expect(await hasNbsp()).toBe(false)

    await t.type('b')
    await t.press('Enter')
    await t.expectTags('a', 'b')
    expect(await hasNbsp()).toBe(false)

    await t.tag('a').locator(sel.tagX).click()
    await t.expectTags('b')
    expect(await hasNbsp()).toBe(false)

    await t.tag('b').locator(sel.tagX).click()
    await t.expectTags()
    expect(await hasNbsp()).toBe(false)
    expect(await t.run(tagify => tagify.DOM.input.innerHTML)).toBe('')
})

test.describe('#208 a whitelist item that holds a comma, clicked in the suggestions', () => {
    // each row: what is done before the click
    const cases = [
        ['after typing', t => t.type('F2')],
        ['without typed text', async () => {}],
    ]

    for (const [when, before] of cases)
        test(`#208 a whitelist item that holds a comma, clicked in the suggestions ${when}, becomes two tags`, async ({ mount }) => {
            const t = await mount('<input>', el => new Tagify(el, { whitelist: ['F2YXJC2, F46R3L2'], dropdown: { enabled: 0 } }))

            await t.input.click()
            await t.listReady()
            await before(t)
            await expect(t.suggestions).toHaveCount(1)
            await t.suggestions.first().click()

            await t.expectTags('F2YXJC2', 'F46R3L2')
        })

    for (const [when, before] of cases)
        test(`with \`enforceWhitelist\`, a whitelist item that holds a comma, clicked in the suggestions ${when}, becomes one tag`, async ({ mount }) => {
            const t = await mount('<input>', el => new Tagify(el, { whitelist: ['F2YXJC2, F46R3L2'], enforceWhitelist: true, dropdown: { enabled: 0 } }))

            await t.input.click()
            await t.listReady()
            await before(t)
            await expect(t.suggestions).toHaveCount(1)
            await t.suggestions.first().click()

            await t.expectTags('F2YXJC2, F46R3L2')
        })
})

for (const delimiters of [null, ''])
    test(`with \`delimiters: ${JSON.stringify(delimiters)}\` a value that holds the word "null" stays whole`, async ({ mount }) => {
        const t = await mount('<input value="nullable">', (el, delimiters) => new Tagify(el, { delimiters }), delimiters)

        await t.run(tagify => { tagify.addTags('a,null b') })
        await t.type('nullish x')
        await t.press('Enter')

        await t.expectTags('nullable', 'a,null b', 'nullish x')
    })

test('with the delimiters comma, dot (escaped) and space, each of them ends a tag', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { delimiters: ',|\\.| ' }))

    await t.type('a b.c,d')
    await t.press('Enter')

    await t.expectTags('a', 'b', 'c', 'd')
})
