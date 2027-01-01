import {ArrowUpRight,Utensils, Dumbbell, House, ShoppingBag, BriefcaseBusiness, Rocket} from 'lucide-react';
import {industryHref} from '@/lib/industry-pages';
const industries=[
 {name:'Gastronomía',description:'Menú digital, presentación y pedidos por WhatsApp. Reservas según alcance.',icon:Utensils,offer:'landing',tag:'Landing'},
 {name:'Gimnasios',description:'Planes, consultas de nuevos socios y seguimiento comercial.',icon:Dumbbell,offer:'landing-crm',tag:'Web + CRM'},
 {name:'Inmobiliarias',description:'Propiedades editables, fotos, precios y gestión de interesados.',icon:House,offer:'cms-crm',tag:'CMS + CRM'},
 {name:'Comercios',description:'Catálogo online, carrito y una experiencia de compra a medida.',icon:ShoppingBag,offer:'commerce',tag:'E-commerce'},
 {name:'Profesionales',description:'Mostrá tus servicios y recibí consultas. Turnos según alcance.',icon:BriefcaseBusiness,offer:'landing',tag:'Landing'},
 {name:'Emprendimientos',description:'Presencia digital y contenido para dar el próximo paso.',icon:Rocket,offer:'pack-landing',tag:'Web + marketing'},
] as const;
export default function IndustrySolutions(){return <section className="industry-section" id="rubros"><div className="shell">
 <div className="section-label"><span/> SEGÚN TU NEGOCIO</div><div className="heading-row"><h2>Tu rubro.<br/><em>Tu próximo paso.</em></h2><p>No necesitás conocer la tecnología. Elegí el tipo de negocio y explorá una propuesta inicial.</p></div>
 <div className="industry-grid">{industries.map(({name,description,icon:Icon,offer,tag})=><a href={industryHref(name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase())} className="industry-card" key={name}><div className="industry-card-top"><span className="industry-icon"><Icon size={23} strokeWidth={1.65}/></span><ArrowUpRight size={19}/></div><div><h3>{name}</h3><p>{description}</p></div><span className="industry-tag">{tag}</span></a>)}</div>
 <p className="industry-note"><a href="/soluciones/rio-grande/">Diseño web en Río Grande y Tierra del Fuego.</a> ¿Tu negocio es diferente? <a href="#cotizador">Armá una propuesta a medida.</a> Las integraciones especiales se cotizan por separado.</p>
 </div></section>}

