const baseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '')

export interface Product {
  _id: string
  name: string
  description: string
  category: string
  price: number
  stock: number
  images?: string[]
  specs?: { name: string; value: string }[]
}

export interface CatalogPage {
  products: Product[]
  total: number
  page: number
  limit: number
}

export async function getProducts(query: URLSearchParams, signal: AbortSignal): Promise<CatalogPage> {
  const url = new URL(`${baseUrl}/api/products`)
  url.search = query.toString()
  const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]) })
  if (!response.ok) throw new Error(`Could not load products (${response.status})`)
  return response.json()
}
