import { useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { createProduct } from '../../services/service'

const fieldClass = 'w-full rounded-xl border border-techbay-line bg-white px-4 py-3 text-techbay-ink outline-none transition placeholder:text-techbay-muted/60 focus:border-techbay-teal'
const labelClass = 'grid gap-2 text-sm font-semibold text-techbay-ink'

function parseImageUrls(value: string): string[] {
  return value.split(/\r?\n/).map(url => url.trim()).filter(Boolean)
}

export default function NewProductPage({ token, onSignOut }: { token: string; onSignOut: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const [imageLines, setImageLines] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const imageUrls = parseImageUrls(imageLines)

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const description = String(form.get('description') ?? '').trim()
    const category = String(form.get('category') ?? '').trim()
    const price = Number(form.get('price'))
    const stock = Number(form.get('stock'))

    if (!Number.isFinite(price) || price < 0 || !Number.isSafeInteger(stock) || stock < 0) {
      setError('Enter a valid price and a whole-number stock quantity.')
      return
    }
    if (imageUrls.length > 8) {
      setError('Add up to 8 image links, one per line.')
      return
    }
    if (imageUrls.some(value => {
      try { return new URL(value).protocol !== 'https:' }
      catch { return true }
    })) {
      setError('Each picture link must be a valid public HTTPS URL.')
      return
    }

    setError('')
    setSuccess('')
    setBusy(true)
    try {
      await createProduct(token, { name, description, category, price, stock, images: imageUrls })
      setSuccess(`${name} was added to the catalog.`)
      formRef.current?.reset()
      setImageLines('')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The product could not be saved.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-5xl py-8 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-techbay-teal">CATALOG MANAGEMENT</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-techbay-ink sm:text-4xl">Add a product</h1>
          <p className="mt-2 text-sm text-techbay-muted">Add product details and public image links. You can add up to eight images.</p>
        </div>
        <button className="rounded-xl border border-techbay-line bg-white px-4 py-2.5 text-sm font-semibold text-techbay-green hover:border-techbay-teal" type="button" onClick={onSignOut}>Sign out</button>
      </div>

      <form ref={formRef} className="grid gap-6 rounded-3xl border border-techbay-line bg-white p-5 shadow-sm sm:p-8" onSubmit={submit} aria-busy={busy}>
        <div className="grid gap-5 md:grid-cols-2">
          <label className={labelClass}>Product name
            <input className={fieldClass} name="name" maxLength={120} placeholder="For example, Wireless headphones" required />
          </label>
          <label className={labelClass}>Category
            <input className={fieldClass} name="category" maxLength={80} placeholder="For example, Audio" required />
          </label>
          <label className={labelClass}>Price in naira
            <input className={fieldClass} type="number" name="price" min="0" step="0.01" placeholder="85000" required />
          </label>
          <label className={labelClass}>Quantity in stock
            <input className={fieldClass} type="number" name="stock" min="0" step="1" placeholder="12" required />
          </label>
        </div>
        <label className={labelClass}>Description
          <textarea className={`${fieldClass} min-h-32 resize-y`} name="description" maxLength={5000} placeholder="Describe the product for shoppers" required />
        </label>
        <label className={labelClass}>Product image links
          <textarea className={`${fieldClass} min-h-24 resize-y font-mono text-xs`} value={imageLines} onChange={event => setImageLines(event.currentTarget.value)} placeholder="Paste one public HTTPS image link per line" aria-describedby="image-help" />
          <span id="image-help" className="font-normal leading-relaxed text-techbay-muted">The pictures must already be hosted online. Techbay saves their links with the product.</span>
        </label>
        {imageUrls.length > 0 && (
          <div className="flex flex-wrap gap-3" aria-label="Image previews">
            {imageUrls.map((url, index) => (
              <img key={`${url}-${index}`} className="size-24 rounded-xl border border-techbay-line bg-techbay-soft object-cover" src={url} alt={`Product preview ${index + 1}`} loading="lazy" />
            ))}
          </div>
        )}
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
        {success && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">{success}</p>}
        <div className="flex flex-wrap items-center gap-3 border-t border-techbay-line pt-5">
          <button className="rounded-xl bg-techbay-green px-5 py-3 font-bold text-white transition hover:bg-techbay-teal disabled:cursor-wait disabled:opacity-60" type="submit" disabled={busy}>{busy ? 'Saving product…' : 'Save product'}</button>
          <a className="rounded-xl px-4 py-3 text-sm font-semibold text-techbay-green hover:bg-techbay-soft" href="/">Return to storefront</a>
        </div>
      </form>
    </main>
  )
}
