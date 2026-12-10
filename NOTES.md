# Notes

## Feature 1

### Prompt

```text
Створи сторінку-каталог з картками art gallery - сайт повинен бути англійською мовою
Дані бери з https://api.artic.edu/api/v1/artworks
Документація API: https://api.artic.edu/docs
Стек: Vite, React, Tailwind CSS 
Готово, коли видно галерею з зображеннями, кожне зображення на картці, на якій вказано назву, рік (date_display ), хто автор artist_display, де це було створено - place_of_origin ,  short_description  . При кликі на картці, вона повинна перегорнутись і там на зворотньому боці я мушу побачити  назву, рік (date_display ), хто автор artist_display, де це було створено - place_of_origin , повний опис description. Для кожного поля підбери лейбл, котрий буде описувати його. Наприклад: Автор: Джеймс Бонд. Де автор - це лейбл, який ти мусиш підібрати, Джеймс Бонд - значення поля artist_display.  Також у верхньому правому боці добав перемикач з світлої теми на темну - вона теж повинна працювати. Не забудь про accessibility. Також додай індикатор завантаження під кожною карткою. Зроби хедер з написом   art gallery , додай колаж з декількох зображень, які знайдешь на  https://api.artic.edu
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 1» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.
```

### Plan changes

- Використати TypeScript замість JavaScript.

### Plan

#### Art Gallery catalog (Vite + React + TypeScript + Tailwind CSS)

##### Context
The repo `agentic-development-with-claude` contains only `NOTES.md`. The user wants an English-language catalog page for artworks from the Art Institute of Chicago API (`https://api.artic.edu/api/v1/artworks`). It needs flip cards, a working light/dark toggle, a loading state for each card, a header with an image collage, and proper accessibility. The result must be checked in the browser.

Decisions from the user:
- Loading indicator: a skeleton inside each card while data loads, and a shimmer in the image area until that image has loaded.
- Pagination: 12 cards first, then a "Load more" button.
- Missing data: hide artworks without an image. Show missing text fields as "Not available".
- `description`: render as sanitized HTML (DOMPurify). The back face scrolls when the text is long.

##### Step 0: NOTES.md (first, after approval)
Add a `## Feature 1` section to `NOTES.md` with these subsections:
- `### Prompt`: the user's prompt, unchanged.
- `### Plan changes`: in Ukrainian, what the user asked to change in the plan, or `None`.
- `### Plan`: this plan, unchanged, with every heading moved three levels lower (`#` → `####`, `##` → `#####`).

##### Setup
- Scaffold a Vite React **TypeScript** app in the repo root with `npm create vite@latest . -- --template react-ts`, keeping `NOTES.md`. Keep `strict` mode on in the scaffolded `tsconfig`.
- Tailwind CSS v4 via `@tailwindcss/vite`, with `@import "tailwindcss";` in `src/index.css`.
- Class-based dark mode: `@custom-variant dark (&:where(.dark, .dark *));`
- Add `dompurify`.
- Add `node_modules`, `dist` and similar folders to `.gitignore` (Vite creates it).

##### Types: `src/types.ts`
- `Artwork`: `id`, `title`, `date_display`, `artist_display`, `place_of_origin`, `short_description`, `description`, `image_id`, `thumbnail`. Nullable fields are typed `string | null`.
- `Thumbnail`, `ArtworksResponse` (`data`, `pagination`, `config.iiif_url`) and `Theme = "light" | "dark"`.

##### Data layer: `src/api/artic.ts`
- `fetchArtworks(page: number, limit = 12, signal?: AbortSignal): Promise<{ items: Artwork[]; iiifUrl: string; totalPages: number }>` → `GET /api/v1/artworks?page=&limit=&fields=id,title,date_display,artist_display,place_of_origin,short_description,description,image_id,thumbnail`.
  - Filter out items with no `image_id`.
  - Return `{ items, iiifUrl: config.iiif_url, totalPages: pagination.total_pages }`.
- `imageUrl(iiifUrl: string, imageId: string, width = 843): string` → `${iiifUrl}/${imageId}/full/${width},/0/default.jpg` (the IIIF size the docs recommend).
- `fetchCollage(signal?: AbortSignal)` → one request for a page of artworks with `fields=id,title,image_id,thumbnail`. Take the first 5 that have images.
- Add an `AIC-User-Agent` header with a generic client name only, no personal details. Use `AbortController` in effects.

##### Components (`src/components/`)
- **`ThemeToggle.tsx`** (top right of the header)
  - A `<button>` with `aria-pressed` and an `aria-label` of "Switch to dark theme" or "Switch to light theme", plus a sun/moon SVG with `aria-hidden`.
  - The `useTheme` hook (`src/hooks/useTheme.ts`) toggles `dark` on `<html>` and saves the choice to `localStorage`.
  - Default: `prefers-color-scheme`.
  - A small inline script in `index.html` sets the class before paint so the page doesn't flash.
- **`Header.tsx`**
  - `<header>` with an `<h1>` "Art Gallery" and the theme toggle.
  - Under them, the collage: a CSS grid of 5 images with varying spans. Each image has `alt` from `thumbnail.alt_text`, falling back to the title. The collage shows a skeleton while it loads.
- **`Gallery.tsx`**
  - `<main id="main">` with a responsive grid (1/2/3/4 columns).
  - Keeps the list of items, the current page, the loading state and the error state.
  - Shows 12 `CardSkeleton`s on the first load, then more skeletons after the existing cards while the next page loads.
  - A "Load more" button that is disabled and shows "Loading…" while busy, and is hidden on the last page.
  - An `aria-live="polite"` status ("Loaded 24 artworks" / error text) and an error message with a "Try again" button.
- **`ArtworkCard.tsx` (props typed with `Artwork`)**: a 3D flip card using `perspective`, `transform-style: preserve-3d`, `backface-visibility: hidden` and `rotateY(180deg)`.
  - **Front:** the image (lazy, a shimmer until `onLoad`, a fallback if `onError`), then:
    - Title: `title`
    - Date: `date_display`
    - Artist: `artist_display`
    - Place of origin: `place_of_origin`
    - Summary: `short_description`
  - **Back:** Title, Date, Artist, Place of origin, and Description: `description` as sanitized HTML. The back face scrolls (`overflow-y-auto`).
  - Labels and values use a `<dl>`/`<dt>`/`<dd>` structure, and the title is an `<h2>`.
  - **Flip:**
    - Clicking anywhere on the card flips it, except clicks on links inside the description.
    - For the keyboard, each face has a real `<button>` ("Show details" / "Back to image") with `aria-expanded` and `aria-controls`.
    - The hidden face gets `inert` and `aria-hidden`, and focus moves to the other face's button after a flip.
  - `motion-reduce:` variants turn off the rotation animation and swap the faces instantly.
- **`CardSkeleton.tsx`**: a pulsing placeholder the same size as a card, with `aria-hidden`.
- **`App.tsx`**: a "Skip to gallery" link, then `Header` and `Gallery`.

##### Accessibility checklist
- Semantic landmarks (`header`, `main`) and a single `h1`; cards use `h2`.
- Visible `focus-visible` rings on every control.
- Text contrast of at least 4.5:1 in both themes.
- Meaningful `alt` text on every image.
- The theme state is available to assistive tech (`aria-pressed`).
- Live region for loading and error messages.
- `prefers-reduced-motion` is respected.
- Links in the description stay reachable on the back face and are not nested inside another button.

##### Verification
1. Run `npm run build` (`tsc -b` plus the Vite build); it should finish with no type errors or build errors. Then run `npm run dev` in the background.
2. In Chrome (claude-in-chrome), open the dev URL and screenshot:
   - the header with the collage and the gallery in the light theme;
   - the skeletons on first load (where they can be caught);
   - a flipped card with the full description;
   - the dark theme after using the toggle, and that it survives a reload;
   - "Load more" adding cards.
3. Keyboard: Tab to "Show details", press Enter to flip, check focus moves to "Back to image", and check the theme toggle works with Enter/Space.
4. Read the browser console for errors and warnings, and report any errors verbatim.
5. Report what was checked, what was seen and what was not checked (e.g. screen-reader output and contrast measured by a tool may stay unchecked).

## Feature 2

### Prompt

```text
let's add feature - search by art name or by author name.  Кожну фічу ти робиш за чотири кроки: план у plan mode, рев'ю змін, запис у NOTES.md і коміт.
```

### Plan changes

None

### Plan

#### Feature 2: Search by artwork title or artist name

##### Context
The gallery only lets you browse the collection page by page. The user wants to find artworks by **title** or by **artist name**.

Decisions from the user:
- One search box that matches both fields.
- The search runs as you type (debounced); Enter runs it immediately.

From the user's standing workflow, every feature goes through four steps: **plan (plan mode) → review of the changes → entry in NOTES.md → commit**.

What was checked in the API (`/api/v1/artworks/search`, read-only requests in Chrome):
- **`q=monet`:** a full-text search over every field. It returns 133,418 hits, mostly noise, so it can't be used.
- **An Elasticsearch `query` in bracket notation works with GET.** The query used is a `multi_match` with `type=bool_prefix` and `operator=and` over `title` and `artist_title`, plus a filter that `image_id` exists. Results:
  - `monet` and `monet claude` → 49 Monet works.
  - `hokus` → Hokusai, so partial words work.
  - `great wa` → *The Great Wave*.
  - Every hit has an image.
- `fields=` and `page`/`limit` work the same as on `/artworks`. The search endpoint can't page past 10,000 results, so `totalPages` must be capped.

##### Changes

###### 1. `src/api/artic.ts`
- Add `searchArtworks(query: string, page: number, limit = 12, signal?): Promise<ArtworksPage>`:
  - `GET ${API_BASE}/artworks/search` with these params, built with `URLSearchParams`:
    - `query[bool][must][multi_match][query]=<query>`
    - `query[bool][must][multi_match][type]=bool_prefix`
    - `query[bool][must][multi_match][operator]=and`
    - `query[bool][must][multi_match][fields][]=title`
    - `query[bool][must][multi_match][fields][]=artist_title`
    - `query[bool][filter][exists][field]=image_id`
    - `page`, `limit`, `fields=ARTWORK_FIELDS`
  - Reuse `getJson`, `hasImage` (kept as a safety net) and the `ArtworksPage` shape.
  - Return `totalPages = Math.min(pagination.total_pages, Math.floor(10000 / limit))` and also `total` (the hit count), so the status can say how many results there are.
- Add `total` to `ArtworksPage`. `fetchArtworks` returns it too.
- The dev proxy already covers `/api/v1/*`, so `vite.config.ts` needs no change.

###### 2. `src/hooks/useDebouncedValue.ts` (new)
- A small generic `useDebouncedValue<T>(value, delayMs)` built on `setTimeout`/`clearTimeout`, with 400 ms used here.

###### 3. `src/components/SearchBar.tsx` (new)
- A `<form role="search">` that calls `preventDefault` on submit. Submitting (Enter) applies the query immediately and skips the debounce.
- A visible `<label>` "Search artworks" tied to an `<input type="search">` with the placeholder "Search by title or artist…".
- A clear (×) button with `aria-label="Clear search"`. It is shown only when there is text and returns focus to the input.
- It follows the existing styling: stone/amber colours, `dark:` variants, and `focus-visible` outlines like `buttonClass` in `ArtworkCard.tsx`.
- Props: `value`, `onChange`, `onSubmit`, `onClear`.

###### 4. `src/components/Gallery.tsx`
- State:
  - `query`: what the input holds.
  - `activeQuery`: the trimmed text the gallery shows. It is set from `useDebouncedValue(query)`, or immediately on submit or clear.
  - `total`.
- `loadPage(nextPage, q)`:
  - It calls `searchArtworks` when `q` is non-empty and `fetchArtworks` otherwise.
  - The existing `AbortController` logic already cancels stale requests, so fast typing can't show out-of-date results.
- When `activeQuery` changes, it clears `items`, `page`, `totalPages`, `total` and `failedImages`, then calls `loadPage(1, activeQuery)`. "Load more" and "Try again" pass the current `activeQuery`.
- The status text (both the live region and a small visible line under the search box) says one of:
  - `Searching…`
  - `Showing N of M results for “q”.`
  - `No artworks match “q”.`, shown visibly with a "Clear search" button.
  - In browse mode, the existing `Showing N artworks.`
- `SearchBar` goes at the top of `<main>`, above the image-error banner and the grid.

###### Not in scope
- Syncing `?q=` to the URL.
- Filters by date or place.
- Search suggestions or autocomplete.

##### Workflow steps after approval
1. **Implement** on a branch `feature/search`.
2. **Review the changes**: run the code-review skill on the diff, fix the real findings and report what was found.
3. **NOTES.md**: add `## Feature 2` with `### Prompt` (the user's prompt, unchanged), `### Plan changes` (in Ukrainian, or `None`) and `### Plan` (this plan with its headings moved three levels lower). This is the same format as Feature 1.
4. **Commit** on `feature/search`, with the attribution line. Ask before pushing or opening a PR.
- Also save the four-step workflow to memory as a standing preference.

##### Verification
1. `npx tsc -b` and `npm run build` pass.
2. In Chrome, against the running dev server:
   - `monet` gives Monet works and a count.
   - `hokus` (a partial word) gives Hokusai.
   - `great wave` gives *The Great Wave*.
   - `zzxxqq` gives the empty state; "Clear search" brings back browse mode.
   - "Load more" works inside search results.
   - Fast typing shows no stale results, which can be checked in the network requests (earlier requests are cancelled).
   - Keyboard: Tab to the input, type, press Enter, then Tab to clear.
   - Dark theme looks right.
   - The console shows no errors.
3. Report what was checked, what was seen and what was not checked.

### Review

Differences from the plan:
- **No `useDebouncedValue` hook.** Syncing a debounced value into state in an effect raised an oxlint `react(set-state-in-effect)` warning and cost an extra render. Typing now starts a 400 ms timer in the change handler. Enter and "Clear" apply the query immediately. The plan's behaviour is unchanged.
- **`FormEvent` → `SubmitEvent`** in `SearchBar`, because `FormEvent` is deprecated in the current React types.

Code review (`/code-review medium`) on the diff:
- **Fixed:** focus was lost after "Clear search" in the no-results panel, because the button disappears. Both clear buttons now move focus back to the input.
- **Fixed:** pressing Enter did nothing after a failed search for the same query. It now retries.
- **Fixed:** "No results" / "Load more" now depend on `hasMore`, so an empty first page can't hide later pages.
- **Fixed:** the result count is formatted (e.g. `54,000`).
- **Dismissed:** "`bool_prefix` may not be supported." Checked against the live API: `hokus` returns 564 Hokusai results.
- **Left as is (already in the code before this feature):** the existing `react(set-state-in-effect)` warning on the initial load, and browse-mode paging past 10,000 results.

Checked in the browser (dev server):
- `mark` gives 470 results (Mark Rothko, Mark Bradford, *Interior of St. Mark's*), with "Showing 12 of 470 results".
- A no-match query shows the empty state.
- Typing sends one request once you stop.
- No console errors.

Checked against the proxied API:
- `monet` gives 50 results over 5 pages, and page 2 is also Monet.
- `hokus` gives Hokusai, and `great wave` gives *The Great Wave*.

Not checked in the UI, because the tab was in use at the same time:
- "Load more" inside search results.
- The focus fix with the keyboard.
- The dark theme for the new controls.
