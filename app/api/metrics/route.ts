import { json, readBody, reserve, validOrigin } from '@/lib/chat-server';
import { cleanAttribution } from '@/lib/commercial-shared';
import { metric, parseEvent, campaignView } from '@/lib/metrics-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({ok:false},403);
 const body=await readBody(request);const event=parseEvent(body);if(!event)return json({ok:false},400);
 try{if(!await reserve(request,'metrics'))return json({ok:false},429);await metric(event.event,event.page,event.target);if(event.event==="page_view"){const a=cleanAttribution(body?.attribution);if(a.source!=="unknown")await campaignView(a);}return json({ok:true});}
 catch{return json({ok:false},503);}
}
