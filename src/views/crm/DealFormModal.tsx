import { useEffect, useState } from 'react'
import type { Deal, DealStage, Priority } from '../../types'
import {
  DEAL_STAGES,
  DEAL_STAGE_META,
  PRIORITY_OPTIONS,
} from '../../data/catalog'
import { owners } from '../../data/referenceData'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Field'

interface DealFormModalProps {
  open: boolean
  onClose: () => void
  deal?: Deal | null
  initialStage?: DealStage
}

interface FormState {
  title: string
  company: string
  contactName: string
  email: string
  phone: string
  value: string
  owner: string
  stage: DealStage
  priority: Priority
  notes: string
}

const stageOptions = DEAL_STAGES.map((stage) => ({
  value: stage,
  label: DEAL_STAGE_META[stage].label,
}))

export function DealFormModal({ open, onClose, deal, initialStage }: DealFormModalProps) {
  const { addDeal, updateDeal, addDealNote, profile } = useAppData()
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(() => emptyForm(profile.name, initialStage))
  const [errors, setErrors] = useState<Partial<Record<'title' | 'company' | 'contactName', string>>>(
    {},
  )

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (deal) {
      setForm({
        title: deal.title,
        company: deal.company,
        contactName: deal.contactName,
        email: deal.email,
        phone: deal.phone,
        value: String(deal.value),
        owner: deal.owner,
        stage: deal.stage,
        priority: deal.priority,
        notes: '',
      })
    } else {
      setForm(emptyForm(profile.name, initialStage))
    }
  }, [open, deal, initialStage, profile.name])

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = () => {
    const nextErrors: typeof errors = {}
    if (!form.title.trim()) nextErrors.title = 'Informe o nome do negócio.'
    if (!form.company.trim()) nextErrors.company = 'Informe a empresa.'
    if (!form.contactName.trim()) nextErrors.contactName = 'Informe o contato principal.'
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const payload = {
      title: form.title.trim(),
      company: form.company.trim(),
      contactName: form.contactName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      value: Number(String(form.value).replace(',', '.')) || 0,
      owner: form.owner,
      stage: form.stage,
      priority: form.priority,
    }

    if (deal) {
      updateDeal({ ...deal, ...payload })
      if (form.notes.trim()) addDealNote(deal.id, form.notes.trim(), profile.name)
      toast({
        title: 'Negócio atualizado',
        description: `${payload.company} · ${payload.title}`,
        tone: 'success',
      })
    } else {
      const created = addDeal(payload)
      if (form.notes.trim()) addDealNote(created.id, form.notes.trim(), profile.name)
      toast({
        title: 'Negócio criado',
        description: `${payload.company} entrou em ${DEAL_STAGE_META[payload.stage].label}.`,
        tone: 'success',
      })
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={deal ? 'Editar negócio' : 'Novo negócio'}
      description={
        deal
          ? 'Atualize os dados comerciais e a etapa do pipeline.'
          : 'Cadastre uma oportunidade e acompanhe cada etapa do funil.'
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="accent" type="submit" form="deal-form">
            {deal ? 'Salvar alterações' : 'Criar negócio'}
          </Button>
        </>
      }
    >
      <form
        id="deal-form"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Input
            label="Nome do negócio"
            required
            placeholder="Ex.: Novo site institucional"
            value={form.title}
            error={errors.title}
            onChange={(event) => patch('title', event.target.value)}
            containerClassName="sm:col-span-2"
          />
          <Input
            label="Empresa"
            required
            placeholder="Ex.: Studio Aurora"
            value={form.company}
            error={errors.company}
            onChange={(event) => patch('company', event.target.value)}
          />
          <Input
            label="Contato principal"
            required
            placeholder="Ex.: Mariana Costa"
            value={form.contactName}
            error={errors.contactName}
            onChange={(event) => patch('contactName', event.target.value)}
          />
          <Input
            label="E-mail"
            type="email"
            placeholder="contato@empresa.com.br"
            value={form.email}
            onChange={(event) => patch('email', event.target.value)}
          />
          <Input
            label="Telefone"
            placeholder="(11) 90000-0000"
            value={form.phone}
            onChange={(event) => patch('phone', event.target.value)}
          />
          <Input
            label="Valor estimado (R$)"
            type="number"
            min={0}
            step={100}
            placeholder="0"
            value={form.value}
            onChange={(event) => patch('value', event.target.value)}
          />
          <Select
            label="Responsável"
            value={form.owner}
            options={owners.map((owner) => ({ value: owner, label: owner }))}
            onChange={(event) => patch('owner', event.target.value)}
          />
          <Select
            label="Etapa do pipeline"
            value={form.stage}
            options={stageOptions}
            onChange={(event) => patch('stage', event.target.value as DealStage)}
          />
          <Select
            label="Prioridade"
            value={form.priority}
            options={PRIORITY_OPTIONS}
            onChange={(event) => patch('priority', event.target.value as Priority)}
          />
        </div>

        <Textarea
          label={deal ? 'Adicionar nota (opcional)' : 'Primeira nota (opcional)'}
          rows={3}
          placeholder="Próximos passos, contexto da negociação, objeções…"
          value={form.notes}
          onChange={(event) => patch('notes', event.target.value)}
        />
      </form>
    </Modal>
  )
}

function emptyForm(owner: string, stage: DealStage = 'novo_contato'): FormState {
  return {
    title: '',
    company: '',
    contactName: '',
    email: '',
    phone: '',
    value: '',
    owner,
    stage,
    priority: 'media',
    notes: '',
  }
}
