import type {Metadata} from 'next';
import CmsDemo from '@/components/CmsDemo';
import './cms.css';
export const metadata:Metadata={title:'Editor CMS — Demo interactiva',robots:{index:false,follow:true},description:'Demo editable de gestor de contenidos de Lucber Digital.'};
export default function Page(){return <CmsDemo/>}
