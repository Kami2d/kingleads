import {
  Bot,
  CalendarDays,
  FolderKanban,
  LayoutDashboard,
  ReceiptText,
  Settings,
  SquareKanban,
  Users,
} from 'lucide-react'

const icons = {
  '/': LayoutDashboard,
  '/leads': Users,
  '/crm': SquareKanban,
  '/agendamentos': CalendarDays,
  '/projetos': FolderKanban,
  '/agente-ia': Bot,
  '/cobrancas': ReceiptText,
  '/configuracoes': Settings,
} satisfies Record<string, typeof LayoutDashboard>

export function NavIcon({
  to,
  size = 17,
  className,
}: {
  to: string
  size?: number
  className?: string
}) {
  const Icon = icons[to as keyof typeof icons] ?? LayoutDashboard
  return <Icon size={size} strokeWidth={1.9} className={className} />
}
