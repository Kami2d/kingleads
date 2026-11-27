import { useEffect, useState } from 'react'
import type { Project, ProjectStatus } from '../../types'
import { PROJECT_STATUS_META, PROJECT_STATUS_OPTIONS } from '../../data/catalog'
import { owners } from '../../data/referenceData'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { addDays, combineDateAndTime, toDateInput } from '../../utils/date'

interface ProjectFormModalProps {
  open: boolean
  onClose: () => void
  project?: Project | null
}

interface FormState {
  name: string
  client: string
  company: string
  value: string
  startDate: string
  dueDate: string
  status: ProjectStatus
  progress: string
  owner: string
  description: string
  notes: string
}

export function ProjectFormModal({ open, onClose, project }: ProjectFormModalProps) {
  const { addProject, updateProject, profile } = useAppData()
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(() => emptyForm(profile.name))
  const [errors, setErrors] = useState<
    Partial<Record<'name' | 'company' | 'client' | 'dueDate', string>>
  >({})

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (project) {
      setForm({
        name: project.name,
        client: project.client,
        company: project.company,
        value: String(project.value),
        startDate: toDateInput(project.startDate),
        dueDate: toDateInput(project.dueDate),
        status: project.status,
        progress: String(project.progress),
        owner: project.owner,
        description: project.description,
        notes: project.notes,
      })
    } else {
      setForm(emptyForm(profile.name))
    }
  }, [open, project, profile.name])

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = () => {
    const nextErrors: typeof errors = {}
    if (!form.name.trim()) nextErrors.name = 'Informe o nome do projeto.'
    if (!form.company.trim()) nextErrors.company = 'Informe a empresa.'
    if (!form.client.trim()) nextErrors.client = 'Informe o contato responsável.'
    if (form.startDate && form.dueDate && form.dueDate < form.startDate) {
      nextErrors.dueDate = 'O prazo precisa ser posterior ao início.'
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const payload = {
      name: form.name.trim(),
      client: form.client.trim(),
      company: form.company.trim(),
      value: Number(String(form.value).replace(',', '.')) || 0,
      startDate: combineDateAndTime(form.startDate, '09:00'),
      dueDate: combineDateAndTime(form.dueDate, '18:00'),
      status: form.status,
      progress: Math.max(0, Math.min(100, Number(form.progress) || 0)),
      owner: form.owner,
      description: form.description.trim(),
      notes: form.notes.trim(),
    }

    if (project) {
      updateProject({ ...project, ...payload })
      toast({
        title: 'Projeto atualizado',
        description: `${payload.company} · ${payload.name}`,
        tone: 'success',
      })
    } else {
      addProject(payload)
      toast({
        title: 'Projeto criado',
        description: `${payload.company} entrou em ${PROJECT_STATUS_META[payload.status].label.toLowerCase()}.`,
        tone: 'success',
      })
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? 'Editar projeto' : 'Novo projeto'}
      description={
        project
          ? 'Atualize cronograma, status e responsáveis da entrega.'
          : 'Cadastre uma nova entrega e acompanhe o progresso em tempo real.'
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="accent" type="submit" form="project-form">
            {project ? 'Salvar alterações' : 'Criar projeto'}
          </Button>
        </>
      }
    >
      <form
        id="project-form"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Input
            label="Nome do projeto"
            required
            placeholder="Ex.: Novo site institucional"
            value={form.name}
            error={errors.name}
            onChange={(event) => patch('name', event.target.value)}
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
            label="Contato responsável"
            required
            placeholder="Ex.: Mariana Costa"
            value={form.client}
            error={errors.client}
            onChange={(event) => patch('client', event.target.value)}
          />
          <Input
            label="Valor do projeto (R$)"
            type="number"
            min={0}
            step={100}
            placeholder="0"
            value={form.value}
            onChange={(event) => patch('value', event.target.value)}
          />
          <Select
            label="Responsável interno"
            value={form.owner}
            options={owners.map((owner) => ({ value: owner, label: owner }))}
            onChange={(event) => patch('owner', event.target.value)}
          />
          <Input
            label="Data de início"
            type="date"
            value={form.startDate}
            max={form.dueDate}
            onChange={(event) => patch('startDate', event.target.value)}
          />
          <Input
            label="Prazo de entrega"
            type="date"
            value={form.dueDate}
            min={form.startDate}
            error={errors.dueDate}
            onChange={(event) => patch('dueDate', event.target.value)}
          />
          <Select
            label="Status"
            value={form.status}
            options={PROJECT_STATUS_OPTIONS}
            onChange={(event) => patch('status', event.target.value as ProjectStatus)}
          />
          <Input
            label="Progresso (%)"
            type="number"
            min={0}
            max={100}
            step={5}
            value={form.progress}
            onChange={(event) => patch('progress', event.target.value)}
          />
        </div>

        <Textarea
          label="Escopo do projeto"
          rows={3}
          placeholder="Resumo da entrega, objetivos e principais etapas…"
          value={form.description}
          onChange={(event) => patch('description', event.target.value)}
        />

        <Textarea
          label="Observações internas"
          rows={2}
          placeholder="Pendências, alinhamentos com o cliente, riscos…"
          value={form.notes}
          onChange={(event) => patch('notes', event.target.value)}
        />
      </form>
    </Modal>
  )
}

function emptyForm(owner: string): FormState {
  return {
    name: '',
    client: '',
    company: '',
    value: '',
    startDate: toDateInput(new Date()),
    dueDate: toDateInput(addDays(new Date(), 30)),
    status: 'planejamento',
    progress: '0',
    owner,
    description: '',
    notes: '',
  }
}
