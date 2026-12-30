import type {Metadata} from 'next';
import GrowthShell from '@/components/GrowthShell';
import WebsiteAudit from '@/components/WebsiteAudit';
export const metadata:Metadata={title:'Auditoría web gratuita',description:'Comprobá aspectos técnicos reales de tu página pública.'};
export default function Page(){return <GrowthShell><WebsiteAudit/></GrowthShell>}
