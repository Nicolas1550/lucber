import {filesGET} from '@/lib/workspace-server';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const GET=(r:Request)=>filesGET(r,false);
