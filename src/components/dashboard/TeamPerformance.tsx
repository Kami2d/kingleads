import { Trophy } from 'lucide-react'
import type { TeamMember } from '../../types'
import { Avatar } from '../ui/Avatar'
import { formatCurrencyShort, formatNumber } from '../../utils/format'

export function TeamPerformance({ members }: { members: TeamMember[] }) {
  const total = members.reduce((sum, member) => sum + member.revenue, 0)
  const maxRevenue = members[0]?.revenue ?? 1

  if (members.length === 0) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-[10px] bg-[color:var(--surface-soft)] px-4 text-center">
        <p className="text-[11px] text-muted">Nenhuma venda fechada neste mês.</p>
      </div>
    )
  }

  return (
    <div>
      <div className="inset-surface mb-4 p-3.5">
        <p className="text-[9.5px] font-medium uppercase tracking-[0.09em] text-faint">
          Receita fechada no mês
        </p>
        <p className="mt-1 text-[16px] font-semibold tabular-nums text-ink">
          {formatCurrencyShort(total)}
        </p>
      </div>

      <div className="space-y-3">
        {members.slice(0, 4).map((member, index) => (
          <div key={member.id} className="flex items-center gap-2.5">
            <span className="w-3 flex-none text-center text-[9px] font-semibold text-faint">
              {index + 1}
            </span>
            <Avatar name={member.name} size={29} color={member.color} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[11px] font-semibold text-ink">
                  {member.name}
                  {index === 0 ? (
                    <Trophy
                      size={10}
                      className="ml-1 inline text-[color:var(--warning-ink)]"
                    />
                  ) : null}
                </span>
                <span className="flex-none text-[10px] font-semibold tabular-nums text-ink">
                  {formatCurrencyShort(member.revenue)}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-[4px] flex-1 overflow-hidden rounded-full bg-[color:var(--bg)] shadow-[var(--shadow-in-sm)]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(6, (member.revenue / maxRevenue) * 100)}%`,
                      background: `linear-gradient(90deg, ${member.color}99, ${member.color})`,
                    }}
                  />
                </div>
                <span className="w-[38px] flex-none text-right text-[9px] text-faint">
                  {formatNumber(member.deals)} neg.
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
