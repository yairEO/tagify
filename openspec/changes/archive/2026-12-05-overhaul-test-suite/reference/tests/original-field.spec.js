import { test, expect } from './support/fixtures'

test.describe('the initial value', () => {
    // each row: the value of the field before Tagify is created
    const formats = [
        ['a comma-separated string', 'a,b'],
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
})

test('a value assigned to the field from outside becomes the tags', async ({ mount }) => {
    const t = await mount('<input value="a">')

    await t.original.evaluate(field => { field.value = 'x,y' })

    await t.expectTags('x', 'y')
})

test.describe('with an `id` setting', () => {
    const withId = el => new Tagify(el, { id: 'persisted' })

    test('the value is restored when Tagify is created again', async ({ mount }) => {
        test.fail(true, 'the value is saved to localStorage and never read back: the version it was saved with is compared as a string with a number')

        let t = await mount('<input>', withId)

        await t.run(tagify => { tagify.addTags(['a', 'b']) })
        await t.expectTags('a', 'b')
        await t.events()                                // the value is saved together with the delayed update

        t = await mount('<input>', withId)              // a new page of the same site, so localStorage is still there

        await t.expectTags('a', 'b')
    })

    test('clearPersistedData() removes what was saved', async ({ mount, page }) => {
        test.fail(true, 'nothing is removed: the key is built with a doubled slash')

        const t = await mount('<input>', withId)

        await t.run(tagify => { tagify.addTags(['a']) })
        await t.events()
        expect(await page.evaluate(() => Object.keys(localStorage))).not.toEqual([])

        await t.run(tagify => { tagify.clearPersistedData() })

        expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([])
    })
})
