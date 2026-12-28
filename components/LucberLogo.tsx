// The original uploaded logo is preserved as-is. This compact lockup exposes
// its LB monogram in a square viewport for small navigation surfaces.
export function LucberMark(){
 return <span className="lucber-mark" aria-hidden="true"><img src="/assets/lucber-logo.webp" alt="" width="1080" height="1080"/></span>
}

export function LucberLogo({footer=false}:{footer?:boolean}){
 return <a href="/#inicio" className={'lucber-brand'+(footer?' lucber-brand-footer':'')} aria-label="Lucber Digital, inicio">
  {footer?<img className="lucber-full-logo" src="/assets/lucber-logo.webp" alt="Lucber Digital" width="1080" height="1080" loading="lazy"/>:<><LucberMark/><span className="lucber-wordmark">lucber<span> digital</span></span></>}
 </a>
}
