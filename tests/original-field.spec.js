import { test, expect, sel } from './support/fixtures'

test.describe('the initial value', () => {
    // each row: the value of the field before Tagify is created
    const formats = [
        ['a comma-separated string', 'a,b'],
        ['a comma-separated string with a space after the comma', 'a, b'],
        ['a JSON array of strings', '["a","b"]'],
        ['a JSON array of objects', '[{"value":"a"},{"value":"b"}]'],
    ]

    for (const [format, value] of formats)
        for (const tagName of ['input', 'textarea'])
            test(`${format} in <${tagName}> becomes tags`, async ({ mount }) => {
                const html = tagName == 'input' ? `<input value='${value}'>` : `<textarea>${value}</textarea>`
                const t = await mount(html)

                await t.expectTags('a', 'b')
                await expect(t.original).toHaveValue('[{"value":"a"},{"value":"b"}]')
            })

    test('extra properties of a tag are kept in the field', async ({ mount }) => {
        const t = await mount(`<input value='[{"value":"a","id":3}]'>`)

        await t.expectTags('a')
        await expect(t.original).toHaveValue('[{"value":"a","id":3}]')
    })
})

test('the field is empty when there are no tags', async ({ mount }) => {
    const t = await mount('<input value="a,b">')

    await t.run(tagify => { tagify.removeAllTags() })

    await t.expectTags()
    await expect(t.original).toHaveValue('')
})

test('`originalInputValueFormat` decides what the field holds', async ({ mount }) => {
    const t = await mount('<input value="a,b">', el => new Tagify(el, { originalInputValueFormat: tags => tags.map(tag => tag.value).join(',') }))

    await t.expectTags('a', 'b')
    await expect(t.original).toHaveValue('a,b')
})

test('a form submits the field under its name', async ({ mount, page }) => {
    const t = await mount('<form><input name="tags" value="a"></form>')

    await t.type('b')
    await t.press('Enter')
    await t.expectTags('a', 'b')

    expect(await page.evaluate(() => new FormData(document.forms[0]).get('tags'))).toBe('[{"value":"a"},{"value":"b"}]')
    expect(await page.evaluate(() => [...new FormData(document.forms[0]).entries()])).toEqual([['tags', '[{"value":"a"},{"value":"b"}]']])
})

test('a form submits each field under its name, an empty one as ""', async ({ mount, page }) => {
    const t = await mount('<form><textarea name="tags">a</textarea><input name="none"></form>', () =>
        [...document.querySelectorAll('textarea, input')].map(field => new Tagify(field)))

    await t.expectTags('a')
    await t.other(1).expectTags()

    expect(await page.evaluate(() => [...new FormData(document.forms[0]).entries()])).toEqual([['tags', '[{"value":"a"}]'], ['none', '']])
})

// each case: the value assigned to the field, and the tags it becomes. Tagify notices it by polling the field
for (const [value, tags] of [['x,y', ['x', 'y']], ['', []]])
    test(`a value assigned to the field from outside becomes the tags, without "change": "${value}"`, async ({ mount }) => {
        const t = await mount('<input value="a">')

        await t.original.evaluate((field, value) => { field.value = value }, value)

        await t.expectTags(...tags)
        await expect(t.original).toHaveValue(tags.length ? JSON.stringify(tags.map(tag => ({ value: tag }))) : '')
        expect(await t.changes()).toEqual([])
        expect(await t.events('change')).toEqual([])
    })

test.describe('with an `id` setting', () => {
    // Tagify with the `id` given as `arg`, and with the other settings given with it: mount('<input>', withId, ['p1', {…}])
    const withId = (el, [id, settings]) => new Tagify(el, { ...settings, id })

    // every entry of localStorage, as { key: value }
    const stored = page => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(key => [key, localStorage.getItem(key)])))

    test('#1393 #1374 without an `id`, nothing is read from or written to localStorage', async ({ mount, page }) => {
        const seeded = { '@yaireo/tagify/undefined/v': '1', '@yaireo/tagify/undefined/value': '{"x":1}' }
        const t = await mount('<input>', (el, seeded) => {
            Object.entries(seeded).forEach(([key, value]) => localStorage.setItem(key, value))

            return new Tagify(el)
        }, seeded)

        await t.run(tagify => { tagify.addTags('a') })
        await t.events()                                // the delayed update, which saves the value when there is an `id`
        await t.run(tagify => { tagify.whitelist = ['q'] })

        await t.expectTags('a')
        expect(await stored(page)).toEqual(seeded)
    })

    test('#885 the version, the whitelist and the value are saved under the `id`', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', withId, ['test1'])

        await t.run(tagify => { tagify.addTags('a,b'); tagify.whitelist = ['a', 'b', 'c'] })
        await page.clock.runFor(300)

        expect(await stored(page)).toEqual({
            '@yaireo/tagify/test1/v': '2',
            '@yaireo/tagify/test1/whitelist': '["a","b","c"]',
            '@yaireo/tagify/test1/value': JSON.stringify('[{"value":"a"},{"value":"b"}]'),
        })
    })

    test('the value is restored when Tagify is created again', async ({ mount }) => {
        let t = await mount('<input>', withId, ['test1'])

        await t.run(tagify => { tagify.addTags('a,b'); tagify.whitelist = ['a', 'b', 'c'] })
        await t.expectTags('a', 'b')
        await t.events()                                // the value is saved together with the delayed update

        t = await mount('<input>', withId, ['test1'])   // a new page of the same site, so localStorage is still there

        await t.expectTags('a', 'b')
    })

    test('the whitelist is restored when Tagify is created again', async ({ mount }) => {
        let t = await mount('<input>', withId, ['test1'])

        await t.run(tagify => { tagify.whitelist = ['a', 'b'] })
        await t.events()

        t = await mount('<input value="a">', withId, ['test1', { enforceWhitelist: true }])

        expect(await t.run(tagify => tagify.whitelist)).toEqual(['a', 'b'])
        await t.expectTags('a')
    })

    test('setPersistedData() saves under the `id` and the given key', async ({ mount, page }) => {
        const t = await mount('<input>', withId, ['p1'])

        await t.run(tagify => { tagify.setPersistedData({ a: 1 }, 'custom') })

        expect(await page.evaluate(() => localStorage.getItem('@yaireo/tagify/p1/custom'))).toBe('{"a":1}')
    })

    test('getPersistedData() reads what setPersistedData() saved', async ({ mount, page }) => {
        const t = await mount('<input>', withId, ['p1'])

        await t.run(tagify => { tagify.setPersistedData({ a: 1 }, 'custom') })

        expect(await page.evaluate(() => localStorage.getItem('@yaireo/tagify/p1/custom'))).toBe('{"a":1}')
        expect(await t.run(tagify => tagify.getPersistedData('custom'))).toEqual({ a: 1 })
    })

    test('a field with another `id` does not get the saved value', async ({ mount }) => {
        let t = await mount('<input>', withId, ['test1'])

        await t.run(tagify => { tagify.addTags('a,b') })
        await t.expectTags('a', 'b')
        await t.events()

        t = await mount('<input>', withId, ['other'])

        await t.expectTags()
    })

    test('clearPersistedData() removes what was saved', async ({ mount, page }) => {
        const foreign = { '@yaireo/tagify/other/value': '[{"value":"z"}]', unrelated: 'keep' }
        const t = await mount('<input>', (el, foreign) => {
            Object.entries(foreign).forEach(([key, value]) => localStorage.setItem(key, value))

            return new Tagify(el, { id: 'test1' })
        }, foreign)

        await t.run(tagify => { tagify.addTags('a'); tagify.whitelist = ['a'] })
        await t.events()
        expect(Object.keys(await stored(page)).sort()).toEqual([...Object.keys(foreign), '@yaireo/tagify/test1/v', '@yaireo/tagify/test1/value', '@yaireo/tagify/test1/whitelist'].sort())

        await t.run(tagify => { tagify.clearPersistedData() })

        expect(await stored(page)).toEqual(foreign)
    })

    test('clearPersistedData() with a key removes only that entry', async ({ mount, page }) => {
        const t = await mount('<input>', withId, ['p1'])

        await t.run(tagify => { tagify.addTags('a'); tagify.whitelist = ['a'] })
        await t.events()

        await t.run(tagify => { tagify.clearPersistedData('whitelist') })

        expect(Object.keys(await stored(page)).sort()).toEqual(['@yaireo/tagify/p1/v', '@yaireo/tagify/p1/value'])
    })

    test('a removed tag stays removed when Tagify is created again', async ({ mount }) => {
        let t = await mount('<input>', withId, ['test1'])

        await t.run(tagify => { tagify.addTags('a,b,c') })
        await t.expectTags('a', 'b', 'c')
        await t.run(tagify => { tagify.removeTags('b') })
        await t.expectTags('a', 'c')
        await t.events()

        t = await mount('<input>', withId, ['test1'])

        await t.expectTags('a', 'c')
    })

    test('a field emptied of its tags is empty when Tagify is created again', async ({ mount }) => {
        let t = await mount('<input>', withId, ['test1'])

        await t.run(tagify => { tagify.addTags('a,b') })
        await t.expectTags('a', 'b')
        await t.events()
        await t.run(tagify => { tagify.removeAllTags() })
        await t.expectTags()
        await t.events()

        t = await mount('<input>', withId, ['test1'])

        await t.expectTags()
    })

    // each way the page empties the field after Tagify was created
    for (const [way, empty] of [
        ['a form reset, which Tagify notices by polling the field', tagify => { tagify.DOM.originalInput.form.reset() }],
        ['an empty value and loadOriginalValues()', tagify => { tagify.DOM.originalInput.value = ''; tagify.loadOriginalValues() }],
    ])
        test(`#1819 the saved tags do not come back after ${way}`, async ({ mount, page }) => {
            const t = await mount('<form><input></form>', withId, ['test1'])

            await t.run(tagify => { tagify.addTags('a,b') })
            await t.expectTags('a', 'b')
            await t.events()                            // the value is saved together with the delayed update

            await t.run(empty)

            await t.expectTags()
            await expect(t.original).toHaveValue('')
            await expect.poll(async () => (await stored(page))['@yaireo/tagify/test1/value']).toBe('""')
        })

    test('a value written in the field wins over the saved one', async ({ mount }) => {
        let t = await mount('<input>', withId, ['test1'])

        await t.run(tagify => { tagify.addTags('a,b') })
        await t.expectTags('a', 'b')
        await t.events()

        t = await mount('<input value="x">', withId, ['test1'])

        await t.expectTags('x')
    })

    test('the saved whitelist is added to the whitelist of the settings, without duplicates', async ({ mount }) => {
        let t = await mount('<input>', withId, ['test1'])

        await t.run(tagify => { tagify.whitelist = ['a', 'b'] })
        await t.events()

        t = await mount('<input>', withId, ['test1', { whitelist: ['b', 'c'] }])

        expect(await t.run(tagify => tagify.whitelist)).toEqual(['b', 'c', 'a'])
    })

    // each mode uses the same persisted-whitelist merge
    for (const mode of ['', 'select', 'mix'])
        test(`#1820 ${mode || 'normal'} mode keeps inherited property names suggested and allowed after restoring a whitelist`, async ({ mount }) => {
            const names = ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__']
            const configured = names.map(value => ({ value, source: 'configured' }))
            let t = await mount('<input>', withId, ['test1'])

            await t.run((tagify, names) => {
                tagify.whitelist = [...names.map(value => ({ value, source: 'saved' })), { value: 'z' }]
            }, names)
            await t.events()

            t = await mount('<input>', withId, ['test1', { mode, whitelist: configured, enforceWhitelist: true }])

            expect(await t.run(tagify => tagify.whitelist)).toEqual([...configured, { value: 'z' }])
            await t.input.focus()
            await t.run(tagify => { tagify.dropdown.show() })
            await t.listReady()
            await expect(t.suggestions).toHaveText([...names, 'z'])

            const added = mode ? ['constructor'] : names
            await t.run((tagify, names) => { tagify.addTags(names) }, added)
            await t.expectTags(...added)
            if (mode == 'mix')
                await expect(t.original).toHaveValue(/^\[\[\{"value":"constructor","source":"configured"\}\]\]\s*$/)
            expect(await t.events('invalid')).toEqual([])
        })

    test('restoring the saved value fires no "change", like a value written in the field', async ({ mount }) => {
        let t = await mount('<input>', withId, ['test1'])

        await t.run(tagify => { tagify.addTags('a') })
        await t.expectTags('a')
        await t.events()

        t = await mount('<input>', withId, ['test1'])

        await t.expectTags('a')
        expect(await t.changes()).toEqual([])
        expect(await t.events('change')).toEqual([])
    })

    test('two fields with different `id`s each get back their own tags', async ({ mount }) => {
        const two = () => [...document.querySelectorAll('input')].map((input, index) => new Tagify(input, { id: 'field' + index }))
        let t = await mount('<input><input>', two)

        await t.run(tagify => { tagify.addTags('a') })
        await t.other(1).run(tagify => { tagify.addTags('b') })
        await t.expectTags('a')
        await t.other(1).expectTags('b')
        await t.events()
        await t.other(1).events()

        t = await mount('<input><input>', two)

        await t.expectTags('a')
        await t.other(1).expectTags('b')
    })

    test('data saved by Tagify 4 (version 1) is removed, not restored', async ({ mount, page }) => {
        const old = {
            '@yaireo/tagify/test1/v': '1',
            '@yaireo/tagify/test1/value': JSON.stringify('[{"value":"old"}]'),
            '@yaireo/tagify/test1/whitelist': '["old"]',
        }
        const t = await mount('<input>', (el, old) => {
            Object.entries(old).forEach(([key, value]) => localStorage.setItem(key, value))

            return new Tagify(el, { id: 'test1' })
        }, old)

        await t.expectTags()
        expect(await t.run(tagify => tagify.whitelist)).toEqual([])
        await t.events()
        expect(Object.values(await stored(page)).join(' ')).not.toContain('old')
    })

    test('a field with an `id` in a mix-mode textarea gets back its text and tags', async ({ mount }) => {
        const mixWithId = el => new Tagify(el, { mode: 'mix', id: 'mix1' })
        let t = await mount('<textarea>hello [[a]] world</textarea>', mixWithId)

        await expect(t.tags).toHaveCount(1)
        await t.events()

        t = await mount('<textarea></textarea>', mixWithId)

        await expect(t.tags).toHaveText(['a'])
        await expect(t.original).toHaveValue(/^hello \[\[\{"value":"a"\}\]\] world\n?$/)
    })

    test('a field with an `id` in select mode gets back its value', async ({ mount }) => {
        const selectWithId = el => new Tagify(el, { mode: 'select', id: 'select1', whitelist: ['a', 'b'] })
        let t = await mount('<input>', selectWithId)

        await t.run(tagify => { tagify.addTags('b') })
        await t.expectTags('b')
        await t.events()

        t = await mount('<input>', selectWithId)

        await t.expectTags('b')
    })

    test('in integrated mix mode, an empty element with an `id` gets back the saved text and tags', async ({ mount, page }) => {
        // mount() makes Tagify on an <input> only: the integrated one is made here, on an element of its own
        await mount('<input><div contenteditable></div>')

        const read = await page.evaluate(() => {
            localStorage.setItem('@yaireo/tagify/mix2/v', '2')
            localStorage.setItem('@yaireo/tagify/mix2/value', JSON.stringify('hello [[{"value":"a"}]] world'))

            const field = document.querySelector('div')
            const tagify = new Tagify(field, { mode: 'mix', id: 'mix2', mixMode: { integrated: true } })
            const read = { tags: tagify.value.map(tag => tag.value), text: field.textContent.includes('hello') }

            // without an original field, the interval that watches it throws on every tick: destroy() stops it first,
            // and then throws itself (#1068)
            try { tagify.destroy() } catch (error) {}

            return read
        })

        expect(read).toEqual({ tags: ['a'], text: true })
    })

    test('what is saved after clearPersistedData() is restored', async ({ mount }) => {
        let t = await mount('<input>', withId, ['test1'])

        await t.run(tagify => { tagify.addTags('a') })
        await t.expectTags('a')
        await t.events()

        expect(await t.run(tagify => {
            tagify.clearPersistedData()
            tagify.setPersistedData({ a: 1 }, 'custom')
            tagify.addTags('b')

            return tagify.getPersistedData('custom')
        })).toEqual({ a: 1 })
        await t.expectTags('a', 'b')
        await t.events()

        t = await mount('<input>', withId, ['test1'])

        await t.expectTags('a', 'b')
    })

    test('a field created with an `id` for the first time leaves the entries of a longer `id` alone', async ({ mount, page }) => {
        const longer = { '@yaireo/tagify/a/b/v': '2', '@yaireo/tagify/a/b/value': JSON.stringify('[{"value":"x"}]') }

        await mount('<input>', (el, longer) => {
            Object.entries(longer).forEach(([key, value]) => localStorage.setItem(key, value))

            return new Tagify(el, { id: 'a' })
        }, longer)

        expect(await stored(page)).toMatchObject(longer)
    })

    // each row: how the browser refuses localStorage (strict privacy settings, a sandboxed frame, a full storage), set up
    // before Tagify is created. Tagify works as without an `id`, and remembers nothing
    for (const [refusal, block] of [
        ['reading localStorage throws', () => Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('The operation is insecure.', 'SecurityError') } })],
        ['writing to localStorage throws', () => { Storage.prototype.setItem = () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError') } }],
    ])
        test(`with an \`id\`, Tagify works when ${refusal}`, async ({ mount }) => {
            const t = await mount('<input>', (el, block) => {
                new Function(`return (${block})`)()()

                return new Tagify(el, { id: 'blocked' })
            }, block.toString())

            await t.run(tagify => { tagify.addTags('a,b'); tagify.whitelist = ['a', 'b', 'c'] })
            await t.run(tagify => { tagify.removeTags('b') })
            await t.expectTags('a')
            await t.events()

            expect(await t.run(tagify => {
                tagify.setPersistedData({ x: 1 }, 'custom')
                tagify.clearPersistedData('custom')
                tagify.clearPersistedData()

                return [tagify.getPersistedData('custom'), tagify.whitelist]
            })).toEqual([undefined, ['a', 'b', 'c']])
        })
})

test.describe('what the field holds', () => {
    test('#230 #82 the field holds the clean value as JSON, without the inner properties of the tags', async ({ mount }) => {
        const t = await mount('<input>')

        await t.type('css')
        await t.press('Enter')
        await t.expectTags('css')
        await t.type('html')
        await t.press('Enter')

        await t.expectTags('css', 'html')
        await expect(t.original).toHaveValue('[{"value":"css"},{"value":"html"}]')
        expect(await t.run(tagify => JSON.stringify(tagify.getCleanValue()))).toBe('[{"value":"css"},{"value":"html"}]')
    })

    test('#1459 a click on the submit button right after the typing submits the new tag', async ({ mount, page }) => {
        const t = await mount('<form><button type="submit" style="display:block">send</button><input required></form>', el => {
            window.submits = []
            el.form.addEventListener('submit', event => {
                window.submits.push(el.value)
                event.preventDefault()
            })

            return new Tagify(el)
        })

        await t.type('a@b.c')
        await page.getByRole('button', { name: 'send' }).click()

        await t.expectTags('a@b.c')
        await t.events()
        expect(await page.evaluate(() => window.submits)).toEqual(['[{"value":"a@b.c"}]'])
    })

    test('#235 removing the only tag empties the field and fires "change" once with ""', async ({ mount }) => {
        const t = await mount('<form><input value="a"></form>')

        await t.tag('a').locator(sel.tagX).click()

        await t.expectTags()
        await expect(t.original).toHaveValue('')
        expect(await t.changes()).toEqual([''])
    })

    test('#255 the field keeps the properties of the initial value, also after a removal', async ({ mount }) => {
        const t = await mount(`<form><input value='[{"id":36,"value":"Berger"},{"id":45,"value":"Suzanne"}]'></form>`)

        await t.expectTags('Berger', 'Suzanne')
        await expect(t.original).toHaveValue('[{"id":36,"value":"Berger"},{"id":45,"value":"Suzanne"}]')

        await t.tag('Suzanne').locator(sel.tagX).click()

        await t.expectTags('Berger')
        await expect(t.original).toHaveValue('[{"id":36,"value":"Berger"}]')
    })

    // each case: the form, and the tags it started with
    const forms = [
        ['a field with a value', '<form><input value="a,b"></form>', ['a', 'b']],
        ['a field that started empty', '<form><input></form>', []],
    ]

    for (const [name, html, initial] of forms)
        test(`#905 #898 resetting the form brings back the initial tags: ${name}`, async ({ mount, page }) => {
            const t = await mount(html)

            await t.run(tagify => { tagify.addTags('c') })
            await t.expectTags(...initial, 'c')
            await t.events()                            // the pending "change" of addTags() would otherwise come after the reset

            await page.evaluate(() => document.forms[0].reset())

            await t.expectTags(...initial)
        })

    // each way the digits arrive
    const digitWays = [
        ['in the initial value', '<input value="12345678901234567890123">', async () => {}],
        ['typed', '<input>', async t => { await t.type('12345678901234567890123'); await t.press('Enter') }],
    ]

    for (const [way, html, arrive] of digitWays)
        test(`#605 a number of 23 digits ${way} stays one exact tag`, async ({ mount }) => {
            const t = await mount(html)

            await arrive(t)

            await t.expectTags('12345678901234567890123')
            await expect(t.original).toHaveValue('[{"value":"12345678901234567890123"}]')
        })

    // each case: the initial value, and the tags it becomes
    const quoted = [
        ['"ghi"', ['"ghi"']],
        ['abc, def, "ghi"', ['abc', 'def', '"ghi"']],
    ]

    for (const [value, tags] of quoted)
        test(`#386 quotes in the initial value are kept in the tag: ${value}`, async ({ mount }) => {
            const t = await mount(`<input value='${value}'>`)

            await t.expectTags(...tags)
        })

    test('#157 a number as the initial value becomes a tag', async ({ mount }) => {
        const t = await mount('<input value="450">')

        await t.expectTags('450')
        await expect(t.original).toHaveValue('[{"value":"450"}]')
    })

    // each way: the settings besides the whitelist, and how "apple" arrives
    const appleWays = [
        ['given to addTags()', {}, t => t.run(tagify => { tagify.addTags('apple') })],
        ['typed with the suggestions off', { dropdown: { enabled: false } }, async t => { await t.type('apple'); await t.press('Enter') }],
    ]

    for (const [way, settings, arrive] of appleWays)
        test(`#70 a value ${way} keeps the properties of its whitelist item in the field`, async ({ mount }) => {
            const t = await mount('<input>', (el, settings) => new Tagify(el, { ...settings, whitelist: [{ value: 'apple', id: 3 }] }), settings)

            await arrive(t)

            await t.expectTags('apple')
            await expect(t.original).toHaveValue('[{"value":"apple","id":3}]')
        })

    test('#20 with `originalInputValueFormat` the field holds the formatted value, and the polling does not reload it', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="test,test1">', el => new Tagify(el, { originalInputValueFormat: v => v.map(i => i.value).join(',') }))

        // t.expectTags() skips the field when a format is set
        await expect(t.tags).toHaveText(['test', 'test1'])
        await expect(t.original).toHaveValue('test,test1')

        await t.type('x')
        await t.press('Enter')

        await expect(t.tags).toHaveText(['test', 'test1', 'x'])
        await expect(t.original).toHaveValue('test,test1,x')

        await t.forgetEvents()

        for (let i = 0; i < 3; i++) {
            await page.clock.runFor(500)
            await expect(t.tags).toHaveText(['test', 'test1', 'x'])
        }

        await expect(t.original).toHaveValue('test,test1,x')
        expect(await t.events('add', 'remove', 'change')).toEqual([])
        expect(await t.changes()).toEqual([])
    })

    test('#1179 loadOriginalValues() fires no "change", also when the field is left afterwards', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input><button>outside</button>')

        await t.run(tagify => { tagify.loadOriginalValues('x,y') })
        await page.clock.runFor(500)
        await t.input.focus()
        await page.getByRole('button', { name: 'outside' }).click()

        await t.expectTags('x', 'y')
        expect(await t.events('change')).toEqual([])
        expect(await t.changes()).toEqual([])
    })

    test('#1037 in mix mode, `originalInputValueFormat` decides what the textarea holds', async ({ mount, page }) => {
        const t = await mount('<textarea>hi [[James]]</textarea>', el => new Tagify(el, { mode: 'mix', originalInputValueFormat: tagData => tagData.value }))

        await expect(t.original).toHaveValue('hi [[James]]')

        await t.caret('end')
        await page.keyboard.type('!')

        await expect(t.original).toHaveValue(/^hi \[\[James\]\]\s?!\s*$/)
    })
})

// a RegExp that matches a `class` attribute which has the class `name`
const withClass = name => new RegExp(`(^|\\s)${name}(\\s|$)`)

// the markup of a field of the kind `tagName` whose value is `value`
const field = (tagName, value, attributes = '') => {
    const encoded = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

    return tagName == 'input' ? `<input${attributes} value="${encoded}">` : `<textarea${attributes}>${encoded}</textarea>`
}

test.describe('the value of the field', () => {
    for (const tagName of ['input', 'textarea'])
        test(`the extra properties of every tag are kept in <${tagName}> and in getCleanValue()`, async ({ mount }) => {
            const value = '[{"value":"a","id":3},{"value":"b","color":"red"}]'
            const t = await mount(field(tagName, value))

            await t.expectTags('a', 'b')
            await expect(t.original).toHaveValue(value)
            expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'a', id: 3 }, { value: 'b', color: 'red' }])
        })

    for (const tagName of ['input', 'textarea'])
        for (const [name, value] of [['empty', ''], ['only spaces', '   ']])
            test(`a field of <${tagName}> that is ${name} gives no tags, the empty classes and no "change"`, async ({ mount, page }) => {
                const t = await mount(field(tagName, value), el => {
                    window.early = []

                    return new Tagify(el, { callbacks: { change: event => window.early.push(event.type) } })
                })

                await t.expectTags()
                await expect(t.original).toHaveValue('')
                await expect(t.scope).toHaveClass(withClass(sel.empty.slice(1)))
                await expect(t.scope).toHaveClass(withClass(sel.hasNoTags.slice(1)))
                expect(await t.changes()).toEqual([])
                expect(await t.events('change')).toEqual([])
                expect(await page.evaluate(() => window.early)).toEqual([])
            })

    for (const tagName of ['input', 'textarea'])
        test(`markup in the value of <${tagName}> becomes the text of the tags, never elements`, async ({ mount, page }) => {
            const t = await mount(field(tagName, '<b>x</b>,a&b,<img src=x onerror="window.__xss=1">'))

            await t.expectTags('<b>x</b>', 'a&b', '<img src=x onerror="window.__xss=1">')
            await expect(t.scope.locator('b, img')).toHaveCount(0)
            expect(await page.evaluate(() => window.__xss)).toBeUndefined()
        })

    test('an edited tag keeps its other properties in the field', async ({ mount, page }) => {
        const t = await mount(`<input value='[{"value":"a","id":3},{"value":"b"}]'>`)

        await t.tag('a').dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('c')
        await page.keyboard.press('Enter')

        await t.expectTags('c', 'b')
        await expect(t.original).toHaveValue('[{"value":"c","id":3},{"value":"b"}]')
        expect(await t.run(tagify => JSON.stringify(tagify.getCleanValue()))).toBe('[{"value":"c","id":3},{"value":"b"}]')
    })

    test('addTags() and removeTags() write the field with the properties of the tags', async ({ mount }) => {
        const t = await mount('<input value="a,b">')

        await t.run(tagify => { tagify.addTags([{ value: 'c', id: 1 }]) })

        await t.expectTags('a', 'b', 'c')
        await expect(t.original).toHaveValue('[{"value":"a"},{"value":"b"},{"value":"c","id":1}]')

        await t.run(tagify => { tagify.removeTags('a') })

        await t.expectTags('b', 'c')
        await expect(t.original).toHaveValue('[{"value":"b"},{"value":"c","id":1}]')
    })
})

test.describe('the attributes of the field', () => {
    test('the `required` attribute of the field is set on the scope of its own Tagify only', async ({ mount }) => {
        const t = await mount('<input required><input>', () => [...document.querySelectorAll('input')].map(field => new Tagify(field)))

        await expect(t.scope).toHaveAttribute('required')
        await expect(t.other(1).scope).not.toHaveAttribute('required')
        await expect(t.original).toHaveAttribute('required')
    })

    test('the scope has the class `tagify--empty` only while there is neither a tag nor typed text', async ({ mount }) => {
        let t = await mount('<input>')
        const empty = withClass(sel.empty.slice(1))

        await expect(t.scope).toHaveClass(empty)

        await t.type('a')
        await expect(t.scope).not.toHaveClass(empty)

        await t.press('Backspace')
        await expect(t.scope).toHaveClass(empty)

        await t.type('a')
        await t.press('Enter')
        await t.expectTags('a')
        await expect(t.scope).not.toHaveClass(empty)

        await t.tag('a').locator(sel.tagX).click()
        await t.expectTags()
        await expect(t.scope).toHaveClass(empty)

        t = await mount('<input value="a">')

        await t.expectTags('a')
        await expect(t.scope).not.toHaveClass(empty)
    })

    // each case: the field, and the placeholder Tagify's input gets. The setting `placeholder` is given in both
    const placeholders = [
        ['<input placeholder="from attr">', 'from attr'],
        ['<input>', 'from setting'],
    ]

    for (const [html, expected] of placeholders)
        test(`the placeholder of ${html} with the setting \`placeholder\` is "${expected}"`, async ({ mount }) => {
            const t = await mount(html, el => new Tagify(el, { placeholder: 'from setting' }))

            await expect(t.input).toHaveAttribute('data-placeholder', expected)
        })

    test('the placeholder shows while the field is empty and hides once there is a tag', async ({ mount }) => {
        const t = await mount('<input placeholder="Type here">')
        const before = () => t.input.evaluate(input => {
            const style = getComputedStyle(input, '::before')

            return { content: style.content, opacity: style.opacity }
        })

        await expect.poll(before).toEqual({ content: '"Type here"', opacity: '1' })

        await t.run(tagify => { tagify.addTags('a') })

        await expect.poll(before).toEqual({ content: '"Type here"', opacity: '0' })
    })

    test('the classes of the field are set on the scope', async ({ mount }) => {
        const t = await mount('<input class="form-control foo">')

        await expect(t.scope).toHaveClass(withClass('form-control'))
        await expect(t.scope).toHaveClass(withClass('foo'))
    })

    test('a `readonly` field takes no typing and no editing', async ({ mount }) => {
        const t = await mount('<input readonly value="a">')

        await expect(t.scope).toHaveAttribute('readonly')
        await expect(t.input).not.toHaveAttribute('contenteditable')
        await expect(t.tag('a').locator(sel.tagX)).toBeHidden()

        await t.input.click({ force: true })
        await t.type('b')
        await t.press('Enter')
        await t.tag('a').dblclick()

        await t.expectTags('a')
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        expect(await t.events('add', 'edit:start')).toEqual([])
    })

    test('a `disabled` field takes no pointer and no typing', async ({ mount }) => {
        const t = await mount('<input disabled value="a">')

        await expect(t.scope).toHaveAttribute('disabled')
        await expect(t.scope).toHaveCSS('pointer-events', 'none')
        await expect(t.input).not.toHaveAttribute('contenteditable')

        await t.input.click({ force: true })
        await t.type('b')
        await t.press('Enter')

        await t.expectTags('a')
        expect(await t.events('add')).toEqual([])
    })

    test('inside a <label>, the `for` of the label is emptied and the typing stays in Tagify\'s input', async ({ mount, page }) => {
        const t = await mount('<label for="f">Tags <input id="f"></label>')

        await expect(page.locator('label')).toHaveAttribute('for', '')

        await t.input.click()
        await t.type('a')

        await expect(t.input).toBeFocused()
        await expect(t.input).toHaveText('a')
    })

    test('a click on a <label for> that does not wrap the field focuses Tagify\'s input, and the typing lands there', async ({ mount, page }) => {
        test.fail(true, 'the label keeps `for="f"` and the click focuses the hidden original field; `abc` is typed into it and becomes a tag when Tagify next polls the field')

        const t = await mount('<label for="f">Tags</label><input id="f">')

        await page.locator('label').click()
        await page.keyboard.type('abc')

        await expect(t.input).toBeFocused()
        await expect(t.input).toHaveText('abc')
        await t.expectTags()
    })

    test('a submit refused for a `required` field without tags does not focus the hidden original field', async ({ mount, page }) => {
        test.fail(true, 'the browser focuses the hidden original field (every engine); what is typed next goes into it and is turned into tags when Tagify polls the field')

        const t = await mount('<form><input name="labels" required><button>send</button></form>', el => {
            window.counts = { submit: 0, invalid: 0 }
            el.form.addEventListener('submit', event => { event.preventDefault(); window.counts.submit++ })
            el.addEventListener('invalid', () => window.counts.invalid++)

            return new Tagify(el)
        })

        await page.getByRole('button', { name: 'send' }).click()

        await expect.poll(() => page.evaluate(() => window.counts)).toEqual({ submit: 0, invalid: 1 })
        await expect(t.original).not.toBeFocused()
    })

    test('#783 a `required` field without tags stops the submit of its form, and one with a tag lets it through', async ({ mount, page }) => {
        const messages = []

        page.on('console', message => messages.push(message.text()))

        const t = await mount('<form><input name="labels" required><button>send</button></form>', el => {
            window.counts = { submit: 0, invalid: 0 }
            el.form.addEventListener('submit', event => { event.preventDefault(); window.counts.submit++ })
            el.addEventListener('invalid', () => window.counts.invalid++)

            return new Tagify(el)
        })

        await expect(t.scope).toHaveAttribute('required')
        await expect(t.original).not.toHaveCSS('display', 'none')

        await page.evaluate(() => document.forms[0].requestSubmit())

        expect(await page.evaluate(() => window.counts)).toEqual({ submit: 0, invalid: 1 })
        expect(messages.filter(text => text.includes('not focusable'))).toEqual([])

        await t.run(tagify => { tagify.addTags('a') })
        await t.expectTags('a')
        await page.evaluate(() => document.forms[0].requestSubmit())

        expect(await page.evaluate(() => window.counts)).toEqual({ submit: 1, invalid: 1 })
    })
})
