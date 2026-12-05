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

        await t.type('a,')

        await t.expectTags('a')
        expect(await t.events('add', 'invalid')).toEqual([{ type: 'add', data: { value: 'a' } }])
    })

    test('#391 the title of a tag holds an apostrophe unchanged', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.addTags("it's") })

        await expect(t.tags).toHaveAttribute('title', "it's")
    })
})
