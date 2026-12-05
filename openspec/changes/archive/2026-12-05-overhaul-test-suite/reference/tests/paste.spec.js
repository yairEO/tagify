import { test, expect } from './support/fixtures'

const FIELD = '<input value="tag1,tag2">'

test('pasting text with delimiters adds one tag per part and fires "paste" once', async ({ mount }) => {
    const t = await mount(FIELD)

    await t.paste('foo, bar')

    await t.expectTags('tag1', 'tag2', 'foo', 'bar')
    expect(await t.events('paste')).toHaveLength(1)
})

test('pasting several lines adds one tag per line', async ({ mount }) => {
    test.fail(true, 'one tag is created, and it contains the line breaks')

    const t = await mount(FIELD)

    await t.paste('one\ntwo\nthree')

    await t.expectTags('tag1', 'tag2', 'one', 'two', 'three')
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
