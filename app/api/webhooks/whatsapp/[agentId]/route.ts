import { NextResponse } from 'next/server'

type RouteContext = { params: Promise<{ agentId: string }> | { agentId: string } }

async function getAgentId(context: RouteContext) {
  const params = await context.params
  return params.agentId
}

export async function GET(request: Request, context: RouteContext) {
  const agentId = await getAgentId(context)
  const { searchParams } = new URL(request.url)
  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token')
  const challenge = searchParams.get('hub.challenge')

  const expected = process.env.WHATSAPP_VERIFY_TOKEN || process.env.META_VERIFY_TOKEN || ''
  if (mode === 'subscribe' && token && expected && token === expected) {
    return new NextResponse(challenge || '', { status: 200 })
  }

  return NextResponse.json(
    {
      ok: true,
      agentId,
      message:
        'Webhook ativo. Para verificação Meta, configure WHATSAPP_VERIFY_TOKEN/META_VERIFY_TOKEN no servidor e use o mesmo token no painel da Meta.',
    },
    { status: 200 },
  )
}

export async function POST(request: Request, context: RouteContext) {
  const agentId = await getAgentId(context)
  let payload: unknown = null
  try {
    payload = await request.json()
  } catch {
    payload = null
  }

  // TODO: validar assinatura do provider, identificar conversa, chamar /api/ai/chat,
  // persistir no Supabase e enviar resposta pelo provider WhatsApp configurado.
  console.log('[whatsapp-webhook]', { agentId, received: !!payload })

  return NextResponse.json({ ok: true })
}
