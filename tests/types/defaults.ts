// Compiled by `pnpm run test:types`, never run: keeps src/tagify.d.ts in step with the defaults of the source.
// A default that is added, renamed or removed in src/parts/ fails here until the declarations follow.

import type { AutoCompleteSettings, ClassNames, DropdownSettings, Hooks, Settings, Templates, Texts } from '@yaireo/tagify'
import defaults from '../../src/parts/defaults.js'
import templates from '../../src/parts/templates.js'
import texts from '../../src/parts/texts.js'

/** fails to compile unless the two lists of names are the same; the error message names the difference */
declare function sameNames<A extends string, B extends string>(...missing: [Exclude<A, B>] extends [never] ? [Exclude<B, A>] extends [never] ? [] : [notInTheFirst: Exclude<B, A>] : [notInTheSecond: Exclude<A, B>]): void

// the settings that have a default but are not in README.md, and so are not declared
type Undocumented = 'classNames'

sameNames<keyof typeof defaults, (keyof Settings & keyof typeof defaults) | Undocumented>()
sameNames<keyof typeof defaults.dropdown, keyof DropdownSettings & keyof typeof defaults.dropdown>()
sameNames<keyof typeof defaults.classNames, keyof ClassNames>()
sameNames<keyof typeof defaults.hooks, keyof Hooks>()
sameNames<keyof typeof defaults.a11y, keyof NonNullable<Settings['a11y']>>()
sameNames<keyof typeof defaults.autoComplete, keyof AutoCompleteSettings>()
sameNames<keyof typeof defaults.mixMode, keyof NonNullable<Settings['mixMode']>>()
sameNames<keyof typeof templates, keyof Templates>()
sameNames<keyof typeof texts, keyof Texts>()
