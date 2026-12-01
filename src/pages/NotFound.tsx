import { SearchX } from 'lucide-react'
import { ButtonLink } from '../components/ui/Button'

export function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-teal/10">
        <SearchX className="h-7 w-7 text-teal" />
      </span>
      <h1 className="text-4xl font-bold">404 — Page Not Found</h1>
      <p className="mt-3 text-sm leading-6 text-slate-text/80 sm:text-base">
        This page seems to be lost. Unlike a lost wallet, we cannot file a
        report for it — but we can take you back home.
      </p>
      <div className="mt-7">
        <ButtonLink to="/" variant="primary">Back to Home</ButtonLink>
      </div>
    </div>
  )
}
