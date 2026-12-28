import type { Metadata } from 'next';
import Shop from '@/components/Shop';
import './shop.css';
export const metadata:Metadata={title:'NØRTH — Demo E-commerce',robots:{index:false,follow:true},description:'Tienda streetwear conceptual de Lucber Digital.'};
export default function Page(){return <Shop/>}
