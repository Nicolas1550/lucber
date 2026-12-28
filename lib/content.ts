export const business = {
  name: 'Lucber Digital',
  whatsapp: '5492964541181',
  displayPhone: '+54 2964 54-1181',
  email: 'lnicolas62@yahoo.com',
  portfolio: 'https://portafolio-web-phi-five.vercel.app/',
  location: 'Río Grande, Tierra del Fuego · Argentina',
  socials: {
    instagram: 'https://www.instagram.com/lucberdigital/',
    tiktok: 'https://www.tiktok.com/@niko_lkl',
    facebook: 'https://www.facebook.com/profile.php?id=100067589783207',
  },
};
export const money = (n:number) => new Intl.NumberFormat('es-AR', { style:'currency',currency:'ARS',maximumFractionDigits:0 }).format(n);
export const wa = (message: string) => 'https://wa.me/'+business.whatsapp+'?text='+encodeURIComponent(message);
export const plans = [
 { id:'landing', name:'Landing Page', price:39000, label:'Presencia digital', description:'Una página que convierte tu oferta en una experiencia clara y orientada a consultas.', features:['Diseño a medida','Adaptación a celulares y tablets','Presentación comercial de tus servicios','WhatsApp y llamados a la acción','Optimización SEO inicial'], use:'Ideal para profesionales, servicios y emprendimientos.' },
 { id:'cms', name:'Landing + CMS',price:79000,label:'Autonomía digital',description:'Una web que podés actualizar sin depender de un desarrollador.',features:['Todo lo de una landing','Panel de administración de contenido','Edición de textos e imágenes','Gestión de publicaciones o contenido','Estructura preparada para crecer'],use:'Ideal para negocios con contenido que cambia regularmente.' },
 { id:'commerce',name:'E-commerce',price:120000,label:'Venta online',description:'Tu catálogo convertido en una tienda online con experiencia de compra.',features:['Catálogo y fichas de productos','Carrito de compras','Gestión de productos','Diseño responsive','Medios de pago según el alcance'],use:'Ideal para comercios y marcas que buscan vender online.' }
] as const;
export const projects = [
 { slug:'speed', name:'SPEED', subtitle:'Unlimited', type:'Landing Page',kind:'Concepto personal',image:'/assets/speed.webp', alt:'Captura de la landing SPEED Unlimited',color:'#a8c5ff',background:'#283849', description:'Una experiencia de producto que convierte el scroll en una narrativa visual. Experimentación con animaciones 3D, composición y dirección de arte.', features:['Narrativa de producto','Animación de scroll','Next.js · GSAP · Three.js'], href:'https://speedv2-7rrl.vercel.app/',demo:false, note:'Concepto creativo independiente; no afiliado a la marca.' },
 { slug:'botic',name:'Botic',subtitle:'Partners',type:'Landing + CMS',kind:'Experiencia profesional',image:'/assets/boticpartners.webp',alt:'Captura de Botic Partners',color:'#c1e4c9',background:'#394e42',description:'Desarrollo frontend y gestión de contenido escalable con componentes reutilizables, integración de CMS y mejoras de SEO y rendimiento.',features:['Contenido autoadministrable','Componentes reutilizables','Next.js · Payload CMS'],href:'https://boticpartners.com/',demo:false,note:'Participación de Nicolás Luciuk como Full Stack Developer.' },
 { slug:'north',name:'NØRTH',subtitle:'Store',type:'E-commerce',kind:'Demo original',image:'/assets/north-campaign.webp',alt:'Editorial de moda de NØRTH',color:'#f3ddbc',background:'#514a43',description:'Una tienda conceptual de streetwear con estética editorial, catálogo filtrable, variantes y un recorrido de compra interactivo.',features:['Catálogo y filtros','Variantes y carrito','Checkout simulado'],href:'/demos/north/',demo:true,note:'Proyecto conceptual; no realiza ventas ni cobros reales.' }
] as const;
export const faq = [
 ['¿Qué diferencia hay entre una landing y una landing con CMS?','Una landing presenta tu oferta y orienta a las personas hacia una acción. Con CMS, además podés modificar textos, imágenes y otros contenidos desde un panel, sin editar código.'],
 ['¿Puedo vender directamente desde mi página?','Sí. El e-commerce incluye una experiencia de catálogo y carrito. Las integraciones de pagos y otras funcionalidades se definen según el alcance acordado.'],
 ['¿El precio incluye dominio, hosting y mantenimiento?','Lo confirmamos antes de iniciar, en la propuesta comercial. El precio de cada servicio corresponde al desarrollo según el alcance acordado.'],
 ['¿La página funciona en celulares?','Sí. Diseñamos la experiencia para celulares, tablets y computadoras.'],
 ['¿Cuánto tiempo demora el desarrollo?','Depende de la solución, el alcance y el contenido disponible. Te confirmamos un plazo antes de comenzar.'],
 ['¿Cómo puedo iniciar mi proyecto?','Elegí una solución y contanos tu idea por WhatsApp. Definimos juntos los objetivos, el alcance y los siguientes pasos.']
];
