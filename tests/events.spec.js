import { test, expect, sel } from './support/fixtures'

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
        const reason = 'no "change" fires: the flag that keeps a load silent is cleared only by the delayed update, so it also silences what follows the load at once'

        test('addTags() in the same tick as the creation on a field with a value fires it once', async ({ mount }) => {
            test.fail(true, reason)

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
            test.fail(true, reason)

            const t = await mount('<input>')

            await t.run(tagify => { tagify.loadOriginalValues('a'); tagify.addTags(['b']) })

            await t.expectTags('a', 'b')
            expect(await t.changes()).toEqual([AB])
        })
    })
})

test('a "dblclick" function in the `callbacks` setting is called', async ({ mount, page }) => {
    test.fail(true, '"dblclick" is missing from the events that `callbacks` binds, so the function is never called; tagify.on("dblclick") works')

    const t = await mount('<input value="a">', el => {
        window.calls = { callback: 0, on: 0 }

        return new Tagify(el, { callbacks: { dblclick: () => window.calls.callback++ } }).on('dblclick', () => window.calls.on++)
    })

    await t.tag('a').dblclick()

    await expect.poll(() => page.evaluate(() => window.calls)).toEqual({ callback: 1, on: 1 })
})
