import { aiConfigured, askCloudflare, json, parseMessages, readBody, reserve, validOrigin } from '@/lib/chat-server';
import { after } from 'next/server';
import { safeMetric } from '@/lib/metrics-server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
export async function POST(request: Request) {
  if (!validOrigin(request)) return json({ error: 'Solicitud no permitida.' }, 403);
  const body = await readBody(request);
  const messages = parseMessages(body?.messages);
  if (!messages) return json({ error: 'Escribí una consulta válida de hasta 500 caracteres.' }, 400);
  if (!aiConfigured()) return json({ error: 'El asistente todavía no está conectado. Podés consultarnos por WhatsApp.' }, 503);
  try {
    if (!await reserve(request, 'chat')) return json({ error: 'Alcanzamos el límite de consultas por hoy. Podés continuar por WhatsApp.' }, 429);
    const reply = await askCloudflare(messages,body?.currency==='USD'?'USD':'ARS');
    after(()=>safeMetric("chat_response"));
    return json({ reply });
  } catch {
    return json({ error: 'No pudimos responder en este momento. Intentá nuevamente o escribinos por WhatsApp.' }, 503);
  }
}
