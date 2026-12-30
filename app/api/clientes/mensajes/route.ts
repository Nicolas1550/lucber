import {messagesGET,messagesPOST,messagesPATCH} from '@/lib/workspace-server';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const GET=(r:Request)=>messagesGET(r,false);
export const POST=(r:Request)=>messagesPOST(r,false);
export const PATCH=(r:Request)=>messagesPATCH(r,false);
