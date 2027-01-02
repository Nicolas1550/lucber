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
 { id:'commerce',name:'E-commerce',price:120000,label:'Venta online',description:'Tu catálogo convertido en una tienda online con experiencia de compra.',features:['Catálogo y fichas de productos','Carrito de compras','Gestión de productos','Diseño responsive','Mercado Pago y pedidos por WhatsApp según alcance'],use:'Ideal para comercios y marcas que buscan vender online.' }
] as const;
export const projects = [
 { slug:'veta', name:'VETA', subtitle:'Casa', type:'E-commerce',kind:'Demo original',image:'/assets/stores/veta/hero.webp', alt:'Living moderno y objetos de diseño de VETA Casa',color:'#e9dbb9',background:'#726e55', description:'Una experiencia de decoración con estética editorial, objetos interactivos dentro de un ambiente y combinaciones personalizables.',features:['Ambientes interactivos','Favoritos y combinaciones','Carrito y pago simulado'],href:'/demos/veta/',demo:true,note:'Tienda conceptual: no realiza ventas, cobros ni envíos reales.' },
 { slug:'botic',name:'Botic',subtitle:'Partners',type:'Landing + CMS',kind:'Experiencia profesional',image:'/assets/boticpartners.webp',alt:'Captura de Botic Partners',color:'#c1e4c9',background:'#394e42',description:'Desarrollo frontend y gestión de contenido escalable con componentes reutilizables, integración de CMS y mejoras de SEO y rendimiento.',features:['Contenido autoadministrable','Componentes reutilizables','Next.js · Payload CMS'],href:'https://boticpartners.com/',demo:false,note:'Participación de Nicolás Luciuk como Full Stack Developer.' },
 { slug:'pulso',name:'PULSO',subtitle:'Tech',type:'E-commerce',kind:'Demo original',image:'/assets/stores/pulso/hero.webp',alt:'Auriculares y accesorios de tecnología con iluminación azul de PULSO',color:'#a7baff',background:'#27385d',description:'Una tienda de accesorios con campaña visual inmersiva y un configurador de setup que permite combinar productos y calcular el total al instante.',features:['Configurador de setup','Favoritos y filtros','Carrito y pago simulado'],href:'/demos/pulso/',demo:true,note:'Tienda conceptual: no realiza ventas, cobros ni envíos reales.' },
 { slug:'arista',name:'ARISTA',subtitle:'Studio',type:'Landing editorial',kind:'Demo original',image:'/assets/showcase/arista.webp',alt:'Residencia de hormigón y madera integrada al paisaje patagónico',color:'#d9c3a4',background:'#5d5145',description:'Un estudio de arquitectura con galería de obras, comparador de renovación, configurador de diseño, estimador de honorarios y brief descargable.',features:['Configurador y cotizador','Antes y después','Brief PDF y agenda demo'],href:'/demos/arista/',demo:true,note:'Estudio conceptual: las consultas son simuladas y no se envían.' },
 { slug:'austral',name:'AUSTRAL',subtitle:'Lodge',type:'Web de reservas',kind:'Demo original',image:'/assets/showcase/austral.webp',alt:'Lodge de diseño junto a un lago glaciar y montañas',color:'#c1d9c9',background:'#36594f',description:'Una experiencia turística inmersiva con disponibilidad simulada, comparación de refugios, mapa interactivo e itinerario con reserva en cuatro etapas.',features:['Reservas en cuatro etapas','Favoritos y comparación','Itinerario y resumen PDF'],href:'/demos/austral/',demo:true,note:'Hotel conceptual: las reservas son simuladas, sin cargos ni disponibilidad real.' },
] as const;
export const faq = [
 ['¿Qué diferencia hay entre una landing y una landing con CMS?','Una landing presenta tu oferta y orienta a las personas hacia una acción. Con CMS, además podés modificar textos, imágenes y otros contenidos desde un panel, sin editar código.'],
 ['¿Qué diferencia hay entre un CMS y un CRM?','El CMS te permite editar el contenido de tu web. El CRM integrado organiza consultas, clientes, seguimiento comercial, presupuestos y un portal básico de clientes. Podés sumarlo a cualquier desarrollo web con un pago único de implementación; alojamiento, mantenimiento e integraciones especiales se cotizan por separado.'],
 ['¿Puedo vender directamente desde mi página?','Sí. Desarrollamos catálogo, carrito e integración de pagos con Mercado Pago o pedidos por WhatsApp, según el alcance acordado. Podés probar ambas opciones en nuestras tiendas de demostración, sin cobros reales.'],
 ['¿El precio incluye dominio, hosting y mantenimiento?','Lo confirmamos antes de iniciar, en la propuesta comercial. El precio de cada servicio corresponde al desarrollo según el alcance acordado.'],
 ['¿La página funciona en celulares?','Sí. Diseñamos la experiencia para celulares, tablets y computadoras.'],
 ['¿Cuánto tiempo demora el desarrollo?','Depende de la solución, el alcance y el contenido disponible. Te confirmamos un plazo antes de comenzar.'],
 ['¿Cuántos contenidos incluyen los planes de marketing?','Ofrecemos 15, 22 o 30 contenidos originales mensuales según el plan. Las piezas pueden adaptarse y publicarse en Instagram, Facebook y TikTok.'],
 ['¿Qué pasa si contrato una web y marketing juntos?','Accedés a un descuento en el desarrollo de la web al contratar al menos 3 meses de marketing. La web se paga una sola vez y luego abonás el marketing cada mes.'],
 ['¿El presupuesto de los anuncios está incluido?','No. Nuestros honorarios cubren la gestión de Meta Ads; la inversión publicitaria se paga directamente a Meta por separado. No garantizamos ventas.'],
 ['¿Cómo puedo iniciar mi proyecto?','Elegí una solución y contanos tu idea por WhatsApp. Definimos juntos los objetivos, el alcance y los siguientes pasos.']
];
