import { NextResponse } from 'next/server'

type ModelInfo = { id: string; free?: boolean; note?: string }

function getProviderConfig(provider?: string) {
  const p = provider || 'openai'
  if (p === 'gemini') {
    return {
      baseUrl: process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai',
      apiKey: process.env.GEMINI_API_KEY || process.env.AI_API_KEY || '',
    }
  }
  if (p === 'groq') {
    return {
      baseUrl: process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',
      apiKey: process.env.GROQ_API_KEY || process.env.AI_API_KEY || '',
    }
  }
  if (p === 'openrouter') {
    return {
      baseUrl: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY || process.env.AI_API_KEY || '',
    }
  }
  if (p === 'anthropic') {
    return {
      baseUrl: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com/v1',
      apiKey: process.env.ANTHROPIC_API_KEY || process.env.AI_API_KEY || '',
    }
  }
  if (p === 'custom') {
    return {
      baseUrl: process.env.AI_BASE_URL || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
      apiKey: process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '',
    }
  }
  return {
    baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    apiKey: process.env.OPENAI_API_KEY || process.env.AI_API_KEY || '',
  }
}

const FALLBACK_MODELS: Record<string, ModelInfo[]> = {
  openai: [
    { id: 'gpt-4.1-mini', note: 'pago' },
    { id: 'gpt-4.1', note: 'pago' },
    { id: 'gpt-4o-mini', note: 'pago' },
    { id: 'gpt-4o', note: 'pago' },
  ],
  gemini: [
    { id: 'gemini-2.5-flash', free: true, note: 'camada grátis disponível' },
    { id: 'gemini-2.5-flash-lite', free: true, note: 'camada grátis disponível' },
    { id: 'gemini-2.5-pro', note: 'pago/plano' },
    { id: 'gemini-2.0-flash', free: true, note: 'camada grátis disponível' },
    { id: 'gemini-2.0-flash-lite', free: true, note: 'camada grátis disponível' },
    { id: 'gemini-1.5-flash', free: true, note: 'camada grátis disponível' },
    { id: 'gemini-1.5-pro', note: 'pago/plano' },
  ],
  anthropic: [
    { id: 'claude-sonnet-4-5', note: 'pago' },
    { id: 'claude-haiku-4-5', note: 'pago' },
    { id: 'claude-opus-4-1', note: 'pago' },
  ],
  groq: [
    { id: 'llama-3.3-70b-versatile', free: true, note: 'camada grátis disponível' },
    { id: 'llama-3.1-8b-instant', free: true, note: 'camada grátis disponível' },
    { id: 'mixtral-8x7b-32768', free: true, note: 'camada grátis disponível' },
  ],
  openrouter: [
    { id: 'openai/gpt-4.1-mini', note: 'pago' },
    { id: 'anthropic/claude-sonnet-4.5', note: 'pago' },
    { id: 'google/gemini-2.5-flash', note: 'pago' },
  ],
  custom: [],
}

function isFreeOpenRouter(m: any) {
  const id = String(m?.id || '')
  if (id.endsWith(':free')) return true
  const prompt = Number(m?.pricing?.prompt)
  const completion = Number(m?.pricing?.completion)
  return Number.isFinite(prompt) && Number.isFinite(completion) && prompt === 0 && completion === 0
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const provider = String(body?.provider || 'openai')
    const inputKey = String(body?.apiKey || '').trim()
    const { baseUrl, apiKey: envKey } = getProviderConfig(provider)
    const apiKey = inputKey || envKey

    if (!apiKey) {
      return NextResponse.json(
        {
          models: FALLBACK_MODELS[provider] || [],
          error: 'Informe a chave de API para buscar modelos, ou configure a chave no servidor.',
        },
        { status: 200 },
      )
    }

    if (provider === 'anthropic') {
      return NextResponse.json({ models: FALLBACK_MODELS.anthropic, source: 'fallback' })
    }

    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      return NextResponse.json(
        {
          models: FALLBACK_MODELS[provider] || [],
          error: data?.error?.message || data?.message || `Falha ao buscar modelos (${res.status})`,
        },
        { status: 200 },
      )
    }

    const raw = Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : []
    const models: ModelInfo[] = raw
      .map((m: any) => {
        const id = String(m?.id || m?.name || '').trim()
        if (!id) return null
        if (/(embed|whisper|tts|moderation|image|audio|realtime)/i.test(id)) return null
        const free = provider === 'openrouter' ? isFreeOpenRouter(m) : undefined
        return { id, free, note: free ? 'grátis' : undefined } as ModelInfo
      })
      .filter(Boolean) as ModelInfo[]

    const dedup = new Map<string, ModelInfo>()
    for (const m of models) if (!dedup.has(m.id)) dedup.set(m.id, m)
    const unique = Array.from(dedup.values()).slice(0, 80)

    return NextResponse.json({
      models: unique.length > 0 ? unique : FALLBACK_MODELS[provider] || [],
      source: unique.length > 0 ? 'provider' : 'fallback',
    })
  } catch (error) {
    return NextResponse.json(
      { models: [], error: error instanceof Error ? error.message : 'Erro ao buscar modelos.' },
      { status: 200 },
    )
  }
}
