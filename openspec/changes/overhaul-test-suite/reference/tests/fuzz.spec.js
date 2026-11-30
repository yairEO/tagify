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

test('random sequences of actions keep the tags consistent', { tag: '@fuzz' }, async ({ mount }) => {
    test.setTimeout(300_000)

    await fc.assert(fc.asyncProperty(fc.array(action, { minLength: 1, maxLength: 12 }), async actions => {
        const t = await mount('<input>')
        const model = []

        for (const step of actions) {
            if (step.do == 'type') {
                await t.type(step.text)
                await t.press('Enter')
                // a refused value stays in the input for a moment, marked as invalid, before Tagify clears it
                await expect(t.input).toHaveText('')
                add(model, step.text)
            }
            else if (step.do == 'paste') {
                await t.paste(step.text)
                step.text.split(',').forEach(text => add(model, text))
            }
            else if (step.do == 'addTags') {
                await t.run((tagify, text) => { tagify.addTags(text) }, step.text)
                add(model, step.text)
            }
            else if (step.do == 'backspace') {
                await t.press('Backspace')
                model.pop()
            }
            else if (step.index < model.length) {
                await t.tags.nth(step.index).locator(sel.tagX).click()
                model.splice(step.index, 1)
            }

            // a refused value is shown for a moment as a tag marked invalid, and then removed. Until it is gone, it is
            // the tag that Backspace or the next remove button would hit
            await expect(t.invalidTags).toHaveCount(0)
            await t.expectTags(...model)
        }
    }), { numRuns: 25 })
})
