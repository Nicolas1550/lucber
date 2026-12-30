import {messagesGET,messagesPOST,messagesPATCH} from '@/lib/workspace-server';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const GET=(r:Request)=>messagesGET(r,true);
export const POST=(r:Request)=>messagesPOST(r,true);
export const PATCH=(r:Request)=>messagesPATCH(r,true);
