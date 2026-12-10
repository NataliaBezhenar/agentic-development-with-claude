export function CardSkeleton() {
  return (
    <li aria-hidden="true" className="h-[38rem] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-700 dark:bg-stone-800">
      <div className="h-64 animate-pulse bg-stone-200 dark:bg-stone-700" />
      <div className="space-y-4 p-5">
        <div className="h-6 w-3/4 animate-pulse rounded bg-stone-200 dark:bg-stone-700" />
        {[0, 1, 2].map((row) => (
          <div key={row} className="space-y-2">
            <div className="h-3 w-1/4 animate-pulse rounded bg-stone-200 dark:bg-stone-700" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-stone-200 dark:bg-stone-700" />
          </div>
        ))}
        <div className="space-y-2">
          <div className="h-3 w-full animate-pulse rounded bg-stone-200 dark:bg-stone-700" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-stone-200 dark:bg-stone-700" />
        </div>
      </div>
    </li>
  )
}
