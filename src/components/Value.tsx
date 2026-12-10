/** A text field from the API, or "Not available" when it is empty. */
export function Value({ children }: { children: string | null | undefined }) {
  const text = children?.trim()
  return text ? <>{text}</> : <span className="italic text-stone-600 dark:text-stone-400">Not available</span>
}
