import { Gallery } from './components/Gallery'
import { Header } from './components/Header'

export default function App() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-amber-200 focus:px-4 focus:py-2 focus:font-medium focus:text-stone-900 focus:outline-3 focus:outline-amber-600"
      >
        Skip to gallery
      </a>
      <Header />
      <Gallery />
      <footer className="border-t border-stone-200 py-6 text-center text-sm text-stone-700 dark:border-stone-800 dark:text-stone-300">
        Data and images:{' '}
        <a
          href="https://api.artic.edu/docs/"
          className="underline underline-offset-2 hover:text-amber-800 focus-visible:outline-2 focus-visible:outline-amber-600 dark:hover:text-amber-300"
        >
          Art Institute of Chicago API
        </a>
      </footer>
    </>
  )
}
