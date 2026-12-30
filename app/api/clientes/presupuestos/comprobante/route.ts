import {receiptGET,receiptPOST} from '@/lib/receipt-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;
export const GET=(r:Request)=>receiptGET(r,false);
export const POST=receiptPOST;
