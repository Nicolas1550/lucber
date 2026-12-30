import type {Metadata} from 'next';
import CmsDemo from '@/components/CmsDemo';
import './cms.css';
export const metadata:Metadata={title:'Hábitat · Demo CMS inmobiliaria',robots:{index:false,follow:true},description:'Probá cómo administrar una web inmobiliaria, editar precios, fotos y propiedades sin programar.'};
export default function Page(){return <CmsDemo/>}
