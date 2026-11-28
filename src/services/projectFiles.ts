import type { ProjectAttachment, ProjectAttachmentCategory } from '../types'
import { supabase } from '../lib/supabase'
import { uid } from '../utils/id'

export const PROJECT_FILES_BUCKET = 'project-files'
export const MAX_PROJECT_FILE_SIZE = 50 * 1024 * 1024

const ALLOWED_EXTENSIONS: Record<ProjectAttachmentCategory, string[]> = {
  video: ['mp4', 'mov', 'webm', 'avi', 'mkv', 'mpeg', 'mpg'],
  artes: ['png', 'jpg', 'jpeg', 'svg', 'webp', 'gif', 'psd', 'pdf'],
}

const extensionOf = (name: string) => name.split('.').pop()?.toLowerCase() ?? ''
const safeName = (name: string) =>
  name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(-80) || 'arquivo'

export function validateProjectFile(
  file: File,
  category: ProjectAttachmentCategory,
): string | null {
  if (file.size > MAX_PROJECT_FILE_SIZE) {
    return 'Arquivo maior que 50 MB.'
  }
  if (!ALLOWED_EXTENSIONS[category].includes(extensionOf(file.name))) {
    return `Formato não permitido. Use ${ALLOWED_EXTENSIONS[category]
      .map((item) => item.toUpperCase())
      .join(', ')}.`
  }
  return null
}

/** Envia os arquivos para `{user_id}/{project_id}/...` e devolve os metadados para o projeto. */
export async function uploadProjectFiles(
  projectId: string,
  files: File[],
  category: ProjectAttachmentCategory,
): Promise<ProjectAttachment[]> {
  if (files.length === 0) return []
  if (!supabase) {
    throw new Error('Configure o Supabase e aplique a migration para anexar arquivos.')
  }

  const { data, error: authError } = await supabase.auth.getUser()
  if (authError || !data.user) {
    throw new Error('Entre na sua conta para anexar arquivos ao projeto.')
  }

  const uploaded: ProjectAttachment[] = []
  try {
    for (const file of files) {
      const invalid = validateProjectFile(file, category)
      if (invalid) throw new Error(`${file.name}: ${invalid}`)

      const path = `${data.user.id}/${projectId}/${uid('file')}-${safeName(file.name)}`
      const { error } = await supabase.storage
        .from(PROJECT_FILES_BUCKET)
        .upload(path, file, { contentType: file.type || undefined, upsert: false })
      if (error) throw new Error(`Falha ao enviar ${file.name}: ${error.message}`)

      uploaded.push({
        id: uid('att'),
        name: file.name,
        path,
        size: file.size,
        type: file.type,
        category,
        createdAt: new Date().toISOString(),
      })
    }
    return uploaded
  } catch (error) {
    // Evita órfãos no bucket se algum arquivo do lote falhar.
    if (uploaded.length > 0) {
      await removeProjectFiles(uploaded.map((item) => item.path)).catch(() => undefined)
    }
    throw error
  }
}

export async function removeProjectFiles(paths: string[]) {
  if (paths.length === 0) return
  if (!supabase) throw new Error('Supabase não está configurado.')

  const { error } = await supabase.storage.from(PROJECT_FILES_BUCKET).remove(paths)
  if (error) throw new Error(`Falha ao remover arquivos: ${error.message}`)
}

/** Link temporário para abrir/baixar arquivos de um bucket privado. */
export async function getProjectFileUrl(path: string): Promise<string | null> {
  if (!supabase) return null
  const { data, error } = await supabase.storage
    .from(PROJECT_FILES_BUCKET)
    .createSignedUrl(path, 60 * 60)
  if (error || !data) return null
  return data.signedUrl
}
