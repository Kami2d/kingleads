import { NextResponse } from 'next/server'

type Msg = { role: 'system' | 'user' | 'assistant'; content: string }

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
  if (p === 'custom') {
    return {
      baseUrl: process.env.AI_BASE_URL || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
      apiKey: process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '',
    }
  }
  // openai default
  return {
    baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    apiKey: process.env.OPENAI_API_KEY || process.env.AI_API_KEY || '',
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const {
      messages,
      agent,
    }: {
      messages?: Msg[]
      agent?: {
        name?: string
        instructions?: string
        personality?: string
        goal?: string
        tone?: string
        ai?: { provider?: string; model?: string; temperature?: number; maxTokens?: number; apiKey?: string }
      }
    } = body || {}

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'messages é obrigatório' }, { status: 400 })
    }

    const provider = agent?.ai?.provider || 'openai'
    if (provider === 'anthropic') {
      return NextResponse.json(
        {
          error:
            'Provider Anthropic requer formato de API diferente. Para testar rápido, use OpenAI, Gemini, Groq, OpenRouter ou custom compatível com OpenAI.',
        },
        { status: 400 },
      )
    }

    const { baseUrl, apiKey: envKey } = getProviderConfig(provider)
    const apiKey = (agent?.ai?.apiKey || '').trim() || envKey
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'Informe a chave de API da IA na configuração do agente ou configure OPENAI_API_KEY/GEMINI_API_KEY/GROQ_API_KEY/OPENROUTER_API_KEY/AI_API_KEY no servidor.',
        },
        { status: 400 },
      )
    }

    const systemPrompt = [
      `Você é ${agent?.name || 'um agente de atendimento'}${agent?.personality ? `, ${agent.personality}` : ''}.`,
      agent?.tone ? `Tom de voz: ${agent.tone}.` : '',
      agent?.goal ? `Objetivo: ${agent.goal}` : '',
      agent?.instructions ? `Instruções:\n${agent.instructions}` : '',
      'Responda em português do Brasil, de forma clara e útil. Se não souber algo, seja honesto e peça informação.',
    ]
      .filter(Boolean)
      .join('\n\n')

    const model = agent?.ai?.model || process.env.AI_MODEL || 'gpt-4.1-mini'
    const temperature = typeof agent?.ai?.temperature === 'number' ? agent.ai.temperature : 0.4
    const maxTokens = typeof agent?.ai?.maxTokens === 'number' ? agent.ai.maxTokens : 600

    const payload = {
      model,
      temperature,
      max_tokens: maxTokens,
      messages: [{ role: 'system', content: systemPrompt }, ...messages].slice(-30),
    }

    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      const msg =
        data?.error?.message || data?.message || `Erro do provider de IA (${res.status})`
      return NextResponse.json({ error: msg }, { status: res.status })
    }

    const text = data?.choices?.[0]?.message?.content?.trim?.() || ''
    if (!text) {
      return NextResponse.json({ error: 'Resposta vazia do provider de IA.' }, { status: 502 })
    }

    return NextResponse.json({ text })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro interno ao chamar IA.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
