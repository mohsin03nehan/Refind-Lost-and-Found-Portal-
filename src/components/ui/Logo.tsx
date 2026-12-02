interface LogoProps {
  /**
   * 'light' — wordmark's "Re" renders white (for navy bars: navbar,
   * footer, admin sidebar). 'dark' — "Re" renders navy in light mode
   * and slate-100 in dark mode (for light surfaces: dashboard sidebar).
   */
  tone?: 'light' | 'dark'
  /** Size of the square logo mark. */
  markClassName?: string
  /** Size classes for the wordmark text. */
  textClassName?: string
}

/**
 * ReFind brand lockup: the pin/search logo mark (public/logo.svg) plus
 * the "ReFind" wordmark — "Re" in the surface colour, "Find" in teal.
 */
export function Logo({
  tone = 'dark',
  markClassName = 'h-9 w-9',
  textClassName = 'text-xl',
}: LogoProps) {
  return (
    <span className="flex items-center gap-2">
      <img
        src="/logo.svg"
        alt="ReFind logo"
        className={`${markClassName} shrink-0 rounded-lg`}
      />
      <span
        className={`font-heading font-bold ${
          tone === 'light' ? 'text-white' : 'text-navy dark:text-slate-100'
        } ${textClassName}`}
      >
        Re<span className="text-teal">Find</span>
      </span>
    </span>
  )
}
