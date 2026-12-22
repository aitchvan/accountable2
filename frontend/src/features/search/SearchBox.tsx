import { Search, X } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import { useDebounced, useSearch } from './useSearch'
import { SearchResults } from './SearchResults'

/** The search box in the top bar. Results open under it while it has focus and something is typed (F1 to F4). */
export function SearchBox() {
  const [typed, setTyped] = useState('')
  const [focused, setFocused] = useState(false)
  const term = useDebounced(typed)
  const results = useSearch(term)
  const showing = focused && typed.trim().length > 0

  const clear = () => setTyped('')

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Escape') return
    // The first Escape clears what was typed, and the next one leaves the box.
    if (typed) clear()
    else event.currentTarget.blur()
  }

  return (
    <div
      className="relative w-full max-w-[460px]"
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      <Search size={16} className="text-ink-soft absolute top-1/2 left-3 -translate-y-1/2" aria-hidden />
      <input
        type="search"
        aria-label="Search"
        placeholder="Search organizations, contacts and deals"
        autoComplete="off"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onKeyDown={onKeyDown}
        className="border-outline rounded-control bg-surface placeholder:text-ink-soft w-full border py-2 pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
      />
      {typed && (
        <button
          type="button"
          aria-label="Clear the box"
          onClick={clear}
          className="text-ink-soft hover:text-ink absolute top-1/2 right-2 -translate-y-1/2 p-1"
        >
          <X size={15} aria-hidden />
        </button>
      )}
      {showing && (
        <SearchResults
          term={term}
          results={results.data}
          failed={results.isError}
          onPick={() => {
            clear()
            setFocused(false)
          }}
          onClear={clear}
        />
      )}
    </div>
  )
}
