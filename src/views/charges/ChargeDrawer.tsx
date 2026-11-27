import { useEffect, useState } from 'react'
import {
  Barcode,
  CalendarDays,
  CircleCheck,
  Clock3,
  Copy,
  CopyCheck,
  CreditCard,
  Landmark,
  Pencil,
  QrCode,
  ReceiptText,
  Trash,
  X,
} from 'lucide-react'
import type { Charge, PaymentMethod } from '../../types'
import { CHARGE_STATUS_META, PAYMENT_METHOD_META } from '../../data/catalog'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { Drawer } from '../../components/ui/Drawer'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Avatar } from '../../components/ui/Avatar'
import { IconButton } from '../../components/ui/IconButton'
import { formatCurrency } from '../../utils/format'
import { daysBetween, formatLongDate, formatShortDate, startOfDay } from '../../utils/date'
import { cn } from '../../utils/cn'

interface ChargeDrawerProps {
  charge: Charge | null
  open: boolean
  onClose: () => void
  onEdit: (charge: Charge) => void
  onDelete: (charge: Charge) => void
}

const methodIcon: Record<PaymentMethod, typeof QrCode> = {
  pix: QrCode,
  boleto: Barcode,
  cartao: CreditCard,
  transferencia: Landmark,
}

export function ChargeDrawer({ charge, open, onClose, onEdit, onDelete }: ChargeDrawerProps) {
  const { markChargePaid, cancelCharge } = useAppData()
  const { toast } = useToast()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setCopied(false)
  }, [charge?.id])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  if (!charge) {
    return (
      <Drawer open={open} onClose={onClose} title="Cobrança">
        <div />
      </Drawer>
    )
  }

  const meta = CHARGE_STATUS_META[charge.status]
  const method = PAYMENT_METHOD_META[charge.method]
  const MethodIcon = methodIcon[charge.method]
  const daysLeft = daysBetween(startOfDay(new Date()), startOfDay(new Date(charge.dueDate)))
  const isOpen = charge.status === 'pendente' || charge.status === 'vencido'

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(charge.code)
      setCopied(true)
      toast({
        title: 'Código copiado',
        description: 'Cole no app do banco para concluir o pagamento.',
        tone: 'success',
      })
    } catch {
      toast({
        title: 'Não foi possível copiar',
        description: 'Selecione o código manualmente e copie.',
        tone: 'error',
      })
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={486}
      header={
        <div>
          <div className="flex items-center gap-3">
            <Avatar name={charge.client} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold text-ink">{charge.client}</p>
              <p className="truncate text-[10.5px] text-muted">{charge.company}</p>
            </div>
            <Badge tone={meta.tone} dot>
              {meta.label}
            </Badge>
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 text-[9.5px] text-faint">
            <ReceiptText size={11} />
            Cobrança #{charge.id.replace('chg_', '').padStart(4, '0')} · criada em{' '}
            {formatShortDate(charge.createdAt)}
          </p>
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center gap-2">
          {isOpen ? (
            <Button
              variant="accent"
              onClick={() => {
                markChargePaid(charge.id)
                toast({
                  title: 'Pagamento registrado',
                  description: `${charge.client} · ${formatCurrency(charge.value)}`,
                  tone: 'success',
                })
              }}
            >
              <CircleCheck size={14} />
              Marcar como pago
            </Button>
          ) : null}
          <Button variant="soft" onClick={() => onEdit(charge)}>
            <Pencil size={14} />
            Editar
          </Button>
          {isOpen ? (
            <button
              type="button"
              onClick={() => {
                cancelCharge(charge.id)
                toast({
                  title: 'Cobrança cancelada',
                  description: 'O código de pagamento não poderá mais ser utilizado.',
                  tone: 'info',
                })
              }}
              className="text-[10.5px] font-semibold text-muted transition-colors hover:text-ink"
            >
              Cancelar cobrança
            </button>
          ) : null}
          <IconButton
            label="Excluir cobrança"
            size="sm"
            ghost
            onClick={() => onDelete(charge)}
            className="ml-auto text-[color:var(--danger-ink)]"
          >
            <Trash size={15} />
          </IconButton>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-[12px] bg-[color:var(--bg)] p-4 shadow-[var(--shadow-in-sm)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
                Valor da cobrança
              </p>
              <p className="mt-1 text-[27px] font-semibold leading-none tabular-nums tracking-[-0.035em] text-ink">
                {formatCurrency(charge.value)}
              </p>
            </div>
            <span
              className="grid h-9 w-9 flex-none place-items-center rounded-[9px]"
              style={{ color: `var(--${meta.tone}-ink)`, backgroundColor: `var(--${meta.tone}-soft)` }}
            >
              <MethodIcon size={16} />
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] text-muted">
            <span className="flex items-center gap-1.5">
              <CalendarDays size={11} className="text-faint" />
              Vence em {formatLongDate(charge.dueDate)}
            </span>
            <span className="flex items-center gap-1.5">
              <MethodIcon size={11} className="text-faint" />
              {method.label}
            </span>
          </div>
          {charge.status === 'pendente' && daysLeft >= 0 ? (
            <div className="mt-3 flex items-center gap-1.5 rounded-[7px] bg-[color:var(--warning-soft)] px-2.5 py-1.5 text-[9.5px] font-medium text-[color:var(--warning-ink)]">
              <Clock3 size={11} />
              {daysLeft === 0
                ? 'Vence hoje — envie um lembrete ao cliente.'
                : `Faltam ${daysLeft} ${daysLeft === 1 ? 'dia' : 'dias'} para o vencimento.`}
            </div>
          ) : null}
          {charge.status === 'vencido' ? (
            <div className="mt-3 flex items-center gap-1.5 rounded-[7px] bg-[color:var(--danger-soft)] px-2.5 py-1.5 text-[9.5px] font-medium text-[color:var(--danger-ink)]">
              <X size={11} />
              {Math.abs(daysLeft)} {Math.abs(daysLeft) === 1 ? 'dia' : 'dias'} em atraso.
            </div>
          ) : null}
          {charge.paidAt ? (
            <div className="mt-3 flex items-center gap-1.5 rounded-[7px] bg-[color:var(--success-soft)] px-2.5 py-1.5 text-[9.5px] font-medium text-[color:var(--success-ink)]">
              <CircleCheck size={11} />
              Recebido em {formatLongDate(charge.paidAt)}
            </div>
          ) : null}
        </div>

        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
            Descrição
          </p>
          <p className="mt-1.5 text-[12px] font-medium leading-relaxed text-ink">
            {charge.description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {[
            { label: 'Forma de pagamento', value: method.label },
            { label: 'Status', value: meta.label },
            { label: 'Emissão', value: formatShortDate(charge.createdAt) },
            {
              label: charge.paidAt ? 'Pagamento' : 'Vencimento',
              value: formatShortDate(charge.paidAt ?? charge.dueDate),
            },
          ].map((row) => (
            <div key={row.label} className="rounded-[9px] bg-[color:var(--surface-soft)] px-3 py-2.5">
              <p className="text-[8.5px] font-medium uppercase tracking-[0.08em] text-faint">
                {row.label}
              </p>
              <p className="mt-0.5 truncate text-[10.5px] font-semibold text-ink">{row.value}</p>
            </div>
          ))}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
              Código de pagamento
            </p>
            <span className="text-[9px] text-faint">
              {charge.method === 'pix' ? 'Pix copia e cola' : 'Linha digitável'}
            </span>
          </div>
          <div className="mt-1.5 rounded-[9px] bg-[color:var(--bg)] p-3 shadow-[var(--shadow-in-sm)]">
            <p className="break-all font-mono text-[9.5px] leading-relaxed text-muted">
              {charge.code}
            </p>
            <button
              type="button"
              onClick={copyCode}
              className={cn(
                'mt-2 flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[9.5px] font-semibold transition-colors',
                copied
                  ? 'bg-[color:var(--success-soft)] text-[color:var(--success-ink)]'
                  : 'bg-[color:var(--surface-soft)] text-[color:var(--accent-ink)] hover:opacity-80',
              )}
            >
              {copied ? <CopyCheck size={11} /> : <Copy size={11} />}
              {copied ? 'Código copiado' : 'Copiar código'}
            </button>
          </div>
        </div>

        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
            Histórico
          </p>
          <div className="timeline mt-2.5 space-y-3">
            {[
              {
                title: 'Cobrança criada',
                description: `Emitida para ${charge.client} em ${formatShortDate(charge.createdAt)}.`,
                done: true,
                icon: ReceiptText,
              },
              {
                title: 'Enviada ao cliente',
                description: `Código de ${method.label} gerado e disponível para envio.`,
                done: true,
                icon: Copy,
              },
              {
                title: charge.paidAt
                  ? 'Pagamento confirmado'
                  : charge.status === 'cancelado'
                    ? 'Cobrança cancelada'
                    : 'Aguardando pagamento',
                description: charge.paidAt
                  ? `Recebido em ${formatLongDate(charge.paidAt)}.`
                  : charge.status === 'cancelado'
                    ? 'Código invalidado sem movimentação financeira.'
                    : `Vencimento em ${formatShortDate(charge.dueDate)}.`,
                done: Boolean(charge.paidAt),
                icon: charge.paidAt ? CircleCheck : Clock3,
              },
            ].map((item) => (
              <div key={item.title} className="relative flex gap-3 pl-0">
                <span
                  className={cn(
                    'relative z-10 grid h-[31px] w-[31px] flex-none place-items-center rounded-full bg-[color:var(--surface-grad)] shadow-[var(--shadow-xs)]',
                    item.done
                      ? 'text-[color:var(--success-ink)]'
                      : 'text-[color:var(--text-3)]',
                  )}
                >
                  <item.icon size={13} />
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className="text-[10.5px] font-semibold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-[9.5px] leading-relaxed text-muted">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {charge.notes ? (
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
              Observações
            </p>
            <p className="mt-1.5 rounded-[9px] bg-[color:var(--surface-soft)] px-3 py-2.5 text-[10px] leading-relaxed text-muted">
              {charge.notes}
            </p>
          </div>
        ) : null}
      </div>
    </Drawer>
  )
}
