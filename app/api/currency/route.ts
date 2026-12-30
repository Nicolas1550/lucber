import {NextResponse} from 'next/server';
import {getExchangeRate} from '@/lib/exchange-rate';
export const dynamic='force-dynamic';
export async function GET(){
 try{return NextResponse.json(await getExchangeRate(),{headers:{'Cache-Control':'public, s-maxage=60'}});}
 catch{return NextResponse.json({error:'Cotización no disponible por el momento.'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
