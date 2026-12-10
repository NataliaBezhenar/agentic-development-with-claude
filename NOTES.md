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
