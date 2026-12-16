import type { Product } from './catalogApi'

const currency = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })

export default function ProductCard({ product }: { product: Product }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-techbay-border bg-white">
      {product.images?.[0] && (
        <img className="aspect-4/3 w-full bg-techbay-image object-contain" src={product.images[0]} alt={product.name} loading="lazy" />
      )}
      <div className="flex flex-1 flex-col wrap-anywhere p-4">
        <p className="mb-1 text-sm text-techbay-muted">{product.category}</p>
        <h2 className="text-xl font-bold">{product.name}</h2>
        <p className="my-4">{product.description}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <strong>{currency.format(product.price)}</strong>
          <span className={product.stock > 0 ? 'text-sm text-techbay-available' : 'text-sm text-techbay-muted'}>
            {product.stock > 0 ? 'In stock' : 'Out of stock'}
          </span>
        </div>
      </div>
    </li>
  )
}
