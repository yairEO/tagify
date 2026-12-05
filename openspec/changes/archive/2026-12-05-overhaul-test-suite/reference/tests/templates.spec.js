import { test, expect } from './support/fixtures'

test('#1417 the remove button works when `classNames.tagX` holds two classes', async ({ mount }) => {
    const t = await mount('<input value="a,b">', el => new Tagify(el, { classNames: { tagX: 'tagify__tag__removeBtn extra' } }))

    await t.tag('a').locator('.extra').click()

    await t.expectTags('b')
})

test.describe('a value with HTML in it is shown as text', () => {
    test('#1411 through addTags()', async ({ mount, page }) => {
        const value = '<b>x</b><img src=x onerror="window.__xss=1">'
        const t = await mount('<input>')

        await t.run((tagify, value) => { tagify.addTags([{ value }]) }, value)

        await t.expectTags(value)
        await expect(t.tags.locator('b, img')).toHaveCount(0)
        expect(await page.evaluate(() => window.__xss)).toBeUndefined()
    })

    test('#1411 through loadOriginalValues()', async ({ mount }) => {
        const t = await mount('<input>')

        await t.run(tagify => { tagify.loadOriginalValues('<Something>') })

        await t.expectTags('<Something>')
    })
})
