'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ShoppingBag,Search,Plus,Minus,X,Trash2,Check,ChevronDown,MessageCircle,Wallet,ShieldCheck,CheckCircle2,Copy,Headphones,Keyboard,Lamp,Armchair,Leaf,Cable,SlidersHorizontal} from 'lucide-react';
import {stores,type Product} from '@/lib/demo-stores';
import {CurrencySwitch,CurrencyNote,useCurrency} from './CurrencyProvider';
import {wa} from '@/lib/content';

type CartLine = { id: string; variant: string; qty: number };
type Panel = 'product'|'cart'|'payment'|'whatsapp'|'success'|null;
type Sort = 'featured'|'price-asc'|'price-desc'|'name';
const qtyLimit=99;
const iconMap = { 'Decoración':Leaf,'Iluminación':Lamp,'Muebles':Armchair,'Textiles':Leaf,'Audio':Headphones,'Periféricos':Keyboard,'Accesorios':Cable };
const isValidSort=(v:string):v is Sort=>['featured','price-asc','price-desc','name'].includes(v);

export default function DemoStore({shop}:{shop:'veta'|'pulso'}){
 const {price,currency,note}=useCurrency();
 const config=stores[shop], storageKey='lucber-demo-cart-'+shop;
 const [category,setCategory]=useState('Todos');
 const [query,setQuery]=useState(''),[sort,setSort]=useState<Sort>('featured');
 const [cart,setCart]=useState<CartLine[]>([]),[loaded,setLoaded]=useState(false);
 const [panel,setPanel]=useState<Panel>(null),[selected,setSelected]=useState<Product|null>(null);
 const [variant,setVariant]=useState(''),[quantity,setQuantity]=useState(1);
 const [toast,setToast]=useState(''),[copied,setCopied]=useState(false),[confirmedTotal,setConfirmedTotal]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null),searchRef=useRef<HTMLInputElement>(null),messageRef=useRef<HTMLTextAreaElement>(null);
 const toastTimer=useRef<number>(0);
 useEffect(()=>{
  try {
   const data=JSON.parse(localStorage.getItem(storageKey)||'[]');
   if(Array.isArray(data))setCart(data.filter((line:CartLine)=>line&&config.products.some(p=>p.id===line.id&&p.variants.includes(line.variant))&&Number.isInteger(line.qty)&&line.qty>0&&line.qty<=qtyLimit));
  }catch{}
  setLoaded(true);
  return()=>window.clearTimeout(toastTimer.current);
 },[storageKey,config.products]);
 useEffect(()=>{if(loaded)try{localStorage.setItem(storageKey,JSON.stringify(cart))}catch{}},[cart,loaded,storageKey]);
 useEffect(()=>{
  const d=dialog.current;if(!d)return;
  if(panel&&!d.open)d.showModal();
  if(!panel&&d.open)d.close();
  if(panel){const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=old}}
 },[panel]);
 const visible=useMemo(()=>{
  const q=query.trim().toLocaleLowerCase('es-AR');
  const list=config.products.filter(p=>(category==='Todos'||p.category===category)&&(!q||[p.name,p.category,p.detail].some(t=>t.toLocaleLowerCase('es-AR').includes(q))));
  if(sort==='price-asc')list.sort((a,b)=>a.price-b.price);
  if(sort==='price-desc')list.sort((a,b)=>b.price-a.price);
  if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'es'));
  return list;
 },[config.products,category,query,sort]);
 const lines=cart.flatMap(l=>{const p=config.products.find(x=>x.id===l.id);return p?[{...l,product:p}]:[]});
 const count=lines.reduce((sum,l)=>sum+l.qty,0),total=lines.reduce((sum,l)=>sum+l.qty*l.product.price,0);
 const cartMessage=['Hola, quisiera consultar por el siguiente pedido de demostración de '+(shop==='veta'?'VETA Casa':'PULSO Tech')+':',...lines.map(l=>'• '+l.qty+' × '+l.product.name+' ('+l.variant+') — '+price(l.product.price*l.qty)),'Total de ejemplo: '+price(total),currency==='USD'?note:'','Este mensaje es una simulación de Lucber Digital. No constituye un pedido real.'].filter(Boolean).join('\n');
 function showToast(text:string){setToast(text);window.clearTimeout(toastTimer.current);toastTimer.current=window.setTimeout(()=>setToast(''),3300)}
 function choose(p:Product){setSelected(p);setVariant(p.variants[0]);setQuantity(1);setPanel('product')}
 function add(p:Product,v:string,n=1){
  setCart(old=>{const found=old.find(l=>l.id===p.id&&l.variant===v);return found?old.map(l=>l===found?{...l,qty:Math.min(qtyLimit,l.qty+n)}:l):[...old,{id:p.id,variant:v,qty:Math.min(qtyLimit,n)}]});
  showToast(p.name+' agregado al carrito');
 }
 function change(id:string,v:string,delta:number){setCart(old=>old.map(l=>l.id===id&&l.variant===v?{...l,qty:Math.min(qtyLimit,l.qty+delta)}:l).filter(l=>l.qty>0))}
 function remove(id:string,v:string){setCart(old=>old.filter(l=>l.id!==id||l.variant!==v))}
 function browse(cat='Todos'){setCategory(cat);setQuery('');document.getElementById('catalogo')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})}
 function complete(){setConfirmedTotal(total);setCart([]);setPanel('success')}
 async function copyMessage(){try{await navigator.clipboard.writeText(cartMessage);setCopied(true)}catch{messageRef.current?.focus();messageRef.current?.select();try{setCopied(document.execCommand('copy'))}catch{setCopied(false)}}}
 const close=()=>setPanel(null);
 return <div className={'demo-shop '+shop} id="tienda">
  <div className="ds-ribbon"><a href="/#proyectos"><ArrowLeft size={15}/> Lucber Digital</a><span><span className="ds-demo-dot"/> Tienda de demostración · sin ventas reales</span><a className="ds-ribbon-cta" href={wa('Hola Lucber Digital, probé la demo '+(shop==='veta'?'VETA Casa':'PULSO Tech')+' y quiero consultar por mi propia tienda online.')} target="_blank" rel="noopener noreferrer">Quiero una tienda así</a></div>
  <header className="ds-header">
   <a className="ds-brand" href="#tienda" aria-label={'Inicio '+(shop==='veta'?'VETA Casa':'PULSO Tech')}>{shop==='pulso'&&<span className="ds-pulse-mark" aria-hidden="true"/>}<b>{config.brand}</b><span>{config.descriptor}</span></a>
   <nav aria-label="Navegación de la tienda"><button onClick={()=>browse()}>Catálogo</button>{config.categories.slice(0,3).map(cat=><button key={cat} onClick={()=>browse(cat)}>{cat}</button>)}</nav>
   <div className="ds-header-actions"><CurrencySwitch/><button aria-label="Buscar productos" className="ds-icon" onClick={()=>{document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'});searchRef.current?.focus({preventScroll:true})}}><Search size={22}/></button><button className="ds-cart-btn" aria-label={'Abrir carrito, '+count+' productos'} onClick={()=>setPanel('cart')}><ShoppingBag size={21}/><span>Carrito</span><b>{count}</b></button></div>
  </header>
  <main>
   <section className="ds-hero">
    <div className="ds-hero-image"><img src={config.hero} alt={config.heroAlt} fetchPriority="high"/></div>
    <div className="ds-hero-content"><p className="ds-hero-label">{shop==='veta'?'Diseño para el día a día':'Tu espacio digital'}</p><h1>{config.title[0]}<em>{config.title[1]}</em></h1><p>{config.description}</p><button className="ds-primary" onClick={()=>browse()}>{shop==='veta'?'Explorar colección':'Explorar productos'}</button></div>
    <div className="ds-hero-caption">{shop==='veta'?'Calma, materia y forma.':'Audio · periféricos · accesorios'}</div>
   </section>
   <div className="ds-category-strip"><div className="ds-wrap">{config.categories.map(cat=>{const Icon=iconMap[cat as keyof typeof iconMap];return <button onClick={()=>browse(cat)} key={cat}><Icon size={22}/><span>{cat}</span></button>})}</div></div>
   <section className="ds-catalog ds-wrap" id="catalogo">
    <div className="ds-catalog-title"><div><h2>{config.collection}</h2><p>{config.intro}</p></div><span>{visible.length} {visible.length===1?'producto':'productos'} · precios en {currency}</span></div>
    <CurrencyNote/>
    <div className="ds-toolbar">
     <div className="ds-filters" role="group" aria-label="Filtrar por categoría">{['Todos',...config.categories].map(cat=><button className={category===cat?'ds-filter-active':''} aria-pressed={category===cat} onClick={()=>setCategory(cat)} key={cat}>{cat}</button>)}</div>
     <div className="ds-controls"><label className="ds-search"><Search size={19}/><input ref={searchRef} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar productos" aria-label="Buscar productos"/>{query&&<button aria-label="Borrar búsqueda" onClick={()=>setQuery('')}><X size={16}/></button>}</label><label className="ds-sort"><SlidersHorizontal size={17}/><select value={sort} aria-label="Ordenar productos" onChange={e=>{if(isValidSort(e.target.value))setSort(e.target.value)}}><option value="featured">Destacados</option><option value="price-asc">Menor precio</option><option value="price-desc">Mayor precio</option><option value="name">Nombre A–Z</option></select><ChevronDown size={15}/></label></div>
    </div>
    {visible.length?<div className="ds-products">{visible.map(p=><article className="ds-product" key={p.id}>
     <button className="ds-product-image" aria-label={'Ver detalles de '+p.name} onClick={()=>choose(p)}><img loading="lazy" src={p.image} alt={p.name}/></button>
     <div className="ds-product-info"><span className="ds-category">{p.category}</span><button className="ds-product-name" onClick={()=>choose(p)}>{p.name}</button><div className="ds-product-price"><b>{price(p.price)}</b><button className="ds-quick" onClick={()=>choose(p)} aria-label={'Elegir '+p.name}><Plus size={21}/><span>Elegir</span></button></div></div>
    </article>)}</div>:<div className="ds-empty"><Search size={32}/><h3>No encontramos productos</h3><p>Probá otra búsqueda o mirá todo el catálogo.</p><button className="ds-outline" onClick={()=>{setCategory('Todos');setQuery('')}}>Ver todos los productos</button></div>}
   </section>
   <section className="ds-feature ds-wrap"><img src={config.hero} alt={config.heroAlt} loading="lazy"/><div><h2>{config.closing}</h2><p>{config.closingText}</p><button className="ds-outline" onClick={()=>browse()}>Volver al catálogo</button></div></section>
   <section className="ds-developer"><div className="ds-wrap"><div><p className="ds-label">Desarrollado por Lucber Digital</p><h2>Imaginá tu propia tienda así.</h2><p>Catálogo, carrito e integración con Mercado Pago o WhatsApp, según el alcance de tu negocio.</p></div><a className="ds-primary" href={wa('Hola Lucber Digital, probé '+(shop==='veta'?'VETA Casa':'PULSO Tech')+' y me interesa desarrollar un e-commerce con carrito y medios de pago.')} target="_blank" rel="noopener noreferrer"><MessageCircle size={20}/> Consultar por mi e-commerce</a></div></section>
  </main>
  <footer className="ds-footer ds-wrap"><div><b>{config.brand}</b><p>Marca ficticia · Demo desarrollada por Lucber Digital.</p></div><a href="/#proyectos">Volver al portfolio</a><span>Sin pedidos, pagos ni envíos reales.</span></footer>

  <div className={'ds-toast '+(toast?'ds-toast-visible':'')} role="status" aria-live="polite">{toast&&<><CheckCircle2 size={20}/><span>{toast}</span><button onClick={()=>{setPanel('cart');setToast('')}}>Ver carrito</button></>}</div>
  <dialog ref={dialog} className={'ds-dialog '+(panel==='cart'||panel==='payment'||panel==='whatsapp'||panel==='success'?'ds-drawer':'ds-product-dialog')} aria-labelledby="ds-dialog-title" onCancel={e=>{e.preventDefault();close()}} onClose={()=>setPanel(null)} onClick={e=>{if(e.currentTarget===e.target)close()}}>
   {panel&&<div className="ds-dialog-inner"><div className="ds-dialog-top"><span>Demostración · sin pagos reales</span><button className="ds-icon" onClick={close} aria-label="Cerrar"><X size={24}/></button></div>
   {panel==='product'&&selected&&<div className="ds-detail"><img src={selected.image} alt={selected.name}/><div className="ds-detail-content"><span className="ds-category">{selected.category}</span><h2 id="ds-dialog-title">{selected.name}</h2><b className="ds-detail-price">{price(selected.price)}</b><p>{selected.detail}</p><div><label className="ds-label">Variante: {variant}</label><div className="ds-variants">{selected.variants.map(v=><button key={v} aria-pressed={variant===v} className={variant===v?'active':''} onClick={()=>setVariant(v)}>{v}</button>)}</div></div><div className="ds-detail-quantity"><span>Cantidad</span><div className="ds-qty"><button onClick={()=>setQuantity(q=>Math.max(1,q-1))} disabled={quantity===1} aria-label="Disminuir cantidad"><Minus size={16}/></button><b>{quantity}</b><button onClick={()=>setQuantity(q=>Math.min(q+1,qtyLimit))} disabled={quantity===qtyLimit} aria-label="Aumentar cantidad"><Plus size={16}/></button></div></div><button className="ds-primary" onClick={()=>{add(selected,variant,quantity);setPanel('cart')}}><ShoppingBag size={19}/> Agregar al carrito · {price(selected.price*quantity)}</button></div></div>}
   {panel==='cart'&&<><h2 id="ds-dialog-title">Tu carrito <small>({count})</small></h2>{lines.length?<><div className="ds-cart-lines">{lines.map(l=><article className="ds-line" key={l.id+'-'+l.variant}><img src={l.product.image} alt={l.product.name}/><div><b>{l.product.name}</b><small>{l.variant}</small><strong>{price(l.product.price*l.qty)}</strong><div className="ds-qty"><button aria-label={'Quitar una unidad de '+l.product.name} onClick={()=>change(l.id,l.variant,-1)}><Minus size={15}/></button><b>{l.qty}</b><button aria-label={'Agregar una unidad de '+l.product.name} onClick={()=>change(l.id,l.variant,1)} disabled={l.qty>=qtyLimit}><Plus size={15}/></button></div></div><button aria-label={'Eliminar '+l.product.name} className="ds-delete" onClick={()=>remove(l.id,l.variant)}><Trash2 size={19}/></button></article>)}</div><div className="ds-cart-summary"><div><span>Subtotal</span><b>{price(total)}</b></div><div><span>Envío</span><span>No se calcula (demo)</span></div><div className="ds-total"><span>Total de ejemplo</span><b>{price(total)}</b></div></div><div className="ds-checkout-buttons"><button className="ds-mp" onClick={()=>setPanel('payment')}><Wallet size={20}/> Pagar con Mercado Pago <small>Demo</small></button><button className="ds-wa" onClick={()=>{setCopied(false);setPanel('whatsapp')}}><MessageCircle size={20}/> Comprar por WhatsApp <small>Demo</small></button></div><p className="ds-safe"><ShieldCheck size={17}/> No se cobra dinero ni se envía un pedido.</p></>:<div className="ds-empty ds-empty-cart"><ShoppingBag size={42}/><h3>Tu carrito está vacío</h3><p>Elegí los productos que te gusten para probar el recorrido de compra.</p><button className="ds-primary" onClick={()=>{close();browse()}}>Explorar catálogo</button></div>}</>}
   {panel==='payment'&&<><button className="ds-back" onClick={()=>setPanel('cart')}><ArrowLeft size={16}/> Volver al carrito</button><div className="ds-pay-content"><div className="ds-pay-icon"><Wallet size={32}/></div><h2 id="ds-dialog-title">Mercado Pago</h2><p>Visualizá cómo funcionaría el pago integrado. No estás ingresando a Mercado Pago real.</p><div className="ds-payment-total"><span>Total a pagar (simulado)</span><strong>{price(total)}</strong></div><div className="ds-pay-row"><ShieldCheck size={22}/><span>Entorno de demostración. No se solicitan datos de tarjeta ni credenciales.</span></div><button className="ds-mp" onClick={complete}><Check size={20}/> Simular pago aprobado</button><button className="ds-outline" onClick={()=>setPanel('cart')}>Cancelar</button></div></>}
   {panel==='whatsapp'&&<><button className="ds-back" onClick={()=>setPanel('cart')}><ArrowLeft size={16}/> Volver al carrito</button><h2 id="ds-dialog-title">Compra por WhatsApp</h2><p className="ds-panel-description">Así se prepara automáticamente un mensaje con el detalle del carrito. Esta demo no envía un pedido.</p><label className="ds-label" htmlFor="demo-message">Vista previa del mensaje</label><textarea id="demo-message" ref={messageRef} className="ds-message" readOnly value={cartMessage} rows={9}/><button className="ds-wa" onClick={copyMessage}>{copied?<Check size={20}/>:<Copy size={20}/>} {copied?'Mensaje copiado':'Copiar mensaje de prueba'}</button><a className="ds-outline" href={wa('Hola Lucber Digital, probé la demo '+(shop==='veta'?'VETA Casa':'PULSO Tech')+' y quiero consultar por implementar pedidos por WhatsApp en mi tienda.')} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/> Consultar por una tienda real</a><p className="ds-safe"><ShieldCheck size={17}/> La consulta va a Lucber Digital, no a una tienda ficticia.</p></>}
   {panel==='success'&&<div className="ds-pay-content ds-success"><div className="ds-pay-icon"><CheckCircle2 size={40}/></div><h2 id="ds-dialog-title">¡Pago simulado!</h2><p>El recorrido de compra finalizó correctamente.</p><div className="ds-payment-total"><span>Importe de demostración</span><strong>{price(confirmedTotal)}</strong></div><p>No se realizó ningún cobro ni se generó un pedido real.</p><button className="ds-primary" onClick={()=>{close();browse()}}>Seguir explorando</button></div>}
   </div>}
  </dialog>
 </div>
}
