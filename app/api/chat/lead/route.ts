import { json, readBody, reserve, saveLead, validOrigin, type ChatMessage } from '@/lib/chat-server';
import { after } from 'next/server';
import { safeMetric } from '@/lib/metrics-server';
import { cleanAttribution,prepareQuote } from '@/lib/commercial-shared';
import { notifyLead } from '@/lib/notifications';
import {partnerVisitHash} from '@/lib/partners-server';
export const maxDuration=30;
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  if (!validOrigin(request)) return json({ error: 'Solicitud no permitida.' }, 403);
  const body = await readBody(request, 200_000);
  const clean = (value: unknown) => typeof value === 'string' ? value.trim() : '';
  const name = clean(body?.name), contact = clean(body?.contact), inquiry = clean(body?.inquiry);
  if (body?.consent !== true || name.length < 2 || name.length > 100 || contact.length < 5 || contact.length > 160 || inquiry.length < 3 || inquiry.length > 1200) return json({ error: 'Completá los datos y autorizá el contacto.' }, 400);
  const contactValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) || (/^[+\d().\s-]+$/.test(contact) && contact.replace(/\D/g,'').length >= 7 && contact.replace(/\D/g,'').length <= 16);
  if (!contactValid) return json({ error: 'Ingresá un correo o teléfono válido.' }, 400);
  const channel=body?.channel==='calculator'?'calculator':body?.channel==='contact'?'contact':'chat';
  const conversation: ChatMessage[] = [];
  if (channel==='chat' && (body?.channel==='chat' || body?.includeConversation===true) && Array.isArray(body?.messages)) {
    for (const m of body.messages.slice(-40)) {
      if (m && (m.role === 'assistant' || m.role === 'user') && typeof m.content === 'string') conversation.push({ role: m.role, content: m.content.slice(0,m.role==='user'?500:1200) });
    }
  }
  try {
    if (!await reserve(request,'lead')) return json({ error: 'Alcanzaste el límite de solicitudes. Escribinos por WhatsApp.' }, 429);
    const quote=prepareQuote(body?.service,body?.options);
    if(channel==='calculator'&&!quote)return json({error:'Seleccioná un servicio válido.'},400);
    const business=clean(body?.business).slice(0,100);
    const result=await saveLead(name,contact,inquiry,conversation,{channel,attribution:cleanAttribution(body?.attribution),service:quote?.plan.id,options:quote?.options,estimate:quote?.base,business,partnerHash:partnerVisitHash(request)});
    if(result.created)after(async()=>{await Promise.allSettled([safeMetric("quote_submitted"),notifyLead(result.id)]);});
    return json({ ok: true });
  } catch {
    return json({ error: 'No pudimos guardar tu solicitud. Podés enviarla por WhatsApp.' }, 503);
  }
}

