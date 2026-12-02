import { Link } from 'react-router-dom'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'accent' | 'outline' | 'amber'

const variantClasses: Record<Variant, string> = {
  primary: 'bg-navy text-white hover:bg-navy-light',
  accent: 'bg-teal text-white hover:bg-teal-dark',
  amber: 'bg-amber text-navy-dark hover:bg-amber/90',
  outline:
    'border border-navy/25 dark:border-white/25 bg-white dark:bg-slate-900 text-navy dark:text-slate-100 hover:border-navy dark:hover:border-slate-100 hover:bg-navy/5 dark:hover:bg-white/5',
}

const base =
  'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button className={`${base} ${variantClasses[variant]} ${className}`} {...props} />
}

interface ButtonLinkProps {
  to: string
  variant?: Variant
  className?: string
  children: ReactNode
}

export function ButtonLink({ to, variant = 'primary', className = '', children }: ButtonLinkProps) {
  return (
    <Link to={to} className={`${base} ${variantClasses[variant]} ${className}`}>
      {children}
    </Link>
  )
}
