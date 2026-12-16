import { useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { getProducts } from './catalogApi'
import type { CatalogPage as CatalogResult } from './catalogApi'
import ProductCard from './ProductCard'
const buttonClass = 'cursor-pointer rounded-md bg-techbay-action px-3.5 py-2 text-white font-semibold disabled:cursor-default disabled:opacity-55'
const feedbackClass = 'my-5 rounded-xl border border-techbay-border bg-white p-4'
const filterLabelClass = 'grid flex-[1_1_12rem] gap-1 text-sm font-semibold'
const filterInputClass = 'w-full rounded-md border border-techbay-input px-3 py-2 font-normal'

export default function CatalogPage() {
  const [request, setRequest] = useState({ filters: new URLSearchParams(), page: 1 })
  const [catalog, setCatalog] = useState<CatalogResult>()
  const [error, setError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams(request.filters)
    params.set('page', String(request.page))
    getProducts(params, controller.signal).then(result => {
      if (!controller.signal.aborted) setCatalog(result)
    }).catch(() => {
      if (!controller.signal.aborted) setError(true)
    })
    return () => controller.abort()
  }, [request])

  function load(filters: URLSearchParams, page: number) {
    setCatalog(undefined)
    setError(false)
    setRequest({ filters, page })
  }

  function applyFilters(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const filters = new URLSearchParams()
    for (const key of ['q', 'category']) {
      const value = String(form.get(key) ?? '').trim()
      if (value) filters.set(key, value)
    }
    if (form.has('inStock')) filters.set('inStock', 'true')
    load(filters, 1)
  }

  const lastPage = catalog ? Math.min(Math.ceil(catalog.total / catalog.limit), 10000) : 1

  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-6xl py-10">
      <h1 className="mb-5 text-[clamp(2rem,5vw,3rem)] leading-tight font-bold">Product catalog</h1>
      <form className="flex flex-wrap items-end gap-4 rounded-xl border border-techbay-border bg-white p-4" onSubmit={applyFilters}>
        <label className={filterLabelClass}>Search <input className={filterInputClass} type="search" name="q" maxLength={100} placeholder="Search products" /></label>
        <label className={filterLabelClass}>Category <input className={filterInputClass} name="category" maxLength={80} placeholder="Exact category name" /></label>
        <label className="flex min-h-10 items-center gap-1 text-sm font-semibold"><input type="checkbox" name="inStock" /> In stock only</label>
        <button className={buttonClass} type="submit">Apply filters</button>
      </form>

      {error && (
        <div className={feedbackClass}>
          <p className="mb-4" role="alert">Could not load products. Check that the Techbay API is running and can reach MongoDB.</p>
          <button className={buttonClass} type="button" onClick={() => load(request.filters, request.page)}>Try again</button>
        </div>
      )}
      {!error && !catalog && <p className={feedbackClass} role="status">Loading products…</p>}
      {catalog && catalog.products.length === 0 && <p className={feedbackClass} role="status">No products found.</p>}
      {catalog && catalog.products.length > 0 && (
        <ul className="my-5 grid grid-cols-[repeat(auto-fit,minmax(min(16rem,100%),1fr))] gap-4" aria-label="Products">
          {catalog.products.map(product => <ProductCard key={product._id} product={product} />)}
        </ul>
      )}
      {catalog && (lastPage > 1 || request.page > 1) && (
        <nav className="flex items-center justify-center gap-3" aria-label="Catalog pages">
          <button className={buttonClass} type="button" disabled={request.page <= 1} onClick={() => load(request.filters, request.page - 1)}>Previous</button>
          <span>Page {request.page}</span>
          <button className={buttonClass} type="button" disabled={request.page >= lastPage} onClick={() => load(request.filters, request.page + 1)}>Next</button>
        </nav>
      )}
    </main>
  )
}
