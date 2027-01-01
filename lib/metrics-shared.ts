import {industryPages,industryHref} from './industry-pages';
export const pages=[...industryPages.map(s=>industryHref(s.slug).replace(/\/$/,'')),'/','/demos/veta','/demos/pulso','/demos/cms','/demos/north','/demos/marketing','/demos/crm','/servicios/landing-page','/servicios/cms','/servicios/ecommerce','/servicios/crm','/servicios/marketing','/servicios/meta-ads','/herramientas/diagnostico','/herramientas/auditoria','/proyectos/veta','/proyectos/pulso','/proyectos/botic','/proyectos/cms'] as const;
export const targets={
  diagnostic:'Diagnóstico digital',audit:'Auditoría web',marketing_demo:'Demo de marketing',crm_demo:'Demo CRM',tools:'Herramientas digitales',
  marketing:'Marketing y planes',marketing_pack:'Pack web + marketing',meta_ads:'Campañas Meta Ads',services:'Ver servicios y precios',projects:'Ver proyectos',quote:'Cotizador / personalizar',contact:'Contacto',about:'Nosotros',faq:'Preguntas frecuentes',home:'Inicio',
  whatsapp:'WhatsApp',email:'Correo',instagram:'Instagram',facebook:'Facebook',linkedin:'LinkedIn',portfolio:'Portfolio',demo:'Ver demo',case:'Ver proyecto',
  chat:'Abrir chat',chat_quote:'Solicitar presupuesto',chat_send:'Enviar consulta al chat',chat_reset:'Reiniciar chat',chat_close:'Cerrar chat',quote_send:'Enviar solicitud',
  landing:'Landing page',cms:'Web CMS',ecommerce:'Tienda online',cart:'Carrito',payment:'Medio de pago demo',menu:'Menú',other:'Otro botón / enlace'
} as const;
export type Target=keyof typeof targets;
export function publicPage(path:string){const p=path.replace(/\/+$/,'')||'/';return (pages as readonly string[]).includes(p)?p:null;}
export function classify(el:HTMLElement):Target {
  const explicit=el.dataset.track;
  if(explicit&&Object.hasOwn(targets,explicit))return explicit as Target;
  const href=el.getAttribute('href')||'', label=((el.getAttribute('aria-label')||el.textContent||'').trim().toLowerCase());
  if(/wa\.me|api\.whatsapp\.com/.test(href)||label.includes('whatsapp'))return 'whatsapp';
  if(href.startsWith('mailto:'))return 'email';
  if(/instagram\.com/.test(href))return 'instagram';
  if(/facebook\.com/.test(href))return 'facebook';
  if(/linkedin\.com/.test(href))return 'linkedin';
  if(href.startsWith('/demos/crm'))return 'crm_demo';
  if(href.startsWith('/servicios/'))return 'services';
  if(href.startsWith('/demos/'))return 'demo';
  if(href.startsWith('/proyectos/'))return 'case';
  const anchor=href.split('#')[1];
  if(anchor){const map:Record<string,Target>={marketing:'marketing',herramientas:'tools',publicidad:'meta_ads',servicios:'services',proyectos:'projects',cotizador:'quote',contacto:'contact',nosotros:'about',faq:'faq',inicio:'home'};if(Object.hasOwn(map,anchor))return map[anchor];}
  if(label.includes('mercado pago')||label.includes('pagar'))return 'payment';
  if(label.includes('carrito')||label.includes('agregar al'))return 'cart';
  if(label.includes('personalizar'))return 'quote';
  if(label.includes('landing'))return 'landing';
  if(label.includes('tienda online'))return 'ecommerce';
  if(label.includes('cms'))return 'cms';
  if(label.includes('menú'))return 'menu';
  if(label.includes('portfolio'))return 'portfolio';
  return 'other';
}

