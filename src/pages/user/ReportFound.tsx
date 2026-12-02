import { HandHeart } from 'lucide-react'
import { ReportItemForm } from '../../components/items/ReportItemForm'

export function ReportFound() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 p-6 shadow-sm sm:p-8">
        <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-teal/10">
          <HandHeart className="h-5 w-5 text-teal" />
        </span>
        <h1 className="text-2xl font-bold sm:text-3xl">Report a Found Item</h1>
        <p className="mt-2 text-sm leading-6 text-slate-text/85 sm:text-base">
          Found something that is not yours? Describe it in general terms so
          its owner can find this report — and keep the unique ownership
          clues in the private box, where only you and the admin can see
          them.
        </p>
        <div className="mt-7">
          <ReportItemForm reportType="found" />
        </div>
      </div>
    </div>
  )
}
