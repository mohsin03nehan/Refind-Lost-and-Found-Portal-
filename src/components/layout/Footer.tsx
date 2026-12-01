import { SearchCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal">
              <SearchCheck className="h-5 w-5 text-white" />
            </span>
            <span className="font-heading text-xl font-bold">
              Re<span className="text-teal">Find</span>
            </span>
          </div>
          <p className="mt-3 text-sm leading-6 text-white/70">
            A cloud-based lost and found portal. Lost something? Report it,
            search for it, and recover it safely.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-white">Explore</h4>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            <li><Link to="/browse" className="hover:text-teal">Browse Items</Link></li>
            <li><Link to="/lost" className="hover:text-teal">Lost Items</Link></li>
            <li><Link to="/found" className="hover:text-teal">Found Items</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-white">Report</h4>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            <li><Link to="/report-lost" className="hover:text-teal">Report a Lost Item</Link></li>
            <li><Link to="/report-found" className="hover:text-teal">Report a Found Item</Link></li>
            <li><Link to="/dashboard" className="hover:text-teal">My Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-white">About</h4>
          <p className="mt-3 text-sm leading-6 text-white/70">
            ReFind is a 7th-semester Software Engineering project for the
            Cloud Computing subject at Islamia University Bahawalpur (IUB),
            built with React and Supabase.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-white/60 sm:flex-row sm:px-6">
          <span>© {new Date().getFullYear()} ReFind. All rights reserved.</span>
          <span>Lost Something? ReFind It!</span>
        </div>
      </div>
    </footer>
  )
}
