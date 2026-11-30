import { test, expect } from './support/fixtures'

// select mode: at most one tag, chosen from the list like in a <select>
const select = (el, settings) => new Tagify(el, { mode: 'select', whitelist: ['apple', 'banana', 'cherry'], ...settings })

test('#1437 clicking a field with an empty whitelist throws nothing', async ({ mount, page }) => {
    test.fail(true, 'the click throws "Cannot read properties of undefined (reading `closest`)" in onDoubleClickScope: there is no tag element yet')

    // it throws only when the click comes within 500 ms of the focus, so the clock of the page stands still
    await page.clock.install()

    const t = await mount('<input>', select, { whitelist: [] })

    await page.clock.pauseAt(Date.now() + 60_000)
    await t.input.click()
    await page.clock.runFor(50)

    await expect(t.input).toBeFocused()
})

test('#1400 #894 Backspace deletes one character while filtering', async ({ mount }) => {
    const t = await mount('<input>', select)

    await t.input.click()
    await t.type('app')
    await t.press('Backspace')

    await expect(t.input).toHaveText('ap')
})

test.describe('choosing another option', () => {
    async function chooseBanana(mount) {
        const t = await mount('<input value="apple">', select)

        await t.scope.click()
        await t.suggestion('banana').click()

        return t
    }

    test('#1142 replaces the selection and fires "change" once, with the new value', async ({ mount }) => {
        const t = await chooseBanana(mount)

        await t.expectTags('banana')
        expect(await t.changes()).toEqual(['[{"value":"banana"}]'])
    })

    test('fires no "edit:…" event: a selection is not an edit', async ({ mount }) => {
        test.fail(true, '"edit:start", "edit:beforeUpdate" and "edit:updated" fire, because select mode changes its selection by editing its one tag')

        const t = await chooseBanana(mount)

        await t.expectTags('banana')
        expect((await t.events()).map(event => event.type).filter(type => type.startsWith('edit:'))).toEqual([])
    })
})

test('#903 #390 with `enforceWhitelist`, Tab on text that matches nothing discards it and moves to the next field', async ({ mount, page }) => {
    test.fail(true, 'nothing is selected, but the focus stays in the field')

    // What Tab does here depends on how much time passed since the typing: in Firefox it does leave the field after a
    // pause of two seconds. So the test controls the clock of the page: it stands still, and moves only by runFor()
    await page.clock.install()

    const t = await mount('<input><button>next</button>', select, { enforceWhitelist: true })

    await page.clock.pauseAt(Date.now() + 60_000)
    await t.input.click()
    await page.clock.runFor(50)
    await t.type('zz')
    await page.clock.runFor(50)
    await t.press('Tab')
    await page.clock.runFor(1000)

    await t.expectTags()
    await expect(page.getByRole('button', { name: 'next' })).toBeFocused()
})

test('Enter on the highlighted option selects it, and fires "add" once', async ({ mount }) => {
    const t = await mount('<input>', select)

    await t.input.click()
    await t.type('ban')
    await expect(t.suggestion('banana')).toBeVisible()
    await t.press('Enter')

    await t.expectTags('banana')
    expect((await t.events('add')).map(event => event.data.value)).toEqual(['banana'])
})
