import { useEffect, useState, type ReactNode } from 'react'
import {
  Building2,
  Check,
  Copy,
  Mail,
  Pencil,
  Phone,
  Send,
  Trash,
} from 'lucide-react'
import type { Deal, DealStage } from '../../types'
import {
  DEAL_STAGES,
  DEAL_STAGE_META,
  PRIORITY_META,
  TONE_STYLES,
} from '../../data/catalog'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { Drawer } from '../../components/ui/Drawer'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Field'
import { formatCurrency } from '../../utils/format'
import { formatDateTime, formatLongDate, relativeTime } from '../../utils/date'
import { cn } from '../../utils/cn'

interface DealDrawerProps {
  deal: Deal | null
  open: boolean
  onClose: () => void
  onEdit: (deal: Deal) => void
  onDelete: (deal: Deal) => void
}

const stageOptions = DEAL_STAGES.map((stage) => ({
  value: stage,
  label: DEAL_STAGE_META[stage].label,
}))

export function DealDrawer({ deal, open, onClose, onEdit, onDelete }: DealDrawerProps) {
  const { moveDeal, addDealNote, profile } = useAppData()
  const { toast } = useToast()
  const [note, setNote] = useState('')

  useEffect(() => {
    if (open) setNote('')
  }, [open, deal?.id])

  if (!deal) {
    return (
      <Drawer open={false} onClose={onClose} title="Detalhes do negócio">
        <span />
      </Drawer>
    )
  }

  const stageMeta = DEAL_STAGE_META[deal.stage]
  const priorityMeta = PRIORITY_META[deal.priority]
  const stageIndex = DEAL_STAGES.indexOf(deal.stage)

  const changeStage = (stage: DealStage) => {
    if (stage === deal.stage) return
    moveDeal(deal.id, stage)
    toast({
      title: 'Etapa atualizada',
      description: `${deal.company} agora está em ${DEAL_STAGE_META[stage].label.toLowerCase()}.`,
      tone: 'success',
    })
  }

  const copy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      toast({ title: `${label} copiado`, description: value, tone: 'success' })
    } catch {
      toast({
        title: 'Não foi possível copiar',
        description: 'Copie o valor manualmente.',
        tone: 'error',
      })
    }
  }

  const submitNote = () => {
    if (!note.trim()) return
    addDealNote(deal.id, note.trim(), profile.name)
    setNote('')
    toast({
      title: 'Nota adicionada',
      description: 'O histórico do negócio foi atualizado.',
      tone: 'success',
    })
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={deal.title}
      width={488}
      header={
        <div className="flex items-start gap-3">
          <Avatar name={deal.company} size={44} />
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-ink">
              {deal.title}
            </h2>
            <p className="truncate text-[11.5px] text-muted">{deal.company}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone={stageMeta.tone} dot>
                {stageMeta.label}
              </Badge>
              <Badge tone={priorityMeta.tone}>Prioridade {priorityMeta.label.toLowerCase()}</Badge>
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-2">
          <Button variant="danger" size="sm" onClick={() => onDelete(deal)}>
            <Trash size={14} />
            Excluir
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Fechar
            </Button>
            <Button variant="accent" size="sm" onClick={() => onEdit(deal)}>
              <Pencil size={14} />
              Editar
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-2">
          <div className="inset-surface col-span-2 p-3.5">
            <p className="text-[9px] font-medium uppercase tracking-[0.09em] text-faint">
              Valor do negócio
            </p>
            <p className="mt-1 text-[19px] font-semibold tabular-nums tracking-[-0.03em] text-ink">
              {formatCurrency(deal.value)}
            </p>
            <p className="mt-1 text-[9.5px] text-muted">
              Criado em {formatLongDate(deal.createdAt)}
            </p>
          </div>
          <div className="inset-surface p-3">
            <p className="text-[9px] font-medium uppercase tracking-[0.09em] text-faint">
              Responsável
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink">
              <Avatar name={deal.owner} size={18} />
              <span className="truncate">{deal.owner}</span>
            </p>
          </div>
          <div className="inset-surface p-3">
            <p className="text-[9px] font-medium uppercase tracking-[0.09em] text-faint">
              Última interação
            </p>
            <p className="mt-1.5 text-[11px] font-semibold text-ink">
              {relativeTime(deal.lastInteraction)}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
              Jornada no pipeline
            </p>
            <span className="text-[9.5px] text-muted">Clique para mover</span>
          </div>
          <div className="inset-surface px-3 py-3">
            <div className="flex items-center">
              {DEAL_STAGES.map((stage, index) => {
                const meta = DEAL_STAGE_META[stage]
                const reached = stageIndex >= index && deal.stage !== 'perdido'
                const active = deal.stage === stage
                return (
                  <div key={stage} className="flex flex-1 items-center last:flex-none">
                    <button
                      type="button"
                      onClick={() => changeStage(stage)}
                      title={meta.label}
                      aria-label={`Mover para ${meta.label}`}
                      className={cn(
                        'grid h-[17px] w-[17px] flex-none place-items-center rounded-full transition-transform hover:scale-110',
                        active && 'ring-2 ring-[color:var(--accent-border)] ring-offset-2 ring-offset-[color:var(--bg)]',
                      )}
                      style={{
                        background: reached ? TONE_STYLES[meta.tone].color : 'var(--surface-soft)',
                        boxShadow: reached
                          ? '0 2px 5px rgba(37,42,52,0.18)'
                          : 'var(--shadow-in-sm)',
                      }}
                    >
                      {active ? (
                        <Check size={9} strokeWidth={3.2} style={{ color: '#fff' }} />
                      ) : null}
                    </button>
                    {index < DEAL_STAGES.length - 1 ? (
                      <span
                        className="mx-1 h-[2px] flex-1 rounded-full"
                        style={{
                          background:
                            stageIndex > index && deal.stage !== 'perdido'
                              ? 'var(--accent-border)'
                              : 'var(--line-strong)',
                        }}
                      />
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="deal-stage">
            Etapa do pipeline
          </label>
          <Select
            id="deal-stage"
            value={deal.stage}
            options={stageOptions}
            onChange={(event) => changeStage(event.target.value as DealStage)}
          />
        </div>

        <div>
          <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
            Contato
          </p>
          <div className="overflow-hidden rounded-[10px] border border-[color:var(--line)]">
            <div className="flex items-center gap-2.5 border-b border-[color:var(--line)] px-3 py-2.5">
              <span className="flex w-4 flex-none justify-center text-[color:var(--text-3)]">
                <Building2 size={13} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold text-ink">{deal.contactName}</span>
                <span className="block text-[9.5px] text-muted">{deal.company}</span>
              </span>
            </div>
            {deal.email ? (
              <ContactRow
                icon={<Mail size={13} />}
                value={deal.email}
                onCopy={() => copy('E-mail', deal.email)}
              />
            ) : null}
            {deal.phone ? (
              <ContactRow
                icon={<Phone size={13} />}
                value={deal.phone}
                onCopy={() => copy('Telefone', deal.phone)}
              />
            ) : null}
          </div>
        </div>

        <div>
          <p className="mb-2.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
            Notas do negócio
          </p>
          <div className="flex items-end gap-2">
            <Input
              placeholder="Adicionar uma nota…"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  submitNote()
                }
              }}
            />
            <Button
              variant="accent"
              size="sm"
              className="h-10 w-10 flex-none px-0"
              onClick={submitNote}
              disabled={!note.trim()}
              aria-label="Adicionar nota"
            >
              <Send size={15} />
            </Button>
          </div>

          <div className="timeline mt-4 space-y-3.5">
            {deal.notes.length === 0 ? (
              <p className="pb-2 pl-9 text-[10.5px] text-muted">
                Nenhuma nota registrada ainda.
              </p>
            ) : (
              deal.notes.map((item) => (
                <div key={item.id} className="relative flex gap-3">
                  <span
                    className="relative z-10 grid h-[26px] w-[26px] flex-none place-items-center rounded-full"
                    style={{ boxShadow: 'var(--shadow-xs)' }}
                  >
                    <Avatar name={item.author} size={26} />
                  </span>
                  <div className="min-w-0 flex-1 pb-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-semibold text-ink">{item.author}</span>
                      <span
                        className="flex-none text-[9px] text-faint"
                        title={formatDateTime(item.date)}
                      >
                        {relativeTime(item.date)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{item.text}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Drawer>
  )
}

function ContactRow({
  icon,
  value,
  onCopy,
}: {
  icon: ReactNode
  value: string
  onCopy: () => void
}) {
  return (
    <div className="group flex items-center gap-2.5 border-b border-[color:var(--line)] px-3 py-2.5 last:border-b-0">
      <span className="flex w-4 flex-none justify-center text-[color:var(--text-3)]">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-[11px] text-ink">{value}</span>
      <button
        type="button"
        aria-label="Copiar contato"
        onClick={onCopy}
        className="grid h-6 w-6 flex-none place-items-center rounded-[6px] text-faint opacity-0 transition-all hover:bg-[color:var(--hover)] hover:text-ink group-hover:opacity-100"
      >
        <Copy size={12} />
      </button>
    </div>
  )
}
