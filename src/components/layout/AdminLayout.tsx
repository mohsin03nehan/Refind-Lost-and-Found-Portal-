import {
  ClipboardList,
  LayoutDashboard,
  SearchCheck,
  ShieldCheck,
  UsersRound,
} from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'

const links = [
  { to: '/admin', label: 'Admin Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Manage Users', icon: UsersRound, end: false },
  { to: '/admin/reports', label: 'Manage Reports', icon: ClipboardList, end: false },
  { to: '/admin/claims', label: 'Manage Claims', icon: ShieldCheck, end: false },
]

const itemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-teal text-white'
      : 'text-white/80 hover:bg-white/10 hover:text-white'
  }`

export function AdminLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-offwhite lg:flex-row">
      <aside className="w-full shrink-0 bg-navy lg:min-h-screen lg:w-64">
        <div className="flex items-center justify-between px-4 py-4 lg:px-5">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal">
              <SearchCheck className="h-5 w-5 text-white" />
            </span>
            <span className="font-heading text-lg font-bold text-white">
              Re<span className="text-teal">Find</span>
              <span className="ml-2 rounded-full bg-amber px-2 py-0.5 align-middle text-[11px] font-bold uppercase tracking-wide text-navy-dark">
                Admin
              </span>
            </span>
          </Link>
          <Link to="/dashboard" className="text-xs font-medium text-white/70 hover:text-white lg:hidden">
            Exit admin
          </Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-4 lg:flex-col lg:overflow-visible">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={itemClass}>
              <Icon className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">{label}</span>
            </NavLink>
          ))}
          <Link
            to="/dashboard"
            className="hidden items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/60 transition-colors hover:bg-white/10 hover:text-white lg:flex"
          >
            Back to user dashboard
          </Link>
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  )
}
