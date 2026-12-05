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
