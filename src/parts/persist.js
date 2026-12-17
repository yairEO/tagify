const VERSION = 2; // current version of persisted data. if code change breaks persisted data, verison number should be bumped.
const STORE_KEY = '@yaireo/tagify/'

// a browser may refuse localStorage (privacy settings, a sandboxed frame, a full storage), and then throws on its use:
// Tagify then remembers nothing

export const getPersistedData = id => key => {
    if( !id ) return;

    // if "persist" is "false", do not save to localstorage
    let customKey = '/'+key,
        persistedData

    try{
        // localStorage holds strings
        if( localStorage.getItem(STORE_KEY + id + '/v') === String(VERSION) )
            persistedData = JSON.parse(localStorage[STORE_KEY + id + customKey])
    }
    catch(err){}

    return persistedData
}

export const setPersistedData = id => {
    if( !id ) return () => {};

    // for storage invalidation: what another version saved is removed, so that it is never read as this version's
    try{
        const storedVersion = localStorage.getItem(STORE_KEY + id + '/v')

        // without a stored version there is nothing of this `id` to remove, and "a" would remove the entries of "a/b"
        if( storedVersion !== null && storedVersion !== String(VERSION) )
            clearPersistedData(id)()

        localStorage.setItem(STORE_KEY + id + '/v', VERSION)
    }
    catch(err){}

    return (data, key) => {
        let customKey = '/'+key,
            persistedData = JSON.stringify(data)

        // "" is the value of a field without tags, and is saved too
        if( data !== undefined && key ){
            try{
                // clearPersistedData() removes the version too
                localStorage.setItem(STORE_KEY + id + '/v', VERSION)
                localStorage.setItem(STORE_KEY + id + customKey, persistedData)
            }
            catch(err){ return }

            dispatchEvent( new Event('storage') )
        }
    }
}

export const clearPersistedData = id => key => {
    const base = STORE_KEY + id + '/';

    try{
        // delete specific key in the storage
        if( key )
            localStorage.removeItem(base + key)

        // delete all keys in the storage with a specific tagify id
        else {
            for(let k in localStorage)
                if( k.includes(base) )
                    localStorage.removeItem(k)
        }
    }
    catch(err){}
}
