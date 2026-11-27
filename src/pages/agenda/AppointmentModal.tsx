import { useEffect, useState } from 'react'
import type { Appointment, AppointmentType } from '../../types'
import { APPOINTMENT_TYPE_META, APPOINTMENT_TYPES } from '../../data/catalog'
import { owners } from '../../data/referenceData'
import { appointmentISO, useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { dateKey, toDateInput } from '../../utils/date'

interface AppointmentModalProps {
  open: boolean
  onClose: () => void
  appointment?: Appointment | null
  defaultDate?: string
  defaultContact?: string
}

interface FormState {
  title: string
  type: AppointmentType
  date: string
  start: string
  end: string
  contactName: string
  company: string
  location: string
  owner: string
  leadId: string
  description: string
}

const typeOptions = APPOINTMENT_TYPES.map((type) => ({
  value: type,
  label: APPOINTMENT_TYPE_META[type].label,
}))

export function AppointmentModal({
  open,
  onClose,
  appointment,
  defaultDate,
  defaultContact,
}: AppointmentModalProps) {
  const { addAppointment, updateAppointment, leads, profile } = useAppData()
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(() =>
    emptyForm(profile.name, defaultDate ?? dateKey(new Date()), defaultContact),
  )
  const [errors, setErrors] = useState<
    Partial<Record<'title' | 'contactName' | 'date' | 'start' | 'end', string>>
  >({})

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (appointment) {
      setForm({
        title: appointment.title,
        type: appointment.type,
        date: toDateInput(appointment.date),
        start: appointment.start,
        end: appointment.end,
        contactName: appointment.contactName,
        company: appointment.company ?? '',
        location: appointment.location ?? '',
        owner: appointment.owner,
        leadId: appointment.leadId ?? '',
        description: appointment.description ?? '',
      })
    } else {
      setForm(
        emptyForm(profile.name, defaultDate ?? dateKey(new Date()), defaultContact),
      )
    }
  }, [open, appointment, defaultDate, defaultContact, profile.name])

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = () => {
    const nextErrors: typeof errors = {}
    if (!form.title.trim()) nextErrors.title = 'Informe o título do compromisso.'
    if (!form.contactName.trim()) nextErrors.contactName = 'Informe o contato.'
    if (!form.date) nextErrors.date = 'Selecione a data.'
    if (!form.start) nextErrors.start = 'Informe o horário inicial.'
    if (!form.end) nextErrors.end = 'Informe o horário final.'
    if (form.start && form.end && form.end <= form.start)
      nextErrors.end = 'O término deve ser após o início.'
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const payload = {
      title: form.title.trim(),
      type: form.type,
      date: appointmentISO(form.date, form.start),
      start: form.start,
      end: form.end,
      contactName: form.contactName.trim(),
      company: form.company.trim() || undefined,
      location: form.location.trim() || undefined,
      owner: form.owner,
      leadId: form.leadId || undefined,
      description: form.description.trim() || undefined,
    }

    if (appointment) {
      updateAppointment({ ...appointment, ...payload })
      toast({
        title: 'Agendamento atualizado',
        description: `${payload.title} · ${payload.start}`,
        tone: 'success',
      })
    } else {
      addAppointment(payload)
      toast({
        title: 'Agendamento criado',
        description: `${payload.title} entrou na sua agenda.`,
        tone: 'success',
      })
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={appointment ? 'Editar agendamento' : 'Novo agendamento'}
      description={
        appointment
          ? 'Ajuste os detalhes do compromisso e mantenha a agenda atualizada.'
          : 'Reserve um horário, defina o responsável e prepare o próximo contato.'
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="accent" type="submit" form="appointment-form">
            {appointment ? 'Salvar alterações' : 'Criar agendamento'}
          </Button>
        </>
      }
    >
      <form
        id="appointment-form"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Input
            label="Título"
            required
            placeholder="Ex.: Diagnóstico de marketing"
            value={form.title}
            error={errors.title}
            onChange={(event) => patch('title', event.target.value)}
            containerClassName="sm:col-span-2"
          />
          <Select
            label="Tipo"
            value={form.type}
            options={typeOptions}
            onChange={(event) => patch('type', event.target.value as AppointmentType)}
          />
          <Input
            label="Data"
            type="date"
            required
            value={form.date}
            error={errors.date}
            onChange={(event) => patch('date', event.target.value)}
          />
          <Input
            label="Início"
            type="time"
            required
            value={form.start}
            error={errors.start}
            onChange={(event) => patch('start', event.target.value)}
          />
          <Input
            label="Término"
            type="time"
            required
            value={form.end}
            error={errors.end}
            onChange={(event) => patch('end', event.target.value)}
          />
          <Input
            label="Contato"
            required
            placeholder="Ex.: Mariana Costa"
            value={form.contactName}
            error={errors.contactName}
            onChange={(event) => patch('contactName', event.target.value)}
          />
          <Input
            label="Empresa"
            placeholder="Ex.: Studio Aurora"
            value={form.company}
            onChange={(event) => patch('company', event.target.value)}
          />
          <Input
            label="Local / link"
            placeholder="Google Meet, Zoom, telefone…"
            value={form.location}
            onChange={(event) => patch('location', event.target.value)}
          />
          <Select
            label="Responsável"
            value={form.owner}
            options={owners.map((owner) => ({ value: owner, label: owner }))}
            onChange={(event) => patch('owner', event.target.value)}
          />
          <Select
            label="Lead vinculado"
            value={form.leadId}
            options={[
              { value: '', label: 'Sem vínculo' },
              ...leads.map((lead) => ({
                value: lead.id,
                label: `${lead.name} · ${lead.company}`,
              })),
            ]}
            onChange={(event) => patch('leadId', event.target.value)}
            containerClassName="sm:col-span-2"
          />
        </div>

        <Textarea
          label="Pauta / observações"
          rows={3}
          placeholder="Objetivos do encontro, materiais necessários, próximos passos…"
          value={form.description}
          onChange={(event) => patch('description', event.target.value)}
        />
      </form>
    </Modal>
  )
}

function emptyForm(owner: string, date: string, contactName = ''): FormState {
  return {
    title: '',
    type: 'reuniao',
    date,
    start: '09:00',
    end: '10:00',
    contactName,
    company: '',
    location: '',
    owner,
    leadId: '',
    description: '',
  }
}
