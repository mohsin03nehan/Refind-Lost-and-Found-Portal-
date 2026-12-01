import {
  ClipboardCheck,
  HandHeart,
  PackageSearch,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { CATEGORIES } from '../../lib/constants'

const steps = [
  {
    icon: PackageSearch,
    title: '1. Report it',
    text: 'Lost something or found something? Post a report in a minute — what it is, where, and when. Photos help.',
  },
  {
    icon: Search,
    title: '2. Search & match',
    text: 'Browse lost and found reports, filter by category, location and date, and find a possible match.',
  },
  {
    icon: ShieldCheck,
    title: '3. Claim safely',
    text: 'Think an item is yours? Submit a claim with private proof only you would know. An admin verifies every claim.',
  },
  {
    icon: HandHeart,
    title: '4. Get it back',
    text: 'Once a claim is approved, coordinate the hand-over and the report is marked Returned. Simple and safe.',
  },
]

export function Home() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const onSearch = (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/browse?q=${encodeURIComponent(q)}` : '/browse')
  }

  return (
    <div>
      {/* Hero */}
      <section className="bg-navy">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 text-center sm:px-6 sm:py-20">
          <p className="mb-4 inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal">
            Cloud-Based Lost &amp; Found Portal
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight text-white sm:text-5xl">
            Lost Something? <span className="text-teal">ReFind It!</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-white/75 sm:text-lg">
            ReFind is one central place to report lost belongings, report items
            you have found, search for missing items, and recover your property
            through a secure, admin-verified claim process — no more notice
            boards and scattered posts.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <ButtonLink to="/report-lost" variant="amber" className="w-full px-6 py-3 text-base sm:w-auto">
              Report a Lost Item
            </ButtonLink>
            <ButtonLink to="/report-found" variant="accent" className="w-full px-6 py-3 text-base sm:w-auto">
              Report a Found Item
            </ButtonLink>
          </div>

          {/* Search */}
          <form
            onSubmit={onSearch}
            className="mx-auto mt-10 flex max-w-2xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-lg sm:flex-row"
          >
            <label className="flex flex-1 items-center gap-2 px-3">
              <Search className="h-5 w-5 shrink-0 text-slate-text/50" />
              <span className="sr-only">Search for an item</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for an item — e.g. black wallet, keys, ID card…"
                className="w-full bg-transparent py-2 text-sm text-navy outline-none placeholder:text-slate-text/50"
              />
            </label>
            <button
              type="submit"
              className="rounded-xl bg-navy px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-light"
            >
              Search
            </button>
          </form>
          <p className="mt-3 text-xs text-white/50">
            Searching takes you to Browse Items, where live reports from the database are listed (Phase 4).
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold">How ReFind Works</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-6 text-slate-text/80 sm:text-base">
          Four simple steps from losing an item to getting it back.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm">
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-teal/10">
                <Icon className="h-5 w-5 text-teal" />
              </span>
              <h3 className="text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-text/80">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="text-center text-3xl font-bold">Browse by Category</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-6 text-slate-text/80 sm:text-base">
            From electronics to documents — pick a category to see related reports.
          </p>
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-3">
            {CATEGORIES.map(({ name, slug, icon: Icon, blurb }) => (
              <Link
                key={slug}
                to={`/browse?category=${slug}`}
                className="group rounded-2xl border border-navy/10 bg-offwhite p-5 transition-colors hover:border-teal hover:bg-teal/5"
              >
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-navy/5 group-hover:bg-teal/10">
                  <Icon className="h-5 w-5 text-navy group-hover:text-teal-dark" />
                </span>
                <h3 className="text-sm font-semibold sm:text-base">{name}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-text/70 sm:text-sm">{blurb}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Recently reported — honest empty state until Phase 4 data exists */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold">Recently Reported Items</h2>
            <p className="mt-2 text-sm text-slate-text/80 sm:text-base">
              The latest lost and found reports, straight from the ReFind database.
            </p>
          </div>
          <Link to="/browse" className="text-sm font-semibold text-teal-dark hover:text-teal">
            View all items →
          </Link>
        </div>
        <EmptyState
          icon={ClipboardCheck}
          title="No reports yet — be the first to report"
          message="There are no lost or found reports in the database yet. When someone reports an item, it will appear here. Lost or found something? Start the first report."
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <ButtonLink to="/report-lost" variant="primary">Report a Lost Item</ButtonLink>
            <ButtonLink to="/report-found" variant="accent">Report a Found Item</ButtonLink>
          </div>
        </EmptyState>
      </section>
    </div>
  )
}
