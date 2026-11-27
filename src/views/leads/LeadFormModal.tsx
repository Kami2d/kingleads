import { useEffect, useState } from 'react'
import type { Lead, LeadOrigin, LeadStatus } from '../../types'
import {
  LEAD_ORIGIN_OPTIONS,
  LEAD_STATUS_OPTIONS,
} from '../../data/catalog'
import { owners } from '../../data/referenceData'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Field'

interface LeadFormModalProps {
  open: boolean
  onClose: () => void
  lead?: Lead | null
}

interface FormState {
  name: string
  company: string
  email: string
  phone: string
  whatsapp: string
  website: string
  instagram: string
  origin: LeadOrigin
  status: LeadStatus
  value: string
  owner: string
  notes: string
}

const emptyForm = (owner: string): FormState => ({
  name: '',
  company: '',
  email: '',
  phone: '',
  whatsapp: '',
  website: '',
  instagram: '',
  origin: 'instagram',
  status: 'novo',
  value: '',
  owner,
  notes: '',
})

export function LeadFormModal({ open, onClose, lead }: LeadFormModalProps) {
  const { addLead, updateLead, profile } = useAppData()
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(emptyForm(profile.name))
  const [errors, setErrors] = useState<Partial<Record<'name' | 'company' | 'email', string>>>({})

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (lead) {
      setForm({
        name: lead.name,
        company: lead.company,
        email: lead.email,
        phone: lead.phone,
        whatsapp: lead.whatsapp ?? '',
        website: lead.website ?? '',
        instagram: lead.instagram ?? '',
        origin: lead.origin,
        status: lead.status,
        value: String(lead.value),
        owner: lead.owner,
        notes: lead.notes,
      })
    } else {
      setForm(emptyForm(profile.name))
    }
  }, [open, lead, profile.name])

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = () => {
    const nextErrors: typeof errors = {}
    if (!form.name.trim()) nextErrors.name = 'Informe o nome do contato.'
    if (!form.company.trim()) nextErrors.company = 'Informe a empresa.'
    if (!form.email.trim()) nextErrors.email = 'Informe o e-mail.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      nextErrors.email = 'E-mail inválido.'
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const payload = {
      name: form.name.trim(),
      company: form.company.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      whatsapp: form.whatsapp.trim() || undefined,
      website: form.website.trim() || undefined,
      instagram: form.instagram.trim() || undefined,
      origin: form.origin,
      status: form.status,
      value: Number(String(form.value).replace(',', '.')) || 0,
      owner: form.owner,
      notes: form.notes.trim(),
    }

    if (lead) {
      updateLead({ ...lead, ...payload })
      toast({
        title: 'Lead atualizado',
        description: `${payload.name} · ${payload.company}`,
        tone: 'success',
      })
    } else {
      addLead(payload)
      toast({
        title: 'Lead cadastrado',
        description: `${payload.name} entrou no topo da sua base.`,
        tone: 'success',
      })
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={lead ? 'Editar lead' : 'Novo lead'}
      description={
        lead
          ? 'Atualize os dados e o estágio da oportunidade.'
          : 'Cadastre um novo contato e mantenha a operação em movimento.'
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="accent" type="submit" form="lead-form">
            {lead ? 'Salvar alterações' : 'Cadastrar lead'}
          </Button>
        </>
      }
    >
      <form
        id="lead-form"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Input
            label="Nome do contato"
            required
            placeholder="Ex.: Mariana Costa"
            value={form.name}
            error={errors.name}
            onChange={(event) => patch('name', event.target.value)}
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
            label="E-mail"
            type="email"
            required
            placeholder="contato@empresa.com.br"
            value={form.email}
            error={errors.email}
            onChange={(event) => patch('email', event.target.value)}
          />
          <Input
            label="Telefone"
            placeholder="(11) 90000-0000"
            value={form.phone}
            onChange={(event) => patch('phone', event.target.value)}
          />
          <Input
            label="WhatsApp"
            placeholder="(11) 90000-0000"
            value={form.whatsapp}
            onChange={(event) => patch('whatsapp', event.target.value)}
          />
          <Input
            label="Website"
            placeholder="empresa.com.br"
            value={form.website}
            onChange={(event) => patch('website', event.target.value)}
          />
          <Input
            label="Instagram"
            placeholder="@empresa"
            value={form.instagram}
            onChange={(event) => patch('instagram', event.target.value)}
          />
          <Input
            label="Valor potencial (R$)"
            type="number"
            min={0}
            step={100}
            placeholder="0"
            value={form.value}
            onChange={(event) => patch('value', event.target.value)}
          />
          <Select
            label="Origem"
            value={form.origin}
            options={LEAD_ORIGIN_OPTIONS}
            onChange={(event) => patch('origin', event.target.value as LeadOrigin)}
          />
          <Select
            label="Status"
            value={form.status}
            options={LEAD_STATUS_OPTIONS}
            onChange={(event) => patch('status', event.target.value as LeadStatus)}
          />
          <Select
            label="Responsável"
            value={form.owner}
            options={owners.map((owner) => ({ value: owner, label: owner }))}
            onChange={(event) => patch('owner', event.target.value)}
            containerClassName="sm:col-span-2"
          />
        </div>

        <Textarea
          label="Observações"
          rows={3}
          placeholder="Contexto da oportunidade, dores do cliente, próximos passos…"
          value={form.notes}
          onChange={(event) => patch('notes', event.target.value)}
        />
      </form>
    </Modal>
  )
}
