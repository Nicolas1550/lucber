import {operationsGET,operationsPOST} from '@/lib/operations-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const GET=(r:Request)=>operationsGET(r,false);
export const POST=(r:Request)=>operationsPOST(r,false);
