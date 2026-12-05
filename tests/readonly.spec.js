import { test, expect } from '@playwright/test'
import path from 'node:path'

for (const settings of [undefined, { dropdown: {} }, { dropdown: { enabled: false } }, { dropdown: { enabled: 0 } }, { dropdown: { enabled: 3 } }, { mode: 'select' }]) {
    test(`restores dropdown settings after readonly and disabled: ${JSON.stringify(settings)}`, async ({ page }) => {
        await page.setContent('<input id="tags">')
        await page.addScriptTag({ path: path.resolve('dist/tagify.js') })
        await page.addStyleTag({ path: path.resolve('dist/tagify.css') })
        const result = await page.evaluate(settings => {
            const tagify = new Tagify(document.querySelector('input'), settings)
            const original = tagify.settings.dropdown.enabled
            const restored = []
            tagify.setReadonly(true)
            tagify.setReadonly(false)
            restored.push(tagify.settings.dropdown.enabled)
            tagify.setDisabled(true)
            tagify.setDisabled(false)
            restored.push(tagify.settings.dropdown.enabled)
            return { original, restored, editable: tagify.DOM.input.contentEditable }
        }, settings)
        expect(result.restored).toEqual([result.original, result.original])
        expect(result.editable).toBe('true')
        await page.locator('.tagify__input').fill('new tag')
        await page.keyboard.press('Enter')
        await expect(page.locator('.tagify__tag-text')).toHaveText('new tag')
    })
}
