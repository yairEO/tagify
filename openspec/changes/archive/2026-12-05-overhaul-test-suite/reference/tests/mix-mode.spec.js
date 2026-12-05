import { test, expect, sel } from './support/fixtures'

// a textarea in mix mode: text with tags in it. Typing "@" opens the suggestions.
// The field does not hold a JSON array in this mode, so tests assert it with expect(t.original).toHaveValue(…)
const mix = (el, settings) => new Tagify(el, { mode: 'mix', pattern: /@/, whitelist: ['kenny', 'kyle', 'stan'], dropdown: { enabled: 0 }, ...settings })

test('text with [[tags]] in it becomes text and tags, in the same order', async ({ mount }) => {
    const t = await mount('<textarea>hello [[kenny]] and [[{"value":"stan","id":7}]] end</textarea>', mix)

    await t.expectTags('kenny', 'stan')
    await expect(t.input).toHaveText('hello kenny and stan end')
    await expect(t.tag('stan')).toHaveAttribute('id', '7')
})

test('typing the pattern character opens the suggestions, and the chosen one becomes a tag at the caret', async ({ mount, page }) => {
    const t = await mount('<textarea>hello </textarea>', mix)

    await t.caret('end')
    await page.keyboard.type('@k')
    await t.suggestion('kyle').click()

    await t.expectTags('kyle')
    await expect(t.input).toHaveText(/^hello kyle/)
    await expect(t.original).toHaveValue(/^hello \[\[\{"value":"kyle","prefix":"@"\}\]\]/)
    expect(await t.events('add')).toHaveLength(1)
})

test('text typed before, between and after tags is kept in the field', async ({ mount, page }) => {
    const t = await mount('<textarea>hello [[kenny]] world</textarea>', mix)

    await t.caret({ text: 'world', offset: 0 })
    await page.keyboard.type('big ')
    await t.caret('start')
    await page.keyboard.type('>')
    await t.caret('end')
    await page.keyboard.type('<')

    await t.expectTags('kenny')
    await expect(t.original).toHaveValue(/^>hello \[\[\{"value":"kenny"\}\]\] big world<\s*$/)
})

test('the remove button of a tag removes it from the text and fires "remove" once', async ({ mount }) => {
    const t = await mount('<textarea>hello [[kenny]] world</textarea>', mix)

    await t.tag('kenny').locator(sel.tagX).click()

    await t.expectTags()
    await expect(t.original).toHaveValue(/^hello  world\s*$/)
    expect(await t.events('remove')).toHaveLength(1)
})

test('#422 #335 Backspace directly after a tag removes it and fires "remove" once', async ({ mount, page }) => {
    test.fail(true, 'the tag is removed and the field is updated, but no "remove" event fires')

    const t = await mount('<textarea>hello [[kenny]] and [[stan]] end</textarea>', mix)

    await t.caret({ after: 'kenny' })
    await page.keyboard.press('Backspace')

    await t.expectTags('stan')
    await expect(t.original).toHaveValue(/^hello  and \[\[\{"value":"stan"\}\]\] end\s*$/)
    expect(await t.events('remove')).toHaveLength(1)
})

test('the pattern character opens the suggestions only after a character of `mixTagsAllowedAfter`', async ({ mount, page }) => {
    test.fail(true, 'the setting is applied to pasted text only: typing "a@" opens the suggestions')

    const t = await mount('<textarea></textarea>', mix)

    await t.caret('end')
    await page.keyboard.type('a@')
    expect(await t.events('dropdown:show')).toEqual([])

    await page.keyboard.type(' @')
    await expect(t.suggestions).toHaveCount(3)
})
