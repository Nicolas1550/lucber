import {ArrowUpRight,ExternalLink} from 'lucide-react';
import {projects} from '@/lib/content';
import {quoteHref} from '@/lib/service-pages';

export default function Portfolio(){return <section id="proyectos" className="works-section portfolio-v2"><div className="shell">
 <div className="section-label"><span/> PORTFOLIO SELECCIONADO</div>
 <div className="heading-row"><h2>Experiencia real.<br/><em>Probalo vos mismo.</em></h2><p>Conocé una experiencia profesional y recorré nuestras tiendas interactivas. Los proyectos conceptuales no realizan ventas reales.</p></div>
 <div className="portfolio-v2-grid">{projects.map(p=><article key={p.slug} className="portfolio-v2-card">
  <a href={p.demo?p.href:'/proyectos/'+p.slug+'/'} className={'portfolio-v2-image portfolio-v2-'+p.slug} aria-label={'Explorar '+p.name+' '+p.subtitle}>
   <img src={p.image} alt={p.alt} loading="lazy"/><span className="portfolio-v2-type">{p.kind}</span><span className="portfolio-v2-view"><ArrowUpRight size={21}/></span>
  </a>
  <div className="portfolio-v2-copy"><span>{p.type}</span><h3>{p.name} {p.subtitle}<span>.</span></h3><p>{p.description}</p>
   <div className="portfolio-v2-features">{p.features.map(f=><small key={f}>{f}</small>)}</div>
   <div className="portfolio-v2-links"><a className="button button-light" href={p.demo?p.href:'/proyectos/'+p.slug+'/'}>{p.demo?'Probar tienda':'Ver proyecto'} <ArrowUpRight size={16}/></a><a className="text-action" href={p.demo?quoteHref('commerce'):'/demos/cms/'}>{p.demo?'Quiero una tienda así':'Probar CMS'} <ArrowUpRight size={13}/></a></div><span className="work-note">{p.note}</span>
  </div></article>)}</div>
 <div className="portfolio-bottom"><span>22 proyectos documentados en el portfolio profesional.</span><a className="text-action" href="https://portafolio-web-phi-five.vercel.app/" target="_blank" rel="noopener noreferrer">Explorar portfolio completo <ExternalLink size={16}/></a></div>
 </div></section>}
