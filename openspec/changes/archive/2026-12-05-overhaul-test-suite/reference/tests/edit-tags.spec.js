import { test, expect, sel } from './support/fixtures'

const FIELD = '<input value="a,b">'

// the "edit:…" events Tagify fired, by name
const editEvents = async t => (await t.events()).map(event => event.type).filter(type => type.startsWith('edit:') && type != 'edit:keydown' && type != 'edit:input')

// double-clicks a tag and replaces its text. The keys go to the page: the focus is in the tag, not in Tagify's input
async function retype(t, tagText, newText) {
    await t.tag(tagText).dblclick()
    await t.page.keyboard.press('ControlOrMeta+a')
    await t.page.keyboard.type(newText)
}

test('an edit confirmed with Enter saves the text and fires "edit:beforeUpdate" and "edit:updated" once each', async ({ mount, page }) => {
    const t = await mount(FIELD)

    await retype(t, 'b', 'c')
    await page.keyboard.press('Enter')

    await t.expectTags('a', 'c')
    expect(await editEvents(t)).toEqual(['edit:start', 'edit:beforeUpdate', 'edit:updated'])
    expect(await t.changes()).toHaveLength(1)
})

test('Escape restores the text and fires neither', async ({ mount, page }) => {
    const t = await mount(FIELD)

    await retype(t, 'b', 'c')
    await page.keyboard.press('Escape')

    await t.expectTags('a', 'b')
    expect(await editEvents(t)).toEqual(['edit:start'])
})

test('an edit confirmed without a change fires neither "edit:beforeUpdate" nor "edit:updated"', async ({ mount, page }) => {
    test.fail(true, 'both fire, although nothing was updated')

    const t = await mount(FIELD)

    await t.tag('b').dblclick()
    await page.keyboard.press('Enter')

    await t.expectTags('a', 'b')
    expect(await editEvents(t)).toEqual(['edit:start'])
})

test('#972 #196 a tag can be edited when `maxTags` is reached', async ({ mount, page }) => {
    const t = await mount(FIELD, el => new Tagify(el, { maxTags: 2 }))

    await retype(t, 'b', 'c')
    await page.keyboard.press('Enter')

    await t.expectTags('a', 'c')
    await expect(t.invalidTags).toHaveCount(0)
})

test.describe('replaceTag()', () => {
    test('replaces the tag and fires "change", and no "edit:…" event', async ({ mount }) => {
        const t = await mount(FIELD)

        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[1], { value: 'c' }) })

        await t.expectTags('a', 'c')
        expect(await editEvents(t)).toEqual([])
        expect(await t.changes()).toHaveLength(1)
    })

    test('#1367 on a tag that is being edited, ends the edit and leaves the new data', async ({ mount, browserName }) => {
        test.fail(browserName == 'chromium', 'in Chromium it throws "NotFoundError: Failed to execute `replaceChild`": swapping the element blurs it, and the blur handler replaces it first')

        const t = await mount(FIELD)

        await t.tag('b').dblclick()
        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[1], { value: 'c' }) })

        await t.expectTags('a', 'c')
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
    })
})
