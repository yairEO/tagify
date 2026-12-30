import { test, expect, sel } from './support/fixtures'

const FIELD = '<input value="tag1,tag2">'

for (const [removed, left] of [['tag1', 'tag2'], ['tag2', 'tag1']])
    test(`clicking the X button of "${removed}" removes it`, async ({ mount }) => {
        const t = await mount(FIELD)

        await t.tag(removed).locator(sel.tagX).click()

        await t.expectTags(left)
        expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: removed } }])
    })

test('Backspace in an empty input removes the last tag', async ({ mount }) => {
    const t = await mount(FIELD)

    await t.press('Backspace')

    await t.expectTags('tag1')
})

test('removeAllTags() removes every tag', async ({ mount }) => {
    const t = await mount(FIELD)

    await t.run(tagify => { tagify.removeAllTags() })

    await t.expectTags()
})

test('#570 removing a tag that contains "&" updates the field', async ({ mount }) => {
    const t = await mount('<input value="a&amp;b,c">')

    await t.expectTags('a&b', 'c')
    await t.tag('a&b').locator(sel.tagX).click()

    await t.expectTags('c')
    expect(await t.events('remove')).toHaveLength(1)
})

test('#570 removing a suggested tag that contains "&" empties the field and offers it again', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { whitelist: ['a & b', 'c'], dropdown: { enabled: 0 } }))

    await t.input.click()
    await t.suggestion('a & b').click()
    await t.expectTags('a & b')
    await t.forgetEvents()

    await t.tag('a & b').locator(sel.tagX).click()
    await t.expectTags()
    if (!await t.dropdown.isVisible()) await t.input.click()

    await expect(t.original).toHaveValue('')
    expect(await t.changes()).toEqual([''])
    await expect(t.suggestions).toHaveText(['a & b', 'c'])
})

test.describe('Backspace', () => {
    test('#422 removes the last tag, and "remove" gives its value, its index and the value without it', async ({ mount, page }) => {
        const t = await mount('<input value="a, b">', el => {
            const tagify = new Tagify(el)

            window.removed = []
            tagify.on('remove', e => window.removed.push({ value: e.detail.data.value, index: e.detail.index, tags: tagify.value.map(tag => tag.value) }))

            return tagify
        })

        await t.input.click()
        await t.press('Backspace')

        await t.expectTags('a')
        expect(await page.evaluate(() => window.removed)).toEqual([{ value: 'b', index: 1, tags: ['a'] }])
    })

    test('#76 a second Backspace after the last tag is gone removes nothing and throws nothing', async ({ mount }) => {
        const t = await mount('<input value="a">')

        await t.press('Backspace')
        await expect(t.tags).toHaveCount(0)
        await t.press('Backspace')

        await t.expectTags()
        expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'a' } }])
    })

    test('#910 Backspace deletes typed spaces first, and removes a tag only in an empty input', async ({ mount, browserName }) => {
        const t = await mount('<input value="a,b">')

        await t.press('Space')
        await t.press('Space')
        await t.press('Backspace')
        await t.press('Backspace')

        await expect.poll(() => t.input.evaluate(input => input.textContent)).toBe('')
        await t.expectTags('a', 'b')
        expect(await t.events('remove')).toEqual([])

        await t.press('Backspace')

        await t.expectTags('a')
        expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'b' } }])
    })

    test('#910 with the suggestions open, the Backspace that deletes the last typed character removes no tag', async ({ mount }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['xyz'], dropdown: { enabled: 1 } }))

        await t.type('x')
        await t.listReady()
        await t.press('Backspace')

        await expect.poll(() => t.input.evaluate(input => input.textContent)).toBe('')
        await t.expectTags('a', 'b')
        expect(await t.events('remove')).toEqual([])
    })

    test('deletes a typed character and leaves the tags', async ({ mount }) => {
        const t = await mount('<input value="a,b">')

        await t.type('xy')
        await t.press('Backspace')

        await expect(t.input).toHaveText('x')
        await t.expectTags('a', 'b')
        expect(await t.events('remove')).toEqual([])
    })

    test('#188 with `backspace: false` removes no tag', async ({ mount }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { backspace: false }))

        await t.press('Backspace')
        await t.press('Backspace')

        await t.expectTags('a', 'b')
        expect(await t.events('remove')).toEqual([])
    })
})

test('#794 with `duplicates`, the X of the last of two equal tags removes that one, and "remove" gives its index', async ({ mount, page }) => {
    const t = await mount('<input>', el => {
        const tagify = new Tagify(el, { duplicates: true })

        tagify.addTags('foo,bar,fan,bar')
        window.removedIndexes = []
        tagify.on('remove', e => window.removedIndexes.push(e.detail.index))

        return tagify
    })

    await t.expectTags('foo', 'bar', 'fan', 'bar')
    await t.tags.nth(3).locator(sel.tagX).click()

    await t.expectTags('foo', 'bar', 'fan')
    expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'bar' } }])
    expect(await page.evaluate(() => window.removedIndexes)).toEqual([3])
})

// `originalInputValueFormat` runs inside the removal, when the field is written: an app's error there stands for any error
test('#1563 an error thrown while tags are removed rejects the promise of removeTags(), and the tags still leave the screen and the value', async ({ mount }) => {
    const t = await mount('<input value="a,b,c">', el => new Tagify(el, {
        originalInputValueFormat: tags => {
            if (window.failing) throw new Error('format failed')
            return JSON.stringify(tags)
        },
    }))

    expect(await t.run(tagify => {
        window.failing = true
        return tagify.removeTags(['a', 'b']).then(() => 'resolved', error => error.message)
    })).toBe('format failed')
    await expect(t.tags).toHaveText(['c'])
    expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['c'])
    expect(await t.events('remove')).toHaveLength(2)

    // the field could not be written: the next update does it
    await t.run(tagify => { window.failing = false; tagify.update() })
    await t.expectTags('c')
})

test('#1563 when the removal of each of several tags fails, all of them leave the screen and fire "remove", the first error rejects and the next is logged', async ({ mount }) => {
    const t = await mount('<input value="a,b,c">')

    expect(await t.run(async tagify => {
        const { warn } = console
        const warnings = []
        let count = 0

        // stands for any error after a tag element was removed
        tagify.dropdown.refilter = () => { throw new Error(`refilter failed ${++count}`) }
        console.warn = (prefix, error) => warnings.push(error.message)
        try { return { rejected: await tagify.removeTags(['a', 'b']).then(() => 'resolved', error => error.message), warnings } }
        finally { console.warn = warn }
    })).toEqual({ rejected: 'refilter failed 1', warnings: ['refilter failed 2'] })

    await t.expectTags('c')
    expect((await t.events('remove')).map(event => event.data.value)).toEqual(['a', 'b'])
})

test('#1563 an error thrown while a tag is removed with its X button reaches the page as an unhandled rejection', async ({ mount, page }) => {
    const t = await mount('<input value="a,b">', el => {
        window.unhandled = []
        window.addEventListener('unhandledrejection', event => {
            event.preventDefault() // the `page` fixture fails a test that leaves an uncaught error
            window.unhandled.push(event.reason.message)
        })

        return new Tagify(el, {
            originalInputValueFormat: tags => {
                if (window.failing) throw new Error('format failed')
                return JSON.stringify(tags)
            },
        })
    })

    await t.run(() => { window.failing = true })
    await t.tag('a').locator(sel.tagX).click()

    await expect.poll(() => page.evaluate(() => window.unhandled)).toEqual(['format failed'])
})

test('#1563 removeTags() removes a tag that is being edited, as any other', async ({ mount }) => {
    const t = await mount('<input value="a,b,c">')

    await t.run(tagify => { tagify.editTag(tagify.getTagElms()[0]) })
    await expect.poll(() => t.run(tagify => !!tagify.state.editing)).toBe(true)

    expect(await t.run(tagify => tagify.removeTags(['a', 'b']).then(() => 'resolved', error => error.message))).toBe('resolved')
    await t.expectTags('c')
    expect((await t.events('remove')).map(event => event.data.value)).toEqual(['a', 'b'])
    expect(await t.run(tagify => !!tagify.state.editing)).toBe(false)
})

for (const [how, options, act] of [
    ['the X button', {}, async t => { await t.tags.locator(sel.tagX).click() }],
    ['Backspace on the focused value', {}, async (t, page) => { await t.tags.focus(); await page.keyboard.press('Backspace') }],
    ['Backspace in the text of the value', { enforceWhitelist: true }, async (t, page) => {
        await t.tags.locator(sel.tagText).click()
        await page.keyboard.press('Backspace')
    }],
])
    test(`#1563 in select mode, the input gets the focus after ${how} removed the value, also when the removal had an error`, async ({ mount, page }) => {
        const t = await mount('<input value="a">', (el, options) => {
            window.unhandled = []
            window.addEventListener('unhandledrejection', event => {
                event.preventDefault()
                window.unhandled.push(event.reason.message)
            })

            return new Tagify(el, {
                mode: 'select',
                whitelist: ['a', 'b'],
                ...options,
            })
        }, options)

        // stands for any error after the tag element was removed
        await t.run(tagify => { tagify.dropdown.refilter = () => { throw new Error('refilter failed') } })
        await act(t, page)

        await expect(t.tags).toHaveCount(0)
        await expect(t.input).toBeFocused()
        await expect.poll(() => page.evaluate(() => window.unhandled)).toEqual(['refilter failed'])
    })

test.describe('the `beforeRemoveTag` hook', () => {
    test('#1563 may return the promise of a library, without `finally()`: in select mode the value goes and the input gets the focus', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, {
            mode: 'select',
            whitelist: ['a', 'b'],
            hooks: { beforeRemoveTag: () => ({ then: resolve => { resolve() } }) },
        }))

        await t.tags.locator(sel.tagX).click()

        await t.expectTags()
        await expect(t.input).toBeFocused()
    })

    test('#1563 that returns no promise, such as `false`, removes nothing', async ({ mount }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { hooks: { beforeRemoveTag: () => false } }))

        expect(await t.run(tagify => {
            try { tagify.removeTags('a') }
            catch (error) { return error.name }
        })).toBe('TypeError')
        await t.expectTags('a', 'b')
        expect(await t.events('remove')).toEqual([])
    })

    // each row: what the hook rejects with, and the warnings it gives
    for (const [title, reason, warnings] of [
        ['nothing', '', []],
        ['a text', '"no"', []],
        ['an error', 'new TypeError("bug in the hook")', ['bug in the hook']],
    ])
        test(`#1563 that rejects with ${title} cancels the removal, the promise of removeTags() resolves, and ${warnings.length ? 'the error is logged' : 'nothing is logged'}`, async ({ mount }) => {
            const t = await mount('<input value="a,b">', (el, reason) => new Tagify(el, {
                hooks: { beforeRemoveTag: () => Promise.reject(new Function(`return ${reason}`)()) },
            }), reason)

            expect(await t.run(async tagify => {
                const { warn } = console
                const warnings = []

                console.warn = (prefix, text, error) => warnings.push(error.message)
                try { return { promise: await tagify.removeTags('a').then(() => 'resolved', () => 'rejected'), warnings } }
                finally { console.warn = warn }
            })).toEqual({ promise: 'resolved', warnings })
            await t.expectTags('a', 'b')
            expect(await t.events('remove')).toEqual([])
        })

    test('#1714 that is an `async` function and throws keeps the tag, and the error is logged', async ({ mount }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, {
            hooks: { beforeRemoveTag: async () => { throw new TypeError('bug in the hook') } },
        }))

        expect(await t.run(async tagify => {
            const { warn } = console
            const warnings = []

            console.warn = (prefix, text, error) => warnings.push(error.message)
            try { await tagify.removeTags('a') }
            finally { console.warn = warn }
            return warnings
        })).toEqual(['bug in the hook'])
        await t.expectTags('a', 'b')
        expect(await t.events('remove')).toEqual([])
    })

    for (const outcome of ['reject', 'resolve'])
        test(`#418 the tag stays while the promise of the hook is pending, and after it is settled with ${outcome}`, async ({ mount, page }) => {
            const t = await mount('<input value="a, b">', el => new Tagify(el, {
                hooks: { beforeRemoveTag: () => new Promise((resolve, reject) => { window.settle = { resolve, reject } }) },
            }))

            await t.tag('a').locator(sel.tagX).click()
            await expect.poll(() => page.evaluate(() => !!window.settle)).toBe(true)

            await t.expectTags('a', 'b')
            expect(await t.events('remove')).toEqual([])

            await page.evaluate(outcome => { window.settle[outcome]() }, outcome)

            if (outcome == 'reject') {
                await t.expectTags('a', 'b')
                expect(await t.events('remove')).toEqual([])
            }
            else {
                await t.expectTags('b')
                expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'a' } }])
            }
        })

    test('is called with the tags to remove, as { node, idx, data }, and with { tagify }', async ({ mount, page }) => {
        const t = await mount('<input value="a,b,c">', el => {
            window.calls = []

            const tagify = new Tagify(el, {
                hooks: {
                    beforeRemoveTag: (tags, extra) => {
                        window.calls.push({
                            tags: tags.map(tag => ({ keys: Object.keys(tag).sort(), isTagElement: tag.node === tagify.getTagElms()[tag.idx], idx: tag.idx, value: tag.data.value })),
                            extraKeys: Object.keys(extra),
                            isTagify: extra.tagify === tagify,
                        })

                        return Promise.resolve()
                    },
                },
            })

            return tagify
        })

        await t.run(tagify => { tagify.removeTags(['a', 'b']) })
        await t.expectTags('c')
        await t.press('Backspace')
        await t.expectTags()

        expect(await page.evaluate(() => window.calls)).toEqual([
            {
                tags: [
                    { keys: ['data', 'idx', 'node'], isTagElement: true, idx: 0, value: 'a' },
                    { keys: ['data', 'idx', 'node'], isTagElement: true, idx: 1, value: 'b' },
                ],
                extraKeys: ['tagify'],
                isTagify: true,
            },
            {
                tags: [{ keys: ['data', 'idx', 'node'], isTagElement: true, idx: 0, value: 'c' }],
                extraKeys: ['tagify'],
                isTagify: true,
            },
        ])
    })

    // a refused tag is in the field as text (#1682)
    for (const [title, value, saved, settings] of [
        ['a tag', 'a', '[[{"value":"a"}]]', {}],
        ['a refused tag that `keepInvalidTags` keeps', 'zzz', 'x zzz', { enforceWhitelist: true, whitelist: ['a'], keepInvalidTags: true }],
    ])
        test(`in mix mode, ${title} stays in the field while the hook waits, and after it rejected`, async ({ mount, page }) => {
            const t = await mount('<textarea>x </textarea>', (el, settings) => new Tagify(el, {
                mode: 'mix',
                ...settings,
                hooks: { beforeRemoveTag: () => new Promise((resolve, reject) => { window.reject = reject }) },
            }), settings)
            const isInField = async () => {
                await t.run(tagify => { tagify.update() })
                await expect(t.tags).toHaveText([value])
                expect(await t.original.inputValue()).toContain(saved)
            }

            await t.run((tagify, value) => { tagify.addTags([value]) }, value)
            await t.tag(value).locator(sel.tagX).click()
            await expect.poll(() => page.evaluate(() => !!window.reject)).toBe(true)
            await isInField()

            await page.evaluate(() => { window.reject() })
            await isInField()
        })

    test('in mix mode, a refused tag that a rejecting hook keeps on screen is written to the field only once an edit makes it valid', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[{"value":"a"}]] y</textarea>', el => new Tagify(el, {
            mode: 'mix',
            blacklist: ['zzz'],
            hooks: { beforeRemoveTag: () => { window.asked = true; return Promise.reject() } },
        }))

        await t.run(tagify => { tagify.addTags(['zzz']) })
        await expect.poll(() => page.evaluate(() => window.asked)).toBe(true) // it is taken back after a second
        await t.run(tagify => { tagify.update() })

        await expect(t.tags).toHaveText(['a', 'zzz'])
        await expect(t.original).toHaveValue(/^x \[\[\{"value":"a"\}\]\] y\s*$/)

        await t.tag('zzz').dblclick()
        await expect.poll(() => t.run(tagify => !!tagify.state.editing)).toBe(true)
        await page.keyboard.press('b')
        await page.keyboard.press('Enter')

        await expect(t.original).toHaveValue(/\[\[\{"value":"zzzb"\}\]\]/)
    })

    test('#1628 in mix mode, a tag emptied while editing that a rejecting hook keeps stays in the field', async ({ mount, page }) => {
        const t = await mount('<textarea>x [[{"value":"a"}]] y</textarea>', el => new Tagify(el, {
            mode: 'mix',
            hooks: { beforeRemoveTag: () => { window.asked = true; return Promise.reject() } },
        }))

        await t.tag('a').dblclick()
        await expect.poll(() => t.run(tagify => !!tagify.state.editing)).toBe(true)
        await page.keyboard.press('End')
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Enter')
        await expect.poll(() => page.evaluate(() => window.asked)).toBe(true)
        await t.run(tagify => { tagify.update() })

        await expect(t.tags).toHaveText(['a'])
        await expect(t.original).toHaveValue(/^x \[\[\{"value":"a"\}\]\] y\s*$/)
    })

    // starts the removal of a tag, which then waits until the test calls `window.agree()`
    const startRemoval = async (t, page, text) => {
        await t.tag(text).locator(sel.tagX).click()
        await expect.poll(() => page.evaluate(() => !!window.agree)).toBe(true)
    }

    const startEdit = async (t, page, text) => {
        await t.tag(text).dblclick()
        await expect.poll(() => t.run(tagify => !!tagify.state.editing)).toBe(true)
        await page.keyboard.press('End')
    }

    // the edit is over: the tag shows no editable text
    const editEnded = t => expect(t.tags.locator('[contenteditable]')).toHaveCount(0)

    // each row: how the edit ends, the keys of each edit, the mode, and the text the tag then has
    for (const [title, edits, mode, text] of [
        ['confirmed without a change', [['Enter']], null, 'a'],
        ['confirmed with a new text', [['c', 'Enter']], null, 'ac'],
        ['cancelled with Escape', [['c', 'Escape']], null, 'a'],
        ['twice, with two new texts', [['c', 'Enter'], ['d', 'Enter']], null, 'acd'],
        ['confirmed with a new text, in mix mode', [['c', 'Enter']], 'mix', 'ac'],
    ])
        test(`#1627 a tag edited while the hook waits is removed once the hook agrees: ${title}`, async ({ mount, page }) => {
            const t = await mount(mode ? '<textarea>[[{"value":"a"}]] [[{"value":"b"}]]</textarea>' : '<input value="a,b">', (el, mode) => new Tagify(el, {
                ...(mode && { mode }),
                hooks: { beforeRemoveTag: () => new Promise(resolve => { window.agree = resolve }) },
            }), mode)

            await startRemoval(t, page, 'a')
            for (const keys of edits) {
                await startEdit(t, page, await t.tags.first().innerText())
                for (const key of keys) await page.keyboard.press(key)
                await editEnded(t)
            }
            await t.expectTags(text, 'b')

            await page.evaluate(() => { window.agree() })

            await t.expectTags('b')
            expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: text } }])
            if (mode) await expect(t.original).toHaveValue(/^\s*\u200b?\s*\[\[\{"value":"b"\}\]\]\s*$/)
        })

    test('#1627 a tag that is being edited when the hook agrees is removed, and Enter right after does not bring it back', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, {
            hooks: { beforeRemoveTag: () => new Promise(resolve => { window.agree = resolve }) },
        }))

        await startRemoval(t, page, 'a')
        await startEdit(t, page, 'a')
        await page.keyboard.press('c')
        await page.evaluate(() => { window.agree() })
        await page.keyboard.press('Enter')

        await t.expectTags('b')
        expect(await t.events('remove')).toHaveLength(1)
        await t.expectTags('b')
    })

    test('#1627 a refused tag that `keepInvalidTags` keeps, corrected while the hook waits, leaves the value too once the hook agrees', async ({ mount, page }) => {
        const t = await mount('<input value="a,zzz">', el => new Tagify(el, {
            keepInvalidTags: true,
            blacklist: ['zzz'],
            hooks: { beforeRemoveTag: () => new Promise(resolve => { window.agree = resolve }) },
        }))

        await startRemoval(t, page, 'zzz')
        await startEdit(t, page, 'zzz')
        await page.keyboard.press('b')
        await page.keyboard.press('Enter')
        await t.expectTags('a', 'zzzb')

        await page.evaluate(() => { window.agree() })
        await t.expectTags('a')
    })

    test('a kept duplicate that becomes valid while the hook waits leaves the value too once the hook agrees', async ({ mount, page }) => {
        const t = await mount('<input value="a,a">', el => new Tagify(el, {
            keepInvalidTags: true,
            hooks: { beforeRemoveTag: () => new Promise(resolve => { window.agree = resolve }) },
            callbacks: { remove: ({ detail }) => { window.validity = detail.data.__isValid } },
        }))

        await t.tags.nth(1).locator(sel.tagX).click()
        await expect.poll(() => page.evaluate(() => !!window.agree)).toBe(true)
        await t.tags.first().dblclick()
        await page.keyboard.press('End')
        await page.keyboard.type('z')
        await page.keyboard.press('Enter')
        await t.expectTags('az', 'a')

        await page.evaluate(() => { window.agree() })
        await t.expectTags('az')
        expect(await t.events('remove')).toMatchObject([{ data: { value: 'a' } }])
        expect(await page.evaluate(() => window.validity)).toBe(true)
    })

    test('the "remove" event of a kept duplicate that became valid, and is being edited when the hook agrees, has the data from before the edit', async ({ mount, page }) => {
        const t = await mount('<input value="a,a">', el => new Tagify(el, {
            keepInvalidTags: true,
            hooks: { beforeRemoveTag: () => new Promise(resolve => { window.agree = resolve }) },
        }))

        await t.tags.nth(1).locator(sel.tagX).click()
        await expect.poll(() => page.evaluate(() => !!window.agree)).toBe(true)
        await t.tags.first().dblclick()
        await page.keyboard.press('End')
        await page.keyboard.type('z')
        await page.keyboard.press('Enter')
        await t.expectTags('az', 'a')
        await startEdit(t, page, 'a')
        await page.keyboard.type('xy')
        await page.evaluate(() => { window.agree() })

        await t.expectTags('az')
        expect((await t.events('remove')).map(event => event.data.value)).toEqual(['a'])
    })

    test('#1628 the "remove" event of a tag that an edit emptied has the text from before the edit', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">')

        await startEdit(t, page, 'a')
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Enter')

        await t.expectTags('b')
        expect((await t.events('remove')).map(event => event.data.value)).toEqual(['a'])
    })

    test('#1628 a new tag of `addEmptyTag()` whose given value the user deleted does not get it back, nor is it saved', async ({ mount, page }) => {
        const t = await mount('<input value="b">', el => new Tagify(el, {
            hooks: { beforeRemoveTag: () => { window.asked = true; return Promise.reject() } },
        }))

        await t.run(tagify => { tagify.addEmptyTag({ value: 'x' }) })
        await page.keyboard.press('End')
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Enter')
        await expect.poll(() => page.evaluate(() => window.asked)).toBe(true)
        await t.run(tagify => { tagify.updateValueByDOMTags() })

        await expect(t.tags).toHaveText(['b', ''])
        await expect(t.original).toHaveValue('[{"value":"b"}]')
        expect(await t.events('blur')).toHaveLength(2) // one from the end of the edit, one from "focusout"
    })

    for (const mode of [null, 'mix', 'select'])
        test(`#1628 when the edit of an emptied tag ends and nothing else gets the focus, the field does not count as focused, and its list closes: ${mode ?? 'normal'} mode`, async ({ mount, page }) => {
            const t = await mount(mode == 'mix' ? '<textarea>x [[{"value":"a"}]] y</textarea>' : '<input value="a">', (el, mode) => new Tagify(el, {
                ...(mode && { mode }),
                whitelist: ['a', 'b'],
                dropdown: { enabled: 0, closeOnSelect: false },
                hooks: { beforeRemoveTag: () => { window.asked = true; return Promise.reject() } },
            }), mode)

            await t.tag('a').locator(sel.tagText)[mode == 'select' ? 'click' : 'dblclick']()
            await expect.poll(() => t.run(tagify => !!tagify.state.editing)).toBe(true)
            // the caret may be on either side of the "a", and with the list open End moves only the highlight
            await t.tags.first().locator(sel.tagText).evaluate(elm => { getSelection().selectAllChildren(elm) })
            await page.keyboard.press('Backspace')
            await expect.poll(() => t.run(tagify => tagify.state.dropdown.query)).toBe('') // the list of the empty text
            await t.tags.first().locator(sel.tagText).evaluate(elm => { elm.blur() }) // as Enter does, which would choose a suggestion of the open list
            await expect.poll(() => page.evaluate(() => window.asked)).toBe(true)

            await expect(t.scope).not.toHaveClass(/tagify--focus/)
            expect(await t.run(tagify => [tagify.state.hasFocus, tagify.state.dropdown.query])).toEqual([false, null])
        })

    test('#1628 in mix mode, a click on the padding of the field after a tag was emptied while editing puts the focus in the input', async ({ mount, page }) => {
        const t = await mount('<style>.tagify{ padding:30px }</style><textarea>x [[{"value":"a"}]] y</textarea>', el => new Tagify(el, { mode: 'mix' }))

        await startEdit(t, page, 'a')
        await page.keyboard.press('Backspace')
        await t.scope.click({ position: { x: 8, y: 8 } })

        await expect(t.input).toBeFocused()
        await expect(t.tags).toHaveCount(0)
    })

    test('#1628 text that is being typed when a late hook refuses the suggestion chosen for an emptied tag stays in the input', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, {
            whitelist: ['b'],
            dropdown: { enabled: 0 },
            hooks: {
                suggestionClick: () => new Promise((resolve, reject) => { window.refuse = reject }),
                beforeRemoveTag: () => { window.asked = true; return Promise.reject() },
            },
        }))

        await startEdit(t, page, 'a')
        await page.keyboard.press('Backspace')
        await t.listReady()
        await t.suggestion('b').click()
        await expect.poll(() => page.evaluate(() => !!window.refuse)).toBe(true)
        await expect.poll(() => t.run(tagify => !!tagify.state.actions.selectOption)).toBe(false) // until then a blur adds no text
        await t.input.click()
        await page.keyboard.type('fo')
        await page.evaluate(() => { window.refuse() })
        await expect.poll(() => page.evaluate(() => window.asked)).toBe(true)

        await t.expectTags('a')
        await expect(t.input).toHaveText('fo')
        await expect(t.scope).toHaveClass(/tagify--focus/)
    })

    // each row: the mode, the field, its settings
    for (const [mode, html, settings] of [
        ['normal mode', '<input value="Ann,Bob">'],
        ['mix mode', '<textarea>x [[{"value":"Ann"}]] y</textarea>', { mode: 'mix' }],
        ['select mode', '<input value="Ann">', { mode: 'select' }],
        ['normal mode with `tagTextProp`', '<input value=\'[{"value":"1","name":"Ann"}]\'>', { tagTextProp: 'name' }],
    ])
        test(`#1628 a tag emptied while editing shows its old text while the hook decides, and can be edited again once it rejects: ${mode}`, async ({ mount, page }) => {
            const t = await mount(html, (el, settings) => new Tagify(el, {
                ...settings,
                hooks: {
                    beforeRemoveTag: ([{ node, data }]) => {
                        window.asked = [node.textContent.trim(), data.name || data.value]
                        return new Promise((resolve, reject) => { window.reject = reject })
                    },
                },
            }), settings)
            const saved = await t.original.inputValue(),
                  tag = t.tags.first(),
                  openEdit = async () => {
                      await tag.locator(sel.tagText)[settings?.mode == 'select' ? 'click' : 'dblclick']()
                      await expect.poll(() => t.run(tagify => !!tagify.state.editing)).toBe(true)
                      await page.keyboard.press('End')
                  }

            await openEdit()
            for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')
            await expect(tag).toHaveText('')
            await tag.locator(sel.tagText).evaluate(elm => { elm.blur() })

            await expect.poll(() => page.evaluate(() => window.asked)).toEqual(['Ann', 'Ann'])
            await expect(tag).toHaveText('Ann')
            expect(await t.run(tagify => { tagify.update(); return tagify.DOM.originalInput.value.trim() })).toBe(saved.trim())

            await page.evaluate(() => { window.reject() })
            await openEdit()
            await page.keyboard.type('a')
            await tag.locator(sel.tagText).evaluate(elm => { elm.blur() })

            await expect(tag).toHaveText('Anna')
            await expect(t.original).toHaveValue(/Anna/)
        })

    test('the "remove" event of a tag whose edit started while the hook waited has the data from before the edit', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, {
            hooks: { beforeRemoveTag: () => new Promise(resolve => { window.agree = resolve }) },
        }))

        await startRemoval(t, page, 'a')
        await startEdit(t, page, 'a')
        await page.keyboard.type('xy')
        await page.evaluate(() => { window.agree() })

        await t.expectTags('b')
        expect((await t.events('remove')).map(event => event.data.value)).toEqual(['a'])
    })

    test('a tag that is edited while the hook waits goes at once, also when a duplicate removed with it became valid and stays', async ({ mount, page }) => {
        const t = await mount('<style>.tagify{--tag-hide-transition:2s}</style><input value="a,b,a">', el => new Tagify(el, {
            keepInvalidTags: true,
            hooks: { beforeRemoveTag: () => new Promise(resolve => { window.agree = resolve }) },
        }))

        await t.run(tagify => { tagify.removeTags([tagify.getTagElms()[2], tagify.getTagElms()[1]], true) })
        await t.tags.first().dblclick()
        await page.keyboard.press('End')
        await page.keyboard.type('z')
        await page.keyboard.press('Enter')
        await expect(t.invalidTags).toHaveCount(0)
        await startEdit(t, page, 'b')
        await page.keyboard.type('y')
        await page.evaluate(() => { window.agree() })
        await page.keyboard.press('Enter')

        await expect(t.tags).toHaveText(['az', 'a'])
    })

    // each row: what the edit does, its keys, and the tags left on screen
    for (const [title, keys, left] of [
        ['stays when an edit corrects it', ['b', 'Enter'], ['a', 'zzzb']],
        ['goes when an edit is cancelled', ['b', 'Escape'], ['a']],
    ])
        test(`#1627 a refused tag that Tagify takes back ${title} while the hook waits`, async ({ mount, page }) => {
            const t = await mount('<style>.tagify{--tag-hide-transition:0s}</style><input value="a">', el => new Tagify(el, {
                blacklist: ['zzz'],
                hooks: { beforeRemoveTag: () => new Promise(resolve => { window.agree = resolve }) },
            }))

            await t.run(tagify => { tagify.addTags(['zzz']) })
            await expect.poll(() => page.evaluate(() => !!window.agree)).toBe(true) // it is taken back after a second
            await startEdit(t, page, 'zzz')
            for (const key of keys) await page.keyboard.press(key)
            await editEnded(t)

            await page.evaluate(() => { window.agree() })
            await t.settled(() => {})

            await t.expectTags(...left)
            await expect(t.tags).toHaveText(left)
        })

    test('#1627 a refused tag that is corrected during the hide transition, when Tagify takes it back, stays', async ({ mount, page }) => {
        const t = await mount('<style>.tagify{--tag-hide-transition:2s}</style><input value="a">', el => new Tagify(el, { blacklist: ['zzz'] }))

        await t.run(tagify => { tagify.addTags(['zzz']) })
        await startEdit(t, page, 'zzz')
        await page.keyboard.press('b')
        await expect(t.tags.last()).toContainClass('tagify__tag--hide') // it is taken back after a second
        await page.keyboard.press('Enter')

        await t.expectTags('a', 'zzzb')
    })

    test('#1627 `removeTags()` with the old element of a refused tag, called after an edit corrected it, leaves the tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,zzz">', el => new Tagify(el, { keepInvalidTags: true, blacklist: ['zzz'] }))

        await t.run(tagify => { window.oldElement = tagify.getTagElms()[1] })
        await startEdit(t, page, 'zzz')
        await page.keyboard.press('b')
        await page.keyboard.press('Enter')
        await t.expectTags('a', 'zzzb')

        await t.run(tagify => tagify.removeTags(window.oldElement))
        await t.settled(() => {})
        await t.expectTags('a', 'zzzb')
    })

    test('#1627 `removeTags()` with the old element of a tag, called after its edit was cancelled, removes the tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">')

        await t.run(tagify => { window.oldElement = tagify.getTagElms()[0] })
        await startEdit(t, page, 'a')
        await page.keyboard.press('Escape')
        await editEnded(t)

        await t.run(tagify => tagify.removeTags(window.oldElement))
        await t.expectTags('b')
    })

    test('#1627 `removeTags(tag, true)` removes a tag whose edit was cancelled while the hook waited', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, {
            hooks: { beforeRemoveTag: () => new Promise(resolve => { window.agree = resolve }) },
        }))

        await t.run(tagify => { tagify.removeTags('a', true) })
        await startEdit(t, page, 'a')
        await page.keyboard.press('Escape')
        await editEnded(t)

        await page.evaluate(() => { window.agree() })
        await expect(t.tags).toHaveText(['b'])
    })

    test('#1627 a tag that `replaceTag()` replaces while the hook waits is removed once the hook agrees', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, {
            hooks: { beforeRemoveTag: () => new Promise(resolve => { window.agree = resolve }) },
        }))

        await startRemoval(t, page, 'a')
        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[0], { value: 'c' }) })
        await t.expectTags('c', 'b')

        await page.evaluate(() => { window.agree() })
        await t.expectTags('b')
    })
})

test.describe('removeTags()', () => {
    // each row: the title, the call, the tags left, the values "remove" fires for, and the native "change" events (when the row asks)
    const cases = [
        ['removeTags() without an argument removes the last tag', tagify => { tagify.removeTags() }, ['a', 'b'], ['c']],
        ['removeTags() with a tag element removes that tag', tagify => { tagify.removeTags(tagify.getTagElms()[1]) }, ['a', 'c'], ['b']],
        ['removeTags() with a value removes the tag of that value', tagify => { tagify.removeTags('a') }, ['b', 'c'], ['a']],
        ['removeTags() with an array of a value and a tag element removes both, with one "change"', tagify => { tagify.removeTags(['a', tagify.getTagElms()[2]]) }, ['b'], ['a', 'c'], ['[{"value":"b"}]']],
    ]

    for (const [title, call, left, removed, changes] of cases)
        test(title, async ({ mount }) => {
            const t = await mount('<input value="a,b,c">')

            await t.run(call)

            await t.expectTags(...left)
            expect(await t.events('remove')).toEqual(removed.map(value => ({ type: 'remove', data: { value } })))
            if (changes) expect(await t.changes()).toEqual(changes)
        })

    test('with `silent` removes only the tag element: the value and the field keep it, and no event fires', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">')

        await t.run(tagify => { tagify.removeTags('a', true) })

        await expect(t.tags).toHaveText(['b'])
        expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['a', 'b'])
        expect(JSON.parse(await t.original.inputValue()).map(tag => tag.value)).toEqual(['a', 'b'])
        expect(await t.events('remove', 'change')).toEqual([])
        expect(await t.changes()).toEqual([])
    })
})

test('removeAllTags({ withoutChangeEvent: true }) empties the field without a "change" event', async ({ mount }) => {
    const t = await mount('<input value="a,b">')

    await t.run(tagify => { tagify.removeAllTags({ withoutChangeEvent: true }) })

    await t.expectTags()
    await expect(t.original).toHaveValue('')
    expect(await t.changes()).toEqual([])
    expect(await t.events('change')).toEqual([])
})

test.describe('#1444 focus after a click on the X button', () => {
    test('#1444 with `focusInputOnRemove: false` the tag is removed, the input does not get the focus and the tags do not scroll', async ({ mount, page }) => {
        const t = await mount('<style>.tagify{ width:200px; flex-wrap:nowrap; overflow-x:auto }</style><input value="a,b,c,d,e,f,g,h">', el => new Tagify(el, { focusInputOnRemove: false }))

        await t.tag('a').locator(sel.tagX).click()

        await t.expectTags('b', 'c', 'd', 'e', 'f', 'g', 'h')
        expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'a' } }])
        expect(await t.run(tagify => document.activeElement === tagify.DOM.input)).toBe(false)
        expect(await t.run(tagify => tagify.DOM.scope.scrollLeft)).toBe(0)
    })

    test('#1444 by default the tag is removed and the input gets the focus', async ({ mount }) => {
        const t = await mount('<input value="a,b">')

        await t.tag('a').locator(sel.tagX).click()

        await t.expectTags('b')
        await expect(t.input).toBeFocused()
    })
})

// each row: how the tags are removed, and the action
for (const [how, remove] of [
    ['by one `removeTags()` call', t => t.run(tagify => { tagify.removeTags(tagify.getTagElms()) })],
    ['by clicks on both ×, the second while the first tag fades out', t => t.run(tagify => { tagify.getTagElms().forEach(tag => tag.querySelector('x').click()) })],
])
    test(`#1681 a tag and its kept duplicate are both gone when removed ${how}`, async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { keepInvalidTags: true }))

        await t.run(tagify => { tagify.addTags(['a', 'a']) })
        await expect(t.invalidTags).toHaveCount(1)
        await remove(t)

        await expect(t.tags).toHaveCount(0)
        await t.expectTags()
        expect(await t.events('remove')).toHaveLength(2)
    })

test('#1681 tags removed together leave the field, also when a kept duplicate of one of them becomes valid', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { keepInvalidTags: true }))

    await t.run(tagify => {
        tagify.addTags(['a', 'b', 'a'])
        tagify.removeTags(['a', 'b'])
    })

    await expect(t.invalidTags).toHaveCount(0)
    await t.expectTags('a')
})

test('#310 the X of a refused tag removes only that element, and the accepted tags stay out of the suggestions', async ({ mount }) => {
    const t = await mount('<input value="item1, something, item2">', el => new Tagify(el, { whitelist: ['item1', 'item2', 'item3'], enforceWhitelist: true, keepInvalidTags: true }))

    await expect(t.invalidTags).toHaveCount(1)
    await t.invalidTags.locator(sel.tagX).click()

    await expect(t.invalidTags).toHaveCount(0)
    await expect(t.tags).toHaveCount(2)
    await t.expectTags('item1', 'item2')

    await t.type('item')
    await expect(t.suggestions).toHaveText(['item3'])
})

test('#423 a tag chosen from suggestions loaded on input can be removed at once', async ({ mount }) => {
    const t = await mount('<input>', el => {
        const tagify = new Tagify(el, { whitelist: [] })

        tagify.on('input', e => {
            tagify.whitelist = ['aaa', 'bbb']
            tagify.dropdown.show(e.detail.value)
        })

        return tagify
    })

    await t.type('aa')
    await t.suggestion('aaa').click()
    await t.tag('aaa').locator(sel.tagX).click()

    await t.expectTags()
    expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'aaa' } }])
})

test('#1417 an X button with several class names in `classNames.tagX` removes its tag', async ({ mount }) => {
    const t = await mount('<input value="a,b">', el => new Tagify(el, { classNames: { tagX: 'tagify__tag__removeBtn btn-close extra' } }))
    const x = t.tag('a').locator(sel.tagX)

    await expect(x).toContainClass('tagify__tag__removeBtn btn-close extra')
    await x.click()

    await t.expectTags('b')
    expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'a' } }])
})

test('#1127 a tag that is being hidden after its removal does not come back when an edit ends, and can be added again', async ({ mount, page }) => {
    const t = await mount('<input value="1,2">', el => new Tagify(el, { editTags: { clicks: 1 } }))

    // the hide transition of the removed tag must still run when the edit ends: the clock of the page stands still
    await page.clock.install()
    await page.clock.pauseAt(Date.now() + 2000)

    await t.tag('1').locator(sel.tagX).click()
    await expect(t.tag('1')).toContainClass('tagify__tag--hide')
    await t.tag('2').locator(sel.tagText).click()
    await expect(t.tag('2')).toContainClass('tagify__tag--editable')
    await page.keyboard.press('Enter')
    await page.clock.runFor(50)

    await expect(t.tag('1')).toHaveCount(1)
    expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['2'])

    await page.clock.runFor(1000)
    await page.clock.resume()
    await t.run(tagify => { tagify.addTags('1') })

    await t.expectTags('2', '1')
    expect(await t.events('invalid')).toEqual([])
})

// each row: what it is, the page's style, and how many milliseconds a removed tag stays
const hideTransitions = [
    ...[
        ['0', 0],
        ['none', 0],
        ['nonsense', 0],
        ['500ms', 500],
        ['all .2s ease-out', 200],
        ['calc(.1s * 2)', 200],
        ['1e3ms', 1000],
    ].map(([value, duration]) => [`with \`--tag-hide-transition: ${value}\``, `.tagify{--tag-hide-transition:${value}}`, duration]),
    ['on a page that turns every transition off', '*{transition:none !important}', 0],
]

for (const [what, style, duration] of hideTransitions)
    test(`#1566 ${what}, a removed tag ${duration ? `stays for ${duration} ms` : 'goes at once'}`, async ({ mount, page }) => {
        const t = await mount(`<style>${style}</style><input value="a,b">`)

        // the clock of the page stands still, so the tag can go only when the test lets the time pass
        await page.clock.install()
        await page.clock.pauseAt(Date.now() + 2000)

        await t.tag('b').locator(sel.tagX).click()

        if (duration) {
            await expect(t.tag('b')).toContainClass('tagify__tag--hide')
            await page.clock.runFor(duration - 50)
            await expect(t.tag('b')).toHaveCount(1)
            await page.clock.runFor(100)
        }

        await expect(t.tag('b')).toHaveCount(0)

        await page.clock.resume()
        await t.expectTags('a')
    })

test('#1566 reading the hide transition leaves nothing behind in the field, nor in the content of an integrated one', async ({ mount, page }) => {
    const t = await mount('<input><div contenteditable>Hello [[world]]</div>')

    await expect(t.scope.locator('> *')).toHaveCount(1) // the input

    // in integrated mix mode <tags> is the page's own element. Creation writes its content anew, which would hide what
    // was left behind, so the variable is read once more
    const read = await page.evaluate(() => {
        const field = document.querySelector('div')
        const tagify = new Tagify(field, { mode: 'mix', mixMode: { integrated: true } })
        const before = field.innerHTML

        tagify.getCSSVars()

        return { tags: tagify.value.map(tag => tag.value), text: field.textContent.includes('Hello'), unchanged: field.innerHTML == before }
    })

    expect(read).toEqual({ tags: ['world'], text: true, unchanged: true })
})

test('#1566 a field that is not in the page yet can be created, and its tags removed', async ({ mount }) => {
    const t = await mount('<input>', el => {
        const parent = document.createElement('div')
        const field = document.createElement('input')

        field.value = 'a,b'
        parent.append(field)

        const tagify = new Tagify(field)
        window.whileDetached = tagify.CSSVars.tagHideTransition
        document.body.append(parent)

        return [new Tagify(el), tagify]
    })

    expect(await t.page.evaluate(() => window.whileDetached)).toBe(0)

    await t.other(1).tag('b').locator(sel.tagX).click()

    await t.other(1).expectTags('a')
    await expect(t.other(1).tags).toHaveCount(1)
})

test('removeTags() takes the length of the hide transition as its third argument', async ({ mount, page }) => {
    const t = await mount('<input value="a,b,c">')

    // without a clock that stands still, the check at 450 ms depends on timing
    await page.clock.install()
    await page.clock.pauseAt(Date.now() + 2000)

    await t.run(tagify => tagify.removeTags('a', false, 0))
    await expect(t.tag('a')).toHaveCount(0)

    await t.run(tagify => tagify.removeTags('b', false, 500))
    await expect(t.tag('b')).toContainClass('tagify__tag--hide')
    expect(await t.run(tagify => tagify.value.map(tag => tag.value))).toEqual(['c'])

    await page.clock.runFor(450)
    await expect(t.tag('b')).toHaveCount(1)
    await page.clock.runFor(100)
    await expect(t.tag('b')).toHaveCount(0)

    await page.clock.resume()
    await t.expectTags('c')
})
