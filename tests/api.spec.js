import fs from 'node:fs'
import path from 'node:path'
import { test, expect, sel } from './support/fixtures'

// collects the warnings Tagify prints to the console from now on. Only those that start with "[Tagify]:" count:
// Firefox prints warnings of its own
function tagifyWarnings(page) {
    const warnings = []

    page.on('console', message => {
        if (message.type() == 'warning' && message.text().startsWith('[Tagify]:')) warnings.push(message.text())
    })

    return warnings
}

test.describe('addTags()', () => {
    test('accepts one object that is not in an array', async ({ mount }) => {
        const t = await mount('<input value="a">')

        await t.run(tagify => { tagify.addTags({ value: 'b' }) })

        await t.expectTags('a', 'b')
    })

    test('adds one object that is not in an array to an empty field', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags({ value: 'x' }) })

        await t.expectTags('x')
    })

    test('#744 adds tags to a read-only field after removeAllTags()', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { dropdown: { enabled: 0 } }))

        await t.run(tagify => {
            tagify.setReadonly(true)
            tagify.removeAllTags()
            tagify.addTags(['x', 'y'])
        })

        await t.expectTags('x', 'y')
        await expect(t.scope).toHaveAttribute('readonly')
    })
})

test('#1232 getTagElmByValue() finds a tag by its value, not by its text', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { tagTextProp: 'text' }))

    await t.run(tagify => { tagify.addTags([{ value: 'v1', text: 't1' }]) })

    await expect(t.tags).toHaveText(['t1'])
    expect(await t.run(tagify => [!!tagify.getTagElmByValue('v1'), !!tagify.getTagElmByValue('t1')])).toEqual([true, false])
})

test('#1232 with `tagTextProp`, getTagElmByValue() returns the element of the value and nothing for the shown text', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { tagTextProp: 'title' }))

    await t.run(tagify => { tagify.addTags([{ value: 'a', title: 'AA' }, { value: 'b', title: 'BB' }]) })

    await expect(t.tags).toHaveText(['AA', 'BB'])
    expect(await t.run(tagify => ({
        byValue: tagify.getTagElmByValue('a') === tagify.getTagElms()[0],
        text: tagify.getTagElmByValue('a').textContent.trim(),
        byText: tagify.getTagElmByValue('AA'),
    }))).toEqual({ byValue: true, text: 'AA', byText: undefined })
})

test('#260 updateValueByDOMTags() takes the order of the tag elements into the value and the field', async ({ mount }) => {
    const t = await mount('<input value="a,b,c">')

    await t.run(tagify => {
        const tags = tagify.getTagElms()

        tagify.DOM.scope.insertBefore(tags[2], tags[0])
        tagify.updateValueByDOMTags()
    })

    await t.expectTags('c', 'a', 'b')
    await expect(t.original).toHaveValue('[{"value":"c"},{"value":"a"},{"value":"b"}]')
})

test.describe('getSetTagData()', () => {
    test('#1160 returns the data of a tag, and merges new data into it', async ({ mount }) => {
        const t = await mount('<input value="a">')

        const result = await t.run(tagify => {
            const tag = tagify.getTagElms()[0]
            const clean = data => Object.fromEntries(Object.entries(data).filter(([key]) => !key.startsWith('__')))
            const first = tagify.getSetTagData(tag)
            const internal = Object.keys(first).some(key => key.startsWith('__'))
            const read = clean(first)
            const merged = clean(tagify.getSetTagData(tag, { foo: 1 }))

            return { read, internal, merged, again: clean(tagify.getSetTagData(tag)) }
        })

        expect(result).toEqual({ read: { value: 'a' }, internal: true, merged: { value: 'a', foo: 1 }, again: { value: 'a', foo: 1 } })
        // only the element's data was written
        await expect(t.original).toHaveValue('[{"value":"a"}]')
    })

    test('#1311 without an element, returns the given data and prints one warning', async ({ mount, page }) => {
        const t = await mount('<input value="a">')
        const warnings = tagifyWarnings(page)

        expect(await t.run(tagify => tagify.getSetTagData(null, { a: 1 }))).toEqual({ a: 1 })

        await expect.poll(() => warnings).toHaveLength(1)
    })
})

test.describe('finding tags', () => {
    const FIELD = `<input value='[{"value":"a"},{"value":"b"},{"value":"c","readonly":true}]'>`
    // the text of a tag element, or null for anything else
    const textOf = tagify => element => element?.querySelector('.' + tagify.settings.classNames.tagText)?.textContent ?? null

    test('getTagElms() returns an array of the tag elements, in order', async ({ mount }) => {
        const t = await mount(FIELD)

        expect(await t.run(tagify => {
            const tags = tagify.getTagElms()
            const inPage = document.querySelectorAll('.' + tagify.settings.classNames.tag)

            return { array: Array.isArray(tags), same: tags.length == inPage.length && tags.every((tag, index) => tag === inPage[index]), texts: tags.map(tag => tag.textContent.trim()) }
        })).toEqual({ array: true, same: true, texts: ['a', 'b', 'c'] })
    })

    test('getTagElmByValue() finds a tag regardless of case, and nothing for an unknown value', async ({ mount }) => {
        const t = await mount(FIELD)

        expect(await t.run(tagify => {
            const b = tagify.getTagElms()[1]

            return [tagify.getTagElmByValue('b') === b, tagify.getTagElmByValue('B') === b, tagify.getTagElmByValue('zz') === undefined]
        })).toEqual([true, true, true])
    })

    test('getTagIndexByValue() returns an array of the indexes of the tags with the value', async ({ mount }) => {
        const t = await mount(FIELD)

        expect(await t.run(tagify => [tagify.getTagIndexByValue('b'), tagify.getTagIndexByValue('zz')])).toEqual([[1], []])
    })

    test('getLastTag() skips a read-only last tag', async ({ mount }) => {
        const t = await mount(FIELD)

        expect(await t.run(tagify => tagify.getLastTag() === tagify.getTagElms()[1])).toBe(true)
    })

    test('getLastTag() returns the last tag, and nothing when there is none', async ({ mount }) => {
        const t = await mount('<input value="a,b,c">')

        expect(await t.run(tagify => tagify.getLastTag() === tagify.getTagElms()[2])).toBe(true)

        await t.run(tagify => { tagify.removeAllTags() })

        expect(await t.run(tagify => tagify.getLastTag() === undefined)).toBe(true)
    })

    test('getNodeIndex() gives the position of a tag among its siblings, and 0 without a node', async ({ mount }) => {
        const t = await mount(FIELD)

        expect(await t.run(tagify => [...tagify.getTagElms().map(tag => tagify.getNodeIndex(tag)), tagify.getNodeIndex()])).toEqual([0, 1, 2, 0])
    })

    test('getTagElmBeforeInput() gives the tag before the input, also after it moved, and nothing without tags', async ({ mount }) => {
        const t = await mount('<input value="a,b,c">')
        const before = () => t.run(tagify => tagify.getTagElmBeforeInput()?.querySelector('.' + tagify.settings.classNames.tagText).textContent ?? 'nothing')

        expect(await before()).toBe('c')

        await t.press('ArrowLeft')
        await expect.poll(before).toBe('b')

        await t.run(tagify => { tagify.removeAllTags() })
        expect(await before()).toBe('nothing')
    })

    test('getTagElmBeforeInput() gives nothing on an empty field', async ({ mount }) => {
        const t = await mount('<input>')

        expect(await t.run(tagify => tagify.getTagElmBeforeInput() === undefined)).toBe(true)
    })

    test('repositionScopeInput() moves the input between the tags and back, and says whether it moved', async ({ mount }) => {
        const t = await mount('<input value="a,b,c">')

        const steps = await t.run((tagify, textOf) => {
            const text = new Function(`return (${textOf})`)()(tagify)
            const input = tagify.DOM.input
            const call = (...args) => ({
                moved: tagify.repositionScopeInput(...args),
                between: [text(input.previousElementSibling), text(input.nextElementSibling)],
                focused: document.activeElement === input,
            })

            return [call('left', { focus: false }), call('left'), call('reset'), call('reset'), call('right')]
        }, textOf.toString())

        expect(steps).toEqual([
            { moved: true, between: ['b', 'c'], focused: false },
            { moved: true, between: ['a', 'b'], focused: true },
            // moving the element drops the focus, and 'reset' does not give it back
            { moved: true, between: ['c', null], focused: false },
            { moved: false, between: ['c', null], focused: false },
            { moved: false, between: ['c', null], focused: false },
        ])
    })
})

test.describe('the value', () => {
    test('getCleanValue() leaves out the internal properties of the value, or of the given data', async ({ mount }) => {
        const t = await mount(`<input value='[{"value":"a","id":1},{"value":"b"}]'>`)

        expect(await t.run(tagify => ({
            clean: tagify.getCleanValue(),
            internal: ['__isValid', '__tagId'].every(key => key in tagify.value[0]),
            given: tagify.getCleanValue([{ value: 'z', __tagId: 1, __isValid: true, keep: 2 }]),
        }))).toEqual({ clean: [{ value: 'a', id: 1 }, { value: 'b' }], internal: true, given: [{ value: 'z', keep: 2 }] })
    })

    // each row: the field, the settings, the calls of isTagDuplicate() and what each returns
    const duplicates = [
        ['<input value="a,b">', {}, [['a'], ['A'], ['A', true], ['x']], [1, 1, 0, 0]],
        ['<input value="a,a,b">', { duplicates: true }, [['a']], [2]],
    ]

    for (const [html, settings, calls, counts] of duplicates)
        test(`isTagDuplicate() counts the tags with the value, case-insensitive unless asked, on ${html}`, async ({ mount }) => {
            const t = await mount(html, (el, settings) => new Tagify(el, settings), settings)

            expect(await t.run((tagify, calls) => calls.map(args => tagify.isTagDuplicate(...args)), calls)).toEqual(counts)
        })
})

test.describe('destroy()', () => {
    test('#1464 #1008 removes the component, shows the field again and throws nothing', async ({ mount, page }) => {
        const t = await mount('<input value="a">')

        await t.run(tagify => { tagify.destroy() })

        await expect(t.scope).toHaveCount(0)
        await expect(page.locator('input')).toBeVisible()
    })

    test('#1465 #1464 #1008 gives the field back with the JSON of the tags and its own tabIndex', async ({ mount, page }) => {
        const t = await mount('<input value="a,b" tabindex="3">')

        // while Tagify exists, the field cannot get the focus
        expect(await t.run(tagify => tagify.DOM.originalInput.tabIndex)).toBe(-1)

        await t.run(tagify => { tagify.destroy() })

        await expect(page.locator('tags')).toHaveCount(0)
        await expect(t.original).toBeVisible()
        await expect(t.original).toHaveValue('[{"value":"a"},{"value":"b"}]')
        expect(await t.original.evaluate(field => ({ tabIndex: field.tabIndex, tagify: '__tagify' in field }))).toEqual({ tabIndex: 3, tagify: false })
    })

    test('#1068 afterwards, a value assigned to the field stays as it was assigned', async ({ mount, page }) => {
        // Tagify looks at the field on an interval: with a clock the test can let that time pass at once
        await page.clock.install()

        const t = await mount('<input value="a">')
        const field = page.locator('input')

        await t.run(tagify => { tagify.destroy() })
        await field.evaluate(field => { field.value = 'x,y' })
        await page.clock.runFor(3000)

        await expect(field).toHaveValue('x,y')
    })

    test('#1068 in integrated mix mode, where destroy() throws for lack of a field, the interval is stopped all the same', async ({ mount, page }) => {
        // Tagify looks at the field on an interval: with a clock the test can let that time pass at once
        await page.clock.install()

        // mount() makes Tagify on an <input> only: the integrated one is made here, on an element of its own
        await mount('<input><div contenteditable>a</div>')

        const outcome = await page.evaluate(() => {
            const tagify = new Tagify(document.querySelector('div'), { mode: 'mix', mixMode: { integrated: true } })

            // there is no original field: reading it fails, in destroy() and in the interval, which fails on every tick while it runs
            if (tagify.DOM.originalInput !== null) return 'the instance has an original field'

            try { tagify.destroy() } catch (error) { return 'destroy() threw' }
        })

        expect(outcome).toBe('destroy() threw')
        // a tick of the interval that was not stopped makes this call reject
        await page.clock.runFor(3000)
    })

    // each row: how the instance ends
    const endings = [
        ['destroy()', tagify => { tagify.destroy() }],
        // Tagify destroys itself when it next looks at the field and finds it out of the page
        ['the removal of its field from the page, without destroy()', tagify => { tagify.DOM.originalInput.remove() }],
    ]

    for (const [name, end] of endings)
        test(`#1068 the instance can be garbage collected after ${name}`, async ({ mount, page, browserName }) => {
            test.skip(browserName != 'chromium', 'only Chromium lets a test force a garbage collection')

            const t = await mount('<input value="a">')

            await t.run(end)
            await page.evaluate(() => {
                window.instance = new WeakRef(window.tagify)
                // the references of the test fixture: from here on only Tagify itself can keep the instance
                window.tagify = window.tagifies = undefined
            })

            const devtools = await page.context().newCDPSession(page)

            try {
                // the field that left the page is noticed on the next 500 ms tick, so a collection has to wait for it
                await expect.poll(async () => {
                    await devtools.send('HeapProfiler.collectGarbage')

                    return page.evaluate(() => window.instance.deref() === undefined)
                }, { timeout: 15000, intervals: [250, 500, 1000] }).toBe(true)
            }
            finally {
                await devtools.detach()
            }
        })

    test('#5 afterwards, the field can be made a new Tagify, which shows the old tags and takes new ones', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">')

        // the driver `t` drives the first instance only: the second one is asserted here and with page locators
        const result = await t.run(tagify => {
            const field = tagify.DOM.originalInput

            tagify.destroy()

            const destroyed = {
                components: document.querySelectorAll('tags').length,
                inPage: document.contains(field),
                tabIndex: field.tabIndex,
                tagify: '__tagify' in field,
            }

            window.second = new Tagify(field)
            window.second.addTags('c')

            return { destroyed, another: window.second !== tagify, components: document.querySelectorAll('tags').length }
        })

        expect(result).toEqual({ destroyed: { components: 0, inPage: true, tabIndex: 0, tagify: false }, another: true, components: 1 })

        const tagTexts = page.locator(`${sel.tag} ${sel.tagText}`)

        await expect(tagTexts).toHaveText(['a', 'b', 'c'])

        await page.locator(sel.input).pressSequentially('d,')

        await expect(tagTexts).toHaveText(['a', 'b', 'c', 'd'])
        await expect.poll(() => page.evaluate(() => window.second.value.map(tag => tag.value))).toEqual(['a', 'b', 'c', 'd'])
    })

    test('afterwards, typing and clicking in the page throws nothing and the suggestions list is gone', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="a"><input id="other"><button>outside</button>', el => new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0 } }))
        const other = page.locator('#other')

        await t.input.click()
        await expect(t.suggestions).toHaveText(['x', 'y'])

        await t.run(tagify => { tagify.destroy() })

        // in WebKit, Backspace while a button has the focus navigates back: here #other has it
        await other.click()
        await page.keyboard.type('abc')
        for (const key of ['Backspace', 'Enter', 'ArrowDown', 'Escape']) await page.keyboard.press(key)
        await page.getByRole('button', { name: 'outside' }).click()
        await t.original.click()
        for (const key of ['ArrowDown', 'Tab']) await page.keyboard.press(key)
        await page.clock.runFor(1500)

        await expect(t.dropdown).toHaveCount(0)
        await expect(other).toHaveValue('ab')
    })

    test('afterwards, neither a `callbacks` function nor a listener added with on() is called again', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => {
            window.calls = { callbacks: [], on: [] }

            return new Tagify(el, { callbacks: { add: event => window.calls.callbacks.push(event.detail.data?.value) } })
                .on('add', event => window.calls.on.push(event.detail.data?.value))
        })

        await t.run(tagify => { tagify.addTags('b') })
        await t.expectTags('a', 'b')

        await t.run(tagify => {
            tagify.destroy()
            tagify.trigger('add', {})
            tagify.addTags('c')
        })
        // lets Tagify's delayed update pass
        await t.settled(() => {})

        expect(await page.evaluate(() => window.calls)).toEqual({ callbacks: ['b'], on: ['b'] })
    })
})

test.describe('removeAllTags()', () => {
    test('#33 removes every tag and empties the field, with one "change" and one "remove" without data', async ({ mount }) => {
        const t = await mount('<input value="a,b,c">')

        await t.run(tagify => { tagify.removeAllTags() })

        await t.expectTags()
        await expect(t.tags).toHaveCount(0)
        await expect(t.original).toHaveValue('')
        expect(await t.changes()).toEqual([''])
        expect(await t.events('change')).toEqual([{ type: 'change', value: '' }])
        expect(await t.events('remove')).toEqual([{ type: 'remove' }])
    })

    test('called in the same moment as `dropdown.show()`, puts the focus back in the input', async ({ mount }) => {
        const t = await mount('<input value="a"><button>elsewhere</button>', el => new Tagify(el, { whitelist: ['ab', 'ac'], dropdown: { enabled: 0 } }))

        // a list that was shown and closed is out of the page until it is drawn again, from a timer
        await t.input.click()
        await t.listReady()
        await t.run(tagify => { tagify.dropdown.hide() })
        await expect.poll(() => t.run(tagify => !tagify.state.dropdown.visible)).toBe(true)
        await t.run(tagify => {
            document.querySelector('button').focus()
            tagify.dropdown.show()
            tagify.removeAllTags()
        })

        await t.expectTags()
        await expect(t.input).toBeFocused()
    })

    test('#769 with `withoutChangeEvent: true`, removes the tags and fires no "change"', async ({ mount }) => {
        const t = await mount('<input value="a,b">')

        await t.run(tagify => { tagify.removeAllTags({ withoutChangeEvent: true }) })

        await t.expectTags()
        expect(await t.changes()).toEqual([])
        expect(await t.events('change')).toEqual([])
    })

    test('#162 with `duplicates: false`, the same tags can be added again after it', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { duplicates: false }))

        await t.run(tagify => {
            tagify.addTags(['a', 'b'])
            tagify.removeAllTags()
            tagify.addTags(['a', 'b'])
        })

        await t.expectTags('a', 'b')
        await expect(t.tags).toHaveCount(2)
        await expect(t.invalidTags).toHaveCount(0)

        await t.run(tagify => { tagify.addTags('c') })

        await t.expectTags('a', 'b', 'c')
    })
})

test.describe('loadOriginalValues()', () => {
    test('#807 with an empty string, removes every tag', async ({ mount }) => {
        const t = await mount('<input value="a,b">')

        await t.run(tagify => { tagify.loadOriginalValues('') })

        await t.expectTags()
        await expect(t.tags).toHaveCount(0)
        await expect(t.original).toHaveValue('')
    })

    test('without an argument, reads the field again', async ({ mount }) => {
        const t = await mount('<input value="a">')

        await t.run(tagify => {
            tagify.DOM.originalInput.value = 'x,y'
            tagify.loadOriginalValues()
        })

        await t.expectTags('x', 'y')
    })

    // each row: what is passed to loadOriginalValues()
    const values = [
        ['a string with delimiters', 'c, d'],
        ['a string of JSON', '[{"value":"c"},{"value":"d"}]'],
        ['an array of strings', ['c', 'd']],
        ['an array of objects', [{ value: 'c' }, { value: 'd' }]],
    ]

    for (const [title, value] of values)
        test(`replaces the tags with those of ${title}`, async ({ mount }) => {
            const t = await mount('<input value="a,b">')

            await t.run((tagify, value) => { tagify.loadOriginalValues(value) }, value)

            await t.expectTags('c', 'd')
        })
})

test.describe('called while a tag is being edited', () => {
    // each row: the mode, the field, the call, the tags it leaves, what the field then holds, and the native "change" events
    const cases = [
        ['normal mode, loadOriginalValues()', '<input value="a,b">', {}, tagify => { tagify.loadOriginalValues('q,r') }, ['q', 'r'], '[{"value":"q"},{"value":"r"}]', []],
        ['select mode, loadOriginalValues()', '<input value="a">', { mode: 'select' }, tagify => { tagify.loadOriginalValues('q') }, ['q'], '[{"value":"q"}]', []],
        ['mix mode, loadOriginalValues()', '<textarea>[[a]] w</textarea>', { mode: 'mix' }, tagify => { tagify.loadOriginalValues('[[q]] z') }, ['q'], /^\[\[\{"value":"q"\}\]\] z\s*$/, []],
        ['mix mode, removeAllTags()', '<textarea>[[a]] w</textarea>', { mode: 'mix' }, tagify => { tagify.removeAllTags() }, [], '', ['']],
    ]

    for (const [title, html, settings, call, left, field, changes] of cases)
        test(`#1626 ${title} drops the edit with its typed text`, async ({ mount, page }) => {
            const t = await mount(html, (el, settings) => new Tagify(el, settings), settings)

            await t.run(tagify => { tagify.editTag(tagify.getTagElms().at(-1)) })
            await page.keyboard.type('X')
            await expect(t.tags.last()).toHaveText(/X/)
            await t.forgetEvents() // waits for the timers of the edit and the key, which write the field in mix mode
            await t.run(call)

            await expect(t.tags).toHaveText(left)
            expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(left)
            await expect(t.original).toHaveValue(field)
            expect(await t.run(tagify => !!tagify.state.editing)).toBe(false)
            expect(await t.events('edit:beforeUpdate', 'edit:updated')).toEqual([])
            expect(await t.changes()).toEqual(changes)
        })

    test('#1626 loadOriginalValues() does not add the refused text that waits in the input', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { maxTags: 2, createInvalidTags: false }))

        await t.type('c')
        await t.press('Enter')
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1) // Enter adds, and is refused, from a timer
        await expect(t.input).toHaveText('c')
        await t.run(tagify => { tagify.editTag(tagify.getTagElms()[1]) })
        await page.keyboard.type('X')
        await t.run(tagify => { tagify.loadOriginalValues('q') })

        await t.expectTags('q')
    })
})

test.describe('removeTags()', () => {
    // each row: the name the method is called by (removeTag is the legacy name)
    for (const name of ['removeTags', 'removeTag'])
        test(`#200 ${name}() with a value removes that tag and fires "remove" once`, async ({ mount }) => {
            const t = await mount('<input value="a,b">')

            await t.run((tagify, name) => { tagify[name]('a') }, name)

            await t.expectTags('b')
            await expect(t.original).toHaveValue('[{"value":"b"}]')
            expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'a' } }])
        })

    test('#502 with an array of values, removes each tag once and skips the empty value', async ({ mount }) => {
        const t = await mount('<input value="a, b, c">')

        await t.run(tagify => { tagify.removeTags(['a', 'b', '', 'a']) })

        await t.expectTags('c')
        await expect(t.original).toHaveValue('[{"value":"c"}]')
        expect((await t.events('remove')).map(event => event.data.value)).toEqual(['a', 'b'])
    })

    test('without an argument removes the last tag, with an element removes that tag, and removeTag is the same method', async ({ mount }) => {
        const t = await mount('<input value="a, b, c">')

        await t.run(tagify => { tagify.removeTags() })

        // a tag that is being removed is still returned by getTagElms() until its transition ends
        await t.expectTags('a', 'b')
        await expect(t.tags).toHaveCount(2)

        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })

        await t.expectTags('b')
        expect(await t.run(tagify => tagify.removeTag === tagify.removeTags)).toBe(true)
    })

    test('#476 removing the only tags right after adding them leaves no tag and an empty field', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => {
            tagify.addTags(['11', '22'])
            tagify.removeTags('11')
            tagify.removeTags('22')
        })

        await t.expectTags()
        await expect(t.tags).toHaveCount(0)
        await expect(t.original).toHaveValue('')
        expect((await t.events('remove')).map(event => event.data.value)).toEqual(['11', '22'])
    })
})

test('createTagElem() makes a tag element with the data, outside the page and outside the value', async ({ mount }) => {
    const t = await mount('<input>')

    expect(await t.run(tagify => {
        const tag = tagify.createTagElem({ value: 'x', color: 'red' })
        const data = Object.fromEntries(Object.entries(tagify.getSetTagData(tag)).filter(([key]) => !key.startsWith('__')))

        return {
            name: tag.tagName,
            tag: tag.classList.contains(tagify.settings.classNames.tag),
            text: tag.textContent.trim(),
            attributes: [tag.getAttribute('value'), tag.getAttribute('color')],
            // not tag.isConnected: the element is in the parser's own document
            inPage: document.contains(tag),
            data,
            value: tagify.value,
        }
    })).toEqual({ name: 'TAG', tag: true, text: 'x', attributes: ['x', 'red'], inPage: false, data: { value: 'x', color: 'red' }, value: [] })
})

test('#1315 setPlaceholder() changes the placeholder of the input', async ({ mount }) => {
    const t = await mount('<input placeholder="one">')

    await expect(t.input).toHaveAttribute('data-placeholder', 'one')

    await t.run(tagify => { tagify.setPlaceholder('two') })

    await expect(t.input).toHaveAttribute('data-placeholder', 'two')
    await expect(t.input).toHaveAttribute('aria-placeholder', 'two')
})

test.describe('loading states', () => {
    test('loading() marks the component, and while it is on a click opens no list', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['a', 'b'], dropdown: { enabled: 0 } }))

        expect(await t.run(tagify => tagify.loading(true) === tagify)).toBe(true)
        await expect(t.scope).toHaveClass(new RegExp(sel.scopeLoading.slice(1)))
        expect(await t.run(tagify => tagify.state.isLoading)).toBe(true)

        await t.pauseClock()
        await t.input.click()
        await page.clock.runFor(500)
        await expect(t.dropdown).toHaveCount(0)

        expect(await t.run(tagify => tagify.loading(false) === tagify)).toBe(true)
        await expect(t.scope).not.toHaveClass(new RegExp(sel.scopeLoading.slice(1)))

        await t.run(tagify => { tagify.dropdown.show() })
        await page.clock.runFor(50)
        await t.resumeClock()

        await expect(t.suggestions).toHaveText(['a', 'b'])
    })

    test('tagLoading() marks one tag and unmarks it, and does nothing without a tag', async ({ mount }) => {
        const t = await mount('<input value="a,b">')

        expect(await t.run(tagify => {
            const tag = tagify.getTagElms()[1]
            const loading = tagify.settings.classNames.tagLoading
            const marked = () => tagify.getTagElms().map(tag => tag.classList.contains(loading))
            const steps = []

            steps.push([tagify.tagLoading(tag, true) === tagify, marked()])
            steps.push([tagify.tagLoading(tag, false) === tagify, marked()])
            steps.push([tagify.tagLoading(null, true) === tagify, marked()])

            return steps
        })).toEqual([[true, [false, true]], [true, [false, false]], [true, [false, false]]])
    })
})

test.describe('setters and switches', () => {
    test('setContentEditable() turns typing in the input off and on', async ({ mount }) => {
        const t = await mount('<input>')
        const state = () => t.input.evaluate(input => [input.contentEditable, input.tabIndex])

        await t.run(tagify => { tagify.setContentEditable(false) })
        expect(await state()).toEqual(['false', -1])

        await t.run(tagify => { tagify.setContentEditable(true) })
        expect(await state()).toEqual(['true', 0])

        await t.type('a,')

        await t.expectTags('a')
    })

    test('update() writes the field at once and fires "change" after, but not with `withoutChangeEvent`', async ({ mount }) => {
        const t = await mount('<input value="a">')
        const AZ = '[{"value":"a"},{"value":"z"}]'

        expect(await t.run(tagify => {
            tagify.value.push({ value: 'z' })
            tagify.update()

            return tagify.DOM.originalInput.value
        })).toBe(AZ)
        expect(await t.changes()).toEqual([AZ])

        expect(await t.run(tagify => {
            tagify.value.length = 0
            tagify.update({ withoutChangeEvent: true })

            return tagify.DOM.originalInput.value
        })).toBe('')
        expect(await t.changes()).toEqual([AZ])
    })

    test('`whitelist` reads and replaces the whitelist, and takes only an array', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['a'], dropdown: { enabled: 0 } }))

        expect(await t.run(tagify => {
            const steps = [tagify.whitelist]

            tagify.whitelist = ['x', 'y']
            steps.push(tagify.whitelist, tagify.whitelist === tagify.settings.whitelist)
            tagify.whitelist = 'nope'
            steps.push(tagify.whitelist)
            tagify.whitelist = ['x', 'y']

            return steps
        })).toEqual([['a'], ['x', 'y'], true, []])

        await t.input.click()

        await expect(t.suggestions).toHaveText(['x', 'y'])
    })

    test('`userInput` reads and switches typing, as a boolean', async ({ mount }) => {
        const t = await mount('<input>')

        expect(await t.run(tagify => {
            const steps = [tagify.userInput]

            tagify.userInput = false
            steps.push([tagify.userInput, tagify.settings.userInput, tagify.DOM.input.contentEditable])
            tagify.userInput = 1
            steps.push([tagify.userInput, tagify.DOM.input.contentEditable])

            return steps
        })).toEqual([true, [false, false, 'false'], [true, 'true']])

        await t.type('a,')

        await t.expectTags('a')
    })

    test('toggleClass() adds, removes and toggles a class of the component', async ({ mount }) => {
        const t = await mount('<input>')

        expect(await t.run(tagify => [['foo', true], ['foo', false], ['foo'], ['foo']].map(args => {
            tagify.toggleClass(...args)

            return tagify.DOM.scope.classList.contains('foo')
        }))).toEqual([true, false, true, false])
    })
})

test.describe('the caret, in mix mode', () => {
    // the text of Tagify's input, without the zero-width spaces Tagify puts in it
    const textOf = t => t.input.evaluate(input => input.textContent.replace(/​/g, ''))

    // types "hello world", puts the caret before "world" and leaves the field
    async function leaveBeforeWorld(t, page) {
        await t.caret('end')
        await page.keyboard.type('hello world')
        for (let time = 0; time < 5; time++) await page.keyboard.press('ArrowLeft')
        await page.locator('#other').click()
    }

    test('#524 injectAtCaret() puts a tag where the caret was when the field lost the focus', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea><input id="other">', el => new Tagify(el, { mode: 'mix' }))

        await leaveBeforeWorld(t, page)
        await t.run(tagify => { tagify.injectAtCaret(tagify.createTagElem({ value: 'x' })) })

        await expect.poll(() => textOf(t)).toBe('hello xworld')
        expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['x'])
        // the textarea ends with a line break
        await expect(t.original).toHaveValue(/^hello \[\[\{"value":"x"\}\]\]world\s*$/)
    })

    test('#365 injectAtCaret() puts an emoji where the caret was when the field lost the focus', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea><input id="other">', el => new Tagify(el, { mode: 'mix' }))

        await leaveBeforeWorld(t, page)
        await t.run(tagify => { tagify.injectAtCaret('😀') })

        await expect.poll(() => textOf(t)).toBe('hello 😀world')
        await expect(t.original).toHaveValue(/^hello 😀world\s*$/)
    })

    test('#554 injectAtCaret() after a click on other text of the page leaves that text as it was', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea><p id="out">------</p>', el => new Tagify(el, { mode: 'mix' }))
        const out = page.locator('#out')

        await t.input.click()
        await page.keyboard.type('abc')
        await out.click()
        // where the tag goes is not asserted: Chromium and WebKit put it after "abc", Firefox puts it nowhere
        await t.run(tagify => { tagify.injectAtCaret(tagify.createTagElem({ value: 'x' })) })

        await expect(out).toHaveText('------')
        expect(await out.evaluate(p => p.childElementCount)).toBe(0)
    })

    test('#1466 injectAtCaret() with a range outside the field inserts nothing', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea><p contenteditable id="other">outside</p>', el => new Tagify(el, { mode: 'mix' }))
        const other = page.locator('#other')

        await other.evaluate(p => {
            const range = document.createRange()

            range.setStart(p.firstChild, 3)
            range.collapse(true)
            getSelection().removeAllRanges()
            getSelection().addRange(range)
        })
        await t.run(tagify => { tagify.injectAtCaret('X', getSelection().getRangeAt(0)) })

        await expect(other).toHaveText('outside')
        expect(await textOf(t)).toBe('')
        await expect(t.original).toHaveValue('')
    })

    test('placeCaretAfterNode() puts the caret directly after a tag', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]] text</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('start')
        await t.run(tagify => { tagify.placeCaretAfterNode(tagify.getTagElms()[0]) })
        await page.keyboard.type('X')

        await expect.poll(() => textOf(t)).toBe('aX text')
        // the textarea starts with a zero-width space and ends with a line break
        await expect(t.original).toHaveValue(/\[\[\{"value":"a"\}\]\]X text\s*$/)
    })
})

test('setRangeAtStartEnd() with `false` puts the caret at the end of the input', async ({ mount }) => {
    const t = await mount('<input>')

    await t.type('abc')
    await t.press('Home')
    await t.run(tagify => { tagify.setRangeAtStartEnd(false, tagify.DOM.input) })
    await t.type('Y')

    await expect(t.input).toHaveText('abcY')
})

test('setRangeAtStartEnd() with `true` puts the caret at the start of the input', async ({ mount }) => {
    const t = await mount('<input>')

    await t.type('abc')
    await t.run(tagify => { tagify.setRangeAtStartEnd(true, tagify.DOM.input) })
    await t.type('X')

    await expect(t.input).toHaveText('Xabc')
})

test('#550 the hooks `beforeRemoveTag` and `suggestionClick` get the tags, the event and the instance', async ({ mount, page }) => {
    await page.clock.install()

    const t = await mount('<input value="a">', el => {
        window.hookCalls = {}

        return new Tagify(el, {
            whitelist: ['b'],
            dropdown: { enabled: 0 },
            hooks: {
                beforeRemoveTag: (...args) => { window.hookCalls.beforeRemoveTag = args; return Promise.resolve() },
                suggestionClick: (...args) => { window.hookCalls.suggestionClick = args; return Promise.resolve() },
            },
        })
    })

    await t.tag('a').locator(sel.tagX).click()
    await t.expectTags()

    await t.pauseClock()
    await t.run(tagify => { tagify.dropdown.show() })
    await page.clock.runFor(50)
    await t.listReady()
    await t.suggestion('b').click()
    await t.resumeClock()

    await t.expectTags('b')
    expect(await t.run(tagify => {
        const { beforeRemoveTag, suggestionClick } = window.hookCalls
        const clean = data => Object.fromEntries(Object.entries(data).filter(([key]) => !key.startsWith('__')))
        const textOf = element => element.querySelector('.' + tagify.settings.classNames.tagText)?.textContent ?? element.textContent.trim()
        const [tags, removeOptions] = beforeRemoveTag
        const [event, clickOptions] = suggestionClick

        return {
            beforeRemoveTag: {
                count: beforeRemoveTag.length,
                tags: tags.map(({ node, idx, data }) => ({ node: textOf(node), idx, data: clean(data) })),
                options: Object.keys(removeOptions),
                tagify: removeOptions.tagify === tagify,
            },
            suggestionClick: {
                count: suggestionClick.length,
                event: event.type,
                options: Object.keys(clickOptions).sort(),
                tagify: clickOptions.tagify === tagify,
                tagData: clean(clickOptions.tagData),
                suggestionElm: clickOptions.suggestionElm === event.target.closest('.' + tagify.settings.classNames.dropdownItem) && textOf(clickOptions.suggestionElm),
            },
        }
    })).toEqual({
        beforeRemoveTag: { count: 2, tags: [{ node: 'a', idx: 0, data: { value: 'a' } }], options: ['tagify'], tagify: true },
        suggestionClick: { count: 2, event: 'mousedown', options: ['suggestionElm', 'tagData', 'tagify'], tagify: true, tagData: { value: 'b' }, suggestionElm: 'b' },
    })
})

test('#1714 every hook can be an `async` function', async ({ mount, page }) => {
    const t = await mount('<input>', el => {
        window.asked = {}

        const answerLater = (name, answer) => async (...args) => {
            window.asked[name] = true
            await new Promise(resolve => setTimeout(resolve))
            return answer?.(...args)
        }

        return new Tagify(el, {
            whitelist: ['b'],
            dropdown: { enabled: 0 },
            hooks: {
                beforeKeyDown: answerLater('beforeKeyDown'),
                beforePaste: answerLater('beforePaste', (event, { pastedText }) => pastedText.toUpperCase()),
                suggestionClick: answerLater('suggestionClick'),
                beforeRemoveTag: answerLater('beforeRemoveTag'),
            },
        })
    })

    await t.paste('a')
    await t.expectTags('A')

    await t.run(tagify => { tagify.dropdown.show() })
    await t.listReady()
    await t.suggestion('b').click()
    await t.expectTags('A', 'b')
    // Enter adds nothing while the list closes after a choice
    await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible || tagify.state.actions.selectOption)).toBeFalsy()

    await t.type('c')
    await t.press('Enter')
    await t.expectTags('A', 'b', 'c')

    await t.tag('A').locator(sel.tagX).click()
    await t.expectTags('b', 'c')

    expect(await page.evaluate(() => window.asked)).toEqual({ beforeKeyDown: true, beforePaste: true, suggestionClick: true, beforeRemoveTag: true })
})

test.describe('the constructor', () => {
    test('on a field that is Tagify already, returns that instance and warns once', async ({ mount, page }) => {
        const t = await mount('<input value="a">')
        const warnings = tagifyWarnings(page)

        expect(await t.run(tagify => new Tagify(tagify.DOM.originalInput) === tagify)).toBe(true)

        await expect(page.locator('tags')).toHaveCount(1)
        await expect.poll(() => warnings).toEqual([expect.stringContaining('already Tagified')])
    })

    test('without a field, returns an object whose every member returns the object, and warns once', async ({ mount, page }) => {
        await mount('<input>')
        const warnings = tagifyWarnings(page)

        expect(await page.evaluate(() => {
            const mock = new Tagify(null)
            const chained = mock.addTags('a').on('add', () => {}).removeAllTags()

            return {
                chained: chained === mock,
                members: ['addTags', 'on', 'removeAllTags', 'destroy', 'value', 'settings', 'anything'].every(name => typeof mock[name] == 'function' && mock[name]() === mock),
            }
        })).toEqual({ chained: true, members: true })

        await expect.poll(() => warnings).toEqual([expect.stringContaining('input element not found')])
    })

    test('#1143 does not read `window.InstallTrigger` to tell whether the browser is Firefox', async ({ mount }) => {
        const t = await mount('<input>', el => {
            window.installTriggerReads = 0

            Object.defineProperty(window, 'InstallTrigger', { configurable: true, get: () => { window.installTriggerReads++ } })

            return new Tagify(el)
        })

        expect(await t.run(tagify => ({ reads: window.installTriggerReads, isFirefox: tagify.isFirefox === /firefox/i.test(navigator.userAgent) })))
            .toEqual({ reads: 0, isFirefox: true })
    })
})

// src/tagify.d.ts is written by hand: nothing but this test ties the names it declares to the source
test('every member that the type declarations declare exists on an instance', async ({ mount }) => {
    const declarations = fs.readFileSync(path.resolve(__dirname, '../src/tagify.d.ts'), 'utf8')
    // the members of `declare class Tagify`: the lines indented by four spaces that start with a name
    const classBody = declarations.slice(declarations.indexOf('declare class Tagify'), declarations.indexOf('declare namespace Tagify'))
    const members = [...new Set([...classBody.matchAll(/^ {4}(?:get |set )?(\w+)[<(?:]/gm)].map(match => match[1]))].filter(name => name != 'constructor')
    // ...and those of its `dropdown`, which is declared just before `on()`: the lines indented by eight spaces
    const dropdownBody = classBody.slice(classBody.indexOf('    dropdown: {'), classBody.indexOf('    on<'))
    const dropdownMembers = [...dropdownBody.matchAll(/^ {8}(\w+)\(/gm)].map(match => match[1])
    const t = await mount('<input value="a">')

    // the regular expressions found what they were written for
    expect(members).toEqual(expect.arrayContaining(['value', 'whitelist', 'dropdown', 'on', 'addTags', 'getAttributes']))
    expect(dropdownMembers).toEqual(['show', 'hide', 'toggle', 'selectAll'])

    expect(await t.run((tagify, [members, dropdownMembers]) => [
        ...members.filter(name => !(name in tagify)),
        ...dropdownMembers.filter(name => typeof tagify.dropdown[name] != 'function').map(name => 'dropdown.' + name),
    ], [members, dropdownMembers])).toEqual([])
})
