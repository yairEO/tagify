import { test, expect } from './support/fixtures'
import defaults from '../src/parts/defaults'

const focused = new RegExp(defaults.classNames.focus)

test('a field with the `autofocus` attribute starts focused', async ({ mount, browserName }) => {
    test.fail(browserName == 'webkit', 'in WebKit the focus ends up on the original (hidden) field, not on the Tagify input')

    const t = await mount('<input value="tag1,tag2" autofocus>')

    await expect(t.input).toBeFocused()
    await expect(t.scope).toHaveClass(focused)
})

test('a field without `autofocus` does not start focused', async ({ mount }) => {
    const t = await mount('<input value="tag1,tag2">')

    await expect(t.input).not.toBeFocused()
    await expect(t.scope).not.toHaveClass(focused)
})

test('gains focus on click and loses it on a click outside', async ({ mount, page }) => {
    const t = await mount('<input value="tag1,tag2"><button>outside</button>')

    await t.input.click()
    await expect(t.scope).toHaveClass(focused)

    await page.getByRole('button', { name: 'outside' }).click()
    await expect(t.scope).not.toHaveClass(focused)
    expect((await t.events('focus', 'blur')).map(event => event.type)).toEqual(['focus', 'blur'])
})

test('#1219 a field inside a <label> can be clicked and typed into', async ({ mount }) => {
    const t = await mount('<label>Tags <input></label>')

    await t.scope.click()
    await t.type('a')
    await t.press('Enter')

    await t.expectTags('a')
    await expect(t.input).toBeFocused()
})

for (const method of ['setReadonly', 'setDisabled'])
    test(`#1328 ${method}(true) leaves the focus of another field alone`, async ({ mount, page }) => {
        const t = await mount('<input value="a"><input aria-label="other">')
        const other = page.getByLabel('other')

        await other.focus()
        await t.run((tagify, method) => { tagify[method](true) }, method)

        await expect(other).toBeFocused()
    })
