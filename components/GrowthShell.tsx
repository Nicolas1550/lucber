import {ArrowLeft,ArrowUpRight} from 'lucide-react';
import {LucberLogo} from './LucberLogo';
import {CurrencySwitch} from './CurrencyProvider';
import './growth.css';
export default function GrowthShell({children,privateView=false}:{children:React.ReactNode;privateView?:boolean}){
 return <div className="growth-app"><header className="growth-header"><div className="growth-wrap"><LucberLogo/><div className="growth-header-links"><a href={privateView?'/':'/#herramientas'}><ArrowLeft size={16}/> <span>{privateView?'Volver al sitio':'Herramientas'}</span></a>{!privateView&&<CurrencySwitch/>}<a className="growth-client-link" href="/clientes/">Área clientes <ArrowUpRight size={15}/></a></div></div></header><main className="growth-wrap growth-main">{children}</main><footer className="growth-footer growth-wrap"><span>Lucber Digital · Argentina</span><a href="/privacidad/">Privacidad</a><a href="/">Volver al inicio <ArrowUpRight size={14}/></a></footer></div>
}
