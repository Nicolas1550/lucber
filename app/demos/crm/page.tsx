import type {Metadata} from 'next';
import CrmDemo from '@/components/CrmDemo';
export const metadata:Metadata={title:'Demo CRM interactiva',description:'Probá un CRM de ejemplo: oportunidades, presupuestos y portal de clientes. Los datos son ficticios y no se realizan cobros.',robots:{index:false,follow:true}};
export default function Page(){return <CrmDemo/>}
