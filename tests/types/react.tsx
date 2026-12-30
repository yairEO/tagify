// Compiled by `pnpm run test:types`, never run: the React wrapper as README.md ("React") documents it

import { useCallback, useRef } from 'react'
import Tags, { MixedTags } from '@yaireo/tagify/react'
import type { TagsProps } from '@yaireo/tagify/react'
import TagsByItsOldPath from '@yaireo/tagify/dist/react.tagify'
import type Tagify from '@yaireo/tagify'
import type { TagData, TagifyEvent } from '@yaireo/tagify'

interface Person extends TagData {
    value: string
    email: string
}

// a React component as a template: it gets the arguments of the template
const Tag = (tagData: TagData, tagify: Tagify) => <span className={tagify.settings.classNames.tag}>{tagData.value}</span>

export const App = () => {
    const tagifyRef = useRef<Tagify>(null)
    const personRef = useRef<Tagify<Person>>(undefined)

    const onChange = useCallback((e: TagifyEvent<'change'>) => {
        console.log(e.detail.tagify.value, e.detail.tagify.getCleanValue(), e.detail.value, e.detail.tagify.DOM.originalInput)
    }, [])

    return (
        <>
            <Tags
                tagifyRef={tagifyRef}
                whitelist={['item 1', 'another item', 'item 3']}
                placeholder='Add some tags'
                settings={{ blacklist: ['xxx'], maxTags: 4, dropdown: { enabled: 0 } }}
                defaultValue="a,b,c"
                name="tags"
                className="my-tags"
                readOnly={false}
                loading={false}
                showDropdown="a"
                autoFocus
                onChange={onChange}
                onAdd={e => console.log(e.detail.data.value)}
                onDropdownScroll={e => console.log(e.detail.percentage)}
                onEditBeforeUpdate={e => console.log(e.detail.previousData.value)}
            />
            <TagsByItsOldPath value={[{ value: 'a' }, 'b']} InputMode="textarea" />
            {/* objects in the whitelist do not narrow what a tag may be */}
            <Tags whitelist={[{ value: 'a', email: 'a@a.com' }]} onChange={e => e.detail.tagify.addTags([{ value: 'z' }])} />
            <MixedTags settings={{ whitelist: [{ value: 'a', email: 'a@a.com' }] }} onChange={e => e.detail.tagify.addTags([{ value: 'z' }])} />
            {/* a type of one's own for the data of the tags */}
            <Tags<Person> tagifyRef={personRef} whitelist={[{ value: 'a', email: 'a@a.com' }]} onAdd={e => console.log(e.detail.data.email.toUpperCase())} />
            {/* @ts-expect-error `email` is required for a Person */}
            <Tags<Person> whitelist={[{ value: 'a' }]} />
            <MixedTags
                settings={{ pattern: /@/ }}
                onChange={onChange}
                defaultValue={`This is a textarea which mixes text with [[{"value":"tags"}]].`}
            />
            <Tags disabled userInput={false}>a,b</Tags>
            <MixedTags>Hello {'name'}</MixedTags>
            <Tags settings={{ templates: { tag: Tag, dropdownFooter: () => '' } }} />
            {/* @ts-expect-error there is no such template */}
            <Tags settings={{ templates: { tags: Tag } }} />
            {/* @ts-expect-error there is no such prop */}
            <Tags onAdded={() => {}} />
            {/* @ts-expect-error "select" is a mode of Tagify (`settings.mode`), not an element to render */}
            <Tags InputMode="select" />
        </>
    )
}

export const props: TagsProps = { value: 'a', onClick: e => e.detail.tag.focus() }
