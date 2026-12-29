export type Product = { id: string; name: string; category: string; price: number; image: string; detail: string; variants: string[]; featured?: boolean };
export type ShopConfig = { id: 'veta' | 'pulso'; brand: string; descriptor: string; title: [string,string]; description: string; hero: string; heroAlt: string; categories: string[]; collection: string; intro: string; products: Product[]; closing: string; closingText: string };
const img = (shop:string,id:string) => '/assets/stores/'+shop+'/'+id+'.webp';
export const stores: Record<'veta'|'pulso',ShopConfig> = {
 veta: {
  id:'veta', brand:'veta.',descriptor:'CASA & OBJETOS',title:['Tu casa.','Tu manera de habitar.'],
  description:'Objetos que transforman lo cotidiano. Texturas naturales, líneas simples y pequeños detalles que hacen de un espacio tu lugar.',
  hero:img('veta','hero'), heroAlt:'Living contemporáneo con sillón claro, madera natural y lámpara escultórica',
  categories:['Decoración','Iluminación','Muebles','Textiles'],collection:'Objetos para vivir mejor.',intro:'Elegí piezas que acompañen tu ritmo. Explorá y combiná tus favoritas.',
  products:[
   {id:'vasija',name:'Vasija Arena',category:'Decoración',price:34900,image:img('veta','vasija'),detail:'Cerámica de acabado mate y textura mineral. Una silueta orgánica que aporta calidez a cualquier rincón.',variants:['Arena','Crudo'],featured:true},
   {id:'lampara',name:'Lámpara Alba',category:'Iluminación',price:89900,image:img('veta','lampara'),detail:'Globo de luz suave sobre una base de madera. Perfecta para crear una atmósfera íntima en tu mesa de noche o living.',variants:['Nogal','Roble'],featured:true},
   {id:'mesa',name:'Mesa Nido',category:'Muebles',price:169900,image:img('veta','mesa'),detail:'Mesa auxiliar de inspiración escandinava, con bordes redondeados y un acabado en madera natural.',variants:['Nogal','Roble']},
   {id:'almohadon',name:'Almohadón Oliva',category:'Textiles',price:27900,image:img('veta','almohadon'),detail:'Tejido de textura suave y color natural, pensado para sumar comodidad y un detalle de color a tu sofá.',variants:['Oliva','Beige']},
   {id:'bandeja',name:'Bandeja Marea',category:'Decoración',price:24900,image:img('veta','bandeja'),detail:'Pieza de cerámica de curvas suaves. Usala para tus objetos cotidianos, llaves o accesorios.',variants:['Marfil','Arena']},
   {id:'manta',name:'Manta Bruma',category:'Textiles',price:54900,image:img('veta','manta'),detail:'Textil de aspecto liviano y tacto suave, ideal para las tardes tranquilas y los cambios de estación.',variants:['Natural','Tostado']}
  ],
  closing:'Los detalles hacen hogar.',closingText:'Una selección de piezas simples, atemporales y pensadas para convivir. Elegí tu combinación y probá cómo sería recibirla.'
 },
 pulso: {
  id:'pulso',brand:'PULSO',descriptor:'TECNOLOGÍA & ACCESORIOS',title:['Equipá tu','próximo nivel.'],
  description:'Tecnología que acompaña tus ideas. Accesorios para crear, trabajar y disfrutar con un setup a tu medida.',
  hero:img('pulso','hero'),heroAlt:'Auriculares inalámbricos y teclado mecánico en un estudio de tecnología con iluminación azul',
  categories:['Audio','Periféricos','Accesorios'],collection:'Mejorá tu setup.',intro:'Elegí tu equipo por categoría y encontrá los accesorios que se adaptan a tu espacio.',
  products:[
   {id:'auriculares',name:'Wave Pro',category:'Audio',price:89900,image:img('pulso','auriculares'),detail:'Auriculares inalámbricos de diseño envolvente, almohadillas suaves y controles intuitivos. Ideales para música y trabajo.',variants:['Negro','Grafito'],featured:true},
   {id:'teclado',name:'Core 75',category:'Periféricos',price:75900,image:img('pulso','teclado'),detail:'Teclado mecánico compacto con iluminación personalizable y una distribución que deja más espacio en el escritorio.',variants:['Negro','Grafito'],featured:true},
   {id:'mouse',name:'Vector Air',category:'Periféricos',price:44900,image:img('pulso','mouse'),detail:'Mouse inalámbrico ergonómico con diseño liviano y agarre cómodo para sesiones largas.',variants:['Negro','Grafito']},
   {id:'parlante',name:'Beat Mini',category:'Audio',price:59900,image:img('pulso','parlante'),detail:'Parlante portátil Bluetooth, cuerpo compacto y textura resistente. Llevá tu música de un espacio a otro.',variants:['Negro','Grafito']},
   {id:'soporte',name:'Lift Stand',category:'Accesorios',price:35900,image:img('pulso','soporte'),detail:'Soporte de aluminio para notebook que eleva la pantalla y libera espacio en tu escritorio.',variants:['Aluminio','Grafito']},
   {id:'hub',name:'Link Hub 6',category:'Accesorios',price:39900,image:img('pulso','hub'),detail:'Hub USB-C compacto de múltiples conexiones, diseñado para acompañarte en escritorios y viajes.',variants:['Grafito','Negro']}
  ],
  closing:'Tu espacio. Tus reglas.',closingText:'Desde un primer setup hasta un escritorio profesional. Combiná lo que necesitás y conocé una experiencia de compra online completa.'
 }
};
