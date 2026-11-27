import { useEffect, useState, type ReactNode } from 'react'
import {
  Copy,
  Globe,
  Mail,
  Pencil,
  Phone,
  Send,
  Trash,
} from 'lucide-react'
import type { InteractionType, Lead, LeadStatus } from '../../types'
import {
  INTERACTION_META,
  LEAD_ORIGIN_META,
  LEAD_STATUS_META,
  LEAD_STATUS_OPTIONS,
} from '../../data/catalog'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { Drawer } from '../../components/ui/Drawer'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Field'
import { BrandIcon } from '../../components/ui/BrandIcon'
import { formatCurrency } from '../../utils/format'
import { formatDateTime, formatLongDate, relativeTime } from '../../utils/date'

interface LeadDrawerProps {
  lead: Lead | null
  open: boolean
  onClose: () => void
  onEdit: (lead: Lead) => void
  onDelete: (lead: Lead) => void
}

const INTERACTION_OPTIONS = Object.entries(INTERACTION_META).map(([value, meta]) => ({
  value,
  label: meta.label,
}))

export function LeadDrawer({ lead, open, onClose, onEdit, onDelete }: LeadDrawerProps) {
  const { profile, updateLead, addInteraction } = useAppData()
  const { toast } = useToast()
  const [interactionType, setInteractionType] = useState<InteractionType>('nota')
  const [interactionText, setInteractionText] = useState('')

  useEffect(() => {
    if (open) {
      setInteractionType('nota')
      setInteractionText('')
    }
  }, [open, lead?.id])

  if (!lead) {
    return (
      <Drawer open={false} onClose={onClose} title="Detalhes do lead">
        <span />
      </Drawer>
    )
  }

  const statusMeta = LEAD_STATUS_META[lead.status]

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

  const changeStatus = (status: LeadStatus) => {
    updateLead({ ...lead, status })
    toast({
      title: 'Status atualizado',
      description: `${lead.name} agora está em ${LEAD_STATUS_META[status].label.toLowerCase()}.`,
      tone: 'success',
    })
  }

  const submitInteraction = () => {
    if (!interactionText.trim()) return
    addInteraction(lead.id, {
      type: interactionType,
      description: interactionText.trim(),
      author: profile.name,
    })
    setInteractionText('')
    toast({
      title: 'Interação registrada',
      description: 'O histórico do lead foi atualizado.',
      tone: 'success',
    })
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={lead.name}
      header={
        <div className="flex items-start gap-3">
          <Avatar name={lead.name} size={44} />
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-ink">
              {lead.name}
            </h2>
            <p className="truncate text-[11.5px] text-muted">{lead.company}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone={statusMeta.tone} dot>
                {statusMeta.label}
              </Badge>
              <Badge tone="neutral">{LEAD_ORIGIN_META[lead.origin].label}</Badge>
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-2">
          <Button variant="danger" size="sm" onClick={() => onDelete(lead)}>
            <Trash size={14} />
            Excluir
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Fechar
            </Button>
            <Button variant="accent" size="sm" onClick={() => onEdit(lead)}>
              <Pencil size={14} />
              Editar lead
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() =>
              toast({
                title: 'Ligação iniciada',
                description: `Discando para ${lead.phone || lead.name}…`,
                tone: 'info',
              })
            }
            className="btn btn-sm flex-col gap-1 py-2.5"
            style={{ height: 'auto' }}
          >
            <Phone size={15} className="text-[color:var(--accent-ink)]" />
            <span className="text-[9.5px]">Ligar</span>
          </button>
          <button
            type="button"
            onClick={() =>
              toast({
                title: 'WhatsApp aberto',
                description: `Conversa com ${lead.name} iniciada no canal.`,
                tone: 'success',
              })
            }
            className="btn btn-sm flex-col gap-1 py-2.5"
            style={{ height: 'auto' }}
          >
            <BrandIcon name="whatsapp" size={15} className="text-[color:var(--success-ink)]" />
            <span className="text-[9.5px]">WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={() =>
              toast({
                title: 'E-mail preparado',
                description: `Rascunho para ${lead.email || lead.name} criado.`,
                tone: 'info',
              })
            }
            className="btn btn-sm flex-col gap-1 py-2.5"
            style={{ height: 'auto' }}
          >
            <Mail size={15} className="text-[color:var(--violet-ink)]" />
            <span className="text-[9.5px]">E-mail</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="inset-surface p-3">
            <p className="text-[9px] font-medium uppercase tracking-[0.09em] text-faint">
              Valor potencial
            </p>
            <p className="mt-1 text-[14px] font-semibold tabular-nums text-ink">
              {formatCurrency(lead.value)}
            </p>
          </div>
          <div className="inset-surface p-3">
            <p className="text-[9px] font-medium uppercase tracking-[0.09em] text-faint">
              Criado em
            </p>
            <p className="mt-1 text-[11.5px] font-semibold text-ink">
              {formatLongDate(lead.createdAt)}
            </p>
          </div>
          <div className="inset-surface p-3">
            <p className="text-[9px] font-medium uppercase tracking-[0.09em] text-faint">
              Responsável
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink">
              <Avatar name={lead.owner} size={18} />
              <span className="truncate">{lead.owner}</span>
            </p>
          </div>
          <div className="inset-surface p-3">
            <p className="text-[9px] font-medium uppercase tracking-[0.09em] text-faint">
              Interações
            </p>
            <p className="mt-1 text-[14px] font-semibold tabular-nums text-ink">
              {lead.interactions.length}
            </p>
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="lead-status">
            Estágio do lead
          </label>
          <Select
            id="lead-status"
            value={lead.status}
            options={LEAD_STATUS_OPTIONS}
            onChange={(event) => changeStatus(event.target.value as LeadStatus)}
          />
        </div>

        <div>
          <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
            Contato
          </p>
          <div className="overflow-hidden rounded-[10px] border border-[color:var(--line)]">
            {lead.phone ? (
              <ContactRow
                icon={<Phone size={13} />}
                label="Telefone"
                value={lead.phone}
                onCopy={() => copy('Telefone', lead.phone)}
              />
            ) : null}
            {lead.email ? (
              <ContactRow
                icon={<Mail size={13} />}
                label="E-mail"
                value={lead.email}
                onCopy={() => copy('E-mail', lead.email)}
              />
            ) : null}
            {lead.website ? (
              <ContactRow
                icon={<Globe size={13} />}
                label="Website"
                value={lead.website}
                onCopy={() => copy('Website', lead.website!)}
              />
            ) : null}
            {lead.instagram ? (
              <ContactRow
                icon={<BrandIcon name="instagram" size={13} />}
                label="Instagram"
                value={lead.instagram}
                onCopy={() => copy('Instagram', lead.instagram!)}
              />
            ) : null}
          </div>
        </div>

        {lead.notes ? (
          <div>
            <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
              Observações
            </p>
            <p className="whitespace-pre-line rounded-[10px] bg-[color:var(--bg)] p-3 text-[11px] leading-relaxed text-muted shadow-[var(--shadow-in-sm)]">
              {lead.notes}
            </p>
          </div>
        ) : null}

        <div>
          <p className="mb-2.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
            Histórico de interações
          </p>
          <div className="flex items-end gap-2">
            <Select
              value={interactionType}
              options={INTERACTION_OPTIONS}
              onChange={(event) => setInteractionType(event.target.value as InteractionType)}
              containerClassName="w-[112px] flex-none"
              aria-label="Tipo de interação"
            />
            <Input
              placeholder="Registrar uma nova interação…"
              value={interactionText}
              onChange={(event) => setInteractionText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  submitInteraction()
                }
              }}
            />
            <Button
              variant="accent"
              size="sm"
              className="h-10 w-10 flex-none px-0"
              onClick={submitInteraction}
              disabled={!interactionText.trim()}
              aria-label="Adicionar interação"
            >
              <Send size={15} />
            </Button>
          </div>

          <div className="timeline mt-4 space-y-3.5">
            {lead.interactions.length === 0 ? (
              <p className="pb-2 pl-9 text-[10.5px] text-muted">
                Nenhuma interação registrada ainda.
              </p>
            ) : (
              lead.interactions.map((interaction) => {
                const meta = INTERACTION_META[interaction.type]
                return (
                  <div key={interaction.id} className="relative flex gap-3">
                    <span
                      className="relative z-10 grid h-[26px] w-[26px] flex-none place-items-center rounded-full text-[9px] font-bold"
                      style={{
                        color: `var(--${meta.tone === 'neutral' ? 'neutral' : meta.tone}-ink)`,
                        backgroundColor: `var(--${meta.tone === 'neutral' ? 'neutral' : meta.tone}-soft)`,
                        boxShadow: 'var(--shadow-xs)',
                      }}
                    >
                      {meta.label.slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1 pb-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-semibold text-ink">{meta.label}</span>
                        <span
                          className="flex-none text-[9px] text-faint"
                          title={formatDateTime(interaction.date)}
                        >
                          {relativeTime(interaction.date)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                        {interaction.description}
                      </p>
                      <p className="mt-1 text-[9px] text-faint">{interaction.author}</p>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </Drawer>
  )
}

function ContactRow({
  icon,
  label,
  value,
  onCopy,
}: {
  icon: ReactNode
  label: string
  value: string
  onCopy: () => void
}) {
  return (
    <div className="group flex items-center gap-2.5 border-b border-[color:var(--line)] px-3 py-2.5 last:border-b-0">
      <span className="flex w-4 flex-none justify-center text-[color:var(--text-3)]">{icon}</span>
      <span className="w-[66px] flex-none text-[9.5px] font-medium text-faint">{label}</span>
      <span className="min-w-0 flex-1 truncate text-[11px] text-ink">{value}</span>
      <button
        type="button"
        aria-label={`Copiar ${label}`}
        onClick={onCopy}
        className="grid h-6 w-6 flex-none place-items-center rounded-[6px] text-faint opacity-0 transition-all hover:bg-[color:var(--hover)] hover:text-ink group-hover:opacity-100"
      >
        <Copy size={12} />
      </button>
    </div>
  )
}
