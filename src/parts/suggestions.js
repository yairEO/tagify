import { isObject, escapeHTML, extend, unaccent, logger, isNodeTag, isFieldInTag, getFocusedInside, isInFieldElsewhere, usesArrowKeys, getCaretRange, getSetTagData, hasClasses, toggleClasses } from './helpers'
import { focusInputOnceRemoved } from './events'


// In mix mode, a "typed tag" is the text of a tag that the user is typing, such as `@ban`: `tag` is its `state.tag`, and `start` a Range right after
// its prefix, which the browser moves along when other text changes. A Range at its end would move back when the user deletes a character there
const getTypedTag = state => state.tag && state.tagStart && {tag: state.tag, start: state.tagStart},
    getTypedTagEnd = ({tag, start}) => start.startOffset + tag.value.length,
    getCharAfter = typedTag => typedTag.start.startContainer.nodeValue?.[getTypedTagEnd(typedTag)] ?? '',
    isSameTypedTag = (a, b) => a?.start.startContainer == b?.start.startContainer && a?.start.startOffset == b?.start.startOffset,
    // not when it was deleted or changed
    isTypedTagInText = ({tag, start}) => {
        const text = start.startContainer.nodeValue ?? ''
        return text.slice(0, start.startOffset).endsWith(tag.prefix) && text.slice(start.startOffset).startsWith(tag.value)
    },
    getSelectionAfter = typedTag => {
        const range = typedTag.start.cloneRange()
        range.setStart(range.startContainer, getTypedTagEnd(typedTag))
        return {anchorNode: range.startContainer, anchorOffset: range.startOffset, range}
    }

/**
 * Lets `choose` put a tag in the place of a typed tag. The caret, and another tag that is being typed, stay as the user left them (#1787)
 * @this {Tagify}
 * @param {Object} typedTag
 * @param {Boolean} isSpaceTyped  the user typed a space after it since the suggestion was picked
 * @param {Object} otherTypedTag
 * @param {Function} choose
 */
function replaceTypedTag( typedTag, isSpaceTyped, otherTypedTag, choose ){
    const {start, tag} = typedTag,
        selected = getCaretRange(this.DOM.scope),
        getFocused = () => this.DOM.scope.getRootNode().activeElement,
        focusedElm = getFocused(),
        isCaretInTypedTag = selected?.startContainer == start.startContainer && selected.startOffset <= getTypedTagEnd(typedTag)
            && selected.startOffset > start.startOffset - tag.prefix.length,
        // also while a button has the focus, such as one that answers the hook
        caret = this.DOM.input.contains(selected?.startContainer) && !isCaretInTypedTag && !isInFieldElsewhere.call(this) && selected,
        otherSelection = this.state.selection

    Object.assign(this.state, {tag: {...tag, isSpaceTyped, keepsCaret: !!caret}, selection: getSelectionAfter(typedTag)})
    choose()

    // WebKit loses the caret when its text node is split, and Chromium types elsewhere. Not when a listener has moved the focus
    if( caret && getFocused() == focusedElm ){
        this.handleInputChanges() // it would move the caret later
        window.getSelection().setBaseAndExtent(caret.startContainer, caret.startOffset, caret.endContainer, caret.endOffset)
    }

    this.state.selection = null // the place of the typed tag is gone

    if( !otherTypedTag ) return

    // what is typed after the last tag stays text
    if( this.hasMaxTags() )
        return this.dropdown.hide()

    // `null` once its list was closed: then the caret of the moment counts
    Object.assign(this.state, {tag: otherTypedTag.tag, selection: otherSelection && getSelectionAfter(otherTypedTag)})
    this.state.mixMode.matchedPatternCount = 0 // the text before the caret has a typed tag less, which would close the list
}

/**
 * Tagify's dropdown suggestions-related logic
 */

export default {
    events : {
        /**
         * Events should only be binded when the dropdown is rendered and removed when isn't
         * because there might be multiple Tagify instances on a certain page
         * @param  {Boolean} bindUnbind [optional. true when wanting to unbind all the events]
         */
        binding( bindUnbind = true ){
            // references to the ".bind()" methods must be saved so they could be unbinded later
            var _CB = this.dropdown.events.callbacks,
                // callback-refs
                _CBR = (this.listeners.dropdown = this.listeners.dropdown || {
                    position          : this.dropdown.position.bind(this, null),
                    onKeyDown         : _CB.onKeyDown.bind(this),
                    onMouseOver       : _CB.onMouseOver.bind(this),
                    onMouseLeave      : _CB.onMouseLeave.bind(this),
                    onClick           : _CB.onClick.bind(this),
                    onScroll          : _CB.onScroll.bind(this),
                }),
                action = bindUnbind ? 'addEventListener' : 'removeEventListener';

            if( this.settings.dropdown.position != 'manual' ){
                document[action]('scroll', _CBR.position, true)
                window[action]('resize', _CBR.position)
                window[action]('keydown', _CBR.onKeyDown)
            }

            this.DOM.dropdown[action]('mouseover', _CBR.onMouseOver)
            this.DOM.dropdown[action]('mouseleave', _CBR.onMouseLeave)
            this.DOM.dropdown[action]('mousedown', _CBR.onClick)
            this.DOM.dropdown.content[action]('scroll', _CBR.onScroll)
        },

        callbacks : {
            onKeyDown(e){
                // ignore keys during IME composition
                if( !this.state.hasFocus || this.state.composing )
                    return

                // get the "active" element, and if there was none (yet) active, use first child
                var _s = this.settings,
                    includeSelectedTags = _s.dropdown.includeSelectedTags,
                    selectedElm = [...this.DOM.dropdown.querySelectorAll(_s.classNames.dropdownItemActiveSelector)].find(item => hasClasses(item, _s.classNames.dropdownItemActive)),
                    selectedElmData = this.dropdown.getSuggestionDataByNode(selectedElm),
                    isMixMode = _s.mode == 'mix',
                    isSelectMode = _s.mode == 'select';

                // read now: a hook that resolves later may find the edit ended and the focus moved.
                // Backspace is not for the input while a tag is edited, or while a tag or a field inside one has the focus (#1633)
                const focusedElm = this.DOM.scope.getRootNode().activeElement,
                    innerElm = getFocusedInside(focusedElm),
                    isInField = isFieldInTag.call(this, focusedElm),
                    isInTag = this.state.editing.scope || this.getTagElms().includes(focusedElm) || isInField,
                    // in a field inside a tag every key but Escape is for that field (#1673). On a × or a button there, which use no arrow keys,
                    // only the keys that choose or complete a suggestion are left alone (#1634)
                    isFieldKey = isInField && (['Enter', 'Tab', 'ArrowRight'].includes(e.key) || e.key != 'Escape' && usesArrowKeys(innerElm))

                // prevented here, at once, for the same reason as in the "keydown" handler of the input:
                // Enter always, and Tab when it is about to complete or choose the highlighted suggestion (the condition of that case below)
                if( !isFieldKey && (e.key == 'Enter' || (e.key == 'Tab' && !e.shiftKey && !isMixMode && !isSelectMode && selectedElm && !this.state.editing && selectedElmData && this.state.inputText)) )
                    e.preventDefault()

                // the text from the caret to the end of the input, read now: a hook that resolves later finds the caret moved by the key
                let afterCaret = e.key == 'ArrowRight' && window.getSelection().rangeCount && window.getSelection().getRangeAt(0).cloneRange()
                afterCaret && afterCaret.setEnd(this.DOM.input, this.DOM.input.childNodes.length)
                let textAfterCaret = afterCaret ? afterCaret.toString() : null

                // the text of the input, read now: Firefox runs the callback below after the key's own action, a deleted character included (#910)
                const text = this.input.raw.call(this),
                    editedTag = this.state.editing.scope // read now: the user may open another tag for an edit before a late hook answers (#1860)

                // Backspace removes the whole value (below). The browser must not delete a letter too: it would be missing when the "beforeRemoveTag" hook
                // refuses (#1865). Once the user has changed the text, the browser may: otherwise a typo could not be deleted when the hook refuses
                if( e.key == 'Backspace' && isSelectMode && _s.backspace === true && !isInTag && !text
                    && this.trim(focusedElm?.textContent) == this.trim(String(this.value[0]?.[_s.tagTextProp] || this.value[0]?.value)) )
                    e.preventDefault()

                // for "onKeydown": typing may close the list before a late hook answers, and the key is still the list's (#1854)
                e.isListKey = !isFieldKey

                _s.hooks.beforeKeyDown(e, {tagify:this})
                    .then(result => {
                        if( isFieldKey ) return

                        switch( e.key ){
                            case 'ArrowDown' :
                            case 'ArrowUp' :
                            case 'Down' :  // >IE11
                            case 'Up' : {  // >IE11
                                e.preventDefault()
                                var dropdownItems = this.dropdown.getAllSuggestionsRefs(),
                                    actionUp = e.key == 'ArrowUp' || e.key == 'Up';

                                if( selectedElm ) {
                                    selectedElm = this.dropdown.getNextOrPrevOption(selectedElm, !actionUp)
                                }

                                // if no element was found OR current item is not a "real" item, loop
                                if( !selectedElm || !selectedElm.matches(_s.classNames.dropdownItemSelector) ){
                                    selectedElm = dropdownItems[actionUp ? dropdownItems.length - 1 : 0];
                                }

                                this.dropdown.highlightOption(selectedElm, true)
                                // selectedElm.scrollIntoView({inline: 'nearest', behavior: 'smooth'})
                                break;
                            }
                            case 'PageUp':
                            case 'PageDown': {
                                e.preventDefault()
                                const dropdownItems = this.dropdown.getAllSuggestionsRefs()
                                const itemsPerPage = Math.floor(this.DOM.dropdown.content.clientHeight / dropdownItems[0]?.offsetHeight) || 1
                                const isPageUp = e.key === 'PageUp'

                                if (selectedElm) {
                                    const currentIndex = dropdownItems.indexOf(selectedElm)
                                    const targetIndex = isPageUp
                                        ? Math.max(0, currentIndex - itemsPerPage)
                                        : Math.min(dropdownItems.length - 1, currentIndex + itemsPerPage)
                                    selectedElm = dropdownItems[targetIndex]
                                } else {
                                    selectedElm = dropdownItems[0]
                                }

                                this.dropdown.highlightOption(selectedElm, true)
                                break;
                            }
                            case 'Home':
                            case 'End': {
                                e.preventDefault()
                                const dropdownItems = this.dropdown.getAllSuggestionsRefs()
                                selectedElm = dropdownItems[e.key === 'Home' ? 0 : dropdownItems.length - 1]
                                this.dropdown.highlightOption(selectedElm, true)
                                break;
                            }
                            case 'Escape' :
                            case 'Esc': // IE11
                                this.dropdown.hide();
                                break;

                            case 'ArrowRight' : {
                                // do not continue if the left arrow key was pressed while typing, because assuming the user wants to bypass any of the below logic and edit the content without intervention.
                                // also do not procceed if a tag should be created when the setting `autoComplete.rightKey` is set to `true`.
                                // also do not procceed if the caret is between tags and the user is trying to move the caret to the right,
                                // or if text follows the caret: the key moves the caret then
                                if( this.state.actions.ArrowLeft || _s.autoComplete.rightKey || (_s.allowCaretBetweenTags && isNodeTag.call(this, this.DOM.input.nextElementSibling)) || textAfterCaret !== '' )
                                    return
                            }
                            case 'Tab' : {
                                // Shift+Tab leaves the field backwards: it completes and chooses nothing
                                if( e.key == 'Tab' && e.shiftKey )
                                    return true

                                let shouldAutocompleteOnKey = e.key != 'Tab' || _s.autoComplete.tabKey,
                                    // with nothing typed there is nothing to complete: Tab leaves the field (#1480)
                                    hasHighlighted = !isMixMode && !isSelectMode && selectedElm && !this.state.editing && selectedElmData && this.state.inputText

                                // in mix-mode, treat arrowRight like Enter key, so a tag will be created
                                if( hasHighlighted && shouldAutocompleteOnKey ){
                                    e.preventDefault() // prevents blur so the autocomplete suggestion will not become a tag
                                    var value = this.dropdown.getMappedValue(selectedElmData)

                                    this.state.autoCompleteData = selectedElmData;
                                    this.input.asOnKey.call(this, text, () => this.input.autocomplete.set.call(this, value))
                                    return false
                                }

                                // with "autoComplete.tabKey: false" Tab chooses the highlighted suggestion, as Enter does (the case below)
                                if( !hasHighlighted )
                                    return true
                            }
                            // falls through
                            case 'Enter' : {
                                e.preventDefault()

                                // no suggestion to choose, and Enter should not add the typed text: only close the list (#1801)
                                if( !selectedElm && !isMixMode && !_s.addTagOn.includes('enter') ){
                                    this.dropdown.hide()
                                    break
                                }

                                // temporary set the "actions" state to indicate to the main "blur" event it shouldn't execute any if its logic.
                                // a `100ms` is a good-enough timeout after some testing
                                this.state.actions.selectOption = true;
                                setTimeout(()=> this.state.actions.selectOption = false, 100)

                                // not when the input is empty: its blur has added the text, and the suggestion is added too
                                const now = this.input.raw.call(this),
                                    isTypedSince = !isMixMode && now && now != text

                                const choose = (pickedData, otherWork) => {
                                    if( selectedElm ){
                                        var nextOrPrevOption = includeSelectedTags ? selectedElm : this.dropdown.getNextOrPrevOption(selectedElm, !actionUp);

                                        this.dropdown.selectOption(selectedElm, e, () => {
                                            // highlight next option
                                            if(nextOrPrevOption) {
                                                var nextOrPrevOptionValue = nextOrPrevOption.getAttribute('value')
                                                nextOrPrevOption = this.dropdown.getSuggestionNodeByValue(nextOrPrevOptionValue)
                                                this.dropdown.highlightOption(nextOrPrevOption)
                                            }
                                        }, pickedData, otherWork)

                                        return
                                    }
                                    else
                                        this.dropdown.hide()

                                    if( !isMixMode )
                                        this.addTags(this.state.inputText.trim(), true, false, 'select')
                                }

                                this.dropdown.askSuggestionClick(e, selectedElm, selectedElmData, (...picked) =>
                                    isTypedSince ? this.input.asOnKey.call(this, text, () => choose(...picked)) : choose(...picked), this.state.editing.scope == editedTag && this.state.editing)

                                break;
                            }
                            case 'Backspace' : {
                                // without user input the keyboard does not remove a select-mode value (decision 40)
                                // a focused tag is removed by the window's own handler (onWindowKeyDown)
                                // an edit may also have started since the key, by an earlier Backspace with `backspace: 'edit'`
                                if( isMixMode || (isSelectMode && !_s.userInput) || isInTag || this.state.editing.scope ) return;

                                if( text == "" || text.charCodeAt(0) == 8203 ){
                                    // the tag before the input, which can stand between tags, as in the input's own handler
                                    const tagBefore = this.getTagElmBeforeInput()

                                    if( _s.backspace === true ){
                                        const removing = tagBefore && this.removeTags(tagBefore)
                                        // the focus may be in the text of the value, as after Tab, and would go with it
                                        isSelectMode && focusInputOnceRemoved.call(this, removing)
                                    }
                                    else if( _s.backspace == 'edit' )
                                        tagBefore && !tagBefore.hasAttribute('readonly') && setTimeout(this.editTag.bind(this), 0, tagBefore)
                                }
                            }
                        }
                    })
                    .catch(err => err)
            },

            onMouseOver(e){
                var ddItem = e.target.closest(this.settings.classNames.dropdownItemSelector)
                // event delegation check
                this.dropdown.highlightOption(ddItem)
            },

            onMouseLeave(e){
                // de-highlight any previously highlighted option
                this.dropdown.highlightOption()
            },

            onClick(e){
                if( e.button != 0 || e.target == this.DOM.dropdown || e.target == this.DOM.dropdown.content ) return; // allow only mouse left-clicks

                var selectedElm = e.target.closest(this.settings.classNames.dropdownItemSelector),
                    selectedElmData = this.dropdown.getSuggestionDataByNode(selectedElm)

                // temporary set the "actions" state to indicate to the main "blur" event it shouldn't execute any if its logic.
                // a `100ms` is a good-enough timeout after some testing
                this.state.actions.selectOption = true;
                setTimeout(()=> this.state.actions.selectOption = false, 100)

                this.dropdown.askSuggestionClick(e, selectedElm, selectedElmData, (pickedData, otherWork) => {
                    if( selectedElm )
                        this.dropdown.selectOption(selectedElm, e, null, pickedData, otherWork)
                    else
                        this.dropdown.hide()
                })
            },

            onScroll(e){
                var {scrollTop, scrollHeight, clientHeight} = e.target,
                    end = scrollHeight - clientHeight,
                    // 0/0 when a scrolled list was filtered to fit. On a zoomed screen the rounded sizes are up to 2.2px apart at the end
                    pos = scrollTop <= 0 ? 0 : end - scrollTop < 3 ? 100 : scrollTop / end * 100;

                this.trigger("dropdown:scroll", {percentage:Math.round(pos)})
            },
        }
    },

    /**
     * fill data into the suggestions list
     * (mainly used to update the list when removing tags while the suggestions dropdown is visible, so they will be re-added to the list. not efficient)
     */
    refilter( value ){
        value = value || this.state.dropdown.query || ''
        this.suggestedListItems = this.dropdown.filterListItems(value)

        this.dropdown.fill()

        if( !this.suggestedListItems.length )
            this.dropdown.hide()

        this.trigger("dropdown:updated", this.DOM.dropdown)
    },

    /**
     * Given a suggestion-item, return the data associated with it
     * @param {HTMLElement} tagElm
     * @returns Object
     */
    getSuggestionDataByNode( tagElm ){
        var item, value = tagElm && tagElm.getAttribute('value')

        for(var i = this.suggestedListItems.length; i--; ) {
            item = this.suggestedListItems[i]
            if( isObject(item) && item.value == value ) return item
            // for primitive whitelist items:
            else if( item == value ) return {value: item}
        }
    },

    getSuggestionNodeByValue( value ){
        var dropdownItems = this.dropdown.getAllSuggestionsRefs()
        return dropdownItems.find(item => item.getAttribute('value') === value);
    },

    getNextOrPrevOption(selected, next = true) {
        var dropdownItems = this.dropdown.getAllSuggestionsRefs(),
            selectedIdx = dropdownItems.findIndex(item => item === selected);

        return next ? dropdownItems[selectedIdx + 1] : dropdownItems[selectedIdx - 1]
    },

    /**
     * mark the currently active suggestion option
     * @param {Object}  elm            option DOM node
     * @param {Boolean} adjustScroll   when navigation with keyboard arrows (up/down), auto-scroll to always show the highlighted element
     */
    highlightOption( elm, adjustScroll ){
        var className = this.settings.classNames.dropdownItemActive,
            itemData;

        // focus casues a bug in Firefox with the placeholder been shown on the input element
        // if( this.settings.dropdown.position != 'manual' )
        //     elm.focus();

        if( this.state.ddItemElm ){
            toggleClasses.call(this, this.state.ddItemElm, className, false)
            this.state.ddItemElm.removeAttribute("aria-selected")
        }

        if( !elm ){
            this.state.ddItemData = null
            this.state.ddItemElm = null
            this.input.autocomplete.suggest.call(this)
            return;
        }

        itemData = this.dropdown.getSuggestionDataByNode(elm)
        this.state.ddItemData = itemData
        this.state.ddItemElm = elm

        // this.DOM.dropdown.querySelectorAll("." + this.settings.classNames.dropdownItemActive).forEach(activeElm => activeElm.classList.remove(className));
        toggleClasses.call(this, elm, className, true)
        elm.setAttribute("aria-selected", true)

        if( adjustScroll )
            elm.parentNode.scrollTop = elm.clientHeight + elm.offsetTop - elm.parentNode.clientHeight

        // Try to autocomplete the typed value with the currently highlighted dropdown item
        if( this.settings.autoComplete ){
            this.input.autocomplete.suggest.call(this, itemData)
            this.dropdown.position() // suggestions might alter the height of the tagify wrapper because of unkown suggested term length that could drop to the next line
        }
    },

    /**
     * Asks the "suggestionClick" hook, and calls `choose` once it agrees.
     * The click or Enter takes the focus out of a tag that is being edited. With a slow hook, that would save the typed text (`ban`)
     * before the suggestion (`banana`) is chosen. So the edit waits for the answer (see "onEditTagBlur") (#1740)
     * @param {Object} event
     * @param {Object} elm      the suggestion's DOM node
     * @param {Object} tagData  its data. The "no match" item has none: it stands for the typed text, which needs no waiting
     * @param {Function} choose gets `tagData`, for when the list has changed meanwhile, and what the user went on to meanwhile, if
     *                          anything: the edit of another tag, or another typed tag in mix mode
     * @param {Object} pickedIn the edit of a tag that the suggestion is picked for, if any
     */
    askSuggestionClick( event, elm, tagData, choose, pickedIn = this.state.editing ){
        const edit = tagData && pickedIn?.input && pickedIn,
            {scope: tagElm, input: textElm = this.DOM.input} = edit || {},
            typedTag = getTypedTag(this.state), // in mix mode, what the suggestion is picked for
            getText = () => typedTag ? typedTag.tag.value : this.trim(textElm.textContent),
            checkAdded = () => !this.settings.duplicates && this.isTagDuplicate(tagData?.value ?? typedTag?.tag.value, this.settings.dropdown.caseSensitive),
            {pendingPick} = textElm,
            // a double click picks the same suggestion again for the same text: that is one pick, with two answers to wait for.
            // For another suggestion, the text may already wait since the earlier pick (see "onFocusBlur")
            isSamePick = !edit && tagData && pendingPick?.tagData === tagData && isSameTypedTag(pendingPick.typedTag, typedTag) && pendingPick.text === getText(),
            pick = isSamePick ? pendingPick : {tagData, typedTag, text: getText(), charAfter: typedTag && getCharAfter(typedTag), wasAdded: checkAdded(), addTypedText: pendingPick?.addTypedText, waiting: 0}

        pick.waiting++

        // before the hook is called: it may open a dialog, which takes the focus at once
        if( tagData )
            textElm.pendingPick = pick

        // a hook that throws is one that rejects
        const answer = new Promise(resolve => resolve(this.settings.hooks.suggestionClick(event, {tagify:this, tagData, suggestionElm:elm})))

        // Picked in the input. A tag that is edited by the time the hook answers is not the one to replace (#1762).
        // In select mode it is: the suggestion always replaces the value
        const resumeInput = choose => {
            pick.waiting--

            // one agreement is enough, and only the last refusal counts
            if( pick.isChosen || !choose && pick.waiting ) return

            pick.isChosen = !!choose

            const _s = this.settings,
                newerPick = textElm.pendingPick != pick && textElm.pendingPick,
                otherEdit = _s.mode != 'select' && this.state.editing.scope != pickedIn?.scope && this.state.editing,
                latestTypedTag = getTypedTag(this.state),
                // the user went on to another typed tag, which the suggestion is not for (#1787)
                otherTypedTag = latestTypedTag && !isSameTypedTag(latestTypedTag, typedTag) && latestTypedTag,
                otherWork = otherEdit || otherTypedTag,
                charAfter = typedTag && getCharAfter(typedTag),
                // text typed on after a space is not of the typed tag
                isSpaceTyped = charAfter != pick.charAfter && /\s/.test(charAfter),
                // the user typed nothing since. An empty input is fine too: its blur added what was typed
                isTextKept = typedTag ? isTypedTagInText(typedTag) && (!charAfter || charAfter == pick.charAfter || isSpaceTyped)
                    : getText() === pick.text || !getText(),
                // by the app, or as the text of the other edit
                isAdded = checkAdded(),
                // a tag would be refused, and its text with it, because of a tag that was added since. The typed tag stays text then
                isRefused = typedTag && !_s.keepInvalidTags && (isAdded && !pick.wasAdded || this.hasMaxTags()),
                // of two suggestions picked for one typed tag, the last one counts. The "no match" item is never a `pendingPick`, so for it that is an older one
                isOutdated = tagData && typedTag && newerPick && isSameTypedTag(newerPick.typedTag, typedTag)

            if( !newerPick )
                textElm.pendingPick = null

            // with another edit or typed tag, text typed since the pick is the user's last word. The "no match" item of an edit was saved by its blur.
            // Nothing is added for a typed tag that was deleted
            if( choose && !isRefused && !isOutdated && (otherWork ? isTextKept && !pickedIn : isTextKept || !typedTag || latestTypedTag) ){
                const add = () => choose(isTextKept && !isAdded ? tagData : undefined, otherWork)

                // the tag takes the place of the typed tag, also when the caret is elsewhere by now
                typedTag && isTextKept ? replaceTypedTag.call(this, typedTag, isSpaceTyped, otherTypedTag, add) : add()
            }
            else if( choose && isRefused && !otherWork && _s.dropdown.closeOnSelect )
                this.dropdown.hide()

            // the text is still there (refused, added already, or `clearOnSelect: false`), and its blur has left it to this pick, the last
            // one (see "onFocusBlur")
            if( !newerPick && (!choose || otherEdit || isAdded) && pick.text && getText() === pick.text && this.dropdown.getFocusedElm() != textElm )
                pick.addTypedText?.()
        }

        const resumeEdit = choose => {
            // since then the user picked another suggestion, or typed (see "onEditTagInput")
            if( textElm.pendingPick != pick ) return

            textElm.pendingPick = null

            // meanwhile Escape ended the edit, or the tag was removed
            if( !tagElm.isConnected || hasClasses(tagElm, this.settings.classNames.tagHide) ) return

            const otherEdit = this.state.editing,
                focusedElm = this.dropdown.getFocusedElm()

            this.state.editing = edit

            try { choose?.(tagData) }
            finally {
                // nothing was chosen, and the focus has left the tag: now the typed text is saved
                if( this.state.editing == edit && focusedElm != textElm )
                    this.events.callbacks.onEditTagBlur.call(this, textElm, {target: textElm, relatedTarget: focusedElm, focusTarget: tagElm.shadowRoot?.activeElement, isLate: true})

                // the user went on to the input, or to edit another tag. Not when a listener has started an edit
                if( otherEdit.scope != tagElm && (!this.state.editing || this.state.editing == edit) )
                    this.state.editing = otherEdit.scope?.isConnected ? otherEdit : false
            }
        }

        const resume = edit ? resumeEdit : resumeInput

        return answer.then(() => resume(choose), err => { logger.warn(err); resume() })
            .catch(err => logger.warn(err))
    },

    // the element that has the focus, also in a shadow root, or `null`. A focusable box around the field does not count
    getFocusedElm(){
        const elm = this.DOM.scope.getRootNode().activeElement || document.activeElement
        return elm == document.body || elm?.contains(this.DOM.scope) ? null : elm
    },

    /**
     * Create a tag from the currently active suggestion option
     * @param {Object} elm  DOM node to select
     * @param {Object} event The original Click event, if available (since keyboard ENTER key also triggers this method)
     * @param {Function} onSelect
     * @param {Object} pickedData the suggestion's data, for when the list has changed since it was picked (see "askSuggestionClick")
     * @param {Object} otherWork  the edit of a tag (#1762), or a typed tag (#1787), that the suggestion is not for: it goes on
     */
    selectOption( elm, event, onSelect, pickedData, otherWork ){
        var _s = this.settings,
            includeSelectedTags = _s.dropdown.includeSelectedTags,
            {clearOnSelect, closeOnSelect} = _s.dropdown;

        if( !elm ) {
            this.addTags(this.state.inputText, true)
            closeOnSelect && this.dropdown.hide()
            return;
        }

        event = event || {}

        // if in edit-mode, do not continue but instead replace the tag's text.
        // the scenario is that "addTags" was called from a dropdown suggested option selected while editing

        var value = elm.getAttribute('value'),
            isNoMatch = value == 'noMatch',
            isMixMode = _s.mode == 'mix',
            tagData = this.suggestedListItems.find(item => (item.value ?? item) == value) ?? pickedData

        // The below event must be triggered, regardless of anything else which might go wrong.
        // A whitelist of strings listed without typed text holds its items as strings: the event gets them as objects, as after typing
        this.trigger('dropdown:select', {data: tagData == null || isObject(tagData) ? tagData : {value: tagData}, elm, event})

        // the number 0 is an item too (#1363)
        if( tagData == null && !isNoMatch ){
            closeOnSelect && !otherWork && setTimeout(this.dropdown.hide.bind(this))
            return
        }

        // in select mode the value is in edit mode while the list is open: a choice replaces it, as in an empty field (decision 18)
        if( this.state.editing && _s.mode == 'select' && tagData != null )
            this.state.editing = false

        const {scope: editedTag, input: editedText} = otherWork ? {} : this.state.editing,
            typedText = isMixMode ? this.state.tag?.value : this.input.raw.call(this), // after the event, whose listener may have added it
            focusedElm = this.dropdown.getFocusedElm(),
            // the other element the user went on to before a slow "suggestionClick" hook answered, which keeps the focus
            focusMovedOn = editedTag && focusedElm && !editedTag.contains(focusedElm) && !this.DOM.dropdown.contains(focusedElm) && focusedElm

        // the "no match" item stands for the typed text, which is saved as with Enter and no list (#1726)
        if( editedTag && tagData == null )
            editedText.blur()

        else if( editedTag ){
            // without delimiters: a string of the whitelist would be split by them, and an edit has room for one tag only (#1727).
            // With the id of the edited tag, which is no duplicate of itself, and the value as text, as `transformTag` and `validate` get it for a new tag
            tagData = {...this.normalizeTags([tagData], null)[0], __tagId: getSetTagData(editedTag).__tagId}
            tagData.value = tagData.value?.toString()

            const data = {...tagData} // as picked
            _s.transformTag.call(this, tagData, this.getDataWithoutEdit(editedTag)) // changes the data itself; what it returns is ignored, as everywhere else (#1718)

            // for when it is refused: the open edit shows it, and leaving the tag checks it again (see "onEditTagBlur")
            this.setTagTextNode(editedTag, data[_s.tagTextProp] ?? data.value ?? '')
            editedText.pickedSuggestion = {data, text: this.input.normalize.call(this, editedText, {trim: true})}

            // before the events, whose listeners may start another edit. The blur that follows does not end this edit a second time
            this.state.editing = false
            this.events.callbacks.saveEditedTag.call(this, editedTag, tagData, this.validateTag, focusMovedOn)
        }
        // Tagify instances should re-focus to the input element once an option was selected, to allow continuous typing
        // The "no match" item adds the typed text: in mix mode that of the typed tag, not of the whole field (#1741).
        // There is none when a late "suggestionClick" hook let the blur save an edit
        else if( tagData != null || typedText ){
            // a string of the whitelist (listed as `{value}` after typing) is split by its delimiters, typed or not (#208),
            // unless `enforceWhitelist` allows only whole items, or select mode keeps one value
            let item = isObject(tagData) ? tagData.value : tagData

            if( !isMixMode && typeof item == 'string' && _s.whitelist.includes(item) )
                tagData = _s.enforceWhitelist || _s.mode == 'select' ? {value: item} : item

            this[isMixMode ? "addMixTags" : "addTags"]([tagData ?? typedText], clearOnSelect, false, 'select')
        }

        // the focus and the list are for that now
        if( otherWork )
            return

        if( !isMixMode && !this.DOM.input.parentNode )
            return

        setTimeout(() => {
            // not when it is gone, such as the button of the app's own dialog that the hook waited for
            if( focusMovedOn && this.dropdown.getFocusedElm()?.getClientRects().length || !editedTag && isInFieldElsewhere.call(this) )
                return

            // in select mode the input is hidden while a value is selected: the text of the value takes the focus (#1322),
            // unless the focus has moved on meanwhile, as with a Tab pressed at once (#394). A shadow root has no active
            // element while the focus is outside its host
            var selectedTag = _s.mode == 'select' && this.getTagElms()[0],
                activeElm = this.DOM.scope.getRootNode().activeElement || document.activeElement,
                // a refused choice left the edit open. Not an emptied new tag, nor one that a listener removes: both stay until their removal is done
                isStillEdited = editedTag?.isConnected && this.trim(editedText.textContent) && !hasClasses(editedTag, _s.classNames.tagHide),
                // without user input, or with `enforceWhitelist` (#880), the text of the value is not typed into: the tag
                // itself takes the focus, and handles Backspace. So it does when a custom template lacks the class of the text
                focusElm = isStillEdited ? editedText : selectedTag ? (_s.userInput && !_s.enforceWhitelist && this.getTagTextNode(selectedTag) || selectedTag) : this.DOM.input

            if( selectedTag && activeElm != document.body && !this.DOM.scope.contains(activeElm) )
                return

            isStillEdited && this.events.callbacks.onEditTagFocus.call(this, editedTag) // no "focus" fires when the focus never left it
            focusElm.focus()

            // text can stay in the input after a choice (a refused value, or "clearOnSelect: false"), and "focus()" puts
            // the caret at its start: put it at the end, so typing goes on after it. Not in mix mode, where the caret
            // is already placed after the new tag, and not into a select-mode element that is not typed into. Nor when the input
            // kept the focus: "addTags" has placed the caret there, or selected the refused text (#1843)
            if( isStillEdited || !isMixMode && !(clearOnSelect && !editedTag && activeElm == focusElm) && (_s.mode != 'select' || focusElm.isContentEditable) )
                this.setRangeAtStartEnd(false, focusElm)

            this.toggleFocusClass(true)
        })

        closeOnSelect && setTimeout(this.dropdown.hide.bind(this))

        // execute these tasks once a suggestion has been selected
        if(includeSelectedTags) {
            onSelect && onSelect()
        }

        // if the selected suggestion is removed after being selected, more things things needs to be done:
        else {
            elm.addEventListener('transitionend', () => {
                this.dropdown.fillHeaderFooter()

                setTimeout(() => {
                    elm.remove()
                    this.dropdown.refilter()
                    onSelect && onSelect()
                }, 100)
            }, {once: true})

            // hide selected suggestion
            toggleClasses.call(this, elm, this.settings.classNames.dropdownItemHidden, true)
        }
    },

    // adds all the suggested items, including the ones which are not currently rendered,
    // unless specified otherwise (by the "onlyRendered" argument)
    selectAll( onlyRendered ){
        this.dropdown.hide()

        var tagsToAdd = this.dropdown.filterListItems('');

        if( !onlyRendered )
            tagsToAdd = this.state.dropdown.suggestions

        // some whitelist items might have already been added as tags so when addings all of them,
        // skip adding already-added ones, so best to use "filterListItems" method over "settings.whitelist"
        this.addTags(tagsToAdd, true)
        return this
    },

    /**
     * returns an HTML string of the suggestions' list items
     * @param {String} value string t
     * o filter the whitelist by
     * @param {Object} options "exact" - for exact complete match
     * @return {Array} list of filtered whitelist items according to the settings provided and current value
     */
    filterListItems( value, options ){
        var _s = this.settings,
            _sd = _s.dropdown,
            options = options || {},
            list = [],
            exactMatchesList = [],
            whitelist = _s.whitelist,
            suggestionsCount = _sd.maxItems >= 0 ? _sd.maxItems : Infinity,
            includeSelectedTags = _sd.includeSelectedTags,
            hasCustomSort = typeof _sd.sortby == 'function',
            searchKeys = _sd.searchKeys,
            whitelistItem,
            valueIsInWhitelist,
            searchBy,
            isDuplicate,
            niddle,
            sortedList,
            i = 0;

        value = (_s.mode == 'select' && this.value.length && this.value[0][_s.tagTextProp] == value
            ? '' // do not filter if the tag, which is already selecetd in "select" mode, is the same as the typed text
            : value);

        if( !value || !searchKeys.length ){
            list = includeSelectedTags
                ? [...whitelist] // a copy: a `sortby` function may sort it in place
                : whitelist.filter(item => !this.isTagDuplicate( isObject(item) ? item.value : item, _sd.caseSensitive )) // don't include tags which have already been added.

            sortedList = hasCustomSort ? _sd.sortby(list, niddle) : list

            // the whole list, for "selectAll" and the templates of the header and the footer
            this.state.dropdown.suggestions = sortedList;

            return hasCustomSort ? sortedList : sortedList.slice(0, suggestionsCount); // respect "maxItems" dropdown setting
        }

        niddle = _sd.caseSensitive
            ? ""+value
            : (""+value).toLowerCase()

        // checks if ALL of the words in the search query exists in the current whitelist item, regardless of their order
        function stringHasAll(s, query){
            return query.toLowerCase().split(' ').every(q => s.includes(q.toLowerCase()))
        }

        for( ; i < whitelist.length; i++ ){
            let startsWithMatch, exactMatch;

            whitelistItem = whitelist[i] instanceof Object ? whitelist[i] : { value:whitelist[i] } //normalize value as an Object

            let itemWithoutSearchKeys = !Object.keys(whitelistItem).some(k => searchKeys.includes(k) ),
                _searchKeys = itemWithoutSearchKeys ? ["value"] : searchKeys

            if( _sd.fuzzySearch && !options.exact ){
                searchBy = _searchKeys.reduce((values, k) => values + " " + (whitelistItem[k]||""), "").toLowerCase().trim()

                if( _sd.accentedSearch ){
                    searchBy = unaccent(searchBy)
                    niddle = unaccent(niddle)
                }

                startsWithMatch = searchBy.indexOf(niddle) == 0
                exactMatch = searchBy === niddle
                valueIsInWhitelist = stringHasAll(searchBy, niddle)
            }

            else {
                startsWithMatch = true;
                valueIsInWhitelist = _searchKeys.some(k => {
                    var v = '' + (whitelistItem[k] || '') // if key exists, cast to type String

                    if( _sd.accentedSearch ){
                        v = unaccent(v)
                        niddle = unaccent(niddle)
                    }

                    if( !_sd.caseSensitive )
                        v = v.toLowerCase()

                    exactMatch = v === niddle

                    return options.exact
                        ? v === niddle
                        : v.indexOf(niddle) == 0
                })
            }

            isDuplicate = !_sd.includeSelectedTags && this.isTagDuplicate( isObject(whitelistItem) ? whitelistItem.value : whitelistItem, _sd.caseSensitive )

            // match for the value within each "whitelist" item
            if( valueIsInWhitelist && !isDuplicate )
                if( exactMatch && startsWithMatch)
                    exactMatchesList.push(whitelistItem)
                else if( _sd.sortby == 'startsWith' && startsWithMatch )
                    list.unshift(whitelistItem)
                else
                    list.push(whitelistItem)
        }

        this.state.dropdown.suggestions = exactMatchesList.concat(list);

        // custom sorting function
        sortedList = hasCustomSort ? _sd.sortby(exactMatchesList.concat(list), niddle) : exactMatchesList.concat(list)

        // the whole list, for "selectAll" and the templates of the header and the footer
        this.state.dropdown.suggestions = sortedList;

        return hasCustomSort ? sortedList : sortedList.slice(0, suggestionsCount) // respect "maxItems" dropdown setting
    },

    /**
     * Returns the final value of a tag data (object) with regards to the "mapValueTo" dropdown setting
     * @param {Object} tagData
     * @returns
     */
    getMappedValue(tagData){
        var mapValueTo = this.settings.dropdown.mapValueTo,
            value = (mapValueTo
                ? typeof mapValueTo == 'function' ? mapValueTo(tagData) : (tagData[mapValueTo] || tagData.value)
                : tagData.value);

        return value
    },

    /**
     * Creates the dropdown items' HTML
     * @param  {Array} sugegstionsList  [Array of Objects]
     * @return {String}
     */
    createListHTML( sugegstionsList ){
        return extend([], sugegstionsList).map((suggestion, idx) => {
            if( typeof suggestion == 'string' || typeof suggestion == 'number' )
                suggestion = {value:suggestion}

            var mappedValue = this.dropdown.getMappedValue(suggestion);

            if( mappedValue && this.settings.dropdown.escapeHTML )
                mappedValue = escapeHTML(mappedValue + "")

            return this.settings.templates.dropdownItem.apply(this, [{...suggestion, mappedValue, class: suggestion.class && escapeHTML(suggestion.class + "")}, this])
        }).join("")
    }
}