import { Instagram, Facebook, Music2, ArrowUpRight } from 'lucide-react';
import { business } from '@/lib/content';

const links = [
  { name: 'Instagram', href: business.socials.instagram, Icon: Instagram },
  { name: 'TikTok', href: business.socials.tiktok, Icon: Music2 },
  { name: 'Facebook', href: business.socials.facebook, Icon: Facebook },
];

export default function SocialLinks({footer = false}: {footer?: boolean}) {
  return <nav className={footer ? 'social-links social-links-footer' : 'social-links'} aria-label={footer ? 'Redes sociales al pie de página' : 'Redes sociales de Lucber Digital'}>
    <span className="social-label">Seguinos</span>
    <div className="social-link-list">
      {links.map(({name, href, Icon}) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name + ' de Lucber Digital (abre en una nueva pestaña)'}>
        <Icon size={18} aria-hidden="true"/><span>{name}</span><ArrowUpRight className="social-arrow" size={13} aria-hidden="true"/>
      </a>)}
    </div>
  </nav>;
}
