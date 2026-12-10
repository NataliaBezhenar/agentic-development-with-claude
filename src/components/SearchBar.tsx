import { useId, type RefObject, type SubmitEvent } from 'react'

interface SearchBarProps {
  inputRef: RefObject<HTMLInputElement | null>
  value: string
  onChange: (value: string) => void
  /** Runs the search now instead of waiting for the debounce. */
  onSubmit: () => void
  /** Clears the search and moves focus back to the input. */
  onClear: () => void
}

export function SearchBar({ inputRef, value, onChange, onSubmit, onClear }: SearchBarProps) {
  const inputId = useId()

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="mx-auto max-w-2xl">
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-stone-800 dark:text-stone-200">
        Search artworks
      </label>
      <div className="relative">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-stone-500 dark:text-stone-400"
        >
          <path
            fillRule="evenodd"
            d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z"
            clipRule="evenodd"
          />
        </svg>
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Search by title or artist…"
          autoComplete="off"
          spellCheck={false}
          className="w-full rounded-full border border-stone-300 bg-white py-3 pr-12 pl-12 text-stone-900 shadow-sm placeholder:text-stone-500 focus-visible:border-amber-600 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-50 dark:placeholder:text-stone-400 dark:focus-visible:outline-amber-400 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-stone-600 hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:text-stone-300 dark:hover:bg-stone-700 dark:hover:text-stone-50 dark:focus-visible:outline-amber-400"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        )}
      </div>
    </form>
  )
}
