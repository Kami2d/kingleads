import { NextResponse } from 'next/server'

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

const FALLBACK_MODELS: Record<string, string[]> = {
  openai: ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o-mini', 'gpt-4o'],
  gemini: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
  anthropic: ['claude-sonnet-4-5', 'claude-haiku-4-5', 'claude-opus-4-1'],
  groq: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'],
  openrouter: ['openai/gpt-4.1-mini', 'anthropic/claude-sonnet-4.5', 'google/gemini-2.5-flash'],
  custom: [],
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

    // Anthropic models endpoint differs; return sensible defaults plus allow manual input.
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
    const models = raw
      .map((m: any) => String(m?.id || m?.name || '').trim())
      .filter(Boolean)
      .filter((id: string) => !/(embed|whisper|tts|moderation|image|audio|realtime)/i.test(id))
      .slice(0, 80)

    const unique = Array.from(new Set(models))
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
