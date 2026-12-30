import type {Metadata} from 'next';
import GrowthShell from '@/components/GrowthShell';
import DigitalDiagnosis from '@/components/DigitalDiagnosis';
export const metadata:Metadata={alternates:{canonical:'/herramientas/diagnostico/'},title:'Diagnóstico digital gratuito',description:'Descubrí qué solución necesita tu negocio con el diagnóstico digital de Lucber.'};
export default function Page(){return <GrowthShell><DigitalDiagnosis/></GrowthShell>}
