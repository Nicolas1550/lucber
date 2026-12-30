import {filesGET,filesPOST,filesPATCH,filesDELETE} from '@/lib/workspace-server';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const GET=(r:Request)=>filesGET(r,true);
export const POST=filesPOST;
export const PATCH=filesPATCH;
export const DELETE=filesDELETE;
