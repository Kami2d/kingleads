import { useEffect, useState } from 'react'
import {
  Clapperboard,
  FileImage,
  Globe2,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import type {
  Project,
  ProjectAttachment,
  ProjectAttachmentCategory,
  ProjectStatus,
} from '../../types'
import { PROJECT_STATUS_META, PROJECT_STATUS_OPTIONS } from '../../data/catalog'
import {
  PROJECT_IMAGE_ACCEPT,
  PROJECT_IMAGE_FORMATS,
  PROJECT_VIDEO_ACCEPT,
  PROJECT_VIDEO_FORMATS,
  normalizeSiteUrl,
} from '../../data/projectMedia'
import { useAppData } from '../../contexts/AppDataContext'
import { useToast } from '../../contexts/ToastContext'
import { isSupabaseConfigured } from '../../lib/supabase'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { Collapsible } from '../../components/ui/Collapsible'
import { Badge } from '../../components/ui/Badge'
import {
  getProjectFileUrl,
  removeProjectFiles,
  uploadProjectFiles,
  validateProjectFile,
} from '../../services/projectFiles'
import { uid } from '../../utils/id'
import { addDays, combineDateAndTime, toDateInput } from '../../utils/date'
import { formatFileSize } from '../../utils/format'
import { cn } from '../../utils/cn'

interface ProjectFormModalProps {
  open: boolean
  onClose: () => void
  project?: Project | null
}

type FormErrors = Partial<
  Record<'name' | 'company' | 'client' | 'dueDate' | 'siteUrl' | 'videoFiles' | 'imageFiles', string>
>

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
  siteUrl: string
  videoFormats: string[]
  imageFormats: string[]
}

type PendingFiles = Record<ProjectAttachmentCategory, File[]>

const emptyPendingFiles = (): PendingFiles => ({ video: [], artes: [] })

export function ProjectFormModal({ open, onClose, project }: ProjectFormModalProps) {
  const { addProject, updateProject, profile, owners } = useAppData()
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(() => emptyForm(profile.name))
  const [errors, setErrors] = useState<FormErrors>({})
  const [attachments, setAttachments] = useState<ProjectAttachment[]>([])
  const [pendingFiles, setPendingFiles] = useState<PendingFiles>(emptyPendingFiles)
  const [removedPaths, setRemovedPaths] = useState<string[]>([])
  const [fileUrls, setFileUrls] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setErrors({})
    setForm({
      name: project?.name ?? '',
      client: project?.client ?? '',
      company: project?.company ?? '',
      value: project ? String(project.value) : '',
      startDate: toDateInput(project ? project.startDate : new Date().toISOString()),
      dueDate: toDateInput(project ? project.dueDate : addDays(new Date(), 30).toISOString()),
      status: project?.status ?? 'planejamento',
      progress: project ? String(project.progress) : '0',
      owner: project?.owner ?? profile.name,
      description: project?.description ?? '',
      notes: project?.notes ?? '',
      siteUrl: project?.siteUrl ?? '',
      videoFormats: project?.videoFormats ?? [],
      imageFormats: project?.imageFormats ?? [],
    })
    setAttachments(project?.attachments ?? [])
    setPendingFiles(emptyPendingFiles())
    setRemovedPaths([])
    setFileUrls({})
  }, [open, project, profile.name])

  // Links assinados para os anexos já salvos (o bucket é privado).
  useEffect(() => {
    if (!open || attachments.length === 0) {
      setFileUrls({})
      return
    }
    let active = true
    Promise.all(
      attachments.map(async (item) => [item.path, await getProjectFileUrl(item.path)] as const),
    )
      .then((entries) => {
        if (!active) return
        setFileUrls(
          Object.fromEntries(
            entries.filter((entry): entry is readonly [string, string] => Boolean(entry[1])),
          ),
        )
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [open, attachments])

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key as keyof FormErrors]: undefined }))
  }

  const toggleFormat = (key: 'videoFormats' | 'imageFormats', value: string) => {
    setForm((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }))
  }

  const addFiles = (category: ProjectAttachmentCategory, files: FileList | null) => {
    if (!files?.length) return
    setPendingFiles((current) => ({ ...current, [category]: [...current[category], ...Array.from(files)] }))
    setErrors((current) => ({
      ...current,
      [category === 'video' ? 'videoFiles' : 'imageFiles']: undefined,
    }))
  }

  const removePendingFile = (category: ProjectAttachmentCategory, index: number) => {
    setPendingFiles((current) => ({
      ...current,
      [category]: current[category].filter((_, position) => position !== index),
    }))
  }

  const removeSavedFile = (item: ProjectAttachment) => {
    setAttachments((current) => current.filter((attachment) => attachment.id !== item.id))
    setRemovedPaths((current) => [...current, item.path])
  }

  const submit = async () => {
    const nextErrors: FormErrors = {}
    if (!form.name.trim()) nextErrors.name = 'Informe o nome do projeto.'
    if (!form.company.trim()) nextErrors.company = 'Informe a empresa.'
    if (!form.client.trim()) nextErrors.client = 'Informe o contato responsável.'
    if (form.startDate && form.dueDate && form.dueDate < form.startDate) {
      nextErrors.dueDate = 'O prazo precisa ser posterior ao início.'
    }

    const siteUrl = form.siteUrl.trim() ? normalizeSiteUrl(form.siteUrl) : ''
    if (form.siteUrl.trim() && !siteUrl) {
      nextErrors.siteUrl = 'Informe um link válido, por exemplo https://empresa.com.br.'
    }

    for (const category of ['video', 'artes'] as const) {
      const invalid = pendingFiles[category]
        .map((file) => validateProjectFile(file, category))
        .find(Boolean)
      if (invalid) {
        nextErrors[category === 'video' ? 'videoFiles' : 'imageFiles'] = invalid
      }
    }

    if (Object.keys(nextErrors).some((key) => nextErrors[key as keyof FormErrors])) {
      setErrors(nextErrors)
      return
    }

    const projectId = project?.id ?? uid('proj')
    setSaving(true)
    try {
      const [videoUploads, imageUploads] = await Promise.all([
        uploadProjectFiles(projectId, pendingFiles.video, 'video'),
        uploadProjectFiles(projectId, pendingFiles.artes, 'artes'),
      ])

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
        siteUrl: siteUrl ?? '',
        videoFormats: form.videoFormats,
        imageFormats: form.imageFormats,
        attachments: [...attachments, ...videoUploads, ...imageUploads],
      }

      if (project) {
        updateProject({ ...project, ...payload })
      } else {
        addProject({ ...payload, id: projectId })
      }

      if (removedPaths.length > 0) {
        removeProjectFiles(removedPaths).catch(() => {
          toast({
            title: 'Atenção',
            description: 'Os arquivos removidos podem ter ficado no armazenamento.',
            tone: 'info',
          })
        })
      }

      toast({
        title: project ? 'Projeto atualizado' : 'Projeto criado',
        description: project
          ? `${payload.company} · ${payload.name}`
          : `${payload.company} entrou em ${PROJECT_STATUS_META[payload.status].label.toLowerCase()}.`,
        tone: 'success',
      })
      onClose()
    } catch (error) {
      toast({
        title: 'Não foi possível salvar os arquivos',
        description: error instanceof Error ? error.message : 'Tente novamente.',
        tone: 'error',
        duration: 6000,
      })
    } finally {
      setSaving(false)
    }
  }

  const renderPendingFiles = (category: ProjectAttachmentCategory) =>
    pendingFiles[category].map((file, index) => (
      <div
        key={`${file.name}-${index}`}
        className="flex items-center gap-2 rounded-[8px] border border-[color:var(--line)] bg-[color:var(--bg)] px-2.5 py-2"
      >
        <span className="min-w-0 flex-1 truncate text-[10px] font-medium text-ink">{file.name}</span>
        <span className="flex-none text-[9px] text-faint">{formatFileSize(file.size)}</span>
        <button
          type="button"
          onClick={() => removePendingFile(category, index)}
          aria-label={`Remover ${file.name}`}
          className="grid h-6 w-6 flex-none place-items-center rounded-[6px] text-faint transition-colors hover:bg-[color:var(--danger-soft)] hover:text-[color:var(--danger-ink)]"
        >
          <X size={12} />
        </button>
      </div>
    ))

  const renderSavedFiles = (category: ProjectAttachmentCategory) =>
    attachments
      .filter((item) => item.category === category)
      .map((item) => (
        <div
          key={item.id}
          className="flex items-center gap-2 rounded-[8px] border border-[color:var(--line)] bg-[color:var(--bg)] px-2.5 py-2"
        >
          <span className="min-w-0 flex-1">
            {fileUrls[item.path] ? (
              <a
                href={fileUrls[item.path]}
                target="_blank"
                rel="noopener noreferrer"
                className="block truncate text-[10px] font-medium text-[color:var(--accent-ink)] hover:underline"
              >
                {item.name}
              </a>
            ) : (
              <span className="block truncate text-[10px] font-medium text-ink">{item.name}</span>
            )}
            <span className="text-[9px] text-faint">{formatFileSize(item.size)}</span>
          </span>
          <button
            type="button"
            onClick={() => removeSavedFile(item)}
            aria-label={`Remover anexo ${item.name}`}
            className="grid h-6 w-6 flex-none place-items-center rounded-[6px] text-faint transition-colors hover:bg-[color:var(--danger-soft)] hover:text-[color:var(--danger-ink)]"
          >
            <Trash2 size={12} />
          </button>
        </div>
      ))

  const renderFormatPicker = (formats: string[], key: 'videoFormats' | 'imageFormats') => (
    <div className="flex flex-wrap gap-1.5">
      {formats.map((format) => {
        const active = form[key].includes(format)
        return (
          <button
            key={format}
            type="button"
            aria-pressed={active}
            onClick={() => toggleFormat(key, format)}
            className={cn(
              'rounded-[7px] border px-2 py-1 text-[9.5px] font-semibold transition-colors',
              active
                ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)]'
                : 'border-[color:var(--line)] bg-[color:var(--bg)] text-muted hover:text-ink',
            )}
          >
            {format}
          </button>
        )
      })}
    </div>
  )

  const renderFilePicker = (
    category: ProjectAttachmentCategory,
    label: string,
    accept: string,
    error?: string,
  ) => (
    <div>
      <label
        className={cn(
          'flex items-center justify-center gap-2 rounded-[9px] border border-dashed border-[color:var(--line-strong)] px-3 py-3 text-[10.5px] font-medium text-muted transition-colors',
          isSupabaseConfigured
            ? 'cursor-pointer hover:border-[color:var(--accent)] hover:text-ink'
            : 'cursor-not-allowed opacity-60',
        )}
      >
        <UploadCloud size={14} />
        {label}
        <input
          type="file"
          multiple
          accept={accept}
          disabled={!isSupabaseConfigured}
          className="sr-only"
          onChange={(event) => {
            addFiles(category, event.target.files)
            event.target.value = ''
          }}
        />
      </label>
      {error ? (
        <p className="mt-1.5 text-[10.5px] font-medium text-[color:var(--danger-ink)]">{error}</p>
      ) : (
        <p className="mt-1.5 text-[9px] text-faint">
          {isSupabaseConfigured
            ? 'Até 50 MB por arquivo.'
            : 'Configure o Supabase e aplique a migration para anexar arquivos.'}
        </p>
      )}
    </div>
  )

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? 'Editar projeto' : 'Novo projeto'}
      description={
        project
          ? 'Atualize cronograma, status, responsáveis e entregas.'
          : 'Cadastre uma nova entrega e acompanhe o progresso em tempo real.'
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button variant="accent" type="submit" form="project-form" loading={saving}>
            {project ? 'Salvar alterações' : 'Criar projeto'}
          </Button>
        </>
      }
    >
      <form
        id="project-form"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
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

        <div className="space-y-2.5 border-t border-[color:var(--line)] pt-4">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-faint">
            Entregas e anexos
          </p>

          <Collapsible
            title="Site"
            description="Link do projeto, exibido como prévia ao visualizar."
            icon={<Globe2 size={14} />}
            trailing={
              form.siteUrl ? <Badge tone="success">Configurado</Badge> : undefined
            }
          >
            <Input
              label="URL do site"
              placeholder="https://www.empresa.com.br"
              value={form.siteUrl}
              error={errors.siteUrl}
              onChange={(event) => patch('siteUrl', event.target.value)}
            />
          </Collapsible>

          <Collapsible
            title="Edição de vídeo"
            description="Formatos entregues e arquivos de vídeo do projeto."
            icon={<Clapperboard size={14} />}
            trailing={
              form.videoFormats.length > 0 || pendingFiles.video.length > 0 ? (
                <Badge tone="violet">
                  {form.videoFormats.length + pendingFiles.video.length}
                </Badge>
              ) : undefined
            }
          >
            <div>
              <p className="field-label">Formatos de vídeo</p>
              {renderFormatPicker(PROJECT_VIDEO_FORMATS, 'videoFormats')}
            </div>
            {renderFilePicker('video', 'Anexar arquivos de vídeo', PROJECT_VIDEO_ACCEPT, errors.videoFiles)}
            {pendingFiles.video.length > 0 ? (
              <div className="space-y-1.5">{renderPendingFiles('video')}</div>
            ) : null}
            {attachments.some((item) => item.category === 'video') ? (
              <div>
                <p className="mb-1.5 text-[9px] font-medium uppercase tracking-[0.08em] text-faint">
                  Anexos salvos
                </p>
                <div className="space-y-1.5">{renderSavedFiles('video')}</div>
              </div>
            ) : null}
          </Collapsible>

          <Collapsible
            title="Artes gráficas"
            description="Formatos de imagem e arquivos de arte."
            icon={<FileImage size={14} />}
            trailing={
              form.imageFormats.length > 0 || pendingFiles.artes.length > 0 ? (
                <Badge tone="accent">
                  {form.imageFormats.length + pendingFiles.artes.length}
                </Badge>
              ) : undefined
            }
          >
            <div>
              <p className="field-label">Formatos de imagem</p>
              {renderFormatPicker(PROJECT_IMAGE_FORMATS, 'imageFormats')}
            </div>
            {renderFilePicker('artes', 'Anexar artes e imagens', PROJECT_IMAGE_ACCEPT, errors.imageFiles)}
            {pendingFiles.artes.length > 0 ? (
              <div className="space-y-1.5">{renderPendingFiles('artes')}</div>
            ) : null}
            {attachments.some((item) => item.category === 'artes') ? (
              <div>
                <p className="mb-1.5 text-[9px] font-medium uppercase tracking-[0.08em] text-faint">
                  Anexos salvos
                </p>
                <div className="space-y-1.5">{renderSavedFiles('artes')}</div>
              </div>
            ) : null}
          </Collapsible>
        </div>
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
    siteUrl: '',
    videoFormats: [],
    imageFormats: [],
  }
}
