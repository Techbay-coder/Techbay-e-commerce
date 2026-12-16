import CatalogPage from './features/catalog/CatalogPage'

export default function App() {
  return (
    <>
      <header className="bg-techbay-header py-4">
        <div className="mx-auto w-[calc(100%-2rem)] max-w-6xl">
          <a className="text-[1.3rem] font-extrabold text-white" href="/">Techbay</a>
        </div>
      </header>
      <CatalogPage />
    </>
  )
}
