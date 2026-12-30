'use client';

import {useState} from 'react';
import {ArrowDownRight, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Plus, ShoppingBag} from 'lucide-react';
import {type Product,type ShopConfig} from '@/lib/demo-stores';
import {useCurrency} from './CurrencyProvider';

type Shop = ShopConfig['id'];
type Props = {config:ShopConfig; choose:(product:Product)=>void; browse:(category?:string)=>void};
const find = (config:ShopConfig,id:string) => config.products.find(p=>p.id===id)!;
const smoothScroll = (id:string) => document.getElementById(id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});

const hotspots = [
 {id:'lampara',x:37,y:42,label:'Luz cálida'},
 {id:'mesa',x:41,y:70,label:'Madera natural'},
 {id:'manta',x:79,y:74,label:'Textura suave'},
];

export function DemoHero({config,choose,browse}:Props){
 const {price}=useCurrency();
 const [spot,setSpot]=useState('lampara');
 const [slide,setSlide]=useState(0);
 const slides=['auriculares','teclado','mouse'];
 const product=find(config,config.id==='veta'?spot:slides[slide]);
 if(config.id==='veta')return <section className="vx-hero ds-wrap" aria-labelledby="vx-hero-title">
  <div className="vx-hero-copy">
   <div className="vx-eyebrow"><span/> Colección casa</div>
   <h1 id="vx-hero-title">Habitar<br/> <i>con calma.</i></h1>
   <p>Objetos que invitan a bajar el ritmo. Materiales honestos, texturas suaves y formas que hacen de tu casa un lugar propio.</p>
   <div className="vx-hero-actions"><button className="ds-primary" onClick={()=>browse()}>Descubrir colección <ArrowUpRight size={18}/></button><button className="vx-text-link" onClick={()=>smoothScroll('combinaciones')}>Inspiración para tu casa <ArrowDownRight size={15}/></button></div>
   <div className="vx-materials"><span className="vx-swatches" aria-hidden="true"><i/><i/><i/></span><span>Tonos tierra · fibras · madera</span></div>
  </div>
  <div className="vx-hero-visual">
   <div className="vx-photo-stage"><img className="vx-hero-photo" src={config.hero} alt={config.heroAlt} fetchPriority="high"/>
   {hotspots.map(s=><button key={s.id} style={{left:s.x+'%',top:s.y+'%'}} className={'vx-hotspot '+(spot===s.id?'active':'')} aria-label={'Explorar '+find(config,s.id).name} aria-pressed={spot===s.id} onClick={()=>setSpot(s.id)}><Plus size={18}/><span>{s.label}</span></button>)}</div>
   <button className="vx-hero-product" onClick={()=>choose(product)}><img src={product.image} alt=""/><span><small>EN ESTE AMBIENTE</small><b>{product.name}</b><span>{price(product.price)}</span></span><ArrowUpRight size={20}/></button>
   <div className="vx-mobile-spots" role="group" aria-label="Objetos del ambiente">{hotspots.map(s=><button key={s.id} aria-pressed={spot===s.id} onClick={()=>setSpot(s.id)}>{find(config,s.id).name}</button>)}</div>
  </div>
 </section>;
 return <section className="px-hero ds-wrap" aria-labelledby="px-hero-title">
  <div className="px-hero-image"><img src={config.hero} alt={config.heroAlt} fetchPriority="high"/></div>
  <div className="px-hero-copy">
   <div className="px-eyebrow"><span/> TECNOLOGÍA A TU RITMO</div>
   <h1 id="px-hero-title">Tu setup.<br/><em>Otro nivel.</em></h1>
   <p>Más que accesorios. Equipá tu espacio para crear, jugar y trabajar a tu manera.</p>
   <div className="px-hero-actions"><button className="ds-primary" onClick={()=>browse()}>Explorar productos <ArrowUpRight size={19}/></button><button className="px-secondary" onClick={()=>smoothScroll('combinaciones')}>Armá tu setup <ArrowRight size={18}/></button></div>
  </div>
  <div className="px-hero-selection">
   <div className="px-selection-top"><span>EN FOCO</span><div><button aria-label="Producto destacado anterior" onClick={()=>setSlide(s=>(s+slides.length-1)%slides.length)}><ChevronLeft size={19}/></button><button aria-label="Producto destacado siguiente" onClick={()=>setSlide(s=>(s+1)%slides.length)}><ChevronRight size={19}/></button></div></div>
   <button className="px-hero-product" onClick={()=>choose(product)} key={product.id}><img src={product.image} alt=""/><span><small>{product.category}</small><b>{product.name}</b><span>{price(product.price)}</span></span><ArrowUpRight size={20}/></button>
   <div className="px-indicators" role="group" aria-label="Productos destacados">{slides.map((id,i)=><button key={id} aria-label={find(config,id).name} aria-pressed={slide===i} onClick={()=>setSlide(i)}/>)}</div>
  </div>
 </section>;
}

type Preset={name:string;description:string;ids:string[]};
const presets:Record<Shop,Preset[]>={
 veta:[
  {name:'Rincón de calma',description:'Una luz suave, madera y fibras naturales para un momento de descanso.',ids:['lampara','mesa','manta']},
  {name:'Detalles naturales',description:'Cerámica, tonos arena y acentos de oliva para transformar un espacio.',ids:['vasija','bandeja','almohadon']},
  {name:'Luz & textura',description:'Un contraste cálido de iluminación, textura y confort.',ids:['lampara','almohadon','manta']},
 ],
 pulso:[
  {name:'Focus',description:'Concentrate sin perder comodidad: un escritorio listo para trabajar.',ids:['auriculares','soporte','mouse']},
  {name:'Creator',description:'Más espacio, conexiones y control para tu flujo creativo.',ids:['teclado','hub','soporte']},
  {name:'Play',description:'Sonido, precisión y control para tu próximo nivel de juego.',ids:['auriculares','teclado','mouse']},
 ],
};

export function DemoComposer({config,choose,addBundle}:{config:ShopConfig;choose:(product:Product)=>void;addBundle:(items:Product[])=>void}){
 const {price}=useCurrency();
 const [active,setActive]=useState(0);
 const options=presets[config.id],preset=options[active],items=preset.ids.map(id=>find(config,id));
 const [excluded,setExcluded]=useState<string[]>([]);
 const selected=items.filter(p=>!excluded.includes(p.id));
 const total=selected.reduce((acc,p)=>acc+p.price,0);
 const isVeta=config.id==='veta';
 return <section className="dx-composer ds-wrap" id="combinaciones">
  <div className="dx-composer-intro">
   <span className="dx-kicker">{isVeta?'Encontrá tu estilo':'Setup builder'}</span>
   <h2>{isVeta?<>Un espacio<br/><i>más tuyo.</i></>:<>Armá tu setup.<br/><em>A tu medida.</em></>}</h2>
   <p>{isVeta?'Tres formas de combinar tus objetos favoritos. Elegí el ambiente y personalizá la selección.':'Elegí un perfil y ajustá tu combinación de accesorios. El total se actualiza en tiempo real.'}</p>
   <div className="dx-preset-list" role="group" aria-label={isVeta?'Elegir ambiente':'Elegir tipo de setup'}>{options.map((p,i)=><button key={p.name} aria-pressed={active===i} onClick={()=>{setActive(i);setExcluded([])}}><span>{p.name}</span>{active===i?<Check size={18}/>:<ArrowRight size={17}/>}</button>)}</div>
  </div>
  <div className="dx-composer-panel">
   <div className="dx-composer-heading"><div><h3>{preset.name}</h3><p>{preset.description}</p></div><span>{selected.length}/{items.length} seleccionados</span></div>
   <div className="dx-composer-products" key={active}>{items.map(p=>{const included=!excluded.includes(p.id);return <article key={p.id} className={!included?'dx-omitted':''}>
    <div className="dx-composer-image"><button className="dx-composer-photo" aria-label={'Ver detalles de '+p.name} onClick={()=>choose(p)}><img src={p.image} alt={p.name} loading="lazy"/></button><button className="dx-pick" aria-pressed={included} aria-label={(included?'Quitar ':'Incluir ')+p.name+' de la combinación'} onClick={()=>setExcluded(old=>included?[...old,p.id]:old.filter(id=>id!==p.id))}>{included?<Check size={18}/>:<Plus size={18}/>}</button></div>
    <button className="dx-composer-name" onClick={()=>choose(p)}>{p.name}</button><span>{price(p.price)}</span>
   </article>})}</div>
   <div className="dx-composer-total"><div><span>Total de la selección</span><strong>{price(total)}</strong></div><button className="ds-primary" disabled={!selected.length} onClick={()=>addBundle(selected)}><ShoppingBag size={19}/> Agregar {selected.length===1?'producto':'selección'} <ArrowRight size={17}/></button></div>
  </div>
 </section>;
}
