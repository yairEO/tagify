import fc from 'fast-check'
import { test, expect, sel } from './support/fixtures'

// Random sequences of user actions, checked against a model: a plain array that says which tags should exist.
// When a sequence fails, fast-check shrinks it to the shortest one that still fails and prints it with its seed.
// To replay a failure, put the printed `seed` and `path` in the options of fc.assert() below.
// Run with `pnpm run test:fuzz`. The other test commands skip this file (see playwright.config.js).

const word = fc.constantFrom('a', 'b', 'c', 'ab', 'A', ' a ', 'a b')

const action = fc.oneof(
    fc.record({ do: fc.constant('type'), text: word }),
    fc.record({ do: fc.constant('paste'), text: fc.array(word, { minLength: 1, maxLength: 3 }).map(words => words.join(',')) }),
    fc.record({ do: fc.constant('addTags'), text: word }),
    fc.record({ do: fc.constant('backspace') }),
    fc.record({ do: fc.constant('remove'), index: fc.nat(5) }),
)

// what Tagify should do with a new value, with its default settings: trim it, and refuse blanks and duplicates
function add(model, text) {
    const value = text.trim()

    if (value && !model.some(tag => tag.toLowerCase() == value.toLowerCase())) model.push(value)
}

// runs one of the actions above, and changes the model as `addTo` says a new value changes it
async function act(t, model, step, addTo) {
    if (step.do == 'type') {
        await t.type(step.text)
        await t.press('Enter')
        // a refused value stays in the input for a moment, marked as invalid, before Tagify clears it
        await expect(t.input).toHaveText('')
        addTo(model, step.text)
    }
    else if (step.do == 'paste') {
        await t.paste(step.text)
        step.text.split(',').forEach(text => addTo(model, text))
    }
    else if (step.do == 'addTags') {
        await t.run((tagify, text) => { tagify.addTags(text) }, step.text)
        addTo(model, step.text)
    }
    else if (step.do == 'backspace') {
        await t.press('Backspace')
        model.pop()
    }
    else if (step.index < model.length) {
        await t.tags.nth(step.index).locator(sel.tagX).click()
        model.splice(step.index, 1)
    }
}

// a refused value is shown for a moment as a tag marked invalid, and then removed. Until it is gone, it is the tag that
// Backspace or the next remove button would hit
async function settled(t, model) {
    await expect(t.invalidTags).toHaveCount(0)
    await t.expectTags(...model)
}

test('random sequences of actions keep the tags consistent', { tag: '@fuzz' }, async ({ mount }) => {
    test.setTimeout(300_000)

    await fc.assert(fc.asyncProperty(fc.array(action, { minLength: 1, maxLength: 12 }), async actions => {
        const t = await mount('<input>')
        const model = []

        for (const step of actions) {
            await act(t, model, step, add)
            await settled(t, model)
        }
    }), { numRuns: 25 })
})

const MAX_TAGS = 3

// with `duplicates: true` and `maxTags`: trim the value, refuse blanks, accept duplicates, and refuse every value beyond
// the maximum
function addUpToMax(model, text) {
    const value = text.trim()

    if (value && model.length < MAX_TAGS) model.push(value)
}

test('random sequences of actions keep the tags consistent with `duplicates` and `maxTags`', { tag: '@fuzz' }, async ({ mount }) => {
    test.setTimeout(300_000)

    await fc.assert(fc.asyncProperty(fc.array(action, { minLength: 1, maxLength: 12 }), async actions => {
        const t = await mount('<input>', (el, maxTags) => new Tagify(el, { duplicates: true, maxTags }), MAX_TAGS)
        const model = []

        for (const step of actions) {
            await act(t, model, step, addUpToMax)
            await settled(t, model)
        }
    }), { numRuns: 25 })
})

const editAction = fc.record({ do: fc.constant('edit'), index: fc.nat(5), text: word })

test('random sequences of actions with edits keep the tags consistent', { tag: '@fuzz' }, async ({ mount, page }) => {
    test.setTimeout(300_000)

    await fc.assert(fc.asyncProperty(fc.array(fc.oneof(action, editAction), { minLength: 1, maxLength: 12 }), async actions => {
        const t = await mount('<input>')
        const model = []

        for (const step of actions) {
            if (step.do != 'edit') await act(t, model, step, add)
            else if (step.index < model.length) {
                const value = step.text.trim()

                // an edit into a duplicate of another tag keeps the tag in edit mode until it is corrected or Escape is
                // pressed (#1035, as intended): such a step is left out, so that every sequence ends each edit
                if (model.some((tag, index) => index != step.index && tag.toLowerCase() == value.toLowerCase())) continue

                // the keys go to the page: while a tag is edited, the focus is in its text
                await t.tags.nth(step.index).locator(sel.tagText).dblclick()
                await page.keyboard.press('ControlOrMeta+a')
                await page.keyboard.type(step.text)
                await page.keyboard.press('Enter')
                await expect(t.scope.locator(sel.tagEditing)).toHaveCount(0)
                model[step.index] = value
            }

            await settled(t, model)
        }
    }), { numRuns: 25 })
})

// select mode: at most one value, chosen from the list or typed. The typed words are items of the list or match none
// of them: a typed word that is a part of an item (like "app") makes the list highlight that item, and Enter then
// chooses the item, not the word
const fruits = ['apple', 'banana', 'cherry', 'date']
const active = new RegExp(sel.dropdownItemActive.slice(1))

const selectAction = fc.oneof(
    fc.record({ do: fc.constant('choose'), index: fc.nat(fruits.length - 1) }),
    fc.record({ do: fc.constant('type'), text: fc.constantFrom('apple', 'date', 'kiwi', 'zz') }),
    fc.record({ do: fc.constant('backspace') }),
)

test('random sequences of actions keep the value of select mode consistent', { tag: '@fuzz' }, async ({ mount, page }) => {
    test.setTimeout(300_000)

    // how many times the list opened since mount(): listReady() waits for the next one
    const shown = t => t.run(tagify => tagify.testEvents.filter(event => event.type == 'dropdown:show').length)

    await fc.assert(fc.asyncProperty(fc.array(selectAction, { minLength: 1, maxLength: 10 }), async actions => {
        const t = await mount('<button>before</button><input>', (el, whitelist) => new Tagify(el, { mode: 'select', whitelist }), fruits)
        // the text of the value: a click on it, not on the scope, which is the X button for a short value
        const valueText = t.scope.locator(sel.tagText)
        let model = []

        // opens the list with `open` (a click on the input, or on the text of the value if there is one), and waits until
        // the list listens to keys and clicks
        async function openList(open = () => (model.length ? valueText : t.input).click()) {
            const count = await shown(t)

            await open()
            await t.listReady(count + 1)
        }

        for (const step of actions) {
            // every action starts from outside the field, as when the user comes back to it
            await page.evaluate(() => document.activeElement?.blur())

            if (step.do == 'choose') {
                await openList()
                await t.suggestion(fruits[step.index]).click()
                model = [fruits[step.index]]
            }
            else if (step.do == 'type') {
                const editing = model.length > 0

                // retyping the text the value already has leaves the list unfiltered, as when the value is clicked
                // (#775), and Enter then chooses whichever item is highlighted: nothing to check, so the step is left out
                if (editing && step.text == model[0]) continue

                await openList()
                // with a value, the click puts the text of the value in edit mode, and the typing replaces that text
                if (editing) await page.keyboard.press('ControlOrMeta+a')
                await page.keyboard.type(step.text)
                await expect(editing ? valueText : t.input).toHaveText(step.text)
                // Enter goes to the list while it is open: wait until it shows what was typed. An item of the list is
                // listed alone and highlighted; for other text the list closes, and for 100 ms Tagify still counts it as
                // open and leaves Enter to it, which then does nothing
                if (fruits.includes(step.text)) {
                    await expect(t.suggestions).toHaveText([step.text])
                    await expect(t.suggestion(step.text)).toHaveClass(active)
                }
                else {
                    await expect(t.dropdown).toHaveCount(0)
                    await expect.poll(() => t.run(tagify => !tagify.state.dropdown.visible)).toBe(true)
                }
                await page.keyboard.press('Enter')
                model = [step.text]
            }
            else if (!model.length) {
                // reaching the empty field with Tab opens the list; Backspace there changes nothing, and Escape closes it
                await openList(async () => {
                    await page.getByRole('button', { name: 'before' }).focus()
                    await page.keyboard.press('Tab')
                })
                await page.keyboard.press('Backspace')
                await page.keyboard.press('Escape')
            }
            else {
                // The value is cleared by deleting its text and leaving the field with Tab. Two other ways are left out,
                // because once a value was chosen in the field they fail (decisions 53 and 54 of decisions.md):
                // reaching the field with Tab and pressing Backspace (the focus is lost at once and Backspace does
                // nothing), and deleting the text and then clicking outside (the value is cleared, but the list opens
                // again and stays open). Both work on a value given in the field's HTML
                await openList()
                await page.keyboard.press('ControlOrMeta+a')
                await page.keyboard.press('Backspace')
                await expect(valueText).toHaveText('')
                await page.keyboard.press('Tab')
                model = []
            }

            await t.expectTags(...model)
            await expect(t.dropdown).toHaveCount(0)
            // for 100 ms after the list closed, Tagify still counts it as open, and a click on the value closes it
            // instead of opening it: the next action waits until that is over
            await expect.poll(() => t.run(tagify => !tagify.state.dropdown.visible)).toBe(true)
        }
    }), { numRuns: 25 })
})

// pieces that mean something to the HTML parser, glued together in any order. Without the backtick: escapeHTML() turns it
// into an apostrophe, which is safe, but not the same text
const htmlPiece = fc.constantFrom('', 'x', 'A', 'on', 'onclick', 'ONCLICK=1', ' ', '\n', '\t', '\f', '=', '"', "'", '<', '>', '/', '/>', '<!--', '&', '&quot;', '&#34;', '-', '_', '.', ':', '$', '1', 'é', '<img src=x onerror=1>', '</tag>')
const htmlText = fc.array(htmlPiece, { maxLength: 4 }).map(pieces => pieces.join(''))
const tagData = fc.record({
    value: htmlText,
    class: fc.option(fc.oneof(htmlText, fc.array(htmlText, { maxLength: 2 })), { nil: undefined }),
    title: fc.option(htmlText, { nil: undefined }),
    // the other properties, as pairs of a name and a value
    others: fc.array(fc.tuple(htmlText, fc.oneof(htmlText, fc.array(htmlText, { maxLength: 2 }), fc.integer(), fc.boolean(), fc.constant(null))), { maxLength: 3 }),
})

// What the browser makes of the HTML is the judge, so nothing here repeats how Tagify decides which names are safe
test('#1567 random tag data adds no element, no event handler and no attribute of another name', { tag: '@fuzz' }, async ({ mount }) => {
    test.setTimeout(300_000)

    const t = await mount('<input>')

    await fc.assert(fc.asyncProperty(tagData, async ({ others, ...known }) => {
        const result = await t.run((tagify, { others, known }) => {
            const data = { ...Object.fromEntries(others), ...known }
            const list = document.createElement('template')   // nothing in it runs
            const read = (element, own) => ({
                // an attribute has the lowercase name of a property, and exactly its value
                unexpected: [...element.attributes].filter(({ name, value }) => !own.includes(name) &&
                    (name.startsWith('on') || !others.some(([key, given]) => key.toLowerCase() == name && String(given) === value))).map(({ name, value }) => [name, value]),
                // the names that are surely harmless are not left out
                missing: others.map(([key]) => key).filter(key => /^[a-z_][a-z1_.:-]*$/i.test(key) && !/^(on|__)/i.test(key) && !element.hasAttribute(key)),
                class: element.className.replace(/\s+/g, ' ').trim(),
            })

            const tag = tagify.createTagElem({ ...data })
            const refused = tagify.createTagElem({ ...data }, { class: data.class, title: data.value + ' is refused' })

            list.innerHTML = tagify.dropdown.createListHTML([data])

            return {
                tags: [tag, refused].map(element => ({
                    ...read(element, ['title', 'contenteditable', 'tabindex', 'class', 'value']),
                    elements: [...element.querySelectorAll('*')].map(node => node.localName),
                    text: element.querySelector('.' + tagify.settings.classNames.tagText).textContent.trim(),   // blank text is dropped
                    title: element.title,
                    value: element.getAttribute('value'),
                })),
                suggestion: {
                    ...read(list.content.firstElementChild, ['title', 'tabindex', 'class', 'value', 'role', 'mappedvalue']),
                    elements: list.content.querySelectorAll('*').length,
                    text: list.content.textContent,
                },
            }
        }, { others, known })

        const classes = name => `${name} ${known.class ?? ''}`.replace(/\s+/g, ' ').trim()
        const tag = { unexpected: [], missing: [], class: classes('tagify__tag'), elements: ['x', 'div', 'span'], text: known.value.trim(), value: known.value }

        expect(result).toEqual({
            tags: [{ ...tag, title: known.title || known.value }, { ...tag, title: known.value + ' is refused' }],
            suggestion: { unexpected: [], missing: [], class: classes('tagify__dropdown__item'), elements: 1, text: known.value },
        })
    }), { numRuns: 1000 })
})
