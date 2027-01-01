import type {Metadata} from 'next';
import LucberChat from '@/components/LucberChat';
import Home from '@/components/Home';
import {business} from '@/lib/content';
import {marketingTiers,advertising,offersFor} from '@/lib/offers';
export const metadata:Metadata={alternates:{canonical:'/'}};
export default function Page(){
 const data={"@context":"https://schema.org","@type":"ProfessionalService",name:business.name,areaServed:[{"@type":"Country",name:"Argentina"},{"@type":"City",name:"Río Grande, Tierra del Fuego"}],url:"https://www.lucberdigital.com/",telephone:"+54 9 2964 541181",email:business.email,founder:{"@type":"Person",name:"Nicolás Luciuk",url:business.portfolio},hasOfferCatalog:{"@type":"OfferCatalog",name:"Desarrollo web y marketing digital",itemListElement:[...[...offersFor('web'),...offersFor('web',false,true)].map(p=>({"@type":"Offer",priceCurrency:"ARS",price:p.price,itemOffered:{"@type":"Service",name:p.name}})),...marketingTiers.map(p=>({"@type":"Offer",priceCurrency:"ARS",priceSpecification:{"@type":"UnitPriceSpecification",price:p.price,priceCurrency:"ARS",unitText:"mes"},itemOffered:{"@type":"Service",name:"Marketing "+p.name}})),{"@type":"Offer",priceSpecification:{"@type":"UnitPriceSpecification",price:advertising.price,priceCurrency:"ARS",unitText:"mes"},itemOffered:{"@type":"Service",name:"Gestión de Meta Ads"}}]}};
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data)}}/><Home/><LucberChat/></>
}

