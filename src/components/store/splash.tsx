/**
 * Pantalla de entrada, cada vez que se entra a la tienda: "la marea baja". La página arranca
 * bajo el agua, con "Iris" ondulado y clarito, y el agua baja hasta la línea de flotación del
 * hero. La splash es solo el agua: lo que queda arriba es la página de verdad, así que cuando
 * el agua llega a su lugar coincide con la del hero y se saca sin que se note el corte.
 * En otras páginas (o si el hero no está a la vista) el agua baja hasta irse.
 *
 * Para que vaya fluido en el celular todo se mueve con transform: el agua baja como un bloque
 * (con la línea de espuma adentro) y la palabra sube lo mismo, así queda quieta en la pantalla.
 * Tocar la saltea.
 */
const SCRIPT = `(function(){try{
var s=document.getElementById("ib-splash");if(!s)return;
var clip=s.querySelector(".ib-splash-clip"),sea=s.querySelector(".ib-splash-sea"),layer=s.querySelector(".ib-splash-layer"),word=s.querySelector(".ib-splash-word"),rest=s.querySelector(".ib-splash-rest");
var html=document.documentElement,anims=[],done=false;
html.style.overflow="hidden";
function end(){if(done)return;done=true;s.setAttribute("data-done","");html.style.overflow=""}
s.addEventListener("click",function(){if(anims.length){anims.forEach(function(a){a.finish()})}else{end()}});
function start(){
  var vh=innerHeight,top=vh,waterH=vh,bot=0;
  var hero=document.getElementById("ib-hero"),hw=document.querySelector("#ib-hero .ib-below .ib-word"),water=document.querySelector("#ib-hero .ib-water");
  if(hero&&hw&&water){
    var wr=water.getBoundingClientRect();
    if(wr.top>0&&wr.top<vh){
      top=wr.top;waterH=wr.height;bot=Math.max(0,vh-wr.bottom);
      var sec=hero.getBoundingClientRect(),r=hw.getBoundingClientRect(),cs=getComputedStyle(hw);
      layer.style.cssText="left:"+sec.left+"px;top:"+sec.top+"px;width:"+sec.width+"px;height:"+sec.height+"px;--water:"+waterH+"px";
      word.style.cssText="left:"+(r.left-sec.left)+"px;top:"+(r.top-sec.top)+"px;font-size:"+cs.fontSize+";transform:none";
    }
  }
  clip.style.height=(vh-bot)+"px";
  rest.style.height=bot+"px";
  sea.style.backgroundSize="100% "+waterH+"px";
  word.style.opacity="1";
  var o={duration:1600,delay:600,easing:"cubic-bezier(.55,0,.25,1)",fill:"forwards"};
  anims=[
    sea.animate([{transform:"translate3d(0,0,0)"},{transform:"translate3d(0,"+top+"px,0)"}],o),
    layer.animate([{transform:"translate3d(0,0,0)"},{transform:"translate3d(0,"+(-top)+"px,0)"}],o),
    rest.animate([{opacity:1},{opacity:1,offset:.85},{opacity:0}],o)
  ];
  anims[0].onfinish=end;
}
if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",start)}else{start()}
}catch(e){var x=document.getElementById("ib-splash");if(x)x.setAttribute("data-done","");document.documentElement.style.overflow=""}})()`;

export function Splash() {
  return (
    <>
      <div id="ib-splash" className="ib-splash" aria-hidden="true" suppressHydrationWarning>
        {/* Mismo ondulado que el hero, quieto: el del hero empieza a moverse cuando termina la splash. */}
        <svg width="0" height="0" className="absolute">
          <filter id="ib-splash-wobble" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.01 0.07" numOctaves="2" seed="4" />
            <feDisplacementMap in="SourceGraphic" scale="12" />
          </filter>
        </svg>
        <div className="ib-splash-clip">
          <div className="ib-splash-sea">
            <div className="ib-splash-layer">
              <span className="ib-splash-word font-display">Iris</span>
            </div>
          </div>
        </div>
        <div className="ib-splash-rest" />
      </div>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
    </>
  );
}
