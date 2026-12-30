import type {Metadata} from 'next';
import GrowthShell from '@/components/GrowthShell';
import MarketingDemo from '@/components/MarketingDemo';
export const metadata:Metadata={alternates:{canonical:'/demos/marketing/'},title:'Demo interactiva de marketing',description:'Explorá un calendario editorial y un informe de marketing de ejemplo.'};
export default function Page(){return <GrowthShell><MarketingDemo/></GrowthShell>}
