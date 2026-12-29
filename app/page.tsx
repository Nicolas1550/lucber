import LucberChat from '@/components/LucberChat';
import Home from '@/components/Home';
import {business,plans} from '@/lib/content';
export default function Page(){
 const data={"@context":"https://schema.org","@type":"ProfessionalService",name:business.name,areaServed:{"@type":"Country",name:"Argentina"},telephone:"+54 9 2964 541181",email:business.email,founder:{"@type":"Person",name:"Nicolás Luciuk",url:business.portfolio},hasOfferCatalog:{"@type":"OfferCatalog",name:"Servicios web",itemListElement:plans.map(p=>({"@type":"Offer",priceCurrency:"ARS",price:p.price,itemOffered:{"@type":"Service",name:p.name}}))}};
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data)}}/><Home/><LucberChat/></>
}
