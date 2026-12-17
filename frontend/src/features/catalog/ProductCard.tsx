import type { Product } from '../../services/service'

const currency = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })

export default function ProductCard({ product }: { product: Product }) {
  const categoryIcon = /phone|tablet/i.test(product.category) ? '▣' :
    /computer|laptop/i.test(product.category) ? '▱' :
    /audio|headphone/i.test(product.category) ? '◖' :
    /watch|wearable/i.test(product.category) ? '◉' : '⌁'

  return (
    <li className="group flex flex-col overflow-hidden rounded-2xl border border-techbay-line bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      {product.images?.[0] && (
        <img className="aspect-[4/3] w-full bg-techbay-soft object-cover transition duration-300 group-hover:scale-[1.02]" src={product.images[0]} alt={product.name} loading="lazy" />
      )}
      {!product.images?.[0] && <div aria-hidden="true" className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-[#e6eee8] to-[#f6e9da]"><span className="font-serif text-7xl text-techbay-green/70">{categoryIcon}</span></div>}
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
