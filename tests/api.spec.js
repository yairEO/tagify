import { test, expect } from './support/fixtures'

test.describe('addTags()', () => {
    test('accepts one object that is not in an array', async ({ mount }) => {
        test.fail(true, 'it throws "tagsItems.forEach is not a function"')

        const t = await mount('<input value="a">')

        await t.run(tagify => { tagify.addTags({ value: 'b' }) })

        await t.expectTags('a', 'b')
    })
})

test('#1232 getTagElmByValue() finds a tag by its value, not by its text', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { tagTextProp: 'text' }))

    await t.run(tagify => { tagify.addTags([{ value: 'v1', text: 't1' }]) })

    await expect(t.tags).toHaveText(['t1'])
    expect(await t.run(tagify => [!!tagify.getTagElmByValue('v1'), !!tagify.getTagElmByValue('t1')])).toEqual([true, false])
})

test.describe('destroy()', () => {
    test('#1464 #1008 removes the component, shows the field again and throws nothing', async ({ mount, page }) => {
        const t = await mount('<input value="a">')

        await t.run(tagify => { tagify.destroy() })

        await expect(t.scope).toHaveCount(0)
        await expect(page.locator('input')).toBeVisible()
    })

    test('#1068 afterwards, a value assigned to the field stays as it was assigned', async ({ mount, page }) => {
        test.fail(true, 'the interval that watches the field is not stopped, so the value is replaced by JSON of tags')

        // Tagify looks at the field on an interval: with a clock the test can let that time pass at once
        await page.clock.install()

        const t = await mount('<input value="a">')
        const field = page.locator('input')

        await t.run(tagify => { tagify.destroy() })
        await field.evaluate(field => { field.value = 'x,y' })
        await page.clock.runFor(3000)

        await expect(field).toHaveValue('x,y')
    })
})
