import { useEffect, useState } from 'react'
import type { Charge, PaymentMethod } from '../../types'
import {
  CHARGE_STATUS_META,
  CHARGE_STATUS_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
} from '../../data/catalog'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { addDays, combineDateAndTime, dateKey, toDateInput } from '../../utils/date'

interface ChargeFormModalProps {
  open: boolean
  onClose: () => void
  charge?: Charge | null
}

interface FormState {
  client: string
  company: string
  description: string
  value: string
  dueDate: string
  method: PaymentMethod
  status: Charge['status']
  notes: string
}

function emptyForm(): FormState {
  return {
    client: '',
    company: '',
    description: '',
    value: '',
    dueDate: dateKey(addDays(new Date(), 7)),
    method: 'pix',
    status: 'pendente',
    notes: '',
  }
}

function parseValue(input: string) {
  const normalized = input.replace(/\s/g, '').replace(/\./g, '').replace(',', '.')
  const value = Number.parseFloat(normalized)
  return Number.isFinite(value) ? value : 0
}

export function ChargeFormModal({ open, onClose, charge }: ChargeFormModalProps) {
  const { addCharge, updateCharge } = useAppData()
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<
    Partial<Record<'client' | 'description' | 'value' | 'dueDate', string>>
  >({})

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (charge) {
      setForm({
        client: charge.client,
        company: charge.company,
        description: charge.description,
        value: charge.value.toFixed(2).replace('.', ','),
        dueDate: toDateInput(charge.dueDate),
        method: charge.method,
        status: charge.status,
        notes: charge.notes ?? '',
      })
    } else {
      setForm(emptyForm())
    }
  }, [open, charge])

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = () => {
    const nextErrors: typeof errors = {}
    if (!form.client.trim()) nextErrors.client = 'Informe o nome do cliente.'
    if (!form.description.trim()) nextErrors.description = 'Descreva o serviço cobrado.'
    if (parseValue(form.value) <= 0) nextErrors.value = 'Informe um valor maior que zero.'
    if (!form.dueDate) nextErrors.dueDate = 'Selecione o vencimento.'
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const dueDate = combineDateAndTime(form.dueDate, '12:00')
    const base = {
      client: form.client.trim(),
      company: form.company.trim() || form.client.trim(),
      description: form.description.trim(),
      value: parseValue(form.value),
      dueDate,
      method: form.method,
      notes: form.notes.trim() || undefined,
    }

    if (charge) {
      updateCharge({ ...charge, ...base, status: form.status })
      toast({
        title: 'Cobrança atualizada',
        description: `${base.client} · ${base.description}`,
        tone: 'success',
      })
    } else {
      addCharge(base)
      toast({
        title: 'Cobrança criada',
        description: `Código de pagamento gerado para ${base.client}.`,
        tone: 'success',
      })
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={charge ? 'Editar cobrança' : 'Nova cobrança'}
      description={
        charge
          ? 'Atualize os dados financeiros e o status desta cobrança.'
          : 'Gere uma cobrança com Pix, boleto, cartão ou transferência.'
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="accent" onClick={submit}>
            {charge ? 'Salvar alterações' : 'Gerar cobrança'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Cliente"
            required
            value={form.client}
            onChange={(event) => patch('client', event.target.value)}
            error={errors.client}
            placeholder="Nome do contato"
          />
          <Input
            label="Empresa"
            value={form.company}
            onChange={(event) => patch('company', event.target.value)}
            placeholder="Nome da empresa"
            hint="Opcional — usamos o nome do cliente se vazio."
          />
        </div>

        <Input
          label="Descrição do serviço"
          required
          value={form.description}
          onChange={(event) => patch('description', event.target.value)}
          error={errors.description}
          placeholder="Ex.: Site institucional — 2ª parcela"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="charge-value" className="field-label">
              Valor <span className="text-[color:var(--danger-ink)]">*</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-faint">
                R$
              </span>
              <input
                id="charge-value"
                value={form.value}
                onChange={(event) => patch('value', event.target.value)}
                placeholder="0,00"
                inputMode="decimal"
                aria-invalid={Boolean(errors.value)}
                className="field pl-9"
              />
            </div>
            {errors.value ? (
              <p className="mt-1.5 text-[10.5px] font-medium text-[color:var(--danger-ink)]">
                {errors.value}
              </p>
            ) : (
              <p className="field-hint">Valor total da cobrança.</p>
            )}
          </div>
          <Input
            label="Vencimento"
            required
            type="date"
            value={form.dueDate}
            onChange={(event) => patch('dueDate', event.target.value)}
            error={errors.dueDate}
          />
          <Select
            label="Forma de pagamento"
            value={form.method}
            onChange={(event) => patch('method', event.target.value as PaymentMethod)}
            options={PAYMENT_METHOD_OPTIONS}
          />
        </div>

        {charge ? (
          <Select
            label="Status da cobrança"
            value={form.status}
            onChange={(event) => patch('status', event.target.value as Charge['status'])}
            options={CHARGE_STATUS_OPTIONS}
            hint={`Status atual: ${CHARGE_STATUS_META[charge.status].label}.`}
          />
        ) : (
          <div className="flex items-start gap-2.5 rounded-[9px] bg-[color:var(--accent-soft)] px-3 py-2.5">
            <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full bg-[color:var(--accent)] text-[9px] font-bold text-white">
              ✓
            </span>
            <p className="text-[10px] leading-relaxed text-muted">
              O código de pagamento será gerado automaticamente conforme a forma escolhida. Você
              poderá copiá-lo no painel de detalhes.
            </p>
          </div>
        )}

        <Textarea
          label="Observações"
          value={form.notes}
          onChange={(event) => patch('notes', event.target.value)}
          rows={3}
          placeholder="Informações para o cliente ou para o time financeiro…"
        />
      </div>
    </Modal>
  )
}
