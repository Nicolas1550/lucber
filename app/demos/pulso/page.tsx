import type {Metadata} from 'next';
import DemoStore from '@/components/DemoStore';
import '../_styles/store.css';
import '../_styles/showcase.css';
export const metadata:Metadata={title:'Pulso — Demo de tienda online',description:'Tienda conceptual interactiva de Lucber Digital. Catálogo, carrito y compra simulada.',robots:{index:false,follow:true}};
export default function Page(){return <DemoStore shop="pulso"/>}
