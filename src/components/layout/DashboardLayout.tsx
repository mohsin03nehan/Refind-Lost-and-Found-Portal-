import {
  Bell,
  ClipboardList,
  FileCheck2,
  FilePlus2,
  HandHeart,
  LayoutDashboard,
  UserRound,
} from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Logo } from '../ui/Logo'
import { ThemeToggle } from '../ui/ThemeToggle'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../hooks/useNotifications'

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/report-lost', label: 'Report Lost Item', icon: FilePlus2 },
  { to: '/report-found', label: 'Report Found Item', icon: HandHeart },
  { to: '/my-reports', label: 'My Reports', icon: ClipboardList },
  { to: '/my-claims', label: 'My Claims', icon: FileCheck2 },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile Settings', icon: UserRound },
]

const itemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-navy text-white'
      : 'text-slate-text hover:bg-navy/5 dark:hover:bg-white/5 hover:text-navy dark:hover:text-slate-100'
  }`

export function DashboardLayout() {
  const { profile, user } = useAuth()
  // The dashboard pages have no Navbar, so the unread badge lives here
  // too — same useNotifications hook, same live count.
  const { unreadCount } = useNotifications()

  return (
    <div className="flex min-h-screen flex-col bg-offwhite lg:flex-row">
      <aside className="w-full shrink-0 border-b border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-4 lg:px-5">
          <Link to="/" aria-label="ReFind home">
            <Logo tone="dark" textClassName="text-lg" />
          </Link>
          <div className="flex items-center gap-1">
            <ThemeToggle tone="dark" />
            <Link to="/" className="text-xs font-medium text-slate-text/70 hover:text-navy dark:hover:text-slate-100 lg:hidden">
              Back to site
            </Link>
          </div>
        </div>
        <div className="px-4 pb-2 lg:px-5">
          <p className="truncate text-sm font-semibold text-navy dark:text-slate-100">
            {profile?.full_name ?? 'My Account'}
          </p>
          <p className="truncate text-xs text-slate-text/65">
            {profile?.email ?? user?.email ?? ''}
          </p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-4 lg:flex-col lg:overflow-visible">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={itemClass}>
              <Icon className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">{label}</span>
              {to === '/notifications' && unreadCount > 0 && (
                <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber px-1.5 text-[11px] font-bold text-navy-dark">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  )
}
