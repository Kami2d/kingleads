import { Crown, LoaderCircle } from 'lucide-react'

export function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[color:var(--bg)]">
      <div className="flex flex-col items-center gap-4">
        <span className="logo-mark">
          <Crown size={18} strokeWidth={2.2} />
        </span>
        <LoaderCircle size={18} className="animate-spin text-[color:var(--accent-ink)]" />
        <span className="brand-font text-[13px] text-ink">KingLeads</span>
      </div>
    </div>
  )
}
