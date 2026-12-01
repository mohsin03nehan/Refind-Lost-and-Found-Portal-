import { Loader2 } from 'lucide-react'

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-slate-text/70">
      <Loader2 className="h-5 w-5 animate-spin text-teal" />
      <span className="text-sm">{label}</span>
    </div>
  )
}
