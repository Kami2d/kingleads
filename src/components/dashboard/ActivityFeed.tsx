import {
  CalendarDays,
  CircleCheck,
  FolderKanban,
  ReceiptText,
  Users,
} from 'lucide-react'
import type { Activity, ActivityType } from '../../types'
import { ACTIVITY_META } from '../../data/catalog'
import { Avatar } from '../ui/Avatar'
import { relativeTime } from '../../utils/date'

const ACTIVITY_ICON: Record<ActivityType, typeof Users> = {
  lead: Users,
  conversao: CircleCheck,
  reuniao: CalendarDays,
  cobranca: ReceiptText,
  projeto: FolderKanban,
}

export function ActivityFeed({ activities, limit = 6 }: { activities: Activity[]; limit?: number }) {
  if (activities.length === 0) {
    return (
      <div className="flex min-h-[180px] items-center justify-center rounded-[10px] bg-[color:var(--surface-soft)] px-4 text-center">
        <p className="text-[11px] text-muted">Nenhuma atividade registrada ainda.</p>
      </div>
    )
  }

  return (
    <div className="timeline space-y-3.5">
      {activities.slice(0, limit).map((activity) => {
        const meta = ACTIVITY_META[activity.type]
        const Icon = ACTIVITY_ICON[activity.type]
        const toneStyle = {
          color: `var(--${meta.tone === 'neutral' ? 'neutral' : meta.tone}-ink)`,
          backgroundColor: `var(--${meta.tone === 'neutral' ? 'neutral' : meta.tone}-soft)`,
        }

        return (
          <div key={activity.id} className="relative flex gap-3">
            <span
              className="relative z-10 grid h-[31px] w-[31px] flex-none place-items-center rounded-[8px]"
              style={{ ...toneStyle, boxShadow: 'var(--shadow-xs)' }}
            >
              <Icon size={14} />
            </span>
            <div className="min-w-0 flex-1 pb-0.5">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 flex-1 truncate text-[11.5px] font-semibold leading-snug text-ink">
                  {activity.title}
                </p>
                <span className="flex-none text-[9px] font-medium text-faint">
                  {relativeTime(activity.date)}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10.5px] leading-relaxed text-muted">
                {activity.description}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[9.5px] text-faint">
                <Avatar name={activity.actor} size={13} />
                {activity.actor}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
