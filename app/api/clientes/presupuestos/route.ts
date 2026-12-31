import {quotesGET,quotesPOST} from '@/lib/quotes-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export const GET=(r:Request)=>quotesGET(r,false);
export const POST=(r:Request)=>quotesPOST(r,false);

