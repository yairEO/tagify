import { test, expect, sel, ORIGIN } from './support/fixtures'

test.describe('while Tagify is created', () => {
    // mount() starts recording Tagify's events after the constructor returned, so these tests record through the
    // `callbacks` setting. (The native "change" events of the field are recorded from before: t.changes())
    const recordEarly = el => {
        window.early = []

        const record = event => window.early.push(event.type)

        return new Tagify(el, { callbacks: { add: record, remove: record, invalid: record, change: record } })
    }

    test('#1478 an empty field fires no event', async ({ mount, page }) => {
        const t = await mount('<input>', recordEarly)

        await t.expectTags()
        expect(await t.changes()).toEqual([])
        expect(await page.evaluate(() => window.early)).toEqual([])
    })

    test('#1362 the tags of the initial value fire no "add" and no "change"', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', recordEarly)

        await t.expectTags('a', 'b')
        expect(await t.changes()).toEqual([])
        expect(await page.evaluate(() => window.early)).toEqual([])
    })
})

test.describe('"change"', () => {
    const AB = '[{"value":"a"},{"value":"b"}]'

    test('#848 addTags() with several values fires it once, with the final value', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags(['a', 'b']) })

        await t.expectTags('a', 'b')
        expect(await t.changes()).toEqual([AB])
        expect(await t.events('change')).toHaveLength(1)
    })

    test('#1142 removeAllTags() and addTags() in one go fire it once, and never with an empty value', async ({ mount }) => {
        const t = await mount('<input value="x,y">')

        await t.run(tagify => { tagify.removeAllTags(); tagify.addTags(['a', 'b']) })

        await t.expectTags('a', 'b')
        expect(await t.changes()).toEqual([AB])
    })

    test('#537 removing the last tag fires it and empties the field', async ({ mount }) => {
        const t = await mount('<input value="a">')

        await t.tag('a').locator(sel.tagX).click()

        await t.expectTags()
        expect(await t.changes()).toEqual([''])
        expect(await t.events('change')).toHaveLength(1)
    })

    test('#769 removeAllTags({ withoutChangeEvent: true }) does not fire it', async ({ mount }) => {
        const t = await mount('<input value="a,b">')

        await t.run(tagify => { tagify.removeAllTags({ withoutChangeEvent: true }) })

        await t.expectTags()
        expect(await t.changes()).toEqual([])
        expect(await t.events('change')).toEqual([])
    })

    test('#1179 #925 #538 loadOriginalValues() does not fire it', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.loadOriginalValues('a,b') })

        await t.expectTags('a', 'b')
        expect(await t.changes()).toEqual([])
        expect(await t.events('change')).toEqual([])
    })

    test.describe('for a change made together with a load', () => {
        test('addTags() in the same tick as the creation on a field with a value fires it once', async ({ mount }) => {
            // inside `init`, because mount() itself returns only after the load has finished
            const t = await mount('<input value="a">', el => {
                const tagify = new Tagify(el)

                tagify.addTags(['b'])

                return tagify
            })

            await t.expectTags('a', 'b')
            expect(await t.changes()).toEqual([AB])
        })

        test('addTags() directly after loadOriginalValues() fires it once', async ({ mount }) => {
            const t = await mount('<input>')

            await t.run(tagify => { tagify.loadOriginalValues('a'); tagify.addTags(['b']) })

            await t.expectTags('a', 'b')
            expect(await t.changes()).toEqual([AB])
            expect(await t.events('change')).toEqual([{ type: 'change', value: AB }])
        })
    })

    test('#848 adding three tags fires "add" for each and one "change", and removing them fires "remove" for each and one more "change"', async ({ mount }) => {
        const t = await mount('<input>')
        const ABC = '[{"value":"a"},{"value":"b"},{"value":"c"}]'

        await t.run(tagify => { tagify.addTags(['a', 'b', 'c']) })

        await t.expectTags('a', 'b', 'c')
        expect(await t.events('add', 'remove', 'change')).toEqual([
            { type: 'add', data: { value: 'a' } },
            { type: 'add', data: { value: 'b' } },
            { type: 'add', data: { value: 'c' } },
            { type: 'change', value: ABC },
        ])
        expect(await t.changes()).toEqual([ABC])

        await t.forgetEvents()
        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()) })

        await t.expectTags()
        // several tags removed at once: the order of "remove" and "change" is not part of the behaviour
        const events = await t.events('add', 'remove', 'change')

        expect(events).toHaveLength(4)
        expect(events).toEqual(expect.arrayContaining([
            { type: 'remove', data: { value: 'a' } },
            { type: 'remove', data: { value: 'b' } },
            { type: 'remove', data: { value: 'c' } },
            { type: 'change', value: '' },
        ]))
        expect(await t.changes()).toEqual([''])
    })

    test('removeAllTags() and addTags() in one go on a field with tags fire it once, never with an empty value', async ({ mount }) => {
        const t = await mount('<input value="a,b">')
        const X = '[{"value":"x"}]'

        await t.run(tagify => { tagify.removeAllTags(); tagify.addTags(['x']) })

        await t.expectTags('x')
        expect(await t.changes()).toEqual([X])
        expect(await t.events('change')).toEqual([{ type: 'change', value: X }])
    })

    test('#925 focusing and leaving the field without a change fires no "change", only "focus" and "blur"', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="a,b"><button>outside</button>', el => {
            window.calls = 0

            return new Tagify(el, { callbacks: { change: () => window.calls++ } })
        })

        await page.clock.runFor(500)
        await t.input.click()
        await page.getByRole('button', { name: 'outside' }).click()

        expect(await t.changes()).toEqual([])
        expect(await page.evaluate(() => window.calls)).toBe(0)
        expect((await t.events('focus', 'blur')).map(event => event.type)).toEqual(['focus', 'blur'])
    })

    test('#538 loadOriginalValues() replaces the tags without "change" and without "remove"', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="a, b">', el => {
            window.calls = []

            const record = event => window.calls.push(event.type)

            return new Tagify(el, { callbacks: { change: record, remove: record } })
        })

        await t.run(tagify => { tagify.loadOriginalValues('c, d') })
        await page.clock.runFor(500)

        await t.expectTags('c', 'd')
        expect(await t.changes()).toEqual([])
        expect(await t.events('change', 'remove')).toEqual([])
        expect(await page.evaluate(() => window.calls)).toEqual([])
    })

    test('#537 #481 a native "change" bubbles from the field after an add and after the last tag is removed, each before Tagify\'s "change"', async ({ mount, page }) => {
        const t = await mount('<div id="wrap"><input></div>', el => {
            window.log = []

            document.getElementById('wrap').addEventListener('change', event => window.log.push(['native', event.target === el, el.value]))

            return new Tagify(el).on('change', event => window.log.push(['tagify', event.detail.value]))
        })
        const A = '[{"value":"a"}]'

        await t.type('a')
        await t.press('Enter')
        await t.expectTags('a')
        await t.events()

        expect(await page.evaluate(() => window.log)).toEqual([['native', true, A], ['tagify', A]])

        await t.tag('a').locator(sel.tagX).click()
        await t.expectTags()
        await t.events()

        expect(await page.evaluate(() => window.log)).toEqual([['native', true, A], ['tagify', A], ['native', true, ''], ['tagify', '']])
    })

    test('with `onChangeAfterBlur: false`, it fires after each tag while the field has the focus, and not again on blur', async ({ mount, page }) => {
        const t = await mount('<input><button>outside</button>', el => new Tagify(el, { onChangeAfterBlur: false }))
        const A = '[{"value":"a"}]'

        // Enter adds the tag a moment later: wait for it, so that changes() waits for the update that follows it
        await t.type('a')
        await t.press('Enter')
        await t.expectTags('a')
        expect(await t.changes()).toEqual([A])

        await t.type('b')
        await t.press('Enter')
        await t.expectTags('a', 'b')
        expect(await t.changes()).toEqual([A, AB])

        await page.getByRole('button', { name: 'outside' }).click()

        await expect(t.input).not.toBeFocused()
        expect(await t.changes()).toEqual([A, AB])
    })

    test('with the default `onChangeAfterBlur: true`, the native "change" does not fire while the field has the focus, and fires once on blur', async ({ mount, page }) => {
        test.fail(true, 'a `change` fires 100 ms after each tag, before any blur (`[{"value":"a"}]`, then both), and none on blur')

        const t = await mount('<input><button>outside</button>')

        await t.type('a')
        await t.press('Enter')
        await t.expectTags('a')
        expect(await t.changes()).toEqual([])

        await t.type('b')
        await t.press('Enter')
        await t.expectTags('a', 'b')
        expect(await t.changes()).toEqual([])

        await page.getByRole('button', { name: 'outside' }).click()

        await expect(t.input).not.toBeFocused()
        expect(await t.changes()).toEqual([AB])
    })

    test('a tag replaced by one that differs only by a zero-width space fires "change"', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el))

        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0], { value: 'a\u200B' }) })

        expect(await t.changes()).toEqual(['[{"value":"a\u200B"}]'])
    })

    test('#514 in mix mode, typing fires no "change", and leaving the field fires it once', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<textarea></textarea><button>outside</button>', el => new Tagify(el, { mode: 'mix' }))

        await t.caret('end')
        await page.keyboard.type('hello')
        await page.clock.runFor(300)

        expect(await t.changes()).toEqual([])

        await page.getByRole('button', { name: 'outside' }).click()

        expect(await t.changes()).toEqual([expect.stringMatching(/^hello\s*$/)])
        expect(await t.events('change')).toHaveLength(1)
    })

    test('#1055 in mix mode with `onChangeAfterBlur: false`, typing fires it while the field has the focus', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<textarea></textarea>', el => new Tagify(el, { mode: 'mix', onChangeAfterBlur: false }))

        await t.caret('end')
        await page.keyboard.type('abc')
        await page.clock.runFor(300)

        const changes = await t.changes()

        expect(changes.length).toBeGreaterThanOrEqual(1)
        expect(changes.at(-1)).toMatch(/^abc\s*$/)
        expect(await t.events('change')).toHaveLength(changes.length)
        await expect(t.input).toBeFocused()
    })

    test('a listener added with on() gets the value as a string equal to the field, and the instance', async ({ mount, page }) => {
        const t = await mount('<input><button>outside</button>', el => {
            window.calls = []

            const tagify = new Tagify(el)

            return tagify.on('change', event => window.calls.push({ value: event.detail.value, field: el.value, isTagify: event.detail.tagify === tagify }))
        })
        const A = '[{"value":"a"}]'

        await t.type('a')
        await t.press('Enter')
        await page.getByRole('button', { name: 'outside' }).click()

        await t.expectTags('a')
        await t.events()
        expect(await page.evaluate(() => window.calls)).toEqual([{ value: A, field: A, isTagify: true }])
    })
})

test.describe('listeners added with on()', () => {
    test('#1362 an "add" listener added right after the creation is not called for the initial tags, only for a later one', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="a,b">', el => {
            window.calls = []

            return new Tagify(el).on('add', event => window.calls.push(event.detail.data.value))
        })

        await page.clock.runFor(500)
        await t.run(tagify => { tagify.addTags('c') })

        await t.expectTags('a', 'b', 'c')
        expect(await page.evaluate(() => window.calls)).toEqual(['c'])
    })

    test('#1478 a "remove" listener added right after the creation on an empty field is never called', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', el => {
            window.calls = 0

            return new Tagify(el).on('remove', () => window.calls++)
        })

        await page.clock.runFor(500)

        await t.expectTags()
        expect(await page.evaluate(() => window.calls)).toBe(0)
    })

    test('#1371 every "add" listener is called once per tag, at once, and off("add") stops them all', async ({ mount }) => {
        const t = await mount('<input>')

        const counts = await t.run(tagify => {
            const calls = [0, 0]
            const seen = []

            tagify.on('add', () => calls[0]++)
            tagify.on('add', () => calls[1]++)
            tagify.addTags('1')
            seen.push([...calls])
            tagify.addTags('2')
            seen.push([...calls])
            tagify.off('add')
            tagify.addTags('3')
            seen.push([...calls])

            return seen
        })

        expect(counts).toEqual([[1, 1], [2, 2], [2, 2]])
        await t.expectTags('1', '2', '3')
    })

    test('#137 inside a "remove" listener, the value and the field no longer hold the removed tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => {
            window.calls = []

            const tagify = new Tagify(el)

            return tagify.on('remove', event => window.calls.push({ removed: event.detail.data.value, length: tagify.value.length, field: el.value }))
        })

        await t.tag('b').locator(sel.tagX).click()

        await expect.poll(() => page.evaluate(() => window.calls)).toEqual([{ removed: 'b', length: 1, field: '[{"value":"a"}]' }])
        await t.expectTags('a')
        expect(await page.evaluate(() => window.calls)).toHaveLength(1)
    })

    test('#700 with no hide transition, inside a "remove" listener, the value and the field no longer hold the removed tag', async ({ mount, page }) => {
        const t = await mount('<style>.tagify{--tag-hide-transition:0s}</style><input value="a,b">', el => {
            window.calls = []

            const tagify = new Tagify(el)

            return tagify.on('remove', event => window.calls.push({ removed: event.detail.data.value, length: tagify.value.length, field: el.value }))
        })

        expect(await t.run(tagify => tagify.CSSVars.tagHideTransition)).toBe(0)

        await t.tag('b').locator(sel.tagX).click()

        await expect.poll(() => page.evaluate(() => window.calls)).toEqual([{ removed: 'b', length: 1, field: '[{"value":"a"}]' }])
        await t.expectTags('a')
        expect(await page.evaluate(() => window.calls)).toHaveLength(1)
    })
})

test.describe('the details of the events', () => {
    const active = new RegExp(sel.dropdownItemActive.slice(1))

    test('#593 "remove" gives the index and the data of the removed tag', async ({ mount, page }) => {
        const t = await mount('<input value="a, b, c">', el => {
            window.calls = []

            return new Tagify(el).on('remove', event => window.calls.push({ index: event.detail.index, value: event.detail.data.value }))
        })

        await t.tag('b').locator(sel.tagX).click()

        await expect.poll(() => page.evaluate(() => window.calls)).toEqual([{ index: 1, value: 'b' }])
        await t.expectTags('a', 'c')
        expect(await page.evaluate(() => window.calls)).toHaveLength(1)
    })

    test('#7 a value refused by `enforceWhitelist` fires "invalid", shows for a second, and fires no "remove" and no "change"', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['a'], enforceWhitelist: true }))

        await t.pauseClock()
        await t.run(tagify => { tagify.addTags('zzz') })
        await expect(t.invalidTags).toHaveCount(1)
        await expect(t.invalidTags).toHaveText('zzz')

        await page.clock.runFor(1500)
        await expect(t.invalidTags).toHaveCount(0)
        await expect(t.tags).toHaveCount(0)
        await t.resumeClock()

        await t.expectTags()
        expect(await t.events('invalid')).toEqual([{ type: 'invalid', data: { value: 'zzz' }, message: 'not allowed' }])
        expect(await t.events('remove', 'change')).toEqual([])
        expect(await t.changes()).toEqual([])
    })

    test('"add" gives the instance, the data, the index and the element of the new tag', async ({ mount }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el).on('add', event => { window.detail = event.detail }))

        await t.run(tagify => { tagify.addTags('c') })

        await t.expectTags('a', 'b', 'c')
        expect(await t.run(tagify => {
            const { detail } = window

            return {
                tagify: detail.tagify === tagify,
                data: Object.fromEntries(Object.entries(detail.data).filter(([key]) => !key.startsWith('__'))),
                index: detail.index,
                tag: detail.tag === tagify.getTagElms()[2],
            }
        })).toEqual({ tagify: true, data: { value: 'c' }, index: 2, tag: true })
    })

    test('"remove" gives the instance, the data, the index and the element of the removed tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => {
            window.calls = []

            const tagify = new Tagify(el)

            window.removedTag = tagify.getTagElms()[1]

            return tagify.on('remove', event => window.calls.push({
                tagify: event.detail.tagify === tagify,
                value: event.detail.data.value,
                index: event.detail.index,
                tag: event.detail.tag === window.removedTag,
            }))
        })

        await t.tag('b').locator(sel.tagX).click()

        await expect.poll(() => page.evaluate(() => window.calls)).toEqual([{ tagify: true, value: 'b', index: 1, tag: true }])
        await t.expectTags('a')
    })

    test('"invalid" gives the instance, the data, the message, the refused element and the number of valid tags', async ({ mount }) => {
        const t = await mount('<input value="a,b">', el => {
            const tagify = new Tagify(el)

            tagify.addTags('c')

            return tagify.on('invalid', event => { window.detail = event.detail })
        })

        await t.expectTags('a', 'b', 'c')
        await t.run(tagify => { tagify.addTags('a') })

        expect(await t.run(tagify => {
            const { detail } = window

            return {
                tagify: detail.tagify === tagify,
                value: detail.data.value,
                message: detail.message,
                tag: detail.tag instanceof HTMLElement && detail.tag.classList.contains(tagify.settings.classNames.tagNotAllowed.split(' ')[0]),
                index: detail.index,
            }
        })).toEqual({ tagify: true, value: 'a', message: 'already exists', tag: true, index: 3 })
    })

    test('"click" on a tag gives its data, index, element, the instance and the event, and starts no edit', async ({ mount, page }) => {
        const t = await mount(`<input value='[{"value":"a"},{"value":"b","id":5}]'>`, el => {
            window.calls = []

            const tagify = new Tagify(el)

            return tagify.on('click', event => window.calls.push({
                data: Object.fromEntries(Object.entries(event.detail.data).filter(([key]) => !key.startsWith('__'))),
                index: event.detail.index,
                tag: event.detail.tag === tagify.getTagElms()[1],
                tagify: event.detail.tagify === tagify,
                event: event.detail.event.type,
            }))
        })

        await t.tag('b').locator(sel.tagText).click()

        await expect.poll(() => page.evaluate(() => window.calls)).toEqual([{ data: { value: 'b', id: 5 }, index: 1, tag: true, tagify: true, event: 'click' }])
        expect(await t.events('edit:start')).toEqual([])
    })

    test('a listener that changes the data of "add" or "click" changes neither the value nor the tags', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => {
            window.calls = 0

            return new Tagify(el).on('add click', event => {
                event.detail.data.value = 'CHANGED'
                event.detail.data.extra = 1
                window.calls++
            })
        })

        await t.run(tagify => { tagify.addTags('b') })
        await t.tag('a').locator(sel.tagText).click()
        await expect.poll(() => page.evaluate(() => window.calls)).toBe(2)

        await t.expectTags('a', 'b')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'a' }, { value: 'b' }])
        expect(await t.run(tagify => tagify.getCleanValue(tagify.getTagElms().map(tag => tagify.getSetTagData(tag)))))
            .toEqual([{ value: 'a' }, { value: 'b' }])
    })

    test('#746 data set on "edit:beforeUpdate" is saved with the edited tag', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el).on('edit:beforeUpdate', event => { event.detail.data.color = 'red' }))

        await t.tag('a').dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('b')
        await page.keyboard.press('Enter')

        await t.expectTags('b')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'b', color: 'red' }])
        await expect(t.tag('b')).toHaveAttribute('color', 'red')
        await expect(t.original).toHaveValue('[{"value":"b","color":"red"}]')
    })

    test('#195 "edit:start" and "edit:updated" give the element, the index and the data of the tag', async ({ mount, page }) => {
        const t = await mount(`<input value='[{"value":"x"},{"value":"foo","id":7}]'>`, el => {
            window.calls = []

            return new Tagify(el).on('edit:start edit:updated', event => window.calls.push({
                type: event.type,
                tag: event.detail.tag instanceof HTMLElement,
                index: event.detail.index,
                data: Object.fromEntries(Object.entries(event.detail.data).filter(([key]) => !key.startsWith('__'))),
            }))
        })

        await t.tag('foo').dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('bar')
        await page.keyboard.press('Enter')

        await t.expectTags('x', 'bar')
        expect(await page.evaluate(() => window.calls)).toEqual([
            { type: 'edit:start', tag: true, index: 1, data: { value: 'foo', id: 7 } },
            { type: 'edit:updated', tag: true, index: 1, data: { value: 'bar', id: 7 } },
        ])
    })

    test('#1272 an edit ended by a click on a button fires "edit:updated" before the button\'s "click"', async ({ mount, page }) => {
        const t = await mount('<input value="a"><button>outside</button>', el => {
            window.log = []

            document.querySelector('button').addEventListener('click', () => window.log.push('click'))

            return new Tagify(el).on('edit:updated', () => window.log.push('edit:updated'))
        })

        await t.tag('a').dblclick()
        await page.keyboard.type('x')
        await page.getByRole('button', { name: 'outside' }).click()

        await t.expectTags('ax')
        expect(await page.evaluate(() => window.log)).toEqual(['edit:updated', 'click'])
    })

    // each row: how the suggestion is chosen
    const choices = [
        ['with a click', t => t.suggestion('apple').click()],
        ['with Enter', async t => {
            await expect(t.suggestion('apple')).toHaveClass(active)
            await t.press('Enter')
        }],
    ]

    for (const [how, choose] of choices)
        test(`#302 choosing a suggestion ${how} fires "dropdown:select" and then "add"`, async ({ mount, page }) => {
            await page.clock.install()

            const t = await mount('<input>', el => new Tagify(el, { whitelist: [{ value: 'apple' }, { value: 'banana' }], dropdown: { enabled: 0 } }))

            await t.pauseClock()
            await t.input.click()
            await page.clock.runFor(50)
            await t.listReady()
            await choose(t)
            await t.resumeClock()

            await t.expectTags('apple')
            expect((await t.events('dropdown:select', 'add')).map(({ type, data }) => [type, data.value])).toEqual([['dropdown:select', 'apple'], ['add', 'apple']])
        })

    // each row: the whitelist, and the data "dropdown:select" gives for its first item (a string item becomes an object)
    const whitelists = [
        ['strings', ['aaa', 'bbb'], { value: 'aaa' }],
        ['objects', [{ value: 'aaa', id: 1 }, { value: 'bbb', id: 2 }], { value: 'aaa', id: 1 }],
    ]

    for (const [title, whitelist, item] of whitelists)
        test(`#572 "dropdown:select" gives the data of the whitelist item as an object, the suggestion element and the event, for a whitelist of ${title}`, async ({ mount, page }) => {
            await page.clock.install()

            const t = await mount('<input>', (el, whitelist) => {
                window.calls = []

                const tagify = new Tagify(el, { whitelist, dropdown: { enabled: 0 } })

                return tagify.on('dropdown:select', event => window.calls.push({
                    data: event.detail.data,
                    elm: event.detail.elm.classList.contains(tagify.settings.classNames.dropdownItem) && event.detail.elm.textContent.trim(),
                    event: !!event.detail.event,
                }))
            }, whitelist)

            await t.pauseClock()
            await t.input.click()
            await page.clock.runFor(50)
            await t.listReady()
            await t.suggestion('aaa').click()
            await t.resumeClock()

            await t.expectTags('aaa')
            expect(await page.evaluate(() => window.calls)).toEqual([{ data: item, elm: 'aaa', event: true }])
        })

    test('#951 in select mode, inside an "add" listener the field already holds the value and the tag is in the page', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', el => {
            window.calls = []

            return new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] })
                .on('add', event => window.calls.push({ field: el.value, connected: event.detail.tag.isConnected }))
        })

        await t.pauseClock()
        await t.scope.click()
        await page.clock.runFor(50)
        await t.listReady()
        await t.suggestion('a').click()
        await t.resumeClock()

        await t.expectTags('a')
        expect(await page.evaluate(() => window.calls)).toEqual([{ field: '[{"value":"a"}]', connected: true }])
    })

    test('#1402 in select mode, every loss of the focus fires one "blur"', async ({ mount, page }) => {
        const t = await mount('<input value="a"><button>outside</button>', el => new Tagify(el, { mode: 'select', whitelist: ['a', 'b'] }))

        for (let time = 1; time <= 3; time++) {
            // the text of the value, not the centre of the scope: with a short value, that is the X button
            await t.scope.locator(sel.tagText).click()
            await expect(t.dropdown).toBeVisible()
            await t.listReady(time)
            await page.getByRole('button', { name: 'outside' }).click()
            await expect(t.dropdown).toHaveCount(0)
            // Tagify counts the list as open for 100 ms after it is gone, and a focus within that time opens no list
            await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)
        }

        expect((await t.events('focus', 'blur')).map(event => event.type)).toEqual(['focus', 'blur', 'focus', 'blur', 'focus', 'blur'])
    })
})

test('a "dblclick" function in the `callbacks` setting is called', async ({ mount, page }) => {
    const t = await mount('<input value="a">', el => {
        window.calls = { callback: 0, on: 0 }

        return new Tagify(el, { callbacks: { dblclick: () => window.calls.callback++ } }).on('dblclick', () => window.calls.on++)
    })

    await t.tag('a').dblclick()

    await expect.poll(() => page.evaluate(() => window.calls)).toEqual({ callback: 1, on: 1 })
})

test('#1446 #1448 an `async` function in the `callbacks` setting is called', async ({ mount, page }) => {
    const t = await mount('<input>', el => {
        window.added = []

        return new Tagify(el, { callbacks: { add: async event => { window.added.push(event.detail.data.value) } } })
    })

    await t.run(tagify => { tagify.addTags('a') })

    await expect.poll(() => page.evaluate(() => window.added)).toEqual(['a'])
})

test('every event name works as a `callbacks` function, exactly like a listener added with on()', async ({ mount, page }) => {
    const t = await mount('<input value="a">', el => {
        const names = Tagify.prototype.customEventsList
        // each call logs whether it got the instance
        const count = log => event => (window.calls[log][event.type] ||= []).push(event.detail.tagify === window.tagify)

        window.calls = { callbacks: {}, on: {} }

        const tagify = new Tagify(el, { callbacks: Object.fromEntries(names.map(name => [name, count('callbacks')])) })

        names.forEach(name => tagify.on(name, count('on')))

        return tagify
    })

    const names = await t.run(tagify => tagify.customEventsList)
    const calls = await t.run(tagify => {
        // the counters start from zero here: the creation and the recorder of mount() may have counted already
        window.calls = { callbacks: {}, on: {} }

        tagify.customEventsList.forEach(name => tagify.trigger(name, {}))

        return window.calls
    })
    const once = Object.fromEntries(names.map(name => [name, [true]]))

    expect(names).toHaveLength(22)
    expect(calls).toEqual({ callbacks: once, on: once })
})

test.describe('focus, typing and editing', () => {
    test('#469 #425 in mix mode, focusing and leaving the field fires "focus" and "blur" once each, without an error', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea><button>outside</button>', el => new Tagify(el, { mode: 'mix' }))

        await t.input.click()
        await page.getByRole('button', { name: 'outside' }).click()

        await expect(t.input).not.toBeFocused()
        expect((await t.events('focus', 'blur')).map(event => event.type)).toEqual(['focus', 'blur'])
    })

    test('#504 in mix mode, "keydown" fires once per key, also while the list is open', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => {
            window.keys = []

            return new Tagify(el, { mode: 'mix', pattern: /#/, whitelist: ['abc'], dropdown: { enabled: 1 } })
                .on('keydown', event => window.keys.push(event.detail.event.key))
        })

        await t.caret('end')
        await page.keyboard.type('#a')
        await expect(t.suggestion('abc')).toBeVisible()
        await t.listReady()
        await page.keyboard.type('bc ')

        await expect.poll(() => page.evaluate(() => window.keys)).toEqual(['#', 'a', 'b', 'c', ' '])
    })

    test('#1469 in mix mode, "add" fires for a tag chosen from the list and for one added with addMixTags()', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => {
            window.calls = 0

            return new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['randy'], dropdown: { enabled: 1, position: 'text', highlightFirst: true } })
                .on('add', () => window.calls++)
        })

        await t.caret('end')
        await page.keyboard.type('@randy')
        await expect(t.suggestion('randy')).toHaveClass(new RegExp(sel.dropdownItemActive.slice(1)))
        await t.listReady()
        await page.keyboard.press('Enter')
        await expect.poll(() => page.evaluate(() => window.calls)).toBe(1)

        await t.run(tagify => { tagify.addMixTags([{ value: 'x' }]) })

        await expect.poll(() => page.evaluate(() => window.calls)).toBe(2)
    })

    test('in mix mode, "add" gives the tag element and the data of the tag, for a tag chosen from the list and for one added with addMixTags()', async ({ mount, page }) => {
        const t = await mount('<textarea></textarea>', el => {
            window.adds = []

            return new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['randy'], dropdown: { enabled: 1, position: 'text', highlightFirst: true } })
                .on('add', e => window.adds.push({ isElement: e.detail.tag instanceof Element, value: e.detail.data?.value }))
        })

        await t.caret('end')
        await page.keyboard.type('@randy')
        await expect(t.suggestion('randy')).toHaveClass(new RegExp(sel.dropdownItemActive.slice(1)))
        await t.listReady()
        await page.keyboard.press('Enter')
        await expect.poll(() => page.evaluate(() => window.adds.length)).toBe(1)

        await t.run(tagify => { tagify.addMixTags([{ value: 'x' }]) })
        await expect.poll(() => page.evaluate(() => window.adds.length)).toBe(2)

        expect(await page.evaluate(() => window.adds)).toEqual([{ isElement: true, value: 'randy' }, { isElement: true, value: 'x' }])
    })

    // each row: how the tags are added, the text of the textarea, settings, the action, and the tags the "add" listener
    // sees, as [text, index in `tagify.value`]
    const mixAdds = [
        ['a suggestion chosen with a click', '', { whitelist: ['randy'], dropdown: { enabled: 1 } }, async (t, page) => {
            await t.caret('end')
            await page.keyboard.type('@ra')
            await t.listReady()
            await t.suggestion('randy').click()
        }, [['randy', 0]]],
        ['a value typed after the pattern and ended with a delimiter', '', { delimiters: ',' }, async (t, page) => {
            await t.caret('end')
            await page.keyboard.type('@abc')
            await t.settled(() => {})
            await page.keyboard.type(',')
        }, [['abc', 0]]],
        ['addTags() of two values in a field that never had the focus', 'hello', {}, t => t.run(tagify => { tagify.addTags(['x', 'y']) }), [['x', 0], ['y', 1]]],
        ['addTags() at the caret, before a tag', '[[a]] end', {}, async t => {
            await t.caret('start')
            await t.run(tagify => { tagify.addTags(['x']) })
        }, [['x', 0]]],
        ['addTags() of a value given with a `prefix`', 'hello', {}, t => t.run(tagify => { tagify.addTags([{ value: 'x', prefix: '@' }]) }), [['x', 0]]],
    ]

    for (const [how, text, settings, act, expected] of mixAdds)
        test(`in mix mode, "add" fires once for each tag, with the tag element, its index and its data, for ${how}`, async ({ mount, page }) => {
            const t = await mount(`<textarea>${text}</textarea>`, (el, settings) => {
                window.adds = []

                return new Tagify(el, { mode: 'mix', pattern: /@/, ...settings })
                    .on('add', ({ detail }) => window.adds.push({
                        isTag: detail.tag instanceof Element && detail.tag.isConnected && detail.tag.__tagifyTagData?.value == detail.data?.value,
                        text: detail.data?.value,
                        index: detail.index,
                        hasList: 'tags' in detail,
                    }))
            }, settings)

            await act(t, page)

            await expect.poll(() => page.evaluate(() => window.adds.length)).toBe(expected.length)
            await t.events()
            expect(await page.evaluate(() => window.adds)).toEqual(expected.map(([text, index]) => ({ isTag: true, text, index, hasList: false })))
        })

    test('in mix mode, injectAtCaret() of a tag element into a field that never had the focus fires no "add"', async ({ mount }) => {
        const t = await mount('<textarea>hello</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await t.run(tagify => { tagify.injectAtCaret(tagify.createTagElem({ value: 'x' })) })

        await t.expectTags('x')
        expect(await t.events('add')).toEqual([])
    })

    test('#819 the "input" event of a typed delimiter already sees the new tag', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            window.calls = []

            return new Tagify(el).on('input', event => window.calls.push(event.detail.tagify.value.map(tag => tag.value)))
        })

        await t.type('a')
        await t.type(',')

        await t.expectTags('a')
        await t.events()
        expect(await page.evaluate(() => window.calls)).toEqual([[], ['a']])
    })

    test('#270 Backspace on the only typed character fires "input" with an empty value', async ({ mount }) => {
        const t = await mount('<input>')

        await t.type('a')
        await t.press('Backspace')

        await expect(t.input).toHaveText('')
        expect((await t.events('input')).map(event => event.value)).toEqual(['a', ''])
    })

    test('"input" gives the typed value, whether it is valid, and the input element', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => {
            window.calls = []

            const tagify = new Tagify(el)

            return tagify.on('input', event => window.calls.push({ value: event.detail.value, isValid: event.detail.isValid, inputElm: event.detail.inputElm === tagify.DOM.input }))
        })

        await t.type('b')
        await expect.poll(() => page.evaluate(() => window.calls.length)).toBe(1)
        // Delete, not Backspace: see the row of this test
        await t.press('ControlOrMeta+a')
        await t.press('Delete')
        await expect.poll(() => page.evaluate(() => window.calls.length)).toBe(2)
        await t.type('a')

        await expect.poll(() => page.evaluate(() => window.calls)).toEqual([
            { value: 'b', isValid: true, inputElm: true },
            { value: '', isValid: 'empty', inputElm: true },
            { value: 'a', isValid: 'already exists', inputElm: true },
        ])
    })

    test('a listener added with on("dblclick") gets the element, the index and the data of the tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => {
            window.calls = []

            const tagify = new Tagify(el)

            return tagify.on('dblclick', event => window.calls.push({
                tag: event.detail.tag === tagify.getTagElms()[1],
                index: event.detail.index,
                data: Object.fromEntries(Object.entries(event.detail.data).filter(([key]) => !key.startsWith('__'))),
            }))
        })

        await t.tag('b').dblclick()

        await expect.poll(() => page.evaluate(() => window.calls)).toEqual([{ tag: true, index: 1, data: { value: 'b' } }])
    })

    test('#830 "dropdown:scroll" in `callbacks` gives the scrolled percentage of the list', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', el => {
            window.percentages = []

            return new Tagify(el, {
                whitelist: Array.from({ length: 100 }, (_, index) => 'item' + index),
                dropdown: { enabled: 0, maxItems: 100 },
                callbacks: { 'dropdown:scroll': event => window.percentages.push(event.detail.percentage) },
            })
        })

        await t.pauseClock()
        await t.input.click()
        await page.clock.runFor(50)
        await t.listReady()
        await t.resumeClock()
        await expect(t.suggestions).toHaveCount(100)

        const wrapper = t.dropdown.locator(sel.dropdownWrapper)

        // how far down 100px is depends on the height of an item, and so on the fonts of the machine
        const expected = await wrapper.evaluate(node => {
            node.scrollTop = 100

            return node.scrollTop / (node.scrollHeight - node.clientHeight) * 100
        })
        await expect.poll(() => page.evaluate(() => window.percentages.length)).toBeGreaterThanOrEqual(1)
        const first = await page.evaluate(() => window.percentages[0])

        await wrapper.evaluate(node => { node.scrollTop = node.scrollHeight })
        await expect.poll(() => page.evaluate(() => window.percentages.at(-1))).toBe(100)

        expect(expected).toBeGreaterThan(1)
        expect(expected).toBeLessThan(20)
        expect(Math.abs(first - expected)).toBeLessThanOrEqual(1)
    })

    test('"paste" gives the pasted text, the new tag elements, the event, the clipboard data and the instance', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            window.calls = []

            return new Tagify(el).on('paste', event => { window.calls.push(event.detail) })
        })

        await t.paste('x,y')

        await t.expectTags('x', 'y')
        expect(await t.run(tagify => window.calls.map(detail => ({
            pastedText: detail.pastedText,
            tagsElems: detail.tagsElems.length == 2 && detail.tagsElems.every((tag, index) => tag === tagify.getTagElms()[index]),
            event: !!detail.event,
            clipboardData: !!detail.clipboardData,
            tagify: detail.tagify === tagify,
        })))).toEqual([{ pastedText: 'x,y', tagsElems: true, event: true, clipboardData: true, tagify: true }])
    })

    test('"edit:input" gives the new text of the tag being edited, and its saved value', async ({ mount, page }) => {
        const t = await mount('<input value="a">')

        await t.tag('a').dblclick()
        await page.keyboard.type('xy')

        await expect.poll(async () => (await t.run(tagify => tagify.testEvents)).filter(event => event.type == 'edit:input').length).toBe(2)
        expect((await t.events('edit:input')).map(({ data }) => [data.value, data.newValue])).toEqual([['a', 'ax'], ['a', 'axy']])
    })

    test('"edit:keydown" gives each key pressed in the tag being edited', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => {
            window.keys = []

            return new Tagify(el).on('edit:keydown', event => window.keys.push(event.detail.event.key))
        })

        await t.tag('a').dblclick()
        await page.keyboard.type('xy')

        await expect.poll(() => page.evaluate(() => window.keys)).toEqual(['x', 'y'])
    })

    test('"dropdown:show" fires once the list is in the page, and "dropdown:hide" once it left it', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input><button>outside</button>', el => {
            window.calls = []

            const tagify = new Tagify(el, { whitelist: ['a', 'b'], dropdown: { enabled: 0 } })

            return tagify.on('dropdown:show dropdown:hide', event => window.calls.push([event.type, tagify.DOM.dropdown.isConnected]))
        })

        await t.pauseClock()
        await t.input.click()
        await page.clock.runFor(50)
        await t.resumeClock()
        await expect(t.suggestions).toHaveCount(2)

        await page.getByRole('button', { name: 'outside' }).click()
        await expect(t.dropdown).toHaveCount(0)

        await t.events()
        expect(await page.evaluate(() => window.calls)).toEqual([['dropdown:show', true], ['dropdown:hide', false]])
    })

    test('"dropdown:show" gives a plain object, not the list element, and the list element is its `tagify.DOM.dropdown`', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            window.shown = []

            const tagify = new Tagify(el, { whitelist: Array.from({ length: 100 }, (_, index) => 'item' + index), dropdown: { enabled: 0, maxItems: 100 } })

            return tagify.on('dropdown:show', e => window.shown.push({ isElement: e.detail instanceof Element, isList: e.detail.tagify.DOM.dropdown === tagify.DOM.dropdown }))
        })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(100)

        await expect.poll(() => page.evaluate(() => window.shown)).toEqual([{ isElement: false, isList: true }])
    })

    test('#1513 "dropdown:show" and "dropdown:hide" read no property of the list element', async ({ mount, page }) => {
        const t = await mount('<input><button>outside</button>', el => {
            window.getterCalls = 0
            window.calls = []

            // an enumerable property that every element inherits: walking the properties of an element calls its getter
            Object.defineProperty(HTMLElement.prototype, 'testCountedProperty', { enumerable: true, configurable: true, get() { window.getterCalls++ } })

            return new Tagify(el, { whitelist: ['a', 'b'], dropdown: { enabled: 0 } }).on('dropdown:show dropdown:hide', e => window.calls.push(e.type))
        })

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await t.listReady()
        await page.getByRole('button', { name: 'outside' }).click()
        await expect(t.dropdown).toHaveCount(0)

        await expect.poll(() => page.evaluate(() => window.calls)).toEqual(['dropdown:show', 'dropdown:hide'])
        expect(await page.evaluate(() => window.getterCalls)).toBe(0)
    })

    test('"dropdown:updated" fires when a removed tag returns to the open list', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="a">', el => new Tagify(el, { whitelist: ['a', 'b', 'c'], dropdown: { enabled: 0 } }))

        await t.pauseClock()
        await t.input.click()
        await page.clock.runFor(50)
        await t.resumeClock()
        await expect(t.suggestions).toHaveText(['b', 'c'])
        await t.forgetEvents()

        await t.run(tagify => { tagify.removeTags('a') })

        await expect(t.suggestions).toHaveText(['a', 'b', 'c'])
        expect((await t.events('dropdown:updated')).length).toBeGreaterThanOrEqual(1)
    })

    test('"dropdown:noMatch" fires once, with the typed text, when no suggestion matches', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['apple'] }))

        await t.type('zz')

        await expect(t.input).toHaveText('zz')
        expect(await t.events('dropdown:noMatch')).toEqual([{ type: 'dropdown:noMatch', value: 'zz' }])
    })
})

test.describe('on() and off()', () => {
    test('one listener for two names is called for each of them', async ({ mount }) => {
        const t = await mount('<input>')

        const calls = await t.run(async tagify => {
            const calls = []

            tagify.on('add remove', event => calls.push(event.type))
            tagify.addTags('a')
            tagify.removeTags('a', false, 0)
            // removeTags() goes on in a promise
            await new Promise(resolve => setTimeout(resolve, 50))

            return calls
        })

        expect(calls).toEqual(['add', 'remove'])
    })

    test('off() with a function removes that listener, and off() with a name only the rest of that name', async ({ mount }) => {
        const t = await mount('<input>')

        const counts = await t.run(tagify => {
            const calls = { one: 0, two: 0, other: 0 }
            const seen = []

            const one = () => calls.one++
            const two = () => calls.two++
            const other = () => calls.other++

            tagify.on('add', one).on('add', two).on('invalid', other)
            tagify.off('add', one)
            tagify.addTags('a')
            seen.push({ ...calls })
            tagify.off('add')
            tagify.addTags('b')
            tagify.addTags('b')
            seen.push({ ...calls })

            return seen
        })

        expect(counts).toEqual([{ one: 0, two: 1, other: 0 }, { one: 0, two: 1, other: 1 }])
    })

    test('on() and off() return the instance, so calls can be chained', async ({ mount }) => {
        const t = await mount('<input>')

        expect(await t.run(tagify => {
            const fn = () => {}

            return [tagify.on('add', fn) === tagify, tagify.off('add', fn) === tagify]
        })).toEqual([true, true])
    })
})

test('#1563 trigger() of an event that cannot be made warns with the cause, fires nothing and throws nothing', async ({ mount }) => {
    const t = await mount('<input>')

    const { fired, warnings } = await t.run(tagify => {
        const { warn } = console
        const warnings = []
        let fired = 0

        // read in the page: what the browsers print of an error differs
        console.warn = (prefix, error) => warnings.push([prefix, error.message])
        tagify.on('add', () => fired++)
        try { tagify.trigger('add', null) }
        finally { console.warn = warn }

        return { fired, warnings }
    })

    expect(fired).toBe(0)
    expect(warnings).toEqual([['[Tagify]:', expect.stringContaining('null')]])
})

test('#1096 works under a Content-Security-Policy without "unsafe-eval"', async ({ page, bundle }) => {
    // mount() cannot be used: it runs `init` through `new Function`. The page and its script are answered here, with the
    // policy in the header of the page
    const html = `<!doctype html>
        <link rel="stylesheet" href="/${bundle}/tagify.css">
        <input><button>eval</button>
        ${bundle == 'dist' ? '<script src="/dist/tagify.js"></script>' : ''}
        <script type="module" src="/tests/csp-page.js"></script>`
    const script = `
        ${bundle == 'dist' ? '' : "import Tagify from '/src/tagify.js'"}
        window.violations = []
        window.adds = 0
        document.addEventListener('securitypolicyviolation', event => window.violations.push(event.violatedDirective))
        // proves the policy is in force: page code cannot use new Function
        document.querySelector('button').addEventListener('click', () => {
            try { new Function('return 1')(); window.evalError = 'none' }
            catch (error) { window.evalError = error.name }
        })
        window.tagify = new Tagify(document.querySelector('input'), { whitelist: ['a'], dropdown: { enabled: 0 } })
        window.tagify.on('add', () => window.adds++)`

    await page.route(ORIGIN + '/tests/csp-page.html', route => route.fulfill({
        contentType: 'text/html',
        headers: { 'Content-Security-Policy': "script-src 'self'" },
        body: html,
    }))
    await page.route(ORIGIN + '/tests/csp-page.js', route => route.fulfill({ contentType: 'text/javascript', body: script }))
    await page.goto(ORIGIN + '/tests/csp-page.html')
    await expect.poll(() => page.evaluate(() => !!window.tagify)).toBe(true)

    await page.locator(sel.input).click()
    await page.locator(sel.dropdownItem).filter({ hasText: /^\s*a\s*$/ }).click()

    await expect(page.locator(sel.tag)).toHaveText(['a'])
    await expect.poll(() => page.evaluate(() => window.adds)).toBe(1)
    expect(await page.evaluate(() => window.violations)).toEqual([])

    // last, because the attempt is a violation itself
    await page.getByRole('button', { name: 'eval' }).click()
    await expect.poll(() => page.evaluate(() => window.evalError)).toBe('EvalError')
})
