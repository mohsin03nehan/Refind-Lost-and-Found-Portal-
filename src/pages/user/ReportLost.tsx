import { PackageSearch } from 'lucide-react'
import { ReportItemForm } from '../../components/items/ReportItemForm'

export function ReportLost() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 p-6 shadow-sm sm:p-8">
        <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-amber/15">
          <PackageSearch className="h-5 w-5 text-amber-600" />
        </span>
        <h1 className="text-2xl font-bold sm:text-3xl">Report a Lost Item</h1>
        <p className="mt-2 text-sm leading-6 text-slate-text/85 sm:text-base">
          Tell everyone what you lost, where, and when. Your report is
          published immediately so anyone who finds it can recognise it —
          and anything you put in the private box stays private.
        </p>
        <div className="mt-7">
          <ReportItemForm reportType="lost" />
        </div>
      </div>
    </div>
  )
}
