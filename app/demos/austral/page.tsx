import type {Metadata} from 'next';
import AustralLodge from '@/components/AustralLodge';
import '../_styles/austral.css';
export const metadata:Metadata={title:'AUSTRAL Lodge — Refugios en la Patagonia',description:'Concepto turístico de Lucber Digital con motor de reservas de demostración.',robots:{index:false,follow:true}};
export default function Page(){return <AustralLodge/>}
