import { Trophy } from 'lucide-react'
import { teamMembers, monthlyGoal } from '../../data/referenceData'
import { Avatar } from '../ui/Avatar'
import { Progress } from '../ui/Progress'
import { formatCurrencyShort, formatNumber } from '../../utils/format'

export function TeamPerformance() {
  const members = [...teamMembers].sort((a, b) => b.revenue - a.revenue)
  const total = members.reduce((sum, member) => sum + member.revenue, 0)
  const goalProgress = (total / monthlyGoal) * 100
  const leader = members[0]
  const maxRevenue = leader?.revenue ?? 1

  return (
    <div>
      <div className="inset-surface mb-4 p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[9.5px] font-medium uppercase tracking-[0.09em] text-faint">
              Meta do mês
            </p>
            <p className="mt-1 text-[16px] font-semibold tabular-nums text-ink">
              {formatCurrencyShort(total)}
              <span className="ml-1 text-[10px] font-medium text-faint">
                / {formatCurrencyShort(monthlyGoal)}
              </span>
            </p>
          </div>
          <span
            className="badge"
            style={{ color: 'var(--success-ink)', backgroundColor: 'var(--success-soft)' }}
          >
            {Math.round(goalProgress)}%
          </span>
        </div>
        <Progress value={goalProgress} tone={goalProgress >= 80 ? 'success' : 'accent'} height={6} className="mt-2.5" />
        <p className="mt-2 text-[9.5px] text-muted">
          Faltam {formatCurrencyShort(Math.max(0, monthlyGoal - total))} para bater a meta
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
