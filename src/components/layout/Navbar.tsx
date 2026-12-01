import { LogOut, Menu, SearchCheck, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-white/10 text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'
  }`

export function Navbar() {
  const [open, setOpen] = useState(false)
  const { user, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    setOpen(false)
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 bg-navy shadow-md">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal">
            <SearchCheck className="h-5 w-5 text-white" />
          </span>
          <span className="font-heading text-xl font-bold text-white">
            Re<span className="text-teal">Find</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/browse" className={linkClass}>Browse Items</NavLink>
          <NavLink to="/lost" className={linkClass}>Lost Items</NavLink>
          <NavLink to="/found" className={linkClass}>Found Items</NavLink>
          {user && (
            <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={linkClass}>Admin</NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-white/90 transition-colors hover:bg-white/10 hover:text-white"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-dark"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <nav className="border-t border-white/10 px-4 pb-4 pt-2 md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/browse" className={linkClass} onClick={() => setOpen(false)}>Browse Items</NavLink>
            <NavLink to="/lost" className={linkClass} onClick={() => setOpen(false)}>Lost Items</NavLink>
            <NavLink to="/found" className={linkClass} onClick={() => setOpen(false)}>Found Items</NavLink>
            {user && (
              <NavLink to="/dashboard" className={linkClass} onClick={() => setOpen(false)}>Dashboard</NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>Admin</NavLink>
            )}
            {user ? (
              <button
                onClick={handleSignOut}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link to="/login" onClick={() => setOpen(false)} className="flex-1 rounded-xl bg-white/10 px-4 py-2.5 text-center text-sm font-semibold text-white">
                  Log in
                </Link>
                <Link to="/signup" onClick={() => setOpen(false)} className="flex-1 rounded-xl bg-teal px-4 py-2.5 text-center text-sm font-semibold text-white">
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
