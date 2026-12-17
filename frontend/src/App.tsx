import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import type { LoginResponse } from './services/service'
import AdminLoginPage from './features/admin/AdminLoginPage'
import NewProductPage from './features/admin/NewProductPage'
import CatalogPage from './features/catalog/CatalogPage'

type Mark = 'phone' | 'laptop' | 'audio' | 'watch' | 'gaming' | 'accessory' | 'search' | 'stock' | 'details'

const shopCategories: { name: string; icon: Mark; tone: string }[] = [
  { name: 'Phones & tablets', icon: 'phone', tone: 'bg-[#e3eee8]' },
  { name: 'Computers', icon: 'laptop', tone: 'bg-[#f3e8dc]' },
  { name: 'Audio', icon: 'audio', tone: 'bg-[#e8e4f0]' },
  { name: 'Wearables', icon: 'watch', tone: 'bg-[#f4ead4]' },
  { name: 'Gaming', icon: 'gaming', tone: 'bg-[#e0eceb]' },
  { name: 'Accessories', icon: 'accessory', tone: 'bg-[#f2e2d9]' },
]

const highlights = [
  { title: 'Find the right fit', description: 'Search the catalog by product name and category.', icon: 'search' as Mark },
  { title: 'See what is available', description: 'Stock status is shown with each product.', icon: 'stock' as Mark },
  { title: 'Compare the details', description: 'Read product descriptions and specifications before choosing.', icon: 'details' as Mark },
]

const spotlights = [
  { eyebrow: 'WORK & CREATE', title: 'Build a better setup', category: 'Computers', icon: 'laptop' as Mark, tone: 'from-[#d8e8e1] to-[#b6d0c4]' },
  { eyebrow: 'SOUND ON', title: 'Find your next favourite sound', category: 'Audio', icon: 'audio' as Mark, tone: 'from-[#eee1d5] to-[#d9c0aa]' },
  { eyebrow: 'EVERYDAY TECH', title: 'Small upgrades, big difference', category: 'Accessories', icon: 'accessory' as Mark, tone: 'from-[#e4e0ec] to-[#c7c0d7]' },
]

const marks: Record<Mark, ReactNode> = {
  phone: <><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M10 5h4m-3 13.5h2" /></>,
  laptop: <><rect x="4" y="4" width="16" height="12" rx="1.5" /><path d="m2 19 2-3h16l2 3H2Z" /></>,
  audio: <><path d="M4 13v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="12" width="4" height="7" rx="2" /><rect x="17" y="12" width="4" height="7" rx="2" /></>,
  watch: <><path d="m9 3 1-1h4l1 1 1 4H8l1-4Zm0 18-1-4h8l-1 4-1 1h-4l-1-1Z" /><circle cx="12" cy="12" r="5" /><path d="M12 9v3l2 1" /></>,
  gaming: <><path d="M7 8h10a4 4 0 0 1 3.8 5l-1 4a2 2 0 0 1-3.3 1l-2.4-2H9l-2.4 2a2 2 0 0 1-3.3-1l-1-4A4 4 0 0 1 6 8h1Z" /><path d="M7 11v4m-2-2h4m7-1h.01M17 14h.01" /></>,
  accessory: <><rect x="5" y="4" width="14" height="16" rx="2" /><path d="M9 8h6m-6 4h6m-6 4h3" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></>,
  stock: <><path d="m12 2 8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3Z" /><path d="m8 12 2.5 2.5L16 9" /></>,
  details: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8m-8 4h8m-8 4h5" /></>,
}

function MarkIcon({ mark, className }: { mark: Mark; className: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{marks[mark]}</svg>
}

function ArrowIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>
}

export default function App() {
  const [path, setPath] = useState(window.location.pathname)
  const [adminSession, setAdminSession] = useState<LoginResponse>()
  const searchValue = new URLSearchParams(window.location.search).get('q') ?? ''

  useEffect(() => {
    const updatePath = () => setPath(window.location.pathname)
    window.addEventListener('popstate', updatePath)
    return () => window.removeEventListener('popstate', updatePath)
  }, [])

  function navigate(nextPath: string) {
    window.history.pushState(null, '', nextPath)
    setPath(nextPath)
  }

  if (path.startsWith('/admin')) {
    return (
      <div className="min-h-screen bg-techbay-cream text-techbay-ink">
        <header className="border-b border-techbay-line bg-white">
          <div className="mx-auto flex w-[calc(100%-2rem)] max-w-5xl items-center justify-between py-4">
            <a href="/" className="text-2xl font-black tracking-[-0.07em]">tech<span className="text-techbay-teal">bay</span></a>
            <span className="rounded-full bg-techbay-soft px-3 py-1.5 text-xs font-bold tracking-wide text-techbay-green">ADMIN</span>
          </div>
        </header>
        {adminSession ? (
          <NewProductPage token={adminSession.token} onSignOut={() => {
            setAdminSession(undefined)
            navigate('/admin/login')
          }} />
        ) : (
          <AdminLoginPage onSignIn={session => {
            setAdminSession(session)
            navigate('/admin/products/new')
          }} />
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-techbay-cream text-techbay-ink">
      <div className="bg-techbay-green text-center text-xs font-medium tracking-wide text-white sm:text-sm">
        <p className="px-4 py-2">Good finds for work, play, and everything in between</p>
      </div>
      <header className="sticky top-0 z-30 border-b border-techbay-line/80 bg-techbay-cream/95 backdrop-blur">
        <div className="mx-auto grid w-[calc(100%-2rem)] max-w-7xl grid-cols-[1fr_auto] items-center gap-3 py-3 sm:grid-cols-[auto_minmax(14rem,1fr)_auto] sm:gap-8 sm:py-4">
          <a href="/" className="text-2xl font-black tracking-[-0.07em] text-techbay-ink sm:text-[1.75rem]">tech<span className="text-techbay-teal">bay</span></a>
          <form action="/" method="get" className="order-3 col-span-2 flex h-11 min-w-0 items-center rounded-full border border-techbay-line bg-white px-4 text-techbay-muted shadow-sm sm:order-none sm:col-span-1">
            <input aria-label="Search products" className="min-w-0 flex-1 bg-transparent text-sm text-techbay-ink outline-none placeholder:text-techbay-muted/75" type="search" name="q" defaultValue={searchValue} placeholder="Search products and categories" />
            <button aria-label="Search" className="ml-2 rounded-full p-1.5 text-techbay-green transition hover:bg-techbay-soft" type="submit"><MarkIcon mark="search" className="size-5" /></button>
          </form>
          <nav className="flex items-center justify-end gap-4 text-sm font-semibold text-techbay-green sm:gap-6" aria-label="Main navigation">
            <a className="hidden hover:text-techbay-teal sm:inline" href="#categories">Categories</a>
            <a className="hover:text-techbay-teal" href="#products">Explore</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto w-[calc(100%-1.25rem)] max-w-7xl pt-4 sm:w-[calc(100%-2rem)] sm:pt-7">
          <div className="relative isolate flex min-h-[29rem] overflow-hidden rounded-[1.75rem] bg-[#d8c3a9] sm:min-h-[34rem] sm:rounded-[2.25rem]">
            <img className="absolute inset-0 -z-20 size-full object-cover object-[59%_center]" src="/images/techbay-home-hero.png" alt="A shopper browsing electronics on a tablet at home" fetchPriority="high" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#fbf4e9]/95 via-[#f8f0e5]/80 to-transparent sm:via-[#f8f0e5]/55" />
            <div className="flex w-full items-center px-6 py-10 sm:px-12 lg:px-16">
              <div className="max-w-xl">
                <p className="mb-4 text-xs font-extrabold tracking-[0.2em] text-techbay-teal sm:text-sm">MEET YOUR EVERYDAY TECH</p>
                <h1 className="max-w-lg font-serif text-[clamp(3.25rem,8vw,6.5rem)] leading-[0.89] tracking-[-0.065em] text-[#19241e]">Good tech.<br />Better <span className="text-techbay-teal">everyday.</span></h1>
                <p className="mt-5 max-w-sm text-base leading-relaxed text-[#35423b] sm:text-lg">Discover thoughtful tech for the way you work, create, and unwind.</p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a href="#products" className="inline-flex items-center gap-2 rounded-full bg-techbay-green px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-techbay-teal">Explore products <ArrowIcon /></a>
                  <a href="#categories" className="rounded-full border border-techbay-green/35 bg-white/65 px-5 py-3 text-sm font-bold text-techbay-green transition hover:bg-white">Browse categories</a>
                </div>
              </div>
            </div>
            <div className="absolute bottom-5 right-5 hidden rounded-2xl border border-white/70 bg-white/80 px-4 py-3 shadow-lg backdrop-blur-sm md:block">
              <p className="text-xs font-bold tracking-wide text-techbay-muted">YOUR NEXT FAVOURITE</p>
              <p className="mt-0.5 text-sm font-semibold text-techbay-green">Could be one click away</p>
            </div>
          </div>
        </section>

        <section id="categories" className="mx-auto w-[calc(100%-2rem)] max-w-7xl scroll-mt-28 pt-8 sm:pt-12">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div><p className="text-xs font-bold tracking-[0.16em] text-techbay-teal">A GOOD PLACE TO START</p><h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Shop by category</h2></div>
            <a href="#products" className="hidden items-center gap-2 pb-1 text-sm font-semibold text-techbay-green hover:text-techbay-teal sm:flex">All products <ArrowIcon /></a>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {shopCategories.map(category => (
              <a key={category.name} href={`/?category=${encodeURIComponent(category.name)}#products`} className="group flex min-h-36 flex-col items-center justify-center rounded-2xl border border-white bg-white/75 p-4 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-md sm:min-h-40">
                <span className={`mb-3 flex size-16 items-center justify-center rounded-2xl ${category.tone} text-techbay-green transition group-hover:scale-105`}><MarkIcon mark={category.icon} className="size-8" /></span>
                <span className="text-sm font-bold text-techbay-ink">{category.name}</span>
                <span className="mt-1 text-xs text-techbay-muted">Explore</span>
              </a>
            ))}
          </div>
        </section>

        <section className="mx-auto w-[calc(100%-2rem)] max-w-7xl pt-6 sm:pt-8">
          <div className="grid overflow-hidden rounded-2xl border border-white bg-[#f2e8dc] sm:grid-cols-3">
            {highlights.map((item, index) => (
              <div key={item.title} className={`flex items-center gap-4 px-5 py-4 sm:px-6 ${index ? 'border-t border-techbay-line sm:border-t-0 sm:border-l' : ''}`}>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-techbay-green"><MarkIcon mark={item.icon} className="size-5" /></span>
                <div><h3 className="text-sm font-bold text-techbay-ink">{item.title}</h3><p className="mt-0.5 text-xs leading-relaxed text-techbay-muted">{item.description}</p></div>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-[calc(100%-2rem)] max-w-7xl py-12 sm:py-16">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div><p className="text-xs font-bold tracking-[0.16em] text-techbay-teal">FRESHLY LISTED</p><h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Discover the collection</h2></div>
            <a href="#products" className="hidden items-center gap-2 pb-1 text-sm font-semibold text-techbay-green hover:text-techbay-teal sm:flex">Browse the catalog <ArrowIcon /></a>
          </div>
          <div id="products" className="scroll-mt-28">
            <CatalogPage />
          </div>
        </section>

        <section className="mx-auto w-[calc(100%-2rem)] max-w-7xl pb-14 sm:pb-20">
          <div className="mb-5"><p className="text-xs font-bold tracking-[0.16em] text-techbay-teal">EXPLORE A LITTLE MORE</p><h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Tech for every kind of day</h2></div>
          <div className="grid gap-4 md:grid-cols-3">
            {spotlights.map(item => (
              <a key={item.title} href={`/?category=${encodeURIComponent(item.category)}#products`} className={`group relative isolate flex min-h-64 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${item.tone} p-6 transition hover:-translate-y-1 hover:shadow-lg`}>
                <span className="absolute -right-3 -top-5 -z-10 text-white/45 transition group-hover:scale-105"><MarkIcon mark={item.icon} className="size-60 stroke-[0.7]" /></span>
                <div><p className="text-xs font-extrabold tracking-[0.16em] text-techbay-green/75">{item.eyebrow}</p><h3 className="mt-3 max-w-[13rem] text-2xl font-bold leading-tight text-techbay-ink">{item.title}</h3></div>
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-techbay-green shadow-sm">Explore {item.category.toLowerCase()} <ArrowIcon /></span>
              </a>
            ))}
          </div>
        </section>
      </main>

      <footer className="bg-techbay-green text-white">
        <div className="mx-auto flex w-[calc(100%-2rem)] max-w-7xl flex-col gap-8 py-9 sm:flex-row sm:items-center sm:justify-between sm:py-12">
          <div><a href="/" className="text-2xl font-black tracking-[-0.07em]">tech<span className="text-[#9dc7b5]">bay</span></a><p className="mt-2 max-w-sm text-sm text-white/75">Everyday technology, ready for what’s next.</p></div>
          <nav className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/85" aria-label="Footer navigation"><a className="hover:text-white" href="#categories">Categories</a><a className="hover:text-white" href="#products">Browse products</a><a className="hover:text-white" href="/admin/login">Admin sign in</a></nav>
        </div>
        <div className="border-t border-white/15"><p className="mx-auto w-[calc(100%-2rem)] max-w-7xl py-4 text-xs text-white/60">© Techbay</p></div>
      </footer>
    </div>
  )
}
