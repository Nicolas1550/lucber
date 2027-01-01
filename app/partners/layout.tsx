import type {Metadata} from 'next';
import '@/components/partners.css';
export const metadata:Metadata={title:'Lucber Partners',robots:{index:false,follow:false}};
export default function Layout({children}:{children:React.ReactNode}){return children;}
