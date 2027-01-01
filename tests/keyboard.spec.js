import { test, expect, sel, UNDO, REDO, ALL_UNDO_KEYS } from './support/fixtures'

const active = new RegExp(sel.dropdownItemActive.slice(1))

// For 100 ms after the list closed, Tagify still counts it as open, so the tests that depend on the time between keys
// stop the clock of the page (t.pauseClock()) and move it with `page.clock.runFor()`

test.describe('the Tab key', () => {
    test('#1480 moves to the next field when nothing is typed', async ({ mount, page }) => {
        const t = await mount('<input><button>next</button>')

        await t.input.click()
        await t.press('Tab')

        await t.expectTags()
        await expect(page.getByRole('button', { name: 'next' })).toBeFocused()
    })

    test('#1475 adds the typed text and keeps the focus, every time', async ({ mount }) => {
        const t = await mount('<input><button>next</button>')

        await t.type('abc')
        await t.press('Tab')
        await t.expectTags('abc')
        await expect(t.input).toBeFocused()

        await t.type('def')
        await t.press('Tab')
        await t.expectTags('abc', 'def')
        await expect(t.input).toBeFocused()
    })

    test('#1826 completes and then adds a number of the whitelist', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: [10, 200], dropdown: { enabled: 1 } }))

        await t.type('1')
        await expect(t.suggestion('10')).toBeVisible()
        await t.listReady()
        await t.press('Tab')
        await t.expectTags()
        await t.press('Tab')

        await t.expectTags('10')
    })
})

// Tagify asks the `beforeKeyDown` hook before it handles a key, and the hook answers with a promise. What the key
// would do by itself (a line break for Enter, moving the focus for Tab) must not depend on when that answer comes
test.describe('the `beforeKeyDown` hook', () => {
    // each row: what the hook does, as the body of a function that returns its promise
    const hooks = {
        'resolves at once': 'return Promise.resolve()',
        'resolves after 20 ms': 'return new Promise(resolve => setTimeout(resolve, 20))',
        'rejects': 'return Promise.reject()',
    }

    const withHook = (el, { body, settings }) => new Tagify(el, { ...settings, hooks: { beforeKeyDown: new Function(body) } })

    for (const [what, body] of Object.entries(hooks).filter(([what]) => what != 'rejects')) {
        test(`when it ${what}, Enter adds the typed text once`, async ({ mount }) => {
            const t = await mount('<input value="a">', withHook, { body })

            await t.type('foo')
            await t.press('Enter')

            await t.expectTags('a', 'foo')
            expect(await t.events('add', 'invalid')).toEqual([{ type: 'add', data: { value: 'foo' } }])
            await expect(t.input.locator('br')).toHaveCount(0)
        })

        test(`when it ${what}, Tab completes the highlighted suggestion and keeps the focus`, async ({ mount }) => {
            const t = await mount('<input><button>next</button>', withHook, { body, settings: { whitelist: ['apple', 'banana'] } })

            await t.type('ap')
            await expect(t.suggestion('apple')).toBeVisible()
            await t.press('Tab')

            await expect(t.input).toHaveText('apple')
            await expect(t.input).toBeFocused()
            await t.expectTags()
        })
    }

    for (const key of ['Enter', 'Tab'])
        test(`when it rejects, ${key} does nothing: no tag, and the typed text and the focus stay`, async ({ mount }) => {
            const t = await mount('<input value="a"><button>next</button>', withHook, { body: hooks.rejects })

            await t.type('foo')
            await t.press(key)

            expect(await t.events('add', 'invalid')).toEqual([])
            await expect(t.input).toHaveText('foo')
            await expect(t.input).toBeFocused()
            await t.expectTags('a')
            // the "keydown" event still fired for each key: the three typed characters, and the key itself
            expect(await t.events('keydown')).toHaveLength(4)
        })

    // each row: the field, the key the hook rejects, what is typed first, and the tags that must stay
    const rejected = [
        ['<input value="a,b">', 'Backspace', '', ['a', 'b']],
        ['<input>', 'Escape', 'abc', []],
    ]

    for (const [html, key, typed, tags] of rejected)
        test(`when it rejects ${key} only, ${key} does nothing`, async ({ mount }) => {
            const t = await mount(html, (el, key) => new Tagify(el, { hooks: { beforeKeyDown: e => e.key == key ? Promise.reject() : Promise.resolve() } }), key)

            await t.input.click()
            if (typed) await t.type(typed)
            await t.press(key)

            await expect(t.input).toBeFocused()
            await expect(t.input).toHaveText(typed)
            await t.expectTags(...tags)
            expect(await t.events('add', 'remove')).toEqual([])
        })

    for (const key of ['ArrowDown', 'Enter'])
        test(`when it rejects ${key} in an open list, the key does nothing and nothing is thrown`, async ({ mount }) => {
            const t = await mount('<input>', (el, key) => new Tagify(el, {
                whitelist: ['apple', 'banana'],
                dropdown: { enabled: 0 },
                hooks: { beforeKeyDown: e => e.key == key ? Promise.reject() : Promise.resolve() },
            }), key)

            await t.input.click()
            await expect(t.suggestion('apple')).toHaveClass(active)
            await t.listReady()
            await t.press(key)

            await expect(t.suggestion('apple')).toHaveClass(active)
            await t.expectTags()
            expect(await t.events('add')).toEqual([])
        })
})

// For a moment after the suggestions closed, Tagify still believes they are open and leaves Enter to them.
// Enter then works through the line break it makes, so that line break must not be prevented in that moment.
// The clock is paused so that the second Enter always comes in that moment, however fast the machine is
test('values typed and confirmed one right after the other, with suggestions opening and closing, are all added', async ({ mount, page }) => {
    await page.clock.install()

    const t = await mount('<input>', el => new Tagify(el, { whitelist: ['apple', 'apricot', 'banana', 'bandana'] }))

    await t.pauseClock()

    for (const value of ['apple', 'banana']) {
        await t.type(value)
        await page.clock.runFor(10)
        await t.press('Enter')
        await page.clock.runFor(10)
    }

    await t.resumeClock()
    await t.expectTags('apple', 'banana')
})

test.describe('Tab and Enter with suggestions', () => {
    test('#1475 #121 Tab adds the typed text and keeps the focus, and on an empty input moves to the next field', async ({ mount, page }) => {
        const t = await mount('<input><input id="next">')

        await t.type('abc')
        await t.press('Tab')
        await t.expectTags('abc')
        await expect(t.input).toBeFocused()

        await t.type('def')
        await t.press('Tab')
        await t.expectTags('abc', 'def')
        await expect(t.input).toBeFocused()

        await t.press('Tab')
        await expect(page.locator('#next')).toBeFocused()
        await t.expectTags('abc', 'def')
    })

    test('#1331 Enter adds the typed text, empties the input and leaves no tag in edit mode', async ({ mount, page }) => {
        const messages = []

        page.on('console', message => messages.push(message.text()))

        const t = await mount('<input>')

        await t.type('abc')
        await t.press('Enter')

        await t.expectTags('abc')
        await expect(t.input).toHaveText('')
        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
        expect(messages.filter(text => text.includes('Cannot find element in Tag template'))).toEqual([])
    })

    for (const [how, settings] of [['by default', {}], ['with `autoComplete.tabKey: true`', { autoComplete: { tabKey: true } }]])
        test(`#1276 #90 ${how}, Tab on a highlighted suggestion completes the text, and a second Tab adds the tag, keeping the focus`, async ({ mount, page }) => {
            await page.clock.install()

            const t = await mount('<input><input id="next">', (el, settings) => new Tagify(el, { whitelist: ['javascript'], ...settings }), settings)

            await t.pauseClock()
            await t.type('ja')
            await page.clock.runFor(50)
            await expect(t.input).toHaveAttribute('data-suggest', 'vascript')
            await expect(t.suggestion('javascript')).toHaveClass(active)
            await t.listReady()

            await t.press('Tab')
            await page.clock.runFor(150)
            await expect(t.input).toHaveText('javascript')
            await expect(t.tags).toHaveCount(0)
            await expect(t.dropdown).toHaveCount(0)
            await expect(t.input).toBeFocused()

            await t.press('Tab')
            await page.clock.runFor(150)
            await expect(t.input).toBeFocused()

            await t.resumeClock()
            await t.expectTags('javascript')
            await expect(t.input).toBeFocused()
        })

    test('Enter right after Tab completed a suggestion adds it', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['apple', 'banana'] }))

        await t.pauseClock()
        await t.type('ap')
        await page.clock.runFor(50)
        await t.listReady()
        await t.press('Tab')
        await expect(t.input).toHaveText('apple')
        await page.clock.runFor(50)
        await t.press('Enter')
        await page.clock.runFor(300)

        await t.resumeClock()
        await t.expectTags('apple')
    })

    // each row: what the user does after Tab completed `ap` to `apple`, and the tags it gives
    const afterCompletion = [
        ['typing more and pressing Enter', ['applepie'], async t => {
            await t.type('pie')
            await t.press('Enter')
        }],
        ['typing more and pressing Tab', ['applepie'], async t => {
            await t.type('pie')
            await t.press('Tab')
        }],
        ['typing more, a delimiter, and another tag', ['applepie', 'foo'], async t => {
            await t.type('pie,foo')
            await t.press('Enter')
        }],
        ['deleting the text and typing another', ['foo'], async t => {
            await t.press('ControlOrMeta+a')
            await t.press('Backspace')
            await t.type('foo')
            await t.press('Enter')
        }],
        ['deleting the text and pressing Enter', [], async t => {
            await t.press('ControlOrMeta+a')
            await t.press('Backspace')
            await t.press('Enter')
        }],
        ['deleting the text and pressing Tab, which leaves the field,', [], async t => {
            await t.press('ControlOrMeta+a')
            await t.press('Backspace')
            await t.press('Tab')
            await expect(t.page.locator('#next')).toBeFocused()
        }],
        ['leaving the field, returning and pressing Enter', ['apple'], async t => {
            await t.input.blur()
            await t.expectTags('apple')
            await t.press('Enter')
        }],
    ]

    for (const [how, tags, act] of afterCompletion)
        test(`#1512 after Tab completed a suggestion, ${how} adds ${tags.join(' and ') || 'nothing'}`, async ({ mount }) => {
            const t = await mount('<input><input id="next">', el => new Tagify(el, { whitelist: ['apple', 'banana'] }))

            await t.type('ap')
            await expect(t.suggestion('apple')).toHaveClass(active)
            await t.listReady()
            await t.press('Tab')
            await expect(t.input).toHaveText('apple')
            await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)

            await act(t)

            // a refused tag fires "add" too, so this also sees a duplicate that is shown only for a moment
            expect((await t.events('add')).map(event => event.data.value)).toEqual(tags)
            await t.expectTags(...tags)
        })

    test('#1512 with `enforceWhitelist`, a completed suggestion edited to a text outside the whitelist is refused, and the suggestion is not added', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['apple', 'banana'], enforceWhitelist: true }))

        await t.type('ap')
        await expect(t.suggestion('apple')).toHaveClass(active)
        await t.listReady()
        await t.press('Tab')
        await expect(t.input).toHaveText('apple')
        await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)

        await t.type('pie')
        await t.press('Enter')

        expect((await t.events('invalid')).map(event => event.data.value)).toEqual(['applepie'])
        await t.expectTags()
    })

    // each row: what is special about the suggestion, how the field is created, what is typed, the text Tab completes, and
    // the tag it gives
    const completedItems = [
        ['whose `mapValueTo` function gives another text', (el, enforceWhitelist) => new Tagify(el, {
            enforceWhitelist, whitelist: [{ value: 'foo', email: 'foo@a.com' }], dropdown: { mapValueTo: item => 'To:' + item.email },
        }), 'fo', 'To:foo@a.com', { value: 'foo', email: 'foo@a.com' }],
        ['whose `mapValueTo` property is another text', (el, enforceWhitelist) => new Tagify(el, {
            enforceWhitelist, whitelist: [{ value: 'foo', email: 'foo@a.com' }], dropdown: { mapValueTo: 'email' },
        }), 'fo', 'foo@a.com', { value: 'foo', email: 'foo@a.com' }],
        ['with a delimiter in its value', (el, enforceWhitelist) => new Tagify(el, {
            enforceWhitelist, whitelist: ['Paris, France'],
        }), 'pa', 'Paris, France', { value: 'Paris, France' }],
    ]

    for (const enforceWhitelist of [false, true])
        for (const [what, init, typed, completed, tag] of completedItems)
            test(`#1579 with \`enforceWhitelist: ${enforceWhitelist}\`, leaving the field after Tab completed a suggestion ${what} adds the suggestion`, async ({ mount }) => {
                const t = await mount('<input>', init, enforceWhitelist)

                await t.type(typed)
                await expect(t.suggestions.first()).toHaveClass(active)
                await t.listReady()
                await t.press('Tab')
                await expect(t.input).toHaveText(completed)
                await t.input.blur()

                // a refused tag fires "add" too
                expect((await t.events('add')).map(event => event.data)).toEqual([tag])
                expect(await t.run(tagify => tagify.getCleanValue())).toEqual([tag])
            })

    test('#1579 leaving the field after the text that Tab completed was edited adds the typed text', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['apple'] }))

        await t.type('ap')
        await expect(t.suggestion('apple')).toHaveClass(active)
        await t.listReady()
        await t.press('Tab')
        await expect(t.input).toHaveText('apple')
        await t.type('pie')
        await t.input.blur()

        await t.expectTags('applepie')
    })

    // each row: an edit that leaves the completed text as it was
    for (const [how, keys] of [['a space', ['Space']], ['a letter typed and deleted', ['x', 'Backspace']]])
        test(`#1512 after Tab completed a suggestion to its \`mapValueTo\` text, ${how} and Enter add the suggestion`, async ({ mount }) => {
            const t = await mount('<input>', el => new Tagify(el, {
                whitelist: [{ value: 'foo', email: 'foo@a.com' }],
                dropdown: { mapValueTo: item => 'To:' + item.email },
            }))

            await t.type('fo')
            await expect(t.suggestions.first()).toHaveClass(active)
            await t.listReady()
            await t.press('Tab')
            await expect(t.input).toHaveText('To:foo@a.com')
            await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)

            for (const key of keys) await t.press(key)
            await t.press('Enter')

            await t.expectTags('foo')
        })

    test('#1512 Tab on a suggestion with no `mapValueTo` text completes nothing, and Enter adds the typed text', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['apple'], dropdown: { mapValueTo: item => item.nickname } }))

        await t.type('ap')
        await expect(t.suggestions.first()).toHaveClass(active)
        await t.listReady()
        await t.press('Tab')
        await t.press('Escape')
        await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)
        await t.press('Enter')

        await t.expectTags('ap')
    })

    test('#1348 Tab in a field whose list opened on the click throws nothing', async ({ mount }) => {
        const t = await mount('<input><button>next</button>', el => new Tagify(el, { whitelist: ['a', 'b'], dropdown: { enabled: 0 } }))

        await t.input.click()
        await expect(t.suggestions).toHaveCount(2)
        await t.listReady()
        await t.press('Tab')

        // the fixture fails the test on an uncaught error; this waits until Tagify's delayed work has run
        await t.events()
    })

    test('#638 Tab with no highlighted suggestion and nothing typed adds nothing and moves to the next field', async ({ mount, page }) => {
        const t = await mount('<input><button>next</button>', el => new Tagify(el, {
            whitelist: [{ value: 'aaa' }, { value: 'bbb' }],
            dropdown: { enabled: 0, highlightFirst: false },
        }))

        await t.input.focus()
        await expect(t.suggestions).toHaveCount(2)
        await expect(t.dropdown.locator(sel.dropdownItemActive)).toHaveCount(0)
        await t.listReady()
        await page.keyboard.press('Tab')

        await expect(page.getByRole('button', { name: 'next' })).toBeFocused()
        await expect(t.input).toHaveText('')
        expect(await t.run(tagify => tagify.value)).toEqual([])
        expect(await t.events('add')).toEqual([])
        await t.expectTags()
    })

    test('#1814 Tab with no highlighted suggestion adds the typed text and keeps the focus', async ({ mount }) => {
        const t = await mount('<input><button>next</button>', el => new Tagify(el, { whitelist: ['apple', 'banana'], dropdown: { highlightFirst: false } }))

        await t.type('ap')
        await expect(t.suggestion('apple')).toBeVisible()
        await t.listReady()
        await t.press('Tab')

        await t.expectTags('ap')
        await expect(t.input).toBeFocused()
        expect(await t.events('blur')).toEqual([])
    })

    test('#733 Tab on a suggestion with "<" and ">" completes its exact text, and Enter adds it', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: ['aa', 'bb (b)', 'cc <c>', 'dd <', 'ee >', 'ff <>'],
            dropdown: { enabled: 1, highlightFirst: false },
        }))

        await t.pauseClock()
        await t.type('cc')
        await page.clock.runFor(50)
        await t.listReady()
        await t.press('ArrowDown')
        await expect(t.suggestion('cc <c>')).toHaveClass(active)

        await t.press('Tab')
        await page.clock.runFor(150)
        expect(await t.input.evaluate(input => [input.textContent, input.children.length])).toEqual(['cc <c>', 0])

        await t.press('Enter')
        await t.resumeClock()
        await t.expectTags('cc <c>')
    })

    test('#732 with `mapValueTo`, Tab completes the mapped text, and Enter adds the item with its value', async ({ mount, page }) => {
        await page.clock.install()

        const t = await mount('<input>', el => new Tagify(el, {
            tagTextProp: 'name',
            whitelist: [{ value: '100', name: 'Italy' }, { value: '200', name: 'France' }],
            dropdown: { enabled: 1, mapValueTo: 'name', searchKeys: ['name'], highlightFirst: true },
        }))

        await t.pauseClock()
        await t.type('it')
        await page.clock.runFor(50)
        await expect(t.suggestions.first()).toHaveClass(active)
        await t.listReady()

        await t.press('Tab')
        await page.clock.runFor(150)
        await expect(t.input).toHaveText('Italy')

        await t.press('Enter')
        await t.resumeClock()
        await expect(t.tags).toHaveText(['Italy'])
        await expect(t.original).toHaveValue('[{"value":"100","name":"Italy"}]')
        expect(await t.run(tagify => tagify.getCleanValue())).toEqual([{ value: '100', name: 'Italy' }])
    })

    // each row: how the suggestion `bb` becomes the one ArrowRight adds
    const toBB = [
        ['typed', async t => {
            await t.type('b')
            await expect(t.suggestions).toHaveText(['bb'])
            await t.listReady()
        }],
        ['highlighted with ArrowDown', async t => {
            await t.input.click()
            await expect(t.suggestion('aa')).toHaveClass(active)
            await t.listReady()
            await t.press('ArrowDown')
        }],
    ]

    for (const [how, reach] of toBB)
        test(`#1351 with \`autoComplete.rightKey\`, ArrowRight adds the suggestion ${how}, once`, async ({ mount }) => {
            const t = await mount('<input>', el => new Tagify(el, {
                autoComplete: { rightKey: true },
                whitelist: ['aa', 'bb', 'cc'],
                dropdown: { enabled: 0, highlightFirst: true },
            }))

            await reach(t)
            await expect(t.suggestion('bb')).toHaveClass(active)
            await t.press('ArrowRight')

            await t.expectTags('bb')
            await expect(t.input).toHaveText('')
            expect(await t.events('add')).toEqual([{ type: 'add', data: { value: 'bb' } }])
        })

    test('#1251 #1103 with `dropdown.position: "manual"`, Enter and Tab add the typed text', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['a'], dropdown: { position: 'manual', enabled: 0 } }))

        await t.type('foo')
        await t.press('Enter')
        await t.expectTags('foo')

        await t.type('bar')
        await t.press('Tab')
        await t.expectTags('foo', 'bar')
    })

    // each row: what is special, the settings, and what the user does after typing `J`, which opens the list
    const nothingHighlighted = [
        ['', {}],
        [' and a slow `beforeKeyDown` hook', { slowHook: true }],
        [' and `dropdown.enabled: 0`', { dropdown: { enabled: 0, highlightFirst: false } }],
        [', once typing on redrew the list without its highlight', {}, async t => {
            await t.press('ArrowDown')
            await expect(t.suggestion('Java')).toHaveClass(active)
            await t.type('a')
            await expect(t.dropdown.locator(sel.dropdownItemActive)).toHaveCount(0)
        }, 'Ja'],
        [', right after Escape closed the list', {}, t => t.press('Escape')],
    ]

    for (const [how, settings, act, tag = 'J'] of nothingHighlighted)
        test(`#1814 with \`addTagOn: ["tab"]\` and no suggestion highlighted${how}, Tab adds the typed text, closes the list and keeps the focus`, async ({ mount }) => {
            const t = await mount('<input><button>next</button>', (el, { slowHook, ...settings }) => new Tagify(el, {
                addTagOn: ['tab'],
                whitelist: ['Java', 'JavaScript'],
                dropdown: { enabled: 1, highlightFirst: false },
                ...slowHook && { hooks: { beforeKeyDown: () => new Promise(resolve => setTimeout(resolve, 20)) } },
                ...settings,
            }), settings)

            await t.type('J')
            await t.listReady()
            await act?.(t)
            await t.press('Tab')

            await t.expectTags(tag)
            await expect(t.input).toHaveText('')
            await expect(t.input).toBeFocused()
            await expect(t.dropdown).toHaveCount(0)
            expect(await t.events('add', 'invalid', 'blur')).toEqual([{ type: 'add', data: { value: tag } }])
        })

    test('#1814 on the highlighted "no match" item, Tab adds the typed text and keeps the focus', async ({ mount }) => {
        const t = await mount('<input><button>next</button>', el => new Tagify(el, {
            addTagOn: ['tab'],
            whitelist: ['Java'],
            dropdown: { enabled: 1 },
            templates: { dropdownItemNoMatch: ({ value }) => `<div class="tagify__dropdown__item" value="${value}">Add ${value}</div>` },
        }))

        await t.type('x')
        await t.listReady()
        await expect(t.suggestions).toHaveClass(active)
        await t.press('Tab')

        await t.expectTags('x')
        await expect(t.input).toBeFocused()
    })

    // each row: the key, the settings of the list, and the event whose listener moves the focus
    for (const [key, dropdown, event] of [['Tab', { enabled: 1 }, 'dropdown:hide'], ['Tab', { enabled: 1 }, 'add'], ['Tab', { enabled: false }, 'add'], ['Enter', { enabled: false }, 'add']])
        test(`#1853 #1814 ${key} ${dropdown.enabled ? 'in the open list' : 'without a list'} adds the typed text once when a listener of \`${event}\` moves the focus`, async ({ mount, page }) => {
            const t = await mount('<input><button>next</button>', (el, [dropdown, event]) => new Tagify(el, {
                whitelist: ['Java', 'JavaScript'], duplicates: true, dropdown: { ...dropdown, highlightFirst: false },
            }).on(event, () => document.querySelector('button').focus()), [dropdown, event])

            await t.type('J')
            if (dropdown.enabled) await t.listReady()
            await t.press(key)

            await expect(page.getByRole('button', { name: 'next' })).toBeFocused()
            await t.expectTags('J')
        })

    test('#1853 text typed right after Enter in an empty field stays when the `beforeKeyDown` hook answers late', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            hooks: { beforeKeyDown: e => e.key == 'Enter' ? new Promise(resolve => { window.answer = resolve }) : Promise.resolve() },
        }))

        await t.input.click()
        await t.press('Enter')
        await t.type('abc')
        await t.run(() => window.answer())

        await t.expectTags()
        expect(await t.settled(tagify => tagify.DOM.input.textContent)).toBe('abc')
    })

    // Mounts with a `beforeKeyDown` hook that answers Enter and Tab only when `answerKeys()` is called, in the order they were pressed
    const mountLate = (mount, settings) => mount('<input><button>next</button>', (el, settings) => {
        window.answers = []
        return new Tagify(el, { ...settings, hooks: { beforeKeyDown: e => ['Enter', 'Tab'].includes(e.key) ? new Promise(resolve => window.answers.push(resolve)) : Promise.resolve() } })
    }, settings)

    const answerKeys = async t => {
        // typing may have closed the list, which counts as open for a moment longer
        await expect.poll(() => t.run(({ state }) => !!state.dropdown.visible && state.dropdown.query == null)).toBe(false)
        await t.run(async () => {
            for (const answer of window.answers) {
                answer()
                await new Promise(resolve => setTimeout(resolve, 10))
            }
        })
    }

    const inputText = t => t.settled(tagify => tagify.DOM.input.textContent)

    const LIST = { whitelist: ['foo1'], dropdown: { enabled: 1 } },
        NO_HIGHLIGHT = { whitelist: ['foo1'], dropdown: { enabled: 1, highlightFirst: false } }

    // each row: the case, the settings, the key, what is typed before the hook answers, the tags, and the text that stays in the input
    for (const [what, settings, key, typed, tags, left] of [
        ['', {}, 'Enter', ['b', 'a', 'r'], ['foo'], 'bar'],
        ['', {}, 'Tab', ['b', 'a', 'r'], ['foo'], 'bar'],
        [' that has the same word', {}, 'Enter', ['Space', 'f', 'o', 'o'], ['foo'], ' foo'],
        [' in the open list, with nothing highlighted,', NO_HIGHLIGHT, 'Enter', ['b', 'a', 'r'], ['foo'], 'bar'],
        [' in the open list, with nothing highlighted,', NO_HIGHLIGHT, 'Tab', ['b', 'a', 'r'], ['foo'], 'bar'],
        [' on a highlighted suggestion', LIST, 'Enter', ['b', 'a', 'r'], ['foo1'], 'bar'],
        [' that completes a highlighted suggestion', LIST, 'Tab', ['b', 'a', 'r'], [], 'foo1bar'],
        [' on a highlighted suggestion, with `clearOnSelect: false`,', { ...LIST, dropdown: { enabled: 1, clearOnSelect: false } }, 'Enter', ['b', 'a', 'r'], ['foo1'], 'foobar'],
        [' of a refused text, with `createInvalidTags: false`,', { createInvalidTags: false, blacklist: ['foo'] }, 'Enter', ['b', 'a', 'r'], [], 'bar'],
    ])
        test(`#1854 text typed after ${key}${what} stays in the input when the \`beforeKeyDown\` hook answers late`, async ({ mount, page }) => {
            const t = await mountLate(mount, settings)

            await t.type('foo')
            if (settings.whitelist) await t.listReady()
            await t.press(key)
            for (const typedKey of typed) await page.keyboard.press(typedKey)
            await answerKeys(t)

            await t.expectTags(...tags)
            expect(await inputText(t)).toBe(left)

            await page.keyboard.type('!')       // the caret is after it
            expect(await inputText(t)).toBe(left + '!')
        })

    // each row: the case, the settings, the keys after "foo", the tags, and the text that stays in the input
    for (const [what, settings, keys, tags, left] of [
        ['a second Enter leaves what was typed since the first', {}, ['Enter', 'b', 'a', 'r', 'Enter'], ['foo'], 'bar'],
        ['Enter adds nothing more once a delimiter has added the text', {}, ['Enter', ',', 'b', 'a', 'r'], ['foo'], 'bar'],
        ['a second Enter at once adds nothing', {}, ['Enter', 'Enter', 'b', 'a', 'r'], ['foo'], 'bar'],
        ['a second Enter at once keeps the value of select mode', { mode: 'select' }, ['Enter', 'Enter'], ['foo'], ''],
        ['the space before Enter does not stay in the input', {}, ['Space', 'Enter', 'b', 'a', 'r'], ['foo'], 'bar'],
        ['Enter after Tab adds the suggestion that Tab completed', LIST, ['Tab', 'Enter'], ['foo1'], ''],
        ['Enter adds nothing when the user has changed the text since', {}, ['Enter', 'Backspace'], [], 'fo'],
        ['Enter in select mode leaves nothing in the hidden input', { mode: 'select' }, ['Enter', 'b', 'a', 'r'], ['foo'], ''],
    ])
        test(`#1854 with a \`beforeKeyDown\` hook that answers late, ${what}`, async ({ mount, page }) => {
            const t = await mountLate(mount, settings)

            await t.type('foo')
            if (settings.whitelist) await t.listReady()
            for (const key of keys) await page.keyboard.press(key)
            await answerKeys(t)

            await t.expectTags(...tags)
            expect(await inputText(t)).toBe(left)
        })

    test('#1854 with a `beforeKeyDown` hook that answers late, Enter on the "no match" item adds only the text from before the key', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            return new Tagify(el, {
                whitelist: ['zed'], dropdown: { enabled: 1 },
                templates: { dropdownItemNoMatch: data => `<div class="tagify__dropdown__item" value="noMatch" role="option">Add ${data.value}</div>` },
                hooks: { beforeKeyDown: e => e.key == 'Enter' ? new Promise(resolve => { window.answers = [resolve] }) : Promise.resolve() },
            })
        })

        await t.type('foo')
        await t.listReady()
        await t.press('Enter')
        await page.keyboard.type('bar')
        await answerKeys(t)

        await t.expectTags('foo')
        expect(await inputText(t)).toBe('bar')
    })

    test('#1854 Enter adds the text when the `beforeKeyDown` hook closes the open list and answers late', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: ['foo1'], dropdown: { enabled: 1 },
            hooks: { beforeKeyDown: (e, { tagify }) => e.key == 'Enter' ? new Promise(resolve => { tagify.dropdown.hide(); window.answers = [resolve] }) : Promise.resolve() },
        }))

        await t.type('foo')
        await t.listReady()
        await t.press('Enter')
        await answerKeys(t)

        await t.expectTags('foo')
    })

    test('#1854 Enter in the open list, with nothing highlighted, finds the whitelist item of a text with a no-break space', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: [{ value: 'foo bar', id: 7 }], dropdown: { enabled: 1, highlightFirst: false } }))

        await t.type('foo\u00a0bar')
        await t.listReady()
        await t.press('Enter')

        await t.expectTags('foo bar')
        expect(await t.run(tagify => tagify.value[0].id)).toBe(7)
    })

    test('#1854 when the text typed before the `suggestionClick` hook answers has taken the suggestion off the list, the text and the caret stay', async ({ mount, page }) => {
        const t = await mount('<input>', el => new Tagify(el, {
            whitelist: ['foo1', 'foo2'], dropdown: { enabled: 1 },
            hooks: { suggestionClick: () => new Promise(resolve => { window.agree = resolve }) },
        }))

        await t.type('foo')
        await t.listReady()
        await t.press('Enter')
        for (const key of ['2', 'ArrowLeft']) await page.keyboard.press(key)
        await t.run(() => window.agree())
        await t.settled(() => {})
        await page.keyboard.type('Q')

        await t.expectTags()
        expect(await inputText(t)).toBe('fooQ2')
    })

    test('#1854 text typed in the input after Enter on a suggestion for an edited tag stays when the `beforeKeyDown` hook answers late', async ({ mount, page }) => {
        const t = await mountLate(mount, LIST)
        await t.run(tagify => tagify.addTags('zed'))

        await t.tag('zed').dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('foo')
        await t.listReady()
        await page.keyboard.press('Enter')
        await t.input.click()
        await page.keyboard.type('bar')
        await answerKeys(t)

        expect(await inputText(t)).toBe('bar')
    })

    // each row: the mode, the original value, the typed text, and the value once the hook answers
    for (const [mode, before, typed, after] of [
        [null, 'yak', 'foo', /"yak".*"foo1"/],
        ['mix', '[[{"value":"yak"}]] and ', '@foo1', /"yak".* and \[\[\{"value":"foo1","prefix":"@"/],
    ])
        test(`#1860 Enter on a suggestion adds it, and keeps a tag opened for an edit before the \`beforeKeyDown\` hook answers, ${mode || 'normal'} mode`, async ({ mount, page }) => {
            const t = await mountLate(mount, { ...LIST, mode })
            await t.run((tagify, before) => tagify.loadOriginalValues(before), before)

            await t.caret('end')
            await page.keyboard.type(typed)
            await t.listReady()
            await t.press('Enter')
            await t.tag('yak').dblclick()
            await answerKeys(t)

            await expect(t.original).toHaveValue(after)
            await expect(t.tag('yak').locator(sel.tagText)).toBeFocused()
        })

    test('#1860 Enter on a suggestion for an edited tag keeps another tag opened for an edit before the `beforeKeyDown` hook answers', async ({ mount, page }) => {
        const t = await mountLate(mount, LIST)
        await t.run(tagify => tagify.addTags(['yak', 'zed']))

        await t.tag('zed').dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('foo')
        await t.listReady()
        await page.keyboard.press('Enter')
        await t.tag('yak').dblclick()
        await answerKeys(t)

        await expect(t.original).toHaveValue(/"yak".*"foo1"/)
        await expect(t.tag('yak').locator(sel.tagText)).toBeFocused()
    })

    test('#1860 in select mode, Enter on a suggestion for the edited value selects it when the `beforeKeyDown` hook answers late', async ({ mount, page }) => {
        const t = await mountLate(mount, { ...LIST, mode: 'select' })
        await t.run(tagify => tagify.addTags('yak'))

        await t.tag('yak').click()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('foo')
        await expect(t.suggestion('foo1')).toHaveClass(active)
        await t.settled(() => {})
        await page.keyboard.press('Enter')
        await answerKeys(t)

        await t.expectTags('foo1')
    })

    test('#1854 text typed after Enter takes the place of a refused text that CSS shows in capitals, when the `beforeKeyDown` hook answers late', async ({ mount, page }) => {
        const t = await mountLate(mount, { createInvalidTags: false, blacklist: ['foo'] })

        await page.addStyleTag({ content: '.tagify__input{ text-transform: uppercase }' })
        await t.type('foo')
        await t.press('Enter')
        await page.keyboard.type('bar')
        await answerKeys(t)

        expect(await inputText(t)).toBe('bar')
    })

    test('#1854 Enter adds the text as a listener of "keydown" has changed it', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el).on('keydown', ({ detail }) => {
            const input = detail.tagify.DOM.input
            if (detail.event.key == 'Enter') input.textContent = input.textContent.toUpperCase()
        }))

        await t.type('foo')
        await t.press('Enter')

        await t.expectTags('FOO')
        expect(await inputText(t)).toBe('')
    })

    test('#1854 in select mode, Enter on a suggestion selects it when the blur has selected the typed text before the `beforeKeyDown` hook answers', async ({ mount, page }) => {
        const t = await mountLate(mount, { ...LIST, mode: 'select' })

        await t.type('foo')
        await t.listReady()
        await t.press('Enter')
        await page.getByRole('button', { name: 'next' }).focus()
        await t.expectTags('foo')
        await answerKeys(t)

        await t.expectTags('foo1')
    })

    test('#1854 in select mode, a value that a listener of "keydown" selects on Enter stays', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { mode: 'select' }).on('keydown', ({ detail }) => {
            if (detail.event.key == 'Enter') detail.tagify.addTags('custom', true)
        }))

        await t.type('foo')
        await t.press('Enter')
        await t.settled(() => {})

        await t.expectTags('custom')
    })

    test('#1854 Enter adds no second tag when the blur has added the text before the `beforeKeyDown` hook answers', async ({ mount, page }) => {
        const t = await mountLate(mount, { duplicates: true })

        await t.type('foo')
        await t.press('Enter')
        await page.getByRole('button', { name: 'next' }).focus()
        await t.expectTags('foo')
        await answerKeys(t)

        expect(await t.settled(tagify => tagify.value.length)).toBe(1)
    })

    test('#1854 the caret stays in a tag that an "add" listener opens for an edit, and the text typed since Enter in the input', async ({ mount, page }) => {
        const t = await mountLate(mount, {})
        await t.run(tagify => { tagify.on('add', e => tagify.editTag(e.detail.tag)) })

        await t.type('foo')
        await t.press('Enter')
        await page.keyboard.type('bar')
        await answerKeys(t)
        expect(await inputText(t)).toBe('bar')
        await page.keyboard.type('!')

        expect(await t.settled(tagify => tagify.getTagElms()[0].textContent.trim())).toBe('foo!')
    })

    test('#1814 Tab adds no second tag while a chosen suggestion, no longer highlighted, waits for the `suggestionClick` hook', async ({ mount, page }) => {
        const t = await mount('<input><button>next</button>', el => new Tagify(el, {
            whitelist: ['banana'],
            dropdown: { enabled: 1 },
            hooks: { suggestionClick: () => new Promise(resolve => { window.agree = resolve }) },
        }))

        await t.type('ban')
        await t.listReady()
        await t.press('Enter')
        await t.run(tagify => tagify.dropdown.highlightOption())        // as when the pointer leaves the list
        await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBe(false)
        await t.press('Tab')
        await expect(page.getByRole('button', { name: 'next' })).toBeFocused()
        await t.run(() => window.agree())

        await t.expectTags('banana')
    })

    // each row: the key, and the settings with which it leaves the field and adds nothing
    for (const [key, settings] of [['Shift+Tab', { addTagOn: ['tab'] }], ['Tab', { addTagOn: ['enter'] }], ['Tab', { addTagOn: ['tab'], mode: 'select' }]])
        test(`#1814 with \`${JSON.stringify(settings)}\` and no suggestion highlighted, ${key} in the open list leaves the field and adds nothing`, async ({ mount, page }) => {
            const t = await mount('<button>previous</button><input><button>next</button>', (el, settings) => new Tagify(el, {
                ...settings, whitelist: ['Java', 'JavaScript'], dropdown: { enabled: 1, highlightFirst: false },
            }), settings)

            await t.type('J')
            await t.listReady()
            await t.press(key)

            await expect(page.getByRole('button', { name: key == 'Tab' ? 'next' : 'previous' })).toBeFocused()
            await t.expectTags()
            await expect(t.input).toHaveText('J')
        })

    test('#1155 Enter on suggestions that arrived right after the first Enter adds the highlighted one, once', async ({ mount }) => {
        const t = await mount('<input>', el => {
            const tagify = new Tagify(el, { whitelist: [], dropdown: { highlightFirst: true } })

            // stands in for suggestions that arrive right after Enter
            tagify.on('keydown', e => {
                if (e.detail.event.key == 'Enter') setTimeout(() => { tagify.whitelist = ['foo', 'foobar']; tagify.dropdown.show('foo') })
            })

            return tagify
        })

        await t.type('foo')
        await t.press('Enter')
        await expect(t.suggestions).toHaveCount(2)
        await t.expectTags()
        await t.listReady()

        await t.press('Enter')
        await t.expectTags('foo')
        expect(await t.events('add')).toHaveLength(1)
        expect(await t.events('invalid')).toEqual([])
    })
})

test.describe('the arrow keys, Backspace and Escape', () => {
    // the children of the scope in their order: the text of a tag, or "input" for Tagify's input
    const order = t => t.run(tagify => [...tagify.DOM.scope.children].map(child =>
        child == tagify.DOM.input ? 'input' : child.querySelector('.' + tagify.settings.classNames.tagText)?.textContent ?? child.nodeName))

    test('#1032 Backspace in one field removes nothing from another field', async ({ mount, page }) => {
        const t = await mount('<input value="a,b"><input>', el => [...document.querySelectorAll('input')].map(field =>
            new Tagify(field, { whitelist: ['a', 'b', 'c'], dropdown: { enabled: false } })))
        const b = t.other(1)

        await t.input.click()
        await b.input.click()
        await b.type('xy')
        for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')

        await expect(b.input).toHaveText('')
        await b.expectTags()
        await t.expectTags('a', 'b')
        expect(await t.events('remove')).toEqual([])
    })

    test('#591 ArrowLeft moves the caret inside the typed text', async ({ mount, page }) => {
        const t = await mount('<input>')

        await t.type('abcd')
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.type('X')
        await page.keyboard.type('Y')

        await expect(t.input).toHaveText('abXYcd')
    })

    test('ArrowLeft in text typed after the tags moves the caret inside the text, and the input stays after the last tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">')

        await t.type('abcd')
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.type('X')

        await expect(t.input).toHaveText('abXcd')
        await t.expectTags('a', 'b')
        expect(await order(t)).toEqual(['a', 'b', 'input'])
    })

    test('ArrowRight in text typed between two tags moves the caret inside the text, and the input stays before the next tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">')

        await t.input.click()
        await page.keyboard.press('ArrowLeft')
        await expect.poll(() => order(t)).toEqual(['a', 'input', 'b'])
        await page.keyboard.type('xy')
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.press('ArrowRight')
        await page.keyboard.type('Z')

        await expect(t.input).toHaveText('xyZ')
        await t.expectTags('a', 'b')
        expect(await order(t)).toEqual(['a', 'input', 'b'])
    })

    test('with `autoComplete.rightKey`, ArrowRight in text typed between two tags adds no suggestion', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['apple'], autoComplete: { rightKey: true } }))

        await t.input.click()
        await page.keyboard.press('ArrowLeft')
        await expect.poll(() => order(t)).toEqual(['a', 'input', 'b'])
        await page.keyboard.type('ap')
        await t.listReady()
        await page.keyboard.press('Escape')
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.press('ArrowRight')

        expect(await t.settled(tagify => tagify.DOM.input.textContent)).toBe('ap')
        await t.expectTags('a', 'b')
    })

    test('with the list open and the input between two tags, Backspace in the empty input removes the tag before it', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['xa', 'xb'], dropdown: { enabled: 0 } }))

        await t.input.click()
        await t.listReady()
        // the input moves only while the list is closed: close it, move the input, open it again
        await page.keyboard.press('Escape')
        await expect.poll(() => t.run(tagify => !!tagify.state.dropdown.visible)).toBe(false)
        await page.keyboard.press('ArrowLeft')
        await expect.poll(() => order(t)).toEqual(['a', 'input', 'b'])
        await page.keyboard.press('ArrowDown')
        await t.listReady(2)
        await page.keyboard.press('Backspace')

        await t.expectTags('b')
    })

    test('a tag typed with the input between two tags is added there, in the DOM, in the value and in the field', async ({ mount, page }) => {
        const t = await mount('<input value="a,c">')

        await t.input.click()
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.type('b')
        await page.keyboard.press('Enter')

        await t.expectTags('a', 'b', 'c')
    })

    test('Backspace after ArrowLeft removes the tag right before the input', async ({ mount, page }) => {
        const t = await mount('<input value="a,b,c">')

        await t.input.click()
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.press('Backspace')

        await t.expectTags('a', 'c')
        expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'b' } }])
    })

    test('the arrow keys walk the empty input between the tags, and Backspace removes the tag before it wherever it stands', async ({ mount, page }) => {
        const t = await mount('<input value="a,b,c,d">')

        await t.input.click()
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.press('ArrowLeft')
        await expect.poll(() => order(t)).toEqual(['a', 'b', 'input', 'c', 'd'])
        await page.keyboard.press('Backspace')
        await t.expectTags('a', 'c', 'd')
        await expect.poll(() => order(t)).toEqual(['a', 'input', 'c', 'd'])
        await expect(t.input).toBeFocused()

        await page.keyboard.press('ArrowRight')
        await expect.poll(() => order(t)).toEqual(['a', 'c', 'input', 'd'])
        await page.keyboard.press('Backspace')
        await t.expectTags('a', 'd')
        await expect.poll(() => order(t)).toEqual(['a', 'input', 'd'])

        expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'b' } }, { type: 'remove', data: { value: 'c' } }])
    })

    test('the arrow keys walk the empty input between the tags, and Delete removes the tag after it wherever it stands', async ({ mount, page }) => {
        test.fail(true, 'Delete in the empty input, with the input between two tags, removes no tag')

        const t = await mount('<input value="a,b,c,d">')

        await t.input.click()
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.press('ArrowLeft')
        await expect.poll(() => order(t)).toEqual(['a', 'b', 'input', 'c', 'd'])
        await page.keyboard.press('Delete')
        await t.expectTags('a', 'b', 'd')
        await expect.poll(() => order(t)).toEqual(['a', 'b', 'input', 'd'])
        await expect(t.input).toBeFocused()

        await page.keyboard.press('ArrowLeft')
        await expect.poll(() => order(t)).toEqual(['a', 'input', 'b', 'd'])
        await page.keyboard.press('Delete')
        await t.expectTags('a', 'd')
        await expect.poll(() => order(t)).toEqual(['a', 'input', 'd'])

        await page.keyboard.press('ArrowRight')
        await expect.poll(() => order(t)).toEqual(['a', 'd', 'input'])
        await page.keyboard.press('Backspace')
        await t.expectTags('a')
        await expect.poll(() => order(t)).toEqual(['a', 'input'])

        expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'c' } }, { type: 'remove', data: { value: 'b' } }, { type: 'remove', data: { value: 'd' } }])
    })

    test('ArrowLeft and ArrowRight move the empty input between the tags, keeping the focus', async ({ mount, page }) => {
        const t = await mount('<input value="a,b,c">')

        await t.input.click()
        await page.keyboard.press('ArrowLeft')
        await page.keyboard.press('ArrowLeft')
        await expect.poll(() => order(t)).toEqual(['a', 'input', 'b', 'c'])
        await expect(t.input).toBeFocused()

        await page.keyboard.press('ArrowRight')
        await expect.poll(() => order(t)).toEqual(['a', 'b', 'input', 'c'])
        await expect(t.input).toBeFocused()
    })

    // each row: the settings, and where ArrowLeft leaves the empty input
    const left = [
        ['by default', {}, 'moves it between the two tags', ['a', 'input', 'b']],
        ['with `allowCaretBetweenTags: false`', { allowCaretBetweenTags: false }, 'leaves it after the last tag', ['a', 'b', 'input']],
    ]

    for (const [how, settings, where, expected] of left)
        test(`${how}, ArrowLeft in the empty input ${where}, which keeps the focus`, async ({ mount, page }) => {
            const t = await mount('<input value="a,b">', (el, settings) => new Tagify(el, settings), settings)

            await t.input.click()
            await page.keyboard.press('ArrowLeft')

            await expect.poll(() => order(t)).toEqual(expected)
            await expect(t.input).toBeFocused()
        })

    test('Escape closes the list and keeps the typed text and the focus', async ({ mount }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['apple', 'banana'] }))

        await t.type('ap')
        await expect(t.suggestion('apple')).toBeVisible()
        await t.listReady()
        await t.press('Escape')

        await expect(t.dropdown).toHaveCount(0)
        await expect(t.input).toHaveText('ap')
        await expect(t.input).toBeFocused()
        await t.expectTags()
    })

    test('Escape with no list leaves the field, which adds the typed text', async ({ mount }) => {
        const t = await mount('<input>')

        await t.type('abc')
        await t.press('Escape')

        await t.expectTags('abc')
        await expect(t.input).not.toBeFocused()
        expect(await t.events('blur')).toHaveLength(1)
    })

    test('#1620 in a shadow root, with a `beforeKeyDown` hook that answers later, Escape leaves the field', async ({ mount }) => {
        const t = await mount('<div id="host"></div>', () => {
            const root = document.querySelector('#host').attachShadow({ mode: 'open' })

            // the styles of the page do not reach into a shadow root
            root.append(document.querySelector('link[rel=stylesheet]').cloneNode(), document.createElement('input'))

            return new Tagify(root.querySelector('input'), { hooks: { beforeKeyDown: () => new Promise(resolve => setTimeout(resolve, 50)) } })
        })

        await t.type('a')
        await t.press('Escape')

        await t.expectTags('a')
        await expect(t.input).not.toBeFocused()
    })

    test('#539 Enter during an IME composition adds no tag; after it, Enter adds the composed text', async ({ mount, page }) => {
        const t = await mount('<input>')
        const dispatch = (type, init) => t.input.evaluate((input, [type, init]) =>
            input.dispatchEvent(type == 'keydown' ? new KeyboardEvent(type, { ...init, bubbles: true, cancelable: true }) : new CompositionEvent(type, { bubbles: true })), [type, init])

        await t.input.click()
        await page.keyboard.insertText('かな')
        await dispatch('compositionstart')
        await dispatch('keydown', { key: 'Enter' })

        await expect(t.input).toHaveText('かな')
        await t.expectTags()
        expect(await t.events('add')).toEqual([])

        await dispatch('compositionend')
        await page.keyboard.press('Enter')

        await t.expectTags('かな')
    })

    test('the `beforeKeyDown` hook is called after the "keydown" event, with the key event and the instance', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            window.calls = []

            const tagify = new Tagify(el, {
                hooks: {
                    beforeKeyDown(e, data) {
                        window.calls.push('hook')
                        window.hookGot = { isKeyboardEvent: e instanceof KeyboardEvent, key: e.key, isTagify: data.tagify == window.tagify }
                        return Promise.resolve()
                    },
                },
            })

            tagify.on('keydown', () => window.calls.push('keydown'))

            return tagify
        })

        await t.press('a')

        await expect.poll(() => page.evaluate(() => window.calls)).toEqual(['keydown', 'hook'])
        expect(await page.evaluate(() => window.hookGot)).toEqual({ isKeyboardEvent: true, key: 'a', isTagify: true })
    })

    test('the "keydown" event gives a copy of the key event, not the event itself, with its key, type and target', async ({ mount, page }) => {
        const t = await mount('<input>', el => {
            const tagify = new Tagify(el)

            return tagify.on('keydown', e => {
                const event = e.detail.event

                window.got = { isKeyboardEvent: event instanceof KeyboardEvent, key: event.key, type: event.type, targetIsInput: event.target == tagify.DOM.input }
            })
        })

        await t.press('a')

        await expect.poll(() => page.evaluate(() => window.got)).toEqual({ isKeyboardEvent: false, key: 'a', type: 'keydown', targetIsInput: true })
    })

    test('#803 with `a11y.focusableTags`, the tags can be focused, and Backspace on one removes it and focuses the next', async ({ mount, page, browserName }) => {
        test.skip(browserName == 'webkit', 'Backspace outside an editable element navigates back in Playwright\'s WebKit and unloads the page')

        const t = await mount('<input value="a,b,c">', el => new Tagify(el, { a11y: { focusableTags: true } }))

        await expect(t.tags).toHaveCount(3)
        for (const element of await t.tags.all()) await expect(element).toHaveAttribute('tabindex', '0')
        for (const element of await t.scope.locator(sel.tagX).all()) await expect(element).toHaveAttribute('tabindex', '0')

        await t.tag('a').focus()
        await page.keyboard.press('Backspace')

        await t.expectTags('b', 'c')
        expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'a' } }])
        await expect(t.tag('b')).toBeFocused()
    })

    test('#1295 Backspace and removeTags() in an empty field with `enforceWhitelist` throw and log nothing', async ({ mount, page }) => {
        const messages = []

        page.on('console', message => messages.push(message.text()))

        const t = await mount('<input>', el => new Tagify(el, { enforceWhitelist: true, whitelist: ['a'] }))

        await t.input.click()
        await t.press('Backspace')
        await t.run(tagify => { tagify.removeTags() })

        await t.events()        // until Tagify's delayed work has run
        await t.expectTags()
        expect(messages.filter(text => text.includes("tag element doesn't exist"))).toEqual([])
    })
})

test.describe('accessibility', () => {
    test('with `a11y.focusableTags`, Backspace on the last tag removes it and focuses the input', async ({ mount, page }) => {
        const t = await mount('<input value="a,b,c">', el => new Tagify(el, { a11y: { focusableTags: true } }))

        await t.tag('c').focus()
        await page.keyboard.press('Backspace')

        await t.expectTags('a', 'b')
        await expect(t.input).toBeFocused()
    })

    test('with `a11y.focusableTags`, Enter on a focused tag starts editing it', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { a11y: { focusableTags: true } }))

        await t.tag('a').focus()
        await page.keyboard.press('Enter')

        await expect(t.tag('a').locator(sel.tagText)).toBeFocused()
        expect(await t.events('edit:start')).toHaveLength(1)

        await page.keyboard.type('x')
        await page.keyboard.press('Enter')

        await t.expectTags('ax', 'b')
    })

    test('by default, Tab and Shift+Tab skip the tags and their buttons', async ({ mount, page }) => {
        const t = await mount('<button>before</button><input value="a,b"><button>next</button>')
        const before = page.getByRole('button', { name: 'before' })
        const next = page.getByRole('button', { name: 'next' })

        await expect(t.tags).toHaveCount(2)
        for (const element of await t.tags.all()) await expect(element).toHaveAttribute('tabindex', '-1')
        for (const element of await t.scope.locator(sel.tagX).all()) await expect(element).toHaveAttribute('tabindex', '-1')

        await before.focus()
        await page.keyboard.press('Tab')
        await expect(t.input).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(next).toBeFocused()
        await page.keyboard.press('Shift+Tab')
        await expect(t.input).toBeFocused()
        await page.keyboard.press('Shift+Tab')
        await expect(before).toBeFocused()
    })

    // the field between two buttons, with focusable tags, and what Tab reaches in it in order
    const focusableField = async (mount, page) => {
        const t = await mount('<button>before</button><input value="a,b"><button>next</button>', el => new Tagify(el, { a11y: { focusableTags: true } }))
        const inside = [t.tag('a'), t.tag('a').locator(sel.tagX), t.tag('b'), t.tag('b').locator(sel.tagX), t.input]

        await expect(t.tags).toHaveCount(2)

        return { t, inside, before: page.getByRole('button', { name: 'before' }), next: page.getByRole('button', { name: 'next' }) }
    }

    test('with `a11y.focusableTags`, Tab walks over each tag and its × button, then the input and the next field', async ({ mount, page }) => {
        const { inside, before, next } = await focusableField(mount, page)

        await before.focus()

        for (const [index, target] of [...inside, next].entries()) {
            await page.keyboard.press('Tab')
            await expect(target, `after Tab number ${index + 1}`).toBeFocused()
        }
    })

    test('with `a11y.focusableTags`, Shift+Tab from the input walks back over each × button and tag to the previous field', async ({ mount, page }) => {
        const { t, inside, before } = await focusableField(mount, page)

        await t.input.focus()

        for (const [index, target] of [...inside.slice(0, -1).reverse(), before].entries()) {
            await page.keyboard.press('Shift+Tab')
            await expect(target, `after Shift+Tab number ${index + 1}`).toBeFocused()
        }
    })

    test('with `a11y.focusableTags`, Enter on the focused × button of a tag removes the tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { a11y: { focusableTags: true } }))

        await t.tag('a').locator(sel.tagX).focus()
        await page.keyboard.press('Enter')

        await t.expectTags('b')
        expect(await t.events('remove')).toEqual([{ type: 'remove', data: { value: 'a' } }])
    })

    // each row: what has the focus (the tag `b` or its × button), the key, the tags then, and what has the focus then
    const onFocusedTag = [
        ['tag', 'Backspace', ['a', 'c'], 'tag c'],
        ['tag', 'Delete', ['a', 'c'], 'tag c'],
        ['tag', 'ArrowLeft', ['a', 'b', 'c'], 'tag b'],
        ['tag', 'ArrowRight', ['a', 'b', 'c'], 'tag b'],
        ['tag', 'Escape', ['a', 'b', 'c'], 'tag b'],
        ['tag', 'Space', ['a', 'b', 'c'], 'tag b'],
        ['tag', 'x', ['a', 'b', 'c'], 'tag b'],
        ['× button', 'Backspace', ['a', 'c'], 'tag c'],
        ['× button', 'Delete', ['a', 'c'], 'tag c'],
        ['× button', 'Enter', ['a', 'c'], 'tag c'],
        ['× button', 'Space', ['a', 'c'], 'tag c'],
        ['× button', 'ArrowLeft', ['a', 'b', 'c'], '× button b'],
        ['× button', 'ArrowRight', ['a', 'b', 'c'], '× button b'],
        ['× button', 'Escape', ['a', 'b', 'c'], '× button b'],
        ['× button', 'x', ['a', 'b', 'c'], '× button b'],
    ]

    for (const [on, key, tags, focus] of onFocusedTag)
        test(`with \`a11y.focusableTags\`, ${key} on ${on == 'tag' ? 'the focused tag `b`' : 'the focused × button of the tag `b`'} leaves the tags ${tags.join(', ')} and the focus on the ${focus}`, async ({ mount, page }) => {
            const t = await mount('<input value="a,b,c">', el => new Tagify(el, { a11y: { focusableTags: true } }))
            const element = (what, value) => what == 'tag' ? t.tag(value) : t.tag(value).locator(sel.tagX)

            await element(on, 'b').focus()
            await page.keyboard.press(key)

            await t.expectTags(...tags)
            await expect(element(focus.startsWith('tag') ? 'tag' : '×', focus.at(-1))).toBeFocused()
            expect(await t.events('edit:start')).toEqual([])
        })

    for (const key of ['Enter', 'Space'])
        test(`with \`a11y.focusableTags\`, ${key} on the focused × button of the last tag removes it and focuses the empty input`, async ({ mount, page }) => {
            const t = await mount('<input value="a,b">', el => new Tagify(el, { a11y: { focusableTags: true } }))

            await t.tag('b').locator(sel.tagX).focus()
            await page.keyboard.press(key)

            await t.expectTags('a')
            await expect(t.input).toBeFocused()
            expect(await t.settled(tagify => tagify.DOM.input.innerHTML)).toBe('')
            expect(await t.events('add', 'edit:start')).toEqual([])
        })

    test('the list takes keys again after a suggestion was chosen with a slow click, during an edit, and a `suggestionClick` hook that waits', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, {
            whitelist: ['b', 'c', 'd'],
            dropdown: { enabled: 0 },
            hooks: { suggestionClick: () => new Promise(resolve => setTimeout(resolve)) },
        }))

        await t.tag('a').dblclick()
        await t.listReady()
        await t.suggestion('b').hover()
        await page.mouse.down()
        await t.expectTags('b')
        await expect(t.dropdown).toHaveCount(0)
        await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible || tagify.state.actions.selectOption)).toBeFalsy()
        await page.mouse.up()
        await page.mouse.move(0, 0) // a pointer over the list that opens would highlight another suggestion

        await t.forgetEvents()
        await page.keyboard.press('ArrowDown')
        await t.listReady()
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')
        await expect(t.tags).toHaveCount(2)
    })

    // a field with the tags `a`, `b` and `c`, focusable, inside a shadow root
    const mountInShadowRoot = (mount, settings) => mount('<div id="host"></div>', (el, settings) => {
        const root = document.querySelector('#host').attachShadow({ mode: 'open' }),
            input = document.createElement('input')

        input.value = 'a,b,c'
        // the styles of the page do not reach into a shadow root
        root.append(document.querySelector('link[rel=stylesheet]').cloneNode(), input)

        return new Tagify(input, { a11y: { focusableTags: true }, ...settings })
    }, settings)

    for (const [on, key] of [['tag', 'Backspace'], ['× button', 'Backspace'], ['× button', 'Enter'], ['× button', 'Space']])
        test(`#1625 in a shadow root, with \`a11y.focusableTags\`, ${key} on the focused ${on} removes the tag and focuses the next`, async ({ mount, page }) => {
            const t = await mountInShadowRoot(mount)

            await (on == 'tag' ? t.tag('b') : t.tag('b').locator(sel.tagX)).focus()
            await page.keyboard.press(key)

            await t.expectTags('a', 'c')
            await expect(t.tag('c')).toBeFocused()
        })

    test('#1625 in a shadow root, with `a11y.focusableTags`, Enter on a focused tag edits it', async ({ mount, page }) => {
        const t = await mountInShadowRoot(mount)

        await t.tag('a').focus()
        await page.keyboard.press('Enter')

        await expect(t.tag('a').locator(sel.tagText)).toBeFocused()
        expect(await t.events('edit:start')).toHaveLength(1)
    })

    test('#1625 in a shadow root, with the list open, Backspace on a focused tag removes that tag only', async ({ mount, page }) => {
        const t = await mountInShadowRoot(mount, { whitelist: ['x', 'y'], dropdown: { enabled: 0 } })

        await t.input.focus()
        await t.listReady()
        await t.tag('a').focus()
        await page.keyboard.press('Backspace')

        await t.expectTags('b', 'c')
        expect(await t.events('remove')).toHaveLength(1)
    })

    test('with `a11y.focusableTags`, the list open and no hide transition, Backspace on the focused × button of the last tag removes that tag only', async ({ mount, page }) => {
        const t = await mount('<style>.tagify{ --tag-hide-transition:0s }</style><input value="a,b,c">', el => new Tagify(el, { a11y: { focusableTags: true }, whitelist: ['x', 'y'], dropdown: { enabled: 0 } }))

        await t.input.focus()
        await t.listReady()
        await t.press('Shift+Tab')
        await expect(t.tag('c').locator(sel.tagX)).toBeFocused()
        await page.keyboard.press('Backspace')

        await t.expectTags('a', 'b')
        await expect(t.input).toBeFocused()
        expect(await t.events('remove')).toHaveLength(1)
    })

    test('Backspace in a field of its own inside a tag deletes a character there and removes no tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { a11y: { focusableTags: true } }))
        // a field that a custom tag template could hold
        await t.run(tagify => { tagify.getTagElms()[0].append(Object.assign(document.createElement('input'), { className: 'qty' })) })

        await t.tag('a').locator('.qty').focus()
        await page.keyboard.type('12')
        await page.keyboard.press('Backspace')

        await expect(t.tag('a').locator('.qty')).toHaveValue('1')
        await t.expectTags('a', 'b')
    })

    test('#1633 with the list open, Backspace in a field of its own inside a tag deletes a character there and removes no tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,b,c">', el => new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0 } }))
        await t.run(tagify => { tagify.getTagElms()[0].append(Object.assign(document.createElement('input'), { className: 'qty' })) })

        await t.tag('a').locator('.qty').click()
        await t.listReady()
        await page.keyboard.type('12')
        await page.keyboard.press('Backspace')

        await expect(t.tag('a').locator('.qty')).toHaveValue('1')
        expect(await t.events('remove')).toEqual([])
        await t.expectTags('a', 'b', 'c')
    })

    // each row: where Backspace is pressed, the action that puts the focus there, and the first tag after it
    const places = [
        ['a field of its own inside a tag', t => t.tag('aa').locator('.qty').click(), 'aa'],
        ['the text of a tag that is edited', t => t.tag('aa').locator(sel.tagText).dblclick(), 'a'],
    ]

    for (const [where, enter, first] of places)
        test(`#1633 with the list open, Backspace in ${where} removes no tag when the focus moves to the input before \`beforeKeyDown\` answers`, async ({ mount, page }) => {
            const t = await mount('<input value="aa,b,c">', el => {
                window.answers = []
                return new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0 }, hooks: { beforeKeyDown: () => new Promise(resolve => window.answers.push(resolve)) } })
            })
            await t.run(tagify => { tagify.getTagElms()[0].append(Object.assign(document.createElement('input'), { className: 'qty' })) })

            await enter(t)
            await t.listReady()
            await page.keyboard.press('Backspace')
            await t.input.focus()
            expect(await page.evaluate(() => window.answers.splice(0).map(answer => answer()).length)).toBe(1) // the list saw the key

            expect(await t.events('remove')).toEqual([])
            await t.expectTags(first, 'b', 'c')
        })

    test('with the list open and `backspace: "edit"`, a second Backspace before `beforeKeyDown` answers starts no second edit', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => {
            window.answers = []
            return new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0 }, backspace: 'edit', hooks: { beforeKeyDown: () => new Promise(resolve => window.answers.push(resolve)) } })
        })

        await t.input.click()
        await t.listReady()
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Backspace')
        const answered = await page.evaluate(() => window.answers.length) // the input and the list ask for each key

        for (let i = 0; i < answered; i++) {
            await page.evaluate(() => window.answers.shift()())
            await t.settled(() => {}) // the edit starts from a timer
        }

        expect(answered).toBe(4)
        expect(await t.events('edit:start')).toHaveLength(1)
    })

    test('with the list open, Backspace in the empty input of a Tagify inside a tag of another Tagify removes the tag before it', async ({ mount, page }) => {
        const t = await mount('<input value="outer">', el => {
            const outer = new Tagify(el)
            const inner = outer.getTagElms()[0].appendChild(Object.assign(document.createElement('input'), { value: 'a,b' }))
            return new Tagify(inner, { whitelist: ['x', 'y'], dropdown: { enabled: 0 } })
        })

        await t.input.focus()
        await t.listReady()
        await page.keyboard.press('Backspace')

        await t.expectTags('a')
    })

    // puts a field of its own in the first tag, as a custom template may, and types `12` in it
    const typeInField = async (t, page, tagName = 'input') => {
        await t.run((tagify, tagName) => { tagify.getTagElms()[0].append(Object.assign(document.createElement(tagName), { className: 'qty' })) }, tagName)
        await t.tags.locator('.qty').click()
        await page.keyboard.type('12')
        await t.forgetEvents()
    }

    // each row: what Enter does, the data of the tag `b`, what has the focus, the tags after it, and the one event of the three
    const enters = [
        ['a focused tag only edits it', {}, sel.tag, ['a', 'b'], 'edit:start'],
        ['the focused × of a tag only removes it', {}, sel.tagX, ['a'], 'remove'],
        ['a focused tag with `editable: false` chooses the highlighted suggestion', { editable: false }, sel.tag, ['a', 'b', 'x'], 'add'],
    ]

    for (const [what, data, on, tags, event] of enters)
        test(`#1634 with \`a11y.focusableTags\` and the list open, Enter on ${what}`, async ({ mount, page }) => {
            const t = await mount(`<input value='${JSON.stringify([{ value: 'a' }, { value: 'b', ...data }])}'>`, el => new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0 }, a11y: { focusableTags: true } }))

            await t.scope.locator(on).last().focus()
            await page.keyboard.press('ArrowDown') // opens the list
            await t.listReady()
            await page.keyboard.press('Enter')

            await t.expectTags(...tags)
            expect((await t.events('add', 'edit:start', 'remove')).map(event => event.type)).toEqual([event])
        })

    test('#1634 with `a11y.focusableTags`, Enter on the focused × of a tag does not add the text typed in the input', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['x', 'y'], addTagOnBlur: false, dropdown: { enabled: 0 }, a11y: { focusableTags: true } }))

        await t.type('x')
        await t.listReady()
        await t.tags.locator(sel.tagX).last().focus()
        await page.keyboard.press('Enter')

        await t.expectTags('a')
        expect(await t.events('add')).toEqual([])
        await expect(t.input).toHaveText('x')
    })

    test('in select mode with `a11y.focusableTags` and the list open, Enter on the focused value only chooses the highlighted suggestion, and Backspace then removes it', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { mode: 'select', enforceWhitelist: true, whitelist: ['x', 'y', 'a'], a11y: { focusableTags: true } }))

        await t.tags.focus()
        await page.keyboard.press('ArrowDown') // opens the list
        await t.listReady()
        await page.keyboard.press('Enter')
        await t.expectTags('x')
        await expect(t.tag('x')).toBeFocused()

        await page.keyboard.press('Backspace')
        await t.expectTags()
    })

    // each row: why the list does not take the key, and its settings
    for (const [why, dropdown] of [['without a highlighted suggestion', { highlightFirst: false }], ['with `dropdown.position: "manual"`', { position: 'manual' }]])
        test(`in select mode with \`a11y.focusableTags\` and the list open ${why}, Enter on the focused value edits it`, async ({ mount, page }) => {
            const t = await mount('<input value="a">', (el, dropdown) => new Tagify(el, { mode: 'select', whitelist: ['x', 'y'], dropdown, a11y: { focusableTags: true } }), dropdown)

            await t.tags.focus()
            await page.keyboard.press('ArrowDown') // opens the list
            await t.listReady()
            await page.keyboard.press('Enter')

            await expect(t.scope.locator(sel.tagEditing)).toHaveCount(1)
            await t.expectTags('a')
        })

    test('in select mode with `a11y.focusableTags`, Enter on the focused value edits it when the open list was redrawn without a highlighted suggestion', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { mode: 'select', whitelist: ['x', 'y'], a11y: { focusableTags: true } }))

        await t.tags.focus()
        await page.keyboard.press('ArrowDown') // opens the list
        await t.listReady()
        await t.run(tagify => { tagify.dropdown.refilter() })
        expect(await t.run(tagify => tagify.DOM.dropdown.isConnected && !tagify.DOM.dropdown.querySelector('.tagify__dropdown__item--active'))).toBe(true)
        await page.keyboard.press('Enter')

        await expect(t.scope.locator(sel.tagEditing)).toHaveCount(1)
        await t.expectTags('a')
    })

    for (const key of ['Enter', 'Space'])
        test(`#1635 in select mode with \`a11y.focusableTags\`, ${key} on the focused × removes the value and focuses the input`, async ({ mount, page }) => {
            const t = await mount('<input value="a">', el => new Tagify(el, { mode: 'select', whitelist: ['x', 'y'], a11y: { focusableTags: true } }))

            await t.tags.locator(sel.tagX).focus()
            await page.keyboard.press(key)

            await t.expectTags()
            await expect(t.input).toBeFocused()
        })

    // each row: the key, what the field in the tag holds after it, and whether that field keeps the focus
    for (const [key, value, keepsFocus] of [['Enter', '12\n', true], ['Tab', '12', false], ['ArrowRight', '12', true]])
        test(`#1634 with the list open for typed text, ${key} in a field of its own inside a tag is for that field, and adds no suggestion`, async ({ mount, page }) => {
            const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['x', 'y'], addTagOnBlur: false, dropdown: { enabled: 0 }, autoComplete: { tabKey: false } }))

            await t.type('x')
            await t.listReady()
            await typeInField(t, page, 'textarea')
            await page.keyboard.press(key)

            expect(await t.events('add')).toEqual([])
            await t.expectTags('a', 'b')
            await expect(t.tags.locator('.qty')).toHaveValue(value)
            expect(await t.tags.locator('.qty').evaluate(field => field == document.activeElement)).toBe(keepsFocus)
        })

    // each row: the type of the field in the tag, the keys pressed after `12` was typed in it, and what it then holds
    const fieldKeys = [
        ['number', ['ArrowUp'], '13'],
        ['number', ['ArrowDown'], '11'],
        ['text', ['Home', '0'], '012'],
        ['text', ['ArrowLeft', 'End', '0'], '120'],
        ['text', ['PageUp'], '12'],
        ['text', ['PageDown'], '12'],
    ]

    for (const [type, keys, value] of fieldKeys)
        test(`#1673 with the list open, ${keys.join(', ')} in a field of its own inside a tag is for that field, and highlights no suggestion`, async ({ mount, page }) => {
            const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0, highlightFirst: false } }))

            await t.input.click()
            await t.listReady()
            await typeInField(t, page)
            await t.tags.locator('.qty').evaluate((field, type) => { field.type = type }, type)
            for (const key of keys) await page.keyboard.press(key)

            await expect(t.tags.locator('.qty')).toHaveValue(value)
            expect(await t.run(tagify => [tagify.DOM.dropdown.isConnected, tagify.state.ddItemData?.value])).toEqual([true, undefined])
        })

    // each row: the mode, the element in the tag, what it holds after ArrowDown, if that opens the list, and if the tag has a text
    // with the class of the text, which a custom template may lack
    const closedListRows = [
        [undefined, '<input class="own" type="number" value="12">', '11', false, true],
        ['select', '<input class="own" type="number" value="12">', '11', false, true],
        ['select', '<input class="own" type="number" value="12">', '11', false, false],
        [undefined, '<b class="own" contenteditable>12</b>', '12', false, true],
        [undefined, '<b class="own" contenteditable>12</b>', '12', false, false],
        ['select', '<b class="own" contenteditable>12</b>', '12', false, true],
        [undefined, '<button class="own" value="12"></button>', '12', true, true],
    ]

    for (const [mode, html, value, opens, hasText] of closedListRows)
        test(`#1685 ${mode ? `in ${mode} mode, ` : ''}ArrowDown on ${html} inside a tag${hasText ? '' : ' without a text'} ${opens ? 'opens' : 'does not open'} the closed list`, async ({ mount, page }) => {
            const t = await mount('<input value="a">', (el, mode) => new Tagify(el, { mode, whitelist: ['x', 'y'] }), mode)
            await t.run((tagify, [html, hasText]) => {
                const tag = tagify.getTagElms()[0]

                if (!hasText) tagify.getTagTextNode(tag).remove()
                tag.insertAdjacentHTML('beforeend', html)
            }, [html, hasText])
            const field = t.tags.locator('.own')

            await field.focus()

            // in select mode the focus opens the list
            if (mode) {
                await t.listReady()
                await page.keyboard.press('Escape')
                await expect.poll(() => t.run(tagify => tagify.state.dropdown.visible)).toBe(false)
            }

            await page.keyboard.press('ArrowDown')

            expect(await field.evaluate(elm => elm.value ?? elm.textContent)).toBe(value)
            expect(await t.settled(tagify => tagify.state.dropdown.query != null)).toBe(opens)
            await expect(field).toBeFocused()
        })

    // each row: what has the focus, and its selector in <tags>
    for (const [what, selector] of [['a focused tag', sel.tag], ['the focused × of a tag', sel.tagX]])
        test(`#1756 with \`a11y.focusableTags\`, ArrowDown on ${what} opens the list, without scrolling the page`, async ({ mount, page }) => {
            const t = await mount('<input value="a"><div style="height:5000px"></div>', el => new Tagify(el, { whitelist: ['x', 'y'], a11y: { focusableTags: true } }))

            await t.scope.locator(selector).focus()
            await page.keyboard.press('ArrowDown')

            await t.listReady()
            expect(await t.settled(() => scrollY)).toBe(0)
        })

    test('a `beforeKeyDown` hook that rejects ArrowDown keeps the list closed', async ({ mount, page }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['x', 'y'], hooks: { beforeKeyDown: () => Promise.reject() } }))

        await t.press('ArrowDown')

        expect((await t.events('keydown')).length).toBe(1) // the key reached Tagify
        await expect(t.dropdown).toHaveCount(0)
    })

    for (const isNested of [false, true])
        test(`#1685 ArrowDown in a number field of ${isNested ? 'nested web components' : 'a web component'} inside a tag changes the number and does not open the closed list`, async ({ mount, page }) => {
            const t = await mount('<input value="a">', el => new Tagify(el, { whitelist: ['x', 'y'] }))
            await t.addWebComponent('<input type="number" value="12">', isNested)
            const field = t.tags.locator('x-field input')

            await field.focus()
            await page.keyboard.press('ArrowDown')

            await expect(field).toHaveValue('11')
            expect(await t.settled(tagify => tagify.state.dropdown.query != null)).toBe(false)
        })

    // Tagify cannot see that the focus is in a field there
    test('ArrowDown in a number field of a web component with a closed shadow root changes the number', async ({ mount, page }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { whitelist: ['x', 'y'] }))
        await t.run(tagify => {
            const root = tagify.getTagElms()[0].appendChild(document.createElement('x-field')).attachShadow({ mode: 'closed' })

            root.innerHTML = '<input type="number" value="12">'
            window.field = root.firstChild
            window.field.focus()
        })

        await page.keyboard.press('ArrowDown')

        await expect.poll(() => page.evaluate(() => window.field.value)).toBe('11')
    })

    test('#1673 with the list open, Home in an editable element inside a tag moves the caret there', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0 } }))
        await t.run(tagify => { tagify.getTagElms()[0].append(Object.assign(document.createElement('b'), { className: 'note', contentEditable: 'true', textContent: '12' })) })

        await t.input.click()
        await t.listReady()
        await t.tags.locator('.note').click()
        await page.keyboard.press('Home')
        await page.keyboard.type('0')

        await expect(t.tags.locator('.note')).toHaveText('012')
        await expect(t.dropdown).toBeVisible() // the list was there for the key
    })

    // each row: the element in the web component, whether that is in one more component, the key, what is then typed,
    // and what the element holds after it
    const componentFields = [
        ['<input class="qty" type="number" value="12">', false, 'ArrowUp', '', '13'],
        ['<input class="qty" type="number" value="12">', true, 'ArrowUp', '', '13'],
        ['<div class="qty" contenteditable>12</div>', false, 'Home', '0', '012'],
    ]

    for (const [html, isNested, key, text, content] of componentFields)
        test(`#1686 with the list open, ${key} in ${html} of ${isNested ? 'a web component in another' : 'a web component'} inside a tag is for that field, and highlights no suggestion`, async ({ mount, page }) => {
            const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0, highlightFirst: false } })), qty = t.tags.locator('.qty')

            await t.input.click()
            await t.listReady()
            await t.addWebComponent(html, isNested)
            await qty.click()
            await page.keyboard.press(key)
            await page.keyboard.type(text)

            expect(await qty.evaluate(field => field.value ?? field.textContent)).toBe(content)
            expect(await t.run(tagify => [tagify.DOM.dropdown.isConnected, tagify.state.ddItemData?.value])).toEqual([true, undefined])
        })

    test('with the list open, ArrowDown on a button in a web component inside a tag highlights a suggestion', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0, highlightFirst: false } }))

        await t.input.click()
        await t.listReady()
        await t.addWebComponent('<button>+</button>')
        await t.tags.locator('button').focus()
        await page.keyboard.press('ArrowDown')

        await expect.poll(() => t.run(tagify => tagify.state.ddItemData?.value)).toBe('x')
    })

    // a custom template that makes every tag a web component, with a field that holds `12` in its shadow root
    const mountComponentTags = async (mount, settings, value = 'a,b') => {
        const t = await mount(`<textarea>${value}</textarea>`, (el, settings) => {
            customElements.get('x-tag') || customElements.define('x-tag', class extends HTMLElement {
                constructor(){
                    super()
                    this.attachShadow({ mode: 'open' }).innerHTML = '<slot></slot><input class="qty" value="12">'
                }
            })

            return new Tagify(el, { ...settings, templates: {
                tag(data, { settings: { classNames, a11y, mode } }){
                    return `<x-tag class="${classNames.tag}" contenteditable="false" tabindex="${a11y.focusableTags ? 0 : -1}" ${this.getAttributes(data)}><div><span ${mode == 'select' ? 'contenteditable="true"' : ''} class="${classNames.tagText}">${data.value}</span></div></x-tag>`
                }
            } })
        }, settings), qty = t.tags.locator('.qty').first()

        // only in select mode does a click on the field open the list
        if (settings.dropdown && settings.mode != 'select') await t.input.click()
        await qty.click()
        if (settings.dropdown) await t.listReady()
        return { t, qty }
    }

    const LIST = { whitelist: ['x', 'y'], dropdown: { enabled: 0, highlightFirst: false } },
          MIX_VALUE = 'hi [[{"value":"a"}]] yo'

    // each row: the settings, the original value, the keys, and what the field in the tag holds after them
    const componentTagKeys = [
        ['Backspace', {}, 'a,b', ['End', 'Backspace'], '1'],
        ['Backspace in select mode', { mode: 'select', ...LIST }, 'a', ['End', 'Backspace'], '1'],
        ['Backspace in mix mode', { mode: 'mix' }, MIX_VALUE, ['End', 'Backspace'], '1'],
        ['Enter with `a11y.focusableTags`', { a11y: { focusableTags: true } }, 'a,b', ['End', 'Enter', '3'], '123'],
        ['Home with the list open', LIST, 'a,b', ['Home', '0'], '012'],
    ]

    for (const [what, settings, value, keys, content] of componentTagKeys)
        test(`#1758 ${what} in a field of a tag that is itself a web component is for that field`, async ({ mount, page }) => {
            const { t, qty } = await mountComponentTags(mount, settings, value),
                  tags = await t.run(tagify => tagify.value.map(tag => tag.value))

            for (const key of keys) await page.keyboard.press(key)

            await expect(qty).toHaveValue(content)
            await expect(qty).toBeFocused()
            expect(await t.events('remove', 'edit:start')).toEqual([])
            expect(await t.run(tagify => [tagify.value.map(tag => tag.value), tagify.state.ddItemData?.value])).toEqual([tags, undefined])
        })

    test('#1758 ArrowDown in a number field of a tag that is itself a web component changes the number and does not open the closed list', async ({ mount, page }) => {
        const { t, qty } = await mountComponentTags(mount, { whitelist: ['x', 'y'] })

        await qty.evaluate(field => { field.type = 'number' })
        await page.keyboard.press('ArrowDown')

        await expect(qty).toHaveValue('11')
        expect(await t.settled(tagify => tagify.state.dropdown.query != null)).toBe(false)
    })

    test('#1758 ArrowDown on a slider of its own in a tag that is itself a web component is not prevented', async ({ mount, page }) => {
        const { t } = await mountComponentTags(mount, { whitelist: ['x', 'y'] })

        await t.run(tagify => {
            const root = tagify.getTagElms()[0].shadowRoot

            root.innerHTML = '<slot></slot><b role="slider" tabindex="0">12</b>'
            root.querySelector('b').focus()
            window.addEventListener('keydown', e => { window.wasPrevented = e.defaultPrevented }, { once: true })
        })
        await page.keyboard.press('ArrowDown')

        expect(await page.evaluate(() => window.wasPrevented)).toBe(false)
        await t.listReady() // Tagify got the key
    })

    test('#1758 in mix mode, text cut and pasted in a field of a tag that is itself a web component stays there, and undo changes only that text', async ({ mount, page }) => {
        const { t, qty } = await mountComponentTags(mount, { mode: 'mix' }, MIX_VALUE),
              original = await t.original.inputValue()

        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('ControlOrMeta+x')
        await expect(qty).toHaveValue('')
        await page.keyboard.press('ControlOrMeta+v')
        await expect(qty).toHaveValue('12')
        await expect(qty).toBeFocused()

        await page.keyboard.press('ControlOrMeta+z')
        await expect(qty).toHaveValue('')
        expect(await t.events('paste')).toEqual([])
        expect((await t.original.inputValue()).trim()).toBe(original.trim())
    })

    test('#1758 in mix mode, undo from the input takes back what was typed last, in a field of a tag that is itself a web component', async ({ mount, page, browserName }) => {
        const { t, qty } = await mountComponentTags(mount, { mode: 'mix' }, MIX_VALUE)

        await page.keyboard.press('End')
        await page.keyboard.insertText('3')
        await t.input.focus()
        await page.keyboard.press('ControlOrMeta+z')

        // in Firefox a form field has an undo history of its own
        await expect(qty).toHaveValue(browserName == 'firefox' ? '123' : '12')
        expect((await t.original.inputValue()).trim()).toBe(MIX_VALUE)
    })

    test('#1758 in select mode, Tab from a field of a value that is itself a web component leaves the tag', async ({ mount, page }) => {
        const { t, qty } = await mountComponentTags(mount, { mode: 'select' }, 'a')

        await expect(qty).toBeFocused()
        await page.keyboard.press('Tab')

        await expect.poll(() => t.run(tagify => tagify.DOM.scope.contains(document.activeElement))).toBe(false)
    })

    test('#1758 Backspace on a focused tag that is itself a web component removes it', async ({ mount, page }) => {
        const { t } = await mountComponentTags(mount, { a11y: { focusableTags: true } })

        await page.keyboard.press('Shift+Tab') // from the field to its tag
        await page.keyboard.press('Backspace')

        await t.expectTags('b')
    })

    test('in select mode with the list closed, a click on the frame of the field starts the edit of the value', async ({ mount }) => {
        const t = await mount('<input value="a">', el => new Tagify(el, { mode: 'select', whitelist: ['x', 'y'], dropdown: { enabled: 0 } }))

        await t.run(tagify => { tagify.DOM.scope.click() }) // by script: a real press also gives the focus, which opens the list first

        await expect(t.tags).toHaveClass(/tagify__tag--editable/)
    })

    // each row: what is clicked, what is in the value, and what is in the shadow root of a web component in it
    const clicksInComponents = [
        ['a field of a web component inside the value', '<x-field></x-field>', '<input class="qty" value="12">'],
        ['an editable element of a web component inside the value', '<x-field></x-field>', '<div class="qty" contenteditable>12</div>'],
        ['text of a web component in an editable element inside the value', '<div contenteditable><x-field></x-field></div>', '<b class="qty">12</b>'],
    ]

    for (const [what, html, shadowHtml] of clicksInComponents)
        test(`#1758 in select mode, a click on ${what} starts no edit`, async ({ mount }) => {
            const t = await mount('<input value="a">', el => new Tagify(el, { mode: 'select' }))

            await t.run((tagify, [html, shadowHtml]) => {
                tagify.getTagElms()[0].insertAdjacentHTML('beforeend', html)
                document.querySelector('x-field').attachShadow({ mode: 'open' }).innerHTML = shadowHtml
            }, [html, shadowHtml])
            await t.tags.locator('.qty').click()

            expect((await t.events('click')).length).toBe(1) // the click reached Tagify
            await expect(t.tags).not.toHaveClass(/tagify__tag--editable/)
        })

    test('with the list open, Escape in a field of its own inside a tag closes the list', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0 } }))

        await t.input.click()
        await t.listReady()
        await typeInField(t, page)
        await page.keyboard.press('Escape')

        await expect(t.dropdown).toHaveCount(0)
        await expect(t.tags.locator('.qty')).toBeFocused()
    })

    for (const [what, selector] of [['the focused × of a tag', sel.tagX], ['a button inside a tag', 'button']])
        test(`with \`a11y.focusableTags\` and the list open, ArrowDown on ${what} highlights a suggestion`, async ({ mount, page }) => {
            const t = await mount('<input value="a,b">', el => new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0, highlightFirst: false }, a11y: { focusableTags: true } }))

            await t.run(tagify => { tagify.getTagElms()[1].append(document.createElement('button')) })
            await t.input.click()
            await t.listReady()
            await t.tag('b').locator(selector).focus()
            await page.keyboard.press('ArrowDown')

            await expect.poll(() => t.run(tagify => tagify.state.ddItemData?.value)).toBe('x')
        })

    test('#1634 with the list open, Enter in a field of its own inside a tag adds no suggestion when the focus moves to the input before `beforeKeyDown` answers', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">', el => {
            window.answers = []
            return new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0 }, hooks: { beforeKeyDown: () => new Promise(resolve => window.answers.push(resolve)) } })
        })

        await t.input.click()
        await t.listReady()
        await typeInField(t, page)
        await page.keyboard.press('Enter')
        await t.input.focus()
        expect(await page.evaluate(() => window.answers.splice(0).map(answer => answer()).length)).toBe(3) // the list saw the keys

        expect(await t.events('add')).toEqual([])
        await t.expectTags('a', 'b')
    })

    test('#1634 with the list open, Enter in a field of its own inside a tag leaves a refused edit of another tag as it is', async ({ mount, page }) => {
        const t = await mount('<input value="a,b,cc">', el => new Tagify(el, { whitelist: ['x', 'y'], dropdown: { enabled: 0 } }))

        await t.tag('cc').locator(sel.tagText).dblclick()
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type('b') // a duplicate: the edit stays open
        await typeInField(t, page)
        await page.keyboard.press('Enter')

        expect(await t.events('dropdown:select', 'edit:updated')).toEqual([])
        expect(await t.run(tagify => [!!tagify.state.editing, tagify.value.map(tag => tag.value)])).toEqual([true, ['a', 'b', 'cc']])
        await expect(t.tags.locator('.qty')).toBeFocused()
    })

    // each row: the setting `backspace`, the key, and what the field in the tag holds after it
    for (const [backspace, key, value] of [[false, 'Backspace', '1'], ['edit', 'Backspace', '1'], [false, 'Delete', '1'], [true, 'Enter', '12\n']])
        test(`#1653 in mix mode with \`backspace: ${JSON.stringify(backspace)}\`, ${key} in a field of its own inside a tag is for that field`, async ({ mount, page }) => {
            const t = await mount('<textarea>[[{"value":"a"}]] x [[{"value":"b"}]]</textarea>', (el, backspace) => new Tagify(el, { mode: 'mix', pattern: /@/, backspace }), backspace)

            await typeInField(t, page, 'textarea')
            if (key == 'Delete') await page.keyboard.press('ArrowLeft')
            await page.keyboard.press(key)

            expect(await t.events('edit:start', 'remove')).toEqual([])
            await expect(t.tags.locator('.qty')).toHaveValue(value)
            await expect(t.tags.locator('.qty')).toBeFocused()
            await expect(t.tags.locator('br')).toHaveCount(0)
            await t.expectTags('a', 'b')
        })

    test('with `a11y.focusableTags`, holding Enter on the focused × button of a tag removes it and starts no edit of the next tag', async ({ mount, page }) => {
        const t = await mount('<input value="a,b,c">', el => new Tagify(el, { a11y: { focusableTags: true } }))

        await t.tag('b').locator(sel.tagX).focus()
        await page.keyboard.down('Enter')
        await page.keyboard.down('Enter') // a repeat of the held key
        await page.keyboard.up('Enter')

        await t.expectTags('a', 'c')
        expect(await t.events('edit:start')).toEqual([])
    })

    // each row: the settings, and the label of the input they give
    const labels = [
        ['with `a11y.inputAriaLabel`', { a11y: { inputAriaLabel: 'My tags' } }, 'My tags'],
        ['by default', {}, 'Tags input field'],
    ]

    for (const [how, settings, label] of labels)
        test(`${how}, the input, the × buttons and the list have their roles and labels`, async ({ mount }) => {
            const t = await mount('<input value="a">', (el, settings) => new Tagify(el, { whitelist: ['apple'], dropdown: { enabled: 0 }, ...settings }), settings)

            await expect(t.input).toHaveAttribute('role', 'textbox')
            await expect(t.input).toHaveAttribute('aria-label', label)
            await expect(t.tag('a').locator(sel.tagX)).toHaveAttribute('role', 'button')
            await expect(t.tag('a').locator(sel.tagX)).toHaveAttribute('aria-label', 'remove tag')

            await t.input.click()
            await expect(t.suggestion('apple')).toHaveAttribute('role', 'option')
            await expect(t.dropdown).toHaveAttribute('role', 'listbox')
        })
})

test.describe('undo and redo', () => {
    // the events other than the keys and the focus, by name
    const fired = async t => (await t.events()).map(event => event.type).filter(type => type != 'keydown' && type != 'focus')

    for (const { key, noRedoIn } of REDO) {
        test(`undo, and redo with ${key}, of text typed in the input change only the text, and Enter then makes a tag of it`, async ({ mount, page, browserName }) => {
            test.skip(browserName == noRedoIn, `${key} redoes nothing in ${browserName}`)
            const t = await mount('<input value="a">')

            await t.input.focus()
            await page.keyboard.insertText('abc')
            await page.keyboard.press(UNDO)
            await expect(t.input).toHaveText('')

            await page.keyboard.press(key)
            await expect(t.input).toHaveText('abc')
            await t.expectTags('a')

            await t.press('Enter')
            await t.expectTags('a', 'abc')
        })

        test(`after Enter made a tag, undo and ${key} keep the tag and put no text back in the input`, async ({ mount, page, browserName }) => {
            test.skip(browserName == noRedoIn, `${key} redoes nothing in ${browserName}`)
            const t = await mount('<input value="a">')

            await t.input.focus()
            await page.keyboard.insertText('abc')
            await t.press('Enter')
            await t.expectTags('a', 'abc')

            await page.keyboard.press(UNDO)
            await expect(t.input).toHaveText('')
            await t.expectTags('a', 'abc')

            await page.keyboard.press(key)
            await expect(t.input).toHaveText('')
            await t.expectTags('a', 'abc')
        })
    }

    test('after Enter made a tag, undo takes back the text typed next and redo gives it back, and undo stops there', async ({ mount, page }) => {
        const t = await mount('<input value="a">')

        await t.input.focus()
        await page.keyboard.insertText('abc')
        await t.press('Enter')
        await t.expectTags('a', 'abc')
        await page.keyboard.insertText('def')

        await page.keyboard.press(UNDO)
        await expect(t.input).toHaveText('')
        await page.keyboard.press(REDO[0].key)
        await expect(t.input).toHaveText('def')

        // the second undo reaches the tag made by Enter: neither it nor the redo after it changes anything
        await page.keyboard.press(UNDO)
        await page.keyboard.press(UNDO)
        await page.keyboard.press(REDO[0].key)

        await expect(t.input).toHaveText('')
        await t.expectTags('a', 'abc')
    })

    // text that a program inserts, as an emoji button does, comes without a "beforeinput" in Chromium and Firefox
    const insertByProgram = page => page.evaluate(() => document.execCommand('insertText', false, 'E'))

    // each row: who inserts the text after the refused one
    for (const [who, insert] of [['the user', page => page.keyboard.insertText('E')], ['a program', insertByProgram]])
        test(`#1792 after a refused text went back to the input, undo and redo change only the text that ${who} adds to it`, async ({ mount, page }) => {
            const t = await mount('<input>', el => new Tagify(el, { whitelist: ['x'], enforceWhitelist: true, createInvalidTags: false }))

            await t.input.focus()
            await page.keyboard.insertText('abc')
            await t.press('Enter')
            expect(await fired(t)).toContain('invalid')
            await t.press('End') // the text is selected: this keeps it
            await insert(page)
            await expect(t.input).toHaveText('abcE')

            await page.keyboard.press(UNDO)
            await expect(t.input).toHaveText('abc')
            await page.keyboard.press(REDO[0].key)
            await expect(t.input).toHaveText('abcE')

            // the second undo reaches the text that was put back: neither it nor the redo after it changes anything
            await page.keyboard.press(UNDO)
            await page.keyboard.press(UNDO)
            await page.keyboard.press(REDO[0].key)

            await t.events() // settled
            await expect(t.input).toHaveText('abc')
            await t.expectTags()
        })

    test('#1792 undo right after a refused text went back to the input leaves the text and its selection, so typing replaces it', async ({ mount, page }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['x'], enforceWhitelist: true, createInvalidTags: false }))

        await t.input.focus()
        await page.keyboard.insertText('abc')
        await t.press('Enter')
        expect(await fired(t)).toContain('invalid')

        await page.keyboard.press(UNDO)
        await expect(t.input).toHaveText('abc')
        await page.keyboard.insertText('E')

        await expect(t.input).toHaveText('E')
    })

    test('after Enter made a tag, undo and redo change only the text that a program inserts next', async ({ mount, page }) => {
        const t = await mount('<input>')

        await t.input.focus()
        await page.keyboard.insertText('abc')
        await t.press('Enter')
        await t.expectTags('abc')
        await insertByProgram(page)
        await expect(t.input).toHaveText('E')

        await page.keyboard.press(UNDO)
        await page.keyboard.press(UNDO)
        await page.keyboard.press(REDO[0].key)

        await t.events() // settled
        await expect(t.input).toHaveText('')
        await t.expectTags('abc')
    })

    test('redo still gives back undone text after a suggestion was chosen', async ({ mount, page }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['kk', 'mm'], dropdown: { enabled: 0 } }))

        await t.input.focus()
        await page.keyboard.insertText('abc')
        await page.keyboard.press(UNDO)
        await expect(t.input).toHaveText('')
        await t.suggestion('kk').click()
        await t.expectTags('kk')
        await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBeFalsy()
        await t.input.focus()

        await page.keyboard.press(REDO[0].key)

        await expect(t.input).toHaveText('abc')
        await t.expectTags('kk')
    })

    test('after typed text was deleted and a suggestion chosen, undo does not bring the text back', async ({ mount, page }) => {
        const t = await mount('<input>', el => new Tagify(el, { whitelist: ['kk', 'mm'], dropdown: { enabled: 0 } }))

        await t.input.focus()
        await page.keyboard.insertText('hello')
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.press('Backspace')
        await expect(t.input).toHaveText('')
        await t.suggestion('kk').click()
        await t.expectTags('kk')
        await expect.poll(() => t.run(tagify => tagify.state.actions.selectOption)).toBeFalsy()
        await t.input.focus()

        await page.keyboard.press(UNDO)

        await t.events() // settled
        await expect(t.input).toHaveText('')
        await t.expectTags('kk')
    })

    test('undo and redo after Backspace removed a tag leave the tags and the input as they are', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">')

        await t.press('Backspace')
        await t.expectTags('a')
        await t.forgetEvents()

        for (const key of ALL_UNDO_KEYS) await page.keyboard.press(key)

        await expect(t.input).toHaveText('')
        await t.expectTags('a')
        expect(await fired(t)).toEqual([])
    })

    test('undo and redo with nothing to undo change nothing and fire no event', async ({ mount, page }) => {
        const t = await mount('<input value="a,b">')

        await t.input.focus()
        for (const key of ALL_UNDO_KEYS) await page.keyboard.press(key)

        await expect(t.input).toHaveText('')
        await t.expectTags('a', 'b')
        expect(await fired(t)).toEqual([])
        expect(await t.changes()).toEqual([])
    })
})
