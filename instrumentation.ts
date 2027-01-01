import type {Instrumentation} from 'next';
// Safe, structured logs for Vercel. No messages, headers, query strings, email
// addresses, stack traces, secrets or customer content are copied into the event.
export const onRequestError:Instrumentation.onRequestError=(error,request,context)=>{
 const path=request.path.split('?')[0];
 const area=path.startsWith('/api/admin/')||path.startsWith('/admin')?'admin':path.startsWith('/api/clientes/')||path.startsWith('/clientes')?'client':path.startsWith('/api/')?'api':'public';
 const digest=typeof error==='object'&&error!==null&&'digest' in error&&typeof error.digest==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(error.digest)?error.digest:undefined;
 console.error('lucber_request_error',{area,method:request.method,routeType:context.routeType,digest});
};
