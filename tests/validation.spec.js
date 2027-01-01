import { test, expect, sel } from './support/fixtures'
import texts from '../src/parts/texts'

// the value and the reason of each "invalid" event fired since mount() or the last forgetEvents()
const invalids = async t => (await t.events('invalid')).map(event => [event.data.value, event.message])

test.describe('a refused value', () => {
    // each rule: what the field has besides its value, the settings (a function, because a RegExp cannot travel to the
    // page as data), a value it refuses, and the reason Tagify gives. The field starts with the tag "a" in every case
    const rules = [
        ['a duplicate', '', el => new Tagify(el), 'a', texts.duplicate],
        ['a blacklisted value', '', el => new Tagify(el, { blacklist: ['bad'] }), 'bad', texts.notAllowed],
        ['a value that does not match `pattern`', '', el => new Tagify(el, { pattern: /^[a-z]+$/ }), 'B1', texts.pattern],
        ['a value that does not match the `pattern` attribute', ' pattern="^[a-z]+$"', el => new Tagify(el), 'B1', texts.pattern],
        ['a value that does not match `pattern` given as a string', '', el => new Tagify(el, { pattern: '^[a-z]+$' }), 'B1', texts.pattern],
        ['one tag more than `maxTags`', '', el => new Tagify(el, { maxTags: 1 }), 'b', texts.exceed],
        ['a value outside an enforced whitelist', '', el => new Tagify(el, { whitelist: ['a', 'b'], enforceWhitelist: true }), 'zzz', texts.notAllowed],
    ]

    // each way a value can arrive after the field was created
    const ways = [
        ['typed', async (t, value) => { await t.type(value); await t.press('Enter') }],
        ['pasted', (t, value) => t.paste(value)],
        ['given to addTags()', (t, value) => t.run((tagify, value) => { tagify.addTags(value) }, value)],
    ]

    for (const [rule, attributes, init, refused, reason] of rules) {
        for (const [way, arrive] of ways)
            test(`${rule}, ${way}, adds no tag, fires "invalid" with the reason and leaves the input empty`, async ({ mount }) => {
                const t = await mount(`<input value="a"${attributes}>`, init)

                await arrive(t, refused)

                await t.expectTags('a')
                expect(await invalids(t)).toEqual([[refused, reason]])
                await expect(t.input).toHaveText('')
            })

        test(`${rule}, in the initial value, becomes no tag`, async ({ mount }) => {
            const t = await mount(`<input value="a,${refused}"${attributes}>`, init)

            await t.expectTags('a')
        })
    }
})

test.describe('`pattern`', () => {
    // each row: how the pattern is given
    const cases = [
        ['a RegExp setting', '<input>', el => new Tagify(el, { pattern: /^a/ })],
        ['the `pattern` attribute', '<input pattern="^a">', el => new Tagify(el)],
        ['a string setting', '<input>', el => new Tagify(el, { pattern: '^a' })],
    ]

    for (const [how, html, init] of cases)
        test(`given as ${how}, refuses a value that does not match`, async ({ mount }) => {
            const t = await mount(html, init)

            await t.run(tagify => { tagify.addTags(['apple', 'banana']) })

            await t.expectTags('apple')
        })

    // the pattern given as a setting, or as the attribute
    for (const [how, html, init] of [
        ['a setting', '<input>', el => new Tagify(el, { pattern: /^\d+$/, keepInvalidTags: true })],
        ['the attribute', '<input pattern="^\\d+$">', el => new Tagify(el, { keepInvalidTags: true })],
    ])
        test(`#74 #30 given as ${how}, with \`keepInvalidTags\`, keeps only the mismatching typed tag marked`, async ({ mount }) => {
            const t = await mount(html, init)

            await t.type('12')
            await t.press('Enter')
            await t.expectTags('12')
            await t.forgetEvents()

            await t.type('ab')
            await t.press('Enter')

            await expect(t.invalidTags).toHaveText(['ab'])
            expect(await invalids(t)).toEqual([['ab', texts.pattern]])
            await t.expectTags('12')
        })

    test('the attribute wins over the setting', async ({ mount }) => {
        const t = await mount('<input pattern="^[a-z]+$">', el => new Tagify(el, { pattern: /^\d+$/ }))

        await t.run(tagify => { tagify.addTags('abc'); tagify.addTags('123') })

        await t.expectTags('abc')
        expect(await invalids(t)).toEqual([['123', texts.pattern]])
    })
})

test.describe('duplicates', () => {
    test('#50 a typed duplicate fires "invalid", is shown marked, and is then removed', async ({ mount }) => {
        const t = await mount('<input>')

        await t.type('a')
        await t.press('Enter')
        await t.expectTags('a')
        await t.forgetEvents()

        await t.type('a')
        await t.press('Enter')

        await expect(t.invalidTags).toHaveText(['a'])
        expect(await invalids(t)).toEqual([['a', texts.duplicate]])
        await expect(t.tags).toHaveCount(1)
        await t.expectTags('a')
    })

    test('#59 with `duplicates` a typed duplicate becomes a tag', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { duplicates: true }))

        await t.type('a')
        await t.press('Enter')
        await t.expectTags('a')                     // the next key only after Tagify finished with the Enter
        await t.type('a')
        await t.press('Enter')

        await t.expectTags('a', 'a')
        await expect(t.invalidTags).toHaveCount(0)
        expect(await t.events('invalid')).toEqual([])
        expect(await t.events('add')).toHaveLength(2)
    })
})

test.describe('`maxTags`', () => {
    test('#13 a tag beyond the maximum fires "invalid", is shown marked, and is then removed', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { maxTags: 2 }))

        await t.run(tagify => { tagify.addTags(['a', 'b', 'c']) })

        await expect(t.invalidTags).toHaveText(['c'])
        expect(await invalids(t)).toEqual([['c', texts.exceed]])
        await expect(t.tags).toHaveCount(2)
        await t.expectTags('a', 'b')
    })

    test('#152 the scope has the class `tagify--hasMaxTags` only while the maximum is reached', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { maxTags: 2 }))
        const hasMaxTags = new RegExp(`(^|\\s)${sel.hasMaxTags.slice(1)}(\\s|$)`)

        await expect(t.scope).not.toHaveClass(hasMaxTags)

        await t.run(tagify => { tagify.addTags(['a', 'b']) })
        await expect(t.scope).toHaveClass(hasMaxTags)

        await t.run(tagify => { tagify.removeTags('b') })
        await expect(t.scope).not.toHaveClass(hasMaxTags)
    })
})

test.describe('`keepInvalidTags`', () => {
    test('#78 a kept duplicate stays marked after 1.5 s, and the field holds only the valid tag', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="a">', el => new Tagify(el, { keepInvalidTags: true }))

        await page.clock.pauseAt(Date.now() + 60_000)
        await t.run(tagify => { tagify.addTags('a') })
        await page.clock.runFor(1500)

        await expect(t.tags).toHaveCount(2)
        await expect(t.tags.nth(1)).toHaveClass(new RegExp(sel.tagNotAllowed.slice(1)))
        await expect(t.tags.nth(1)).toHaveAttribute('title', texts.duplicate)
        await expect(t.tags.nth(1)).toHaveAttribute('aria-invalid', 'true')
        await t.expectTags('a')
        await expect(t.original).toHaveValue('[{"value":"a"}]')
    })

    // each row: what happens to the first "a", which allows the second one, and the mode
    for (const [how, mode] of [['removed', 'normal'], ['removed', 'mix'], ['edited', 'normal'], ['edited', 'mix']]) {
        test(`#1803 with several classes in \`classNames.tagNotAllowed\`, a kept duplicate is allowed once the first tag is ${how}, in ${mode} mode`, async ({ mount, page }) => {
            const t = await mount(mode == 'mix' ? '<textarea></textarea>' : '<input>', (el, mode) => new Tagify(el, {
                ...(mode == 'mix' && { mode }),
                keepInvalidTags: true,
                classNames: { tagNotAllowed: 'rounded  bg-red/50 bold' }, // two spaces, and "bg-red/50" is no valid selector
            }), mode)
            const refused = t.scope.locator('[class*="bg-red/50"].bold')
            const values = () => t.run(tagify => tagify.value.map(tag => tag.value))

            for (const count of [1, 2]) {
                if (mode == 'mix') await t.caret('end')
                await t.run(tagify => { tagify.addTags([{ value: 'a', class: 'rounded' }]) })
                await expect(t.tags).toHaveCount(count)
            }

            await expect(refused).toHaveCount(1)
            expect(await values()).toEqual(['a'])

            if (how == 'removed') await t.tags.first().locator(sel.tagX).click()
            else {
                await t.tags.first().locator(sel.tagText).dblclick()
                await page.keyboard.press('End')
                await page.keyboard.type('b')
                await page.keyboard.press('Enter')
            }

            await expect.poll(values).toEqual(how == 'removed' ? ['a'] : ['ab', 'a'])
            await expect(t.scope.locator('[class*="bg-red/50"], .bold')).toHaveCount(0)
            await expect(t.scope.locator(sel.tag + ':not(.rounded)')).toHaveCount(0) // a class of the tag's own stays

            if (mode == 'mix') {
                await t.caret('end')
                await page.keyboard.type('x')
                await expect(t.original).toHaveValue(/x\s*$/)
                expect(await values()).toEqual(how == 'removed' ? ['a'] : ['ab', 'a'])
            }
        })
    }

    test('#1803 with several classes in `classNames.tagNotAllowed`, the "remove" event of a refused tag has no data', async ({ mount }) => {
        const t = await mount('<input value="a,a">', el => new Tagify(el, { keepInvalidTags: true, classNames: { tagNotAllowed: 'bad red' } }))

        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[1]) })

        await expect(t.tags).toHaveCount(1)
        expect((await t.events('remove')).map(({ data }) => data ?? null)).toEqual([null])
        await t.expectTags('a')
    })

    test('#1803 in mix mode with several classes in `classNames.tagNotAllowed`, deleting all the text fires "remove" for a refused tag too', async ({ mount, page }) => {
        const t = await mount('<textarea>[[a]]</textarea>', el => new Tagify(el, { mode: 'mix', keepInvalidTags: true, classNames: { tagNotAllowed: 'bad red' } }))

        await t.caret('end')
        await t.run(tagify => { tagify.addTags('a') })
        await expect(t.scope.locator('.bad.red')).toHaveCount(1)
        await t.forgetEvents()

        await t.input.focus()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('Delete')

        await expect(t.tags).toHaveCount(0)
        expect(await t.events('remove')).toHaveLength(2)
    })

    test('#1803 with several classes in `classNames.tagNotAllowed`, a refused tag corrected while its removal waits for the hook stays', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, {
            classNames: { tagNotAllowed: 'bad red' },
            hooks: { beforeRemoveTag: () => new Promise(resolve => { window.agree = resolve }) },
        }))

        await t.run(tagify => {
            const [tagElm] = tagify.addTags('a')
            tagify.removeTags(tagElm, true, 0) // as Tagify itself does after a second
            tagify.replaceTag(tagElm, { value: 'b' })
            window.agree()
        })

        await t.settled(() => {})
        await t.expectTags('a', 'b')
    })

    test('#1803 a refused web component tag loses all the classes of `classNames.tagNotAllowed` when it is allowed', async ({ mount }) => {
        const t = await mount('<input value="a,a">', el => new Tagify(el, {
            keepInvalidTags: true,
            classNames: { tagNotAllowed: 'bad red' },
            templates: {
                tag(data, { settings: { classNames } }) {
                    return `<x-tag contenteditable="false" class="${classNames.tag} ${data.class || ''}"><span class="${classNames.tagText}">${data.value}</span></x-tag>`
                },
            },
        }))

        await t.run(tagify => { tagify.getTagElms()[1].classList.add('own') })
        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })

        await t.expectTags('a')
        await expect(t.tags).toHaveClass(/own/)
        await expect(t.tags).not.toHaveClass(/bad|red/)
    })

    test('#1803 Escape takes a kept refused tag back with all the classes of `classNames.tagNotAllowed`, after data was set on it', async ({ mount, page }) => {
        const t = await mount('<input value="a,a">', el => new Tagify(el, { keepInvalidTags: true, classNames: { tagNotAllowed: 'bad red' } }))

        await t.tags.nth(1).locator(sel.tagText).dblclick()
        await page.keyboard.type('b')
        await t.run(tagify => { tagify.getSetTagData(tagify.getTagElms()[1], { quantity: 2 }) })
        await page.keyboard.press('Escape')

        await expect(t.scope.locator('.bad.red')).toHaveCount(1)
        await t.expectTags('a')
    })

    test('without it a refused tag is shown for about one second', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="a">')

        await page.clock.pauseAt(Date.now() + 60_000)
        await t.run(tagify => { tagify.addTags('a') })

        await expect(t.tags).toHaveCount(2)
        await expect(t.tags.nth(1)).toHaveClass(new RegExp(sel.tagNotAllowed.slice(1)))

        await page.clock.runFor(900)
        await expect(t.tags).toHaveCount(2)
        await expect(t.tags.nth(1)).toHaveClass(new RegExp(sel.tagNotAllowed.slice(1)))

        await page.clock.runFor(600)
        await expect(t.tags).toHaveCount(1)
        await t.expectTags('a')
    })

    // each reason: the field, the settings, the value given to addTags(), and the reason
    const reasons = [
        ['an empty value', '<input>', el => new Tagify(el, { keepInvalidTags: true, transformTag: d => { d.value = '' } }), 'x', texts.empty],
        ['too many tags', '<input value="a">', el => new Tagify(el, { keepInvalidTags: true, maxTags: 1 }), 'b', texts.exceed],
        ['a pattern mismatch', '<input>', el => new Tagify(el, { keepInvalidTags: true, pattern: /^[a-z]+$/ }), 'B1', texts.pattern],
        ['a duplicate', '<input value="a">', el => new Tagify(el, { keepInvalidTags: true }), 'a', texts.duplicate],
        ['a blacklisted value', '<input>', el => new Tagify(el, { keepInvalidTags: true, blacklist: ['bad'] }), 'bad', texts.notAllowed],
        ['a value outside an enforced whitelist', '<input>', el => new Tagify(el, { keepInvalidTags: true, enforceWhitelist: true, whitelist: ['a'] }), 'zzz', texts.notAllowed],
    ]

    for (const [reason, html, init, value, title] of reasons)
        test(`a tag kept for ${reason} is marked, with the reason as its title`, async ({ mount }) => {
            const t = await mount(html, init)

            await t.run((tagify, value) => { tagify.addTags(value) }, value)

            await expect(t.invalidTags).toHaveCount(1)
            await expect(t.invalidTags).toHaveAttribute('title', title)
            await expect(t.invalidTags).toHaveAttribute('aria-invalid', 'true')
        })

    test('#816 #401 removing the original of a kept duplicate makes the duplicate valid', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { keepInvalidTags: true }))

        await t.run(tagify => { tagify.addTags(['aaa', 'bbb', 'aaa']) })
        await expect(t.invalidTags).toHaveAttribute('title', texts.duplicate)

        await t.tag('aaa').first().locator(sel.tagX).click()

        await expect(t.tags).toHaveCount(2)
        await expect(t.invalidTags).toHaveCount(0)
        await t.expectTags('bbb', 'aaa')
    })

    // each row: the mode, and the initial value of its field
    for (const [mode, field] of [
        ['normal', `<input value='[{"value":"1","name":"Ann"}]'>`],
        ['mix', '<textarea>[[{"value":"1","name":"Ann"}]]</textarea>'],
    ])
        test(`#1642 a kept duplicate that becomes valid keeps its text and its data, in ${mode} mode`, async ({ mount }) => {
            const t = await mount(field, (el, mode) => new Tagify(el, { ...(mode == 'mix' && { mode }), tagTextProp: 'name', keepInvalidTags: true }), mode)
            const data = { value: '1', name: 'Ann', role: 'admin', class: 'vip', title: 'The boss' }

            if (mode == 'mix') await t.caret('end')
            await t.run((tagify, data) => { tagify.addTags([data]) }, data)
            await expect(t.invalidTags).toHaveAttribute('title', texts.duplicate)

            await t.tags.first().locator(sel.tagX).click()

            await expect(t.tags).toHaveCount(1)
            await expect(t.invalidTags).toHaveCount(0)
            await expect(t.tags).toHaveText(['Ann'])
            await expect(t.tags).toHaveClass(/vip/)
            await expect(t.tags).toHaveAttribute('title', 'The boss')
            expect(await t.run(tagify => tagify.getCleanValue())).toEqual([data])
            expect(JSON.parse((await t.original.inputValue()).match(/{.*}/)[0])).toEqual(data)
        })

    test('#1715 a kept duplicate that has the focus keeps it when it becomes valid', async ({ mount, page }) => {
        const t = await mount('<input value="a,a">', el => new Tagify(el, { keepInvalidTags: true, a11y: { focusableTags: true } }))

        await t.tags.first().locator(sel.tagText).dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('Delete')
        await t.tags.nth(1).click()

        await t.expectTags('a')
        await expect(t.tags).toBeFocused()
    })

    // each row: the template. The reason takes no room: the × would move away from the mouse once it is gone
    for (const [title, custom] of [['the default template', false], ['a template that shows the reason under a refused tag', true]])
        test(`#1716 a click on the × of a kept duplicate removes it when the same click ends the edit that makes it valid, with ${title}`, async ({ mount, page }) => {
            const t = await mount('<input value="a,a">', (el, custom) => new Tagify(el, {
                keepInvalidTags: true,
                templates: custom ? {
                    tag(tagData) {
                        const { tag, tagX, tagText } = this.settings.classNames

                        return `<tag class="${tag} ${tagData.class || ''}" data-valid="${tagData.__isValid === true}">
                            ${tagData.__isValid === true ? '' : `<b style="position:absolute; top:100%">${tagData.title}</b>`}<x class="${tagX}"></x><div><span class="${tagText}">${tagData.value}</span></div></tag>`
                    },
                } : {},
            }), custom)

            await t.tags.first().locator(sel.tagText).dblclick()
            await page.keyboard.press('End')
            await page.keyboard.type('z')
            await t.tags.nth(1).locator(sel.tagX).click()

            await t.expectTags('az')
        })

    test('a kept duplicate that becomes valid is shown as the template shows a valid tag', async ({ mount }) => {
        const t = await mount('<input value="a,a">', el => new Tagify(el, {
            keepInvalidTags: true,
            templates: {
                tag(tagData) {
                    const { tag, tagText } = this.settings.classNames,
                        isValid = tagData.__isValid === true

                    return `<tag class="${tag} ${tagData.class || ''}" ${isValid ? 'data-valid="yes" @click="open()"' : `data-reason="${tagData.title}"`}>
                        ${isValid ? '' : '<b>!</b>'}<span class="${tagText}">${tagData.value}</span><i>${isValid ? 'ok' : 'refused'}</i>${isValid ? '<u>new</u><s>old</s>' : ''}</tag>`
                },
            },
        }))

        await expect(t.invalidTags).toHaveText('!arefused')
        const html = await t.run(tagify => {
            const refused = tagify.getTagElms()[1]

            tagify.removeTags(tagify.getTagElms()[0])
            return new Promise(resolve => tagify.on('remove', () => resolve([
                refused.isConnected,
                refused.outerHTML,
                tagify.createTagElem({ value: 'a', __isValid: true }).outerHTML,
            ])))
        })

        expect(html[0]).toBe(true)
        expect(html[1]).toBe(html[2])
        await t.expectTags('a')
    })

    test('a kept duplicate that becomes valid gets the kind of element that the template gives a valid tag', async ({ mount }) => {
        const t = await mount('<input value="a,a">', el => new Tagify(el, {
            keepInvalidTags: true,
            templates: {
                tag(tagData) {
                    const { tag, tagText } = this.settings.classNames,
                        name = tagData.__isValid === true ? 'a' : 'span'

                    return `<${name} class="${tag} ${tagData.class || ''}"><span class="${tagText}">${tagData.value}</span></${name}>`
                },
            },
        }))

        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })

        await t.expectTags('a')
        expect(await t.tags.evaluate(tag => tag.nodeName)).toBe('A')
    })

    // each row: how the app refuses the second tag, a duplicate of the first or not
    for (const [how, second, refuse] of [
        ['a tag', 'b', tagify => { tagify.replaceTag(tagify.getTagElms()[1], { value: 'b', __isValid: 'refused by the server' }) }],
        ['a kept duplicate', 'a', tagify => {
            const tagElm = tagify.getTagElms()[1]
            tagify.replaceTag(tagElm, { ...tagify.getSetTagData(tagElm), __isValid: 'refused by the server' })
        }],
    ])
        test(`#1683 ${how} that the app refused through \`replaceTag()\` stays refused when another tag is removed`, async ({ mount }) => {
            const t = await mount('<input>', el => new Tagify(el, { keepInvalidTags: true }))

            await t.run((tagify, second) => { tagify.addTags(['a', second]) }, second)
            await t.run(refuse)
            await t.tags.first().locator(sel.tagX).click()

            await expect(t.tags).toHaveCount(1)
            await expect(t.invalidTags).toHaveAttribute('title', 'refused by the server')
            await t.expectTags()
        })

    test('#1683 a tag that the app refused, whose edit `replaceTag()` ends, stays refused when another tag is removed', async ({ mount }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { keepInvalidTags: true }))

        await t.run(tagify => {
            const second = () => tagify.getTagElms()[1]

            tagify.replaceTag(second(), { value: 'b', __isValid: 'refused by the server' })
            tagify.editTag(second())
            tagify.replaceTag(second())
            tagify.removeTags('a')
        })

        await expect(t.tags).toHaveCount(1)
        await expect(t.invalidTags).toHaveText(['b'])
        await expect(t.invalidTags).toHaveAttribute('title', 'refused by the server')
        await t.expectTags()
    })

    test('#1683 a kept duplicate that the app gives new data, with the reason Tagify gave, is saved once it is no duplicate any more', async ({ mount }) => {
        const t = await mount('<input>', el => {
            const tagify = new Tagify(el, { keepInvalidTags: true })
            tagify.on('add', ({ detail: { tag, data } }) => { tagify.replaceTag(tag, { value: data.value, id: 1, __isValid: data.__isValid }) })
            return tagify
        })

        await t.run(tagify => { tagify.addTags(['a', 'a']) })
        await expect(t.invalidTags).toHaveCount(1)
        await t.run(tagify => { tagify.removeTags('a') })

        await expect(t.tags).toHaveCount(1)
        await expect(t.invalidTags).toHaveCount(0)
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'a', id: 1 }])
    })

    test('#1683 a kept duplicate that an `edit:updated` listener gives new data is saved once it is no duplicate any more', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, {
            keepInvalidTags: true,
            editTags: { keepInvalid: false },
            callbacks: { 'edit:updated': ({ detail: { index, tagify, data } }) => { tagify.replaceTag(tagify.getTagElms()[index], { ...data, id: 1 }) } },
        }))

        await t.tag('b').dblclick()
        await page.keyboard.press('Backspace')
        await page.keyboard.type('a')
        await page.keyboard.press('Enter')
        await expect(t.invalidTags).toHaveText(['a'])
        await t.run(tagify => { tagify.removeTags(tagify.getTagElms()[0]) })

        await expect(t.tags).toHaveCount(1)
        await expect(t.invalidTags).toHaveCount(0)
        await t.expectTags('a')
    })

    // each row: the setting that refuses "b", and the one that later allows it
    for (const [name, refuses, allows] of [
        ['validate', "tag => tag.value != 'b' || 'no b'", '() => true'],
        ['enforceWhitelist', 'true', 'false'],
        ['pattern', '/a/', '/b/'],
    ])
        test(`#1683 a tag that \`${name}\` refused is checked again, and is valid once \`${name}\` allows it`, async ({ mount }) => {
            const t = await mount('<input>', (el, [name, refuses]) => new Tagify(el, { keepInvalidTags: true, whitelist: ['a'], [name]: eval(refuses) }), [name, refuses])

            await t.run(tagify => { tagify.addTags(['a', 'b']) })
            await expect(t.invalidTags).toHaveText(['b'])
            await t.run((tagify, [name, allows]) => {
                tagify.settings[name] = eval(allows)
                tagify.removeTags('a')
            }, [name, allows])

            await expect(t.tags).toHaveCount(1)
            await expect(t.invalidTags).toHaveCount(0)
            await t.expectTags('b')
        })

    test('#1683 a text that `validate` refuses with `false`, typed in an allowed tag whose edit `replaceTag()` ends, is refused', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { keepInvalidTags: true, validate: ({ value }) => value != 'bx' }))

        await t.tag('b').dblclick()
        await page.keyboard.type('x')
        await t.run(tagify => { tagify.replaceTag(tagify.getTagElms()[1]) })

        await expect(t.invalidTags).toHaveText(['bx'])
        await t.expectTags('a')
    })

    test('#1683 an edit that the app refuses in `edit:beforeUpdate` stays refused', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, {
            keepInvalidTags: true,
            callbacks: { 'edit:beforeUpdate': e => { e.detail.data.__isValid = 'refused by the server' } },
        }))

        await t.tag('a').dblclick()
        await page.keyboard.type('b')
        await page.keyboard.press('Enter')

        await expect(t.invalidTags).toHaveText(['ab'])
        await expect(t.invalidTags).toHaveAttribute('title', 'refused by the server')
        await t.expectTags()
    })

    test('#1683 a tag that the app refused, being edited while another tag is removed, stays refused after Escape', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => {
            const tagify = new Tagify(el, { keepInvalidTags: true })
            tagify.replaceTag(tagify.getTagElms()[1], { value: 'b', __isValid: 'refused by the server' })
            return tagify
        })

        await t.tag('b').dblclick()
        await page.keyboard.type('c')
        await expect(t.tags.last()).toHaveText('bc')
        await t.run(tagify => { tagify.removeTags('a') })
        await expect(t.tags).toHaveCount(1)
        await page.keyboard.press('Escape')

        await expect(t.invalidTags).toHaveText(['b'])
        await expect(t.invalidTags).toHaveAttribute('title', 'refused by the server')
        await t.expectTags()
    })

    test('#1683 a tag that the app refused, once its text is edited, is checked as any other', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => {
            const tagify = new Tagify(el, { keepInvalidTags: true, editTags: { keepInvalid: false } })
            tagify.replaceTag(tagify.getTagElms()[1], { value: 'b', __isValid: 'refused by the server' })
            return tagify
        })
        const edit = async (tag, text) => {
            await tag.dblclick()
            await page.keyboard.press('ControlOrMeta+a')
            await page.keyboard.type(text)
            await page.keyboard.press('Enter')
        }

        await edit(t.tag('b'), 'a')
        await expect(t.invalidTags).toHaveAttribute('title', texts.duplicate)
        await edit(t.tags.first(), 'c')

        await expect(t.invalidTags).toHaveCount(0)
        await t.expectTags('c', 'a')
    })

    test('#1642 a tag that `replaceTag()` marked as refused gets its own `class` and `title` back once the app allows it', async ({ mount }) => {
        const data = { value: 'a', class: 'vip', title: 'The boss' }
        const t = await mount('<input value="b">', (el, data) => {
            const tagify = new Tagify(el, { keepInvalidTags: true })
            tagify.addTags([data])
            tagify.replaceTag(tagify.getTagElms()[1], { ...data, __isValid: 'refused by the server' })
            return tagify
        }, data)

        await expect(t.invalidTags).toHaveAttribute('title', 'refused by the server')
        await expect(t.invalidTags).toHaveClass(/vip/)

        await t.run(tagify => {
            const tagElm = tagify.getTagElms()[1]
            tagify.replaceTag(tagElm, { ...tagify.getSetTagData(tagElm), __isValid: true })
        })

        await expect(t.invalidTags).toHaveCount(0)
        await expect(t.tags.last()).toHaveAttribute('title', 'The boss')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'b' }, data])
    })

    test('#1642 a kept duplicate that became valid can be edited when the field holds `maxTags` tags', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { keepInvalidTags: true, maxTags: 2 }))

        await t.run(tagify => { tagify.addTags('a') })
        await t.tags.first().locator(sel.tagX).click()
        await expect(t.tags).toHaveCount(1)
        await t.run(tagify => { tagify.addTags('b') })

        await t.tag('a').dblclick()
        await t.expectTags('a', 'b') // the start of an edit takes a tag that counts as refused out of the value
        await page.keyboard.type('c')
        await page.keyboard.press('Enter')

        await t.expectTags('ac', 'b')
        await expect(t.invalidTags).toHaveCount(0)
    })

    test('removing a tag makes a tag kept for `maxTags` valid', async ({ mount }) => {
        const t = await mount('<input value="a,b,c,d">', el => new Tagify(el, { maxTags: 3, keepInvalidTags: true }))

        await expect(t.invalidTags).toHaveAttribute('title', texts.exceed)

        await t.tag('a').locator(sel.tagX).click()

        await expect(t.tags).toHaveCount(3)
        await expect(t.invalidTags).toHaveCount(0)
        await t.expectTags('b', 'c', 'd')
    })

    test('#459 editing the original of a kept duplicate makes the duplicate valid', async ({ mount, page }) => {
        const t = await mount('<input>', el => new Tagify(el, { keepInvalidTags: true }))

        await t.run(tagify => { tagify.addTags(['a', 'b', 'a']) })
        await expect(t.invalidTags).toHaveCount(1)

        await t.tags.first().dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('c')
        await page.keyboard.press('Enter')

        await expect(t.invalidTags).toHaveCount(0)
        await t.expectTags('c', 'b', 'a')
    })
})

test('with `createInvalidTags: false` a refused value stays in the input', async ({ mount }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { createInvalidTags: false }))

    await t.type('a')
    await t.press('Enter')

    await t.events()                        // let Tagify finish with the Enter before the input is read
    await expect(t.input).toHaveText('a')
    await t.expectTags('a')
})

test('#1074 with `createInvalidTags: false` a value that does not match `pattern` creates no tag and stays in the input', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { createInvalidTags: false, pattern: /^\d+$/ }))

    await t.watchTags()
    await t.type('abc')
    await t.press('Enter')

    await t.events()                        // let Tagify finish with the Enter before the input is read
    expect(await t.addedTags()).toEqual([])
    await expect(t.input).toHaveText('abc')

    await t.press('ControlOrMeta+a')
    await t.type('123')
    await t.press('Enter')

    await t.expectTags('123')
    expect(await t.addedTags()).toEqual(['123'])
})

test('#1562 with `createInvalidTags: false` a refused value stays in the input when a delimiter is typed after it', async ({ mount }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { createInvalidTags: false }))

    await t.type('a,')

    await t.events()                        // let Tagify finish with the delimiter before the input is read
    await expect(t.input).toHaveText('a')
    await t.expectTags('a')

    // the text is selected, so a key replaces it
    await t.page.keyboard.type('Z')
    await expect(t.input).toHaveText('Z')
})

test('#1562 with `createInvalidTags: false` a refused value does not join the value typed after it', async ({ mount }) => {
    const t = await mount('<input value="red">', el => new Tagify(el, { createInvalidTags: false }))

    await t.type('red,blue,')

    await t.expectTags('red', 'blue')
    await expect(t.input).toHaveText('')
})

// each row: how the refused text is confirmed, the settings besides `createInvalidTags: false`, and the keys
const confirmations = [
    ['Enter', {}, t => t.press('Enter')],
    ['Tab', {}, t => t.press('Tab')],
    ['Enter in the open list, with nothing highlighted', { whitelist: ['redder'], dropdown: { enabled: 1, highlightFirst: false } }, async t => {
        await t.listReady()
        await t.press('Enter')
    }],
    ['Tab in the open list, with nothing highlighted', { whitelist: ['redder'], dropdown: { enabled: 1, highlightFirst: false } }, async t => {
        await t.listReady()
        await t.press('Tab')
    }],
    ['Enter on its highlighted suggestion', { whitelist: ['red'], dropdown: { enabled: 1, highlightFirst: true, includeSelectedTags: true } }, async t => {
        await t.listReady()
        await t.press('Enter')
        // typing waits for the guard of the choice to end
        await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
    }],
]

for (const [key, settings, confirm] of confirmations)
    test(`#1843 with \`createInvalidTags: false\` a value typed after a refused one replaces it, after ${key}`, async ({ mount, page }) => {
        const t = await mount('<input value="red">', (el, settings) => new Tagify(el, { ...settings, createInvalidTags: false }), settings)

        await t.type('red')
        await confirm(t)
        await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
        await expect(t.input).toHaveText('red')

        await page.keyboard.type('blue')
        await expect(t.input).toHaveText('blue')
        await page.keyboard.press('Enter')
        await t.expectTags('red', 'blue')
    })

test('#1843 with `createInvalidTags: false` a value typed after a refused one replaces it in a shadow root too', async ({ mount, page }) => {
    const t = await mount('<div id="host"></div><input>', el => {
        const root = document.querySelector('#host').attachShadow({ mode: 'open' })
        root.innerHTML = '<input value="red">'
        el.remove()
        return new Tagify(root.firstChild, { createInvalidTags: false })
    })

    await t.type('red')
    await t.press('Enter')
    await expect.poll(async () => (await t.events('invalid')).length).toBe(1)

    await page.keyboard.type('blue')
    await expect(t.input).toHaveText('blue')
})

test('#1843 a refused text can be corrected after Enter: an arrow key goes to its end', async ({ mount, page }) => {
    const t = await mount('<input value="red">', el => new Tagify(el, { createInvalidTags: false }))

    await t.type('red')
    await t.press('Enter')
    await expect.poll(() => page.evaluate(() => String(getSelection()))).toBe('red')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.type('dish')
    await page.keyboard.press('Enter')

    await t.expectTags('red', 'reddish')
})

test('#1843 text left in the input is typed on when a suggestion is chosen for a tag, and a listener of "edit:updated" focuses the input', async ({ mount, page }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { addTagOnBlur: false, whitelist: ['banana'], dropdown: { enabled: 1, highlightFirst: true } })
        .on('edit:updated', ({ detail }) => detail.tagify.DOM.input.focus()))

    await t.type('xyz') // matches no suggestion, so the list opens only for the tag
    await t.tag('a').dblclick()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('ban')
    await expect.poll(() => t.run(tagify => tagify.state.dropdown.query)).toBe('ban')
    await t.listReady()
    await page.keyboard.press('Enter')
    await t.expectTags('banana')
    // typing waits for the guard of the choice to end
    await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
    await expect(t.input).toBeFocused()

    await page.keyboard.type('w')
    await expect(t.input).toHaveText('xyzw')
})

// each row: what the user types and does before the switch, and what the input holds once `blue` is typed after it
const refusedAfterEnter = async t => {
    await t.press('Enter')
    await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
}

for (const [when, text, settings, before, typed] of [
    ['a text refused after Enter is still selected', 'red', {}, refusedAfterEnter, 'blue'],
    ['a refused text that ends with a space is still selected, with `trim: false`', 'bad ', { trim: false, blacklist: ['bad '] }, refusedAfterEnter, 'blue'],
    ['a text that is still being typed is not selected', 'red', {}, async () => {}, 'redblue'],
])
    test(`#1843 with \`createInvalidTags: false\`, after a switch to another window and back, ${when}`, async ({ mount, page }) => {
        const t = await mount('<input value="red">', (el, settings) => new Tagify(el, { ...settings, createInvalidTags: false }), settings)

        await t.type(text)
        await before(t)
        // what the browser fires then: the input stays the active element
        await t.input.evaluate(input => {
            input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
            input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
        })
        await page.keyboard.type('blue')

        await expect(t.input).toHaveText(typed)
    })

test('#1843 a refused text leaves the focus where a listener of "invalid" moved it', async ({ mount, page }) => {
    const t = await mount('<input value="a"><input id="next">', el => new Tagify(el, { createInvalidTags: false }).on('invalid', () => document.querySelector('#next').focus()))

    await t.type('a')
    await t.press('Enter')

    await expect.poll(async () => (await t.events('invalid')).length).toBe(1)
    await expect(page.locator('#next')).toBeFocused()
    await page.keyboard.type('Z')
    await expect(page.locator('#next')).toHaveValue('Z')
})

test('#1562 a typed delimiter leaves the focus where a listener of "add" moved it', async ({ mount, page }) => {
    const t = await mount('<input><input id="next">', el => new Tagify(el).on('add', () => document.querySelector('#next').focus()))

    await t.type('a,')

    await t.expectTags('a')
    await expect(page.locator('#next')).toBeFocused()
})

test('#1562 with `createInvalidTags: false` a delimiter typed between an accepted value and a refused one leaves only the refused one', async ({ mount }) => {
    const t = await mount('<input value="a">', el => new Tagify(el, { createInvalidTags: false }))

    await t.type('ba')
    await t.press('ArrowLeft')
    await t.type(',')

    await t.expectTags('a', 'b')
    await expect(t.input).toHaveText('a')
})

// each row: the `delimiters` setting (a function, because a RegExp cannot travel to the page as data), the text pasted, and
// the text that goes back, which is also the value of the field
for (const [delimiters, init, pasted, text] of [
    ['`",| "`', el => new Tagify(el, { createInvalidTags: false, delimiters: ',| ' }), 'a b', 'a,b'],
    ['`/[,;]/`', el => new Tagify(el, { createInvalidTags: false, delimiters: /[,;]/ }), 'a;b', 'a,b'],
    ['`"+"`, which is not a valid RegExp', el => new Tagify(el, { createInvalidTags: false, delimiters: '+' }), 'a+b', 'a+b'],
])
    test(`#1562 several refused values go back to the input joined by one delimiter, with \`delimiters\` ${delimiters}`, async ({ mount }) => {
        const t = await mount(`<input value="${text}">`, init)

        await t.paste(pasted)

        await t.events()                    // let Tagify finish with the paste before the input is read
        await expect(t.input).toHaveText(text)
        await t.expectTags('a', 'b')
    })

// each row: the refused value, the field's value, the settings (a function, because a function setting cannot travel to
// the page as data), how the user gives the value, and the text that goes back to the input, which is not the value
// Tagify refuses
const typedAsIs = [
    ['a duplicate whitelist item chosen from the suggestions, shown by its `tagTextProp`', '[{"value":"u1","name":"John"}]', el => new Tagify(el, {
        createInvalidTags: false, tagTextProp: 'name', whitelist: [{ value: 'u1', name: 'John' }, { value: 'u2', name: 'Jane' }],
        dropdown: { enabled: 0, includeSelectedTags: true, mapValueTo: 'name' },
    }), async t => {
        await t.input.click()
        await t.listReady()
        await t.suggestion('John').click()
    }, 'John'],
    ['a duplicate made by `transformTag`', 'A', el => new Tagify(el, { createInvalidTags: false, transformTag: tagData => { tagData.value = tagData.value.toUpperCase() } }), async t => {
        await t.type('a')
        await t.press('Enter')
    }, 'a'],
]

for (const [refused, value, init, give, text] of typedAsIs)
    test(`with \`createInvalidTags: false\` ${refused} goes back to the input as it was typed`, async ({ mount }) => {
        const t = await mount(`<input value='${value}'>`, init)

        await give(t)

        await t.events()                        // let Tagify finish before the input is read
        await expect(t.input).toHaveText(text)
        expect(await t.run(tagify => tagify.value.length)).toBe(1)
    })

// each row: how a refused value arrives, the field's value, the settings besides `createInvalidTags: false`, the action,
// the text Tagify's input holds afterwards, and the text it holds once `Z` is typed (null when the input has not the
// focus). What the user typed, pasted or chose stays, to be corrected; what came from anywhere else is dropped
const arrivals = [
    ['typed, when the focus leaves the field', 'a', {}, async t => { await t.type('a'); await t.page.locator('#outside').click() }, 'a', null],
    ['pasted', 'a', {}, t => t.paste('a'), 'a', 'aZ'],
    ['chosen from the suggestions', 'a', { whitelist: ['a'], dropdown: { enabled: 0, includeSelectedTags: true } }, async t => {
        await t.input.click()
        await t.listReady()
        await t.suggestion('a').click()
        // the focus comes back to the input from a timer, and typing waits for the guard of the choice to end
        await expect.poll(() => t.run(tagify => !tagify.state.actions.selectOption && document.activeElement == tagify.DOM.input)).toBe(true)
    }, 'a', 'aZ'],
    ['in the initial value', 'a,a', {}, async () => {}, '', null],
    ['written to the field from outside', 'a', {}, async t => {
        await t.original.evaluate(field => { field.value = 'b,b' })
        await t.expectTags('b')
    }, '', null],
    ['chosen by dropdown.selectAll() over `maxTags`', '', { whitelist: ['a', 'b', 'c', 'd', 'e'], maxTags: 2 }, t => t.run(tagify => { tagify.dropdown.selectAll() }), '', null],
    ['given to addTags() with its second parameter', 'a', {}, t => t.run(tagify => { tagify.addTags('a', true) }), '', null],
]

for (const [way, value, settings, arrive, kept, typed] of arrivals)
    test(`with \`createInvalidTags: false\` a refused value ${way} ${kept ? 'stays in the input' : 'is dropped'}`, async ({ mount, page }) => {
        const t = await mount(`<input value="${value}"><button id="outside">outside</button>`, (el, settings) => new Tagify(el, { ...settings, createInvalidTags: false }), settings)

        await arrive(t)

        await t.events()                    // let Tagify finish before the input is read
        await expect(t.input).toHaveText(kept)
        if (typed == null) return

        await page.keyboard.type('Z')
        await expect(t.input).toHaveText(typed)
    })

// each row: the refused value, the field's value, the settings besides `createInvalidTags: false` (`pattern` as a string,
// which travels to the page as data), how the value arrives, the tags afterwards and the tag elements added meanwhile, and
// the value and reason "invalid" gives. The initial value has no row: Tagify binds its listeners after loading it, so no
// event of the load can be heard
const refusals = [
    ['a duplicate typed and confirmed with Enter', 'a', {}, async t => { await t.type('a'); await t.press('Enter') }, ['a'], [], 'a', 'already exists'],
    ['a value that does not match `pattern`', '', { pattern: '^\\d+$' }, async t => { await t.type('abc'); await t.press('Enter') }, [], [], 'abc', 'pattern mismatch'],
    ['a value over `maxTags`', 'a', { maxTags: 1 }, async t => { await t.type('b'); await t.press('Enter') }, ['a'], [], 'b', 'number of tags exceeded'],
    ['a duplicate written to the field from outside', 'a', {}, t => t.original.evaluate(field => { field.value = 'b,b' }), ['b'], ['b'], 'b', 'already exists'],
    ['a duplicate given to addTags()', 'a', {}, t => t.run(tagify => { tagify.addTags('a', true) }), ['a'], [], 'a', 'already exists'],
]

for (const [refused, value, settings, give, tags, added, text, message] of refusals)
    test(`#1605 with \`createInvalidTags: false\` ${refused} fires "invalid" with its reason, and no tag`, async ({ mount, page }) => {
        // recorded through `callbacks`, so that the test reads the event as an app receives it, `tagify` included
        const t = await mount(`<input value="${value}">`, (el, settings) => {
            window.refusals = []

            return new Tagify(el, { ...settings, createInvalidTags: false, callbacks: { invalid: ({ detail }) =>
                window.refusals.push({ value: detail.data.value, message: detail.message, keys: Object.keys(detail).sort() }) } })
        }, settings)

        await t.watchTags()
        await give(t)

        await t.events()                    // let Tagify finish before the events are read
        await t.expectTags(...tags)
        expect(await t.addedTags()).toEqual(added)
        expect(await page.evaluate(() => window.refusals)).toEqual([{ value: text, message, keys: ['data', 'message', 'tagify'] }])
    })

test.describe('`skipInvalid`', () => {
    test('#1303 with an enforced whitelist, a refused value never becomes a tag element and fires no "invalid"', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { skipInvalid: true, enforceWhitelist: true, whitelist: ['a'] }))

        await t.watchTags()
        await t.type('zzz')
        await t.press('Enter')
        await t.run(tagify => { tagify.addTags(['a', 'zzz']) })

        await t.expectTags('a')
        expect(await t.addedTags()).toEqual(['a'])
        expect(await t.events('invalid')).toEqual([])
    })

    test('the third parameter of addTags() skips a refused value', async ({ mount }) => {
        const t = await mount('<input value="a">')

        await t.watchTags()
        await t.run(tagify => { tagify.addTags('a', false, true) })

        expect(await t.events('invalid')).toEqual([])
        expect(await t.addedTags()).toEqual([])

        await t.run(tagify => { tagify.addTags(['a', 'b'], false, true) })

        await t.expectTags('a', 'b')
        expect(await t.addedTags()).toEqual(['b'])
    })
})

test.describe('`validate`', () => {
    test('#702 a string returned by `validate` refuses the tag, with the string as the reason', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { validate: d => /^\d{2}\/\d{2}$/.test(d.value) || 'bad date' }))

        await t.type('12/24')
        await t.press('Enter')
        await t.expectTags('12/24')
        await t.forgetEvents()

        await t.type('foo')
        await t.press('Enter')

        await expect(t.invalidTags).toHaveText(['foo'])
        await expect(t.invalidTags).toHaveAttribute('title', 'bad date')
        expect(await invalids(t)).toEqual([['foo', 'bad date']])
        await expect(t.tags).toHaveCount(1)
        await t.expectTags('12/24')
    })

    // each row: what `validate` returns, whether "x" is accepted, and the reason it gives (only a string gives one)
    const results = [
        ['true', el => new Tagify(el, { keepInvalidTags: true, validate: () => true }), true],
        ['false', el => new Tagify(el, { keepInvalidTags: true, validate: () => false }), false],
        ['a string', el => new Tagify(el, { keepInvalidTags: true, validate: () => 'nope' }), false, 'nope'],
    ]

    for (const [result, init, accepted, reason] of results)
        test(`with \`keepInvalidTags\`, \`validate\` returning ${result} decides whether the tag is valid`, async ({ mount }) => {
            const t = await mount('<input>', init)

            await t.run(tagify => { tagify.addTags('x') })

            if (accepted) {
                await t.expectTags('x')
                expect(await t.events('invalid')).toEqual([])
                return
            }

            await expect(t.invalidTags).toHaveText(['x'])
            await expect(t.invalidTags).toHaveAttribute('aria-invalid', 'true')
            await t.expectTags()
            expect(await t.events('invalid')).toHaveLength(1)

            if (reason) {
                await expect(t.invalidTags).toHaveAttribute('title', reason)
                expect(await invalids(t)).toEqual([['x', reason]])
            }
        })
})

test.describe('`transformTag`', () => {
    test('a value that `transformTag` empties is refused as empty and removed', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { transformTag: tag => { if (isNaN(new Date(tag.value))) tag.value = '' } }))

        await t.type('foo')
        await t.press('Enter')

        expect(await invalids(t)).toEqual([['', texts.empty]])
        await expect(t.tags).toHaveCount(0)
        await t.expectTags()
    })

    test('#932 a value that `transformTag` turns into a duplicate is refused as a duplicate', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { transformTag: d => { d.value = d.value.replace(/ +/g, '') } }))

        await t.type('123')
        await t.press('Enter')
        await t.expectTags('123')
        await t.forgetEvents()

        await t.type('1 2 3')
        await t.press('Enter')

        expect(await invalids(t)).toEqual([['123', texts.duplicate]])
        await expect(t.tags).toHaveCount(1)
        await t.expectTags('123')
    })
})

test('#174 the blacklist ignores case', async ({ mount }) => {
    const t = await mount('<input>', el => new Tagify(el, { blacklist: ['foo'], keepInvalidTags: true }))

    await t.run(tagify => { tagify.addTags('FOO') })

    expect(await invalids(t)).toEqual([['FOO', texts.notAllowed]])
    await expect(t.invalidTags).toHaveText(['FOO'])
    await t.expectTags()
})

// each row: the `dropdown.caseSensitive` setting, the tags after "A" is added, and the "invalid" events
for (const [caseSensitive, tags, refused] of [
    [false, ['a'], [['A', texts.duplicate]]],
    [true, ['a', 'A'], []],
])
    test(`a duplicate that differs in case is refused unless \`dropdown.caseSensitive\` is on (${caseSensitive})`, async ({ mount }) => {
        const t = await mount('<input value="a">', (el, caseSensitive) => new Tagify(el, { dropdown: { caseSensitive } }), caseSensitive)

        await t.run(tagify => { tagify.addTags('A') })

        await t.expectTags(...tags)
        expect(await invalids(t)).toEqual(refused)
    })

test.describe('an enforced whitelist', () => {
    test('#818 a value of the initial value outside it is kept marked', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input value="a,b,x">', el => new Tagify(el, { enforceWhitelist: true, whitelist: ['a', 'b'], keepInvalidTags: true }))

        await page.clock.runFor(2000)

        await expect(t.tags).toHaveCount(3)
        await expect(t.invalidTags).toHaveText(['x'])
        await expect(t.invalidTags).toHaveAttribute('aria-invalid', 'true')
        await expect(t.invalidTags).toHaveAttribute('title', texts.notAllowed)
        await t.expectTags('a', 'b')
    })

    test('#736 a typed value that matches only the `name` of an item is refused and removed when the field loses focus', async ({ mount, page }) => {
        const t = await mount('<input><button>outside</button>', el => new Tagify(el, {
            enforceWhitelist: true,
            whitelist: [{ value: 'a', name: 'A' }, { value: 'b', name: 'B' }],
        }))

        await t.input.click()
        await t.type('ABC')
        await page.getByRole('button', { name: 'outside' }).click()

        await expect(t.invalidTags).toHaveText(['ABC'])
        expect(await invalids(t)).toEqual([['ABC', texts.notAllowed]])
        await expect(t.tags).toHaveCount(0)
        await t.expectTags()
        await expect(t.input).toHaveText('')
    })

    test('a tag gets the properties of its whitelist item, from the initial value, typed and from addTags()', async ({ mount }) => {
        const t = await mount('<input value="c">', el => new Tagify(el, {
            enforceWhitelist: true,
            whitelist: [{ value: 'a', id: 1 }, { value: 'b', id: 2 }, { value: 'c', id: 3 }],
        }))

        await t.type('a')
        await t.press('Enter')
        await t.expectTags('c', 'a')                // the typed tag first, so that the order is known
        await t.run(tagify => { tagify.addTags('b') })

        const expected = [{ value: 'c', id: 3 }, { value: 'a', id: 1 }, { value: 'b', id: 2 }]

        await t.expectTags('c', 'a', 'b')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual(expected)
        expect(JSON.parse(await t.original.inputValue())).toEqual(expected)
    })

    test('#129 a chosen suggestion whose whitelist value ends with a space stays a valid tag', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', el => new Tagify(el, { enforceWhitelist: true, whitelist: ['Test '], dropdown: { enabled: 1 } }))

        await t.type('Te')
        await t.listReady()
        await t.suggestion('Test').click()
        await page.clock.runFor(1500)

        await expect(t.tags).toHaveCount(1)
        await expect(t.invalidTags).toHaveCount(0)
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: 'Test' }])
    })
})

test('#154 a value refused for `maxTags` is valid once there is room, and the whitelist is left unchanged', async ({ mount, page }) => {
    await page.clock.install()

    const t = await mount('<input>', el => {
        window.whitelist = [{ value: 'A', code: 'a' }, { value: 'B', code: 'b' }]

        return new Tagify(el, { maxTags: 1, whitelist: window.whitelist })
    })

    await t.run(tagify => { tagify.addTags('A') })
    await t.run(tagify => { tagify.addTags('B') })
    expect(await invalids(t)).toEqual([['B', texts.exceed]])
    await expect(t.tags).toHaveCount(1)

    await t.run(tagify => { tagify.removeTags('A') })
    await expect(t.tags).toHaveCount(0)

    await t.run(tagify => { tagify.addTags('B') })
    await page.clock.runFor(1500)

    await t.expectTags('B')
    await expect(t.invalidTags).toHaveCount(0)
    expect(await page.evaluate(() => window.whitelist)).toEqual([{ value: 'A', code: 'a' }, { value: 'B', code: 'b' }])
})

test.describe('an edited tag, with `editTags.keepInvalid: false`', () => {
    test('#842 that does not match `pattern` leaves edit mode, marked with the reason', async ({ mount, page }) => {
        const t = await mount('<input value="123">', el => new Tagify(el, { keepInvalidTags: true, pattern: /^\d+$/, editTags: { clicks: 2, keepInvalid: false } }))
        const tag = t.tags.first()

        await tag.dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('abc')
        await page.keyboard.press('Enter')

        await expect(tag).not.toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await expect(tag.locator(sel.tagText)).toHaveText('abc')
        await expect(tag).toHaveClass(new RegExp(sel.tagNotAllowed.slice(1)))
        await expect(tag).toHaveAttribute('title', texts.pattern)
        await t.expectTags()
        expect(await invalids(t)).toEqual([['abc', texts.pattern]])
    })

    test('#832 that was kept for `maxTags` leaves edit mode, still marked with the reason', async ({ mount, page }) => {
        const t = await mount('<input value="a,b,c,d">', el => new Tagify(el, { maxTags: 3, keepInvalidTags: true, editTags: { clicks: 2, keepInvalid: false } }))
        const tag = t.tags.nth(3)

        await expect(tag).toHaveAttribute('title', texts.exceed)

        await tag.dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('e')
        await page.keyboard.press('Enter')

        await expect(tag).not.toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        await expect(tag.locator(sel.tagText)).toHaveText('e')
        await expect(tag).toHaveClass(new RegExp(sel.tagNotAllowed.slice(1)))
        await expect(tag).toHaveAttribute('title', texts.exceed)
        await t.expectTags('a', 'b', 'c')
        expect(JSON.parse(await t.original.inputValue())).toHaveLength(3)
    })

    test('that was kept for `maxTags` fires "invalid" with the reason "number of tags exceeded"', async ({ mount, page }) => {
        const t = await mount('<input value="a,b,c,d">', el => new Tagify(el, { maxTags: 3, keepInvalidTags: true, editTags: { clicks: 2, keepInvalid: false } }))
        const tag = t.tags.nth(3)

        await expect(tag).toHaveAttribute('title', texts.exceed)
        await t.forgetEvents()

        await tag.dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('e')
        await page.keyboard.press('Enter')

        await expect(tag).not.toHaveClass(new RegExp(sel.tagEditing.slice(1)))
        expect(await invalids(t)).toEqual([['e', texts.exceed]])
    })
})

test('#474 replaceTag() with `__isValid` set to a reason marks the tag and takes it out of the value', async ({ mount }) => {
    const t = await mount('<input value="foo">')

    await t.run(tagify => {
        const tagElm = tagify.getTagElms()[0]

        tagify.replaceTag(tagElm, { ...tagify.getSetTagData(tagElm), __isValid: 'not on server' })
    })

    await expect(t.tags).toHaveCount(1)
    await expect(t.invalidTags).toHaveCount(1)
    await expect(t.invalidTags).toHaveAttribute('title', 'not on server')
    await expect(t.invalidTags).toHaveAttribute('aria-invalid', 'true')
    await t.expectTags()
    await expect(t.original).toHaveValue('')
})

test('a refused text is marked in the input while it is typed, and Enter shows it as a tag for a moment', async ({ mount }) => {
    const t = await mount('<input value="a">')
    const invalidInput = new RegExp(sel.inputInvalid.slice(1))

    await t.type('a')

    await expect(t.input).toHaveClass(invalidInput)
    await expect(t.input).toHaveText('a')

    await t.watchTags()
    await t.press('Enter')

    await expect(t.input).toHaveText('')
    await expect(t.input).not.toHaveClass(invalidInput)
    expect(await t.addedTags()).toEqual(['a'])
    await expect(t.tags).toHaveCount(1)
    await t.expectTags('a')
})

test.describe('the `data-blacklist` and `data-whitelist` attributes', () => {
    test('`data-blacklist` refuses its values', async ({ mount }) => {
        const t = await mount('<input data-blacklist="x,y">')

        await t.run(tagify => { tagify.addTags('x'); tagify.addTags('y'); tagify.addTags('z') })

        await t.expectTags('z')
        expect(await invalids(t)).toEqual([['x', texts.notAllowed], ['y', texts.notAllowed]])
    })

    test('`data-whitelist` is the whitelist, which `enforceWhitelist` enforces', async ({ mount }) => {
        const t = await mount('<input data-whitelist="x,y">', el => new Tagify(el, { enforceWhitelist: true }))

        await t.run(tagify => { tagify.addTags('x'); tagify.addTags('z') })

        expect(await t.run(tagify => tagify.settings.whitelist)).toEqual(['x', 'y'])
        await t.expectTags('x')
        expect(await invalids(t)).toEqual([['z', texts.notAllowed]])
    })

    // each row: the attribute's value, the settings, and the items it gives
    const lists = [
        ['a,b c', { delimiters: ',| ' }, ['a', 'b', 'c']],
        ['a, b', { delimiters: ',| ' }, ['a', 'b']],
        ['a, b,,', {}, ['a', 'b']],
        ['a, b', { trim: false }, ['a', ' b']],
        ['a,b', { delimiters: null }, ['a,b']],
        ['a,null b', { delimiters: null }, ['a,null b']],
        ['a,b', { delimiters: '' }, ['a,b']],
        ['a+b', { delimiters: '+' }, ['a', 'b']], // not a valid RegExp, so it is used as text
        ['a,b', { mode: 'mix' }, ['a', 'b']],
        ['a,b;c', { mode: 'mix', delimiters: ',|;' }, ['a', 'b', 'c']],
    ]

    for (const [value, settings, items] of lists)
        test(`#1566 "${value}" with ${JSON.stringify(settings)} gives ${JSON.stringify(items)}`, async ({ mount }) => {
            const t = await mount(`<input data-whitelist="${value}" data-blacklist="${value}">`, (el, settings) => new Tagify(el, settings), settings)

            expect(await t.run(({ settings: { whitelist, blacklist } }) => ({ whitelist, blacklist }))).toEqual({ whitelist: items, blacklist: items })
        })

    test('#1566 the attributes replace the `whitelist` and `blacklist` settings', async ({ mount }) => {
        const t = await mount('<input data-whitelist="a,b" data-blacklist="c">', el => new Tagify(el, { whitelist: ['x'], blacklist: ['y'] }))

        expect(await t.run(({ settings: { whitelist, blacklist } }) => ({ whitelist, blacklist }))).toEqual({ whitelist: ['a', 'b'], blacklist: ['c'] })
    })

    test('#1566 `data-blacklist` refuses a value written after a comma and a space', async ({ mount }) => {
        const t = await mount('<input data-blacklist=".NET, PHP">')

        await t.run(tagify => { tagify.addTags('PHP') })

        await t.expectTags()
        expect(await invalids(t)).toEqual([['PHP', texts.notAllowed]])
    })
})
