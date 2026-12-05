const { test, expect } = require('@playwright/test');
const path = require('node:path');

test.beforeEach(async ({ page }) => {
    await page.setContent('<input name="tags">');
    await page.evaluate(() => {
        const set = window.setInterval;
        const clear = window.clearInterval;
        window.activeIntervals = new Set();
        window.setInterval = (...args) => {
            const id = set(...args);
            window.activeIntervals.add(id);
            return id;
        };
        window.clearInterval = id => {
            window.activeIntervals.delete(id);
            return clear(id);
        };
    });
    await page.addScriptTag({ path: path.resolve('dist/tagify.js') });
});

test('destroy clears polling through repeated mount and unmount', async ({ page }) => {
    const states = await page.evaluate(() => {
        const states = [];
        for (let i = 0; i < 3; i++) {
            const tagify = new Tagify(document.querySelector('input'));
            states.push(window.activeIntervals.size);
            tagify.destroy();
            states.push(window.activeIntervals.size);
        }
        return states;
    });
    expect(states).toEqual([1, 0, 1, 0, 1, 0]);
});

test('polling still updates tags before destroy', async ({ page }) => {
    await page.evaluate(() => {
        window.tagify = new Tagify(document.querySelector('input'));
        document.querySelector('input').value = 'updated';
    });
    await expect.poll(() => page.evaluate(() => window.tagify.value.map(tag => tag.value)))
        .toEqual(['updated']);
    await page.evaluate(() => window.tagify.destroy());
    expect(await page.evaluate(() => window.activeIntervals.size)).toBe(0);
});

test('removing the original input stops its polling timer', async ({ page }) => {
    await page.evaluate(() => {
        new Tagify(document.querySelector('input'));
        document.querySelector('input').remove();
    });
    await expect(page.locator('.tagify')).toHaveCount(0);
    expect(await page.evaluate(() => window.activeIntervals.size)).toBe(0);
});
