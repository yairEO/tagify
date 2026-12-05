import { test, expect } from './support/fixtures'

test('#984 #943 Backspace removes nothing from a read-only field', async ({ mount, page, browserName }) => {
    test.skip(browserName == 'webkit', 'outside an editable element, Backspace makes the WebKit build of Playwright go back in history, which unloads the page')

    const t = await mount('<input readonly value="a,b">')

    await t.scope.click()
    await page.keyboard.press('Backspace')

    await t.expectTags('a', 'b')
    expect(await t.events('remove')).toEqual([])
})

test.describe('setReadonly(false)', () => {
    // each row: the settings, and why the test fails with them today (nothing when it works)
    const cases = [
        [{ dropdown: { enabled: 2 } }],
        [{}, 'setReadonly(false) throws "Cannot read properties of undefined (reading `enabled`)" unless a `dropdown` setting was given'],
    ]

    for (const [settings, defect] of cases)
        test(`#1454 tags can be added again, with the settings ${JSON.stringify(settings)}`, async ({ mount }) => {
            test.fail(!!defect, defect)

            const t = await mount('<input readonly value="a">', (el, settings) => new Tagify(el, settings), settings)

            await t.run(tagify => { tagify.setReadonly(false) })
            await t.type('b')
            await t.press('Enter')

            await t.expectTags('a', 'b')
        })
})
