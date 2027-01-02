import type { Metadata } from 'next';
import AristaStudio from '@/components/AristaStudio';
import '../_styles/arista.css';

export const metadata:Metadata={title:'ARISTA Studio — Arquitectura y espacio',description:'Concepto original de arquitectura: proyectos editoriales y brief interactivo.',robots:{index:false,follow:true}};
export default function Page(){return <AristaStudio/>}
