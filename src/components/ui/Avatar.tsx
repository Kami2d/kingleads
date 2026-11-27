import { avatarGradient, getInitials } from '../../utils/format'
import { cn } from '../../utils/cn'

interface AvatarProps {
  name: string
  size?: number
  color?: string
  src?: string
  online?: boolean
  className?: string
}

export function Avatar({ name, size = 32, color, src, online, className }: AvatarProps) {
  const background = color
    ? `linear-gradient(145deg, ${color}, ${color}cc)`
    : avatarGradient(name)

  return (
    <span
      className={cn('avatar relative', className)}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(9, Math.round(size * 0.34)),
        background,
      }}
      title={name}
    >
      {src ? (
        <img
          src={src}
          alt={name}
          className="h-full w-full rounded-full object-cover"
          loading="lazy"
        />
      ) : (
        getInitials(name)
      )}
      {online ? (
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[color:var(--bg)] bg-[color:var(--success)]" />
      ) : null}
    </span>
  )
}

interface AvatarStackProps {
  names: string[]
  size?: number
  max?: number
}

export function AvatarStack({ names, size = 26, max = 4 }: AvatarStackProps) {
  const visible = names.slice(0, max)
  const remaining = names.length - visible.length

  return (
    <div className="flex items-center">
      {visible.map((name, index) => (
        <span
          key={name}
          className="rounded-full ring-2 ring-[color:var(--bg)]"
          style={{ marginLeft: index === 0 ? 0 : -7, zIndex: visible.length - index }}
        >
          <Avatar name={name} size={size} />
        </span>
      ))}
      {remaining > 0 ? (
        <span
          className="grid place-items-center rounded-full bg-[color:var(--bg)] text-[10px] font-semibold text-muted shadow-[var(--shadow-xs)] ring-2 ring-[color:var(--bg)]"
          style={{ width: size, height: size, marginLeft: -7 }}
        >
          +{remaining}
        </span>
      ) : null}
    </div>
  )
}
