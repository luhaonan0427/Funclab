import { position } from '../math/lissajous.ts'

function line(point:(t:number)=>number[]) {
  return Array.from({length:241},(_,i)=>(i?'L':'M')+point(i/240).map(v=>v.toFixed(2)).join(' ')).join('')
}
const bell = (x:number)=>108-80*Math.exp(-.5*((x-120)/30)**2)
const sinc = (x:number)=>x===0?32:87-55*Math.sin(x)/x
const curve = (x:number)=>109-.007*(x-94)**2
function dot(x:number,y:number) {
  return <circle cx={x} cy={y} r="4.2" stroke="white" strokeWidth="1.8" fill="currentColor"/>
}

// Independent vector plates, with the same geometry as the teaching models.
export function Illustration({id}:{id:string}) {
  return <svg viewBox="0 0 240 140" stroke="currentColor" strokeWidth="2.6"
    strokeLinejoin="round" fill="none" strokeLinecap="round" aria-hidden="true">
    {id==='normal' && <>
      <path d="M16 108H224M120 18V116" strokeWidth="1" opacity=".4"/>
      <path d={line(t=>[90+60*t,bell(90+60*t)])+'V108H90Z'} fill="currentColor" fillOpacity=".28" strokeWidth="1.2"/>
      <path d={line(t=>[18+204*t,bell(18+204*t)])}/>
      {dot(90,bell(90))}{dot(150,bell(150))}
    </>}
    {id==='limit' && <>
      <path d="M15 87H225M120 14V121M60 32H180" opacity=".48" strokeWidth="1.1" strokeDasharray="3 4"/>
      <path d={line(t=>[17+206*t,sinc((t-.5)*14)])}/>
      <circle cx="120" cy="32" r="5" fill="white"/>
      {[-1,1].map(i=><g key={i}>
        <path d={'M'+(120+i*23.54)+' 87V'+sinc(1.6)} strokeWidth="1.4" strokeDasharray="3 4"/>
        {dot(120+i*23.54,sinc(1.6))}
      </g>)}
    </>}
    {id==='derivative' && <>
      <path d="M17 109H222M94 19V119" opacity=".34" strokeWidth="1"/>
      <path d={line(t=>[25+t*178,curve(25+t*178)])}/>
      <path d={line(t=>[103+t*112,curve(139)-.63*(103+t*112-139)])} strokeDasharray="4 5" strokeWidth="1.8" opacity=".65"/>
      <path d={line(t=>[119+t*90,curve(139)-.924*(119+t*90-139)])} stroke="#ee7a3b" strokeWidth="2.1"/>
      {dot(139,curve(139))}{dot(181,curve(181))}
    </>}
    {id==='integral' && <>
      <path d="M20 109H223M94 18V119" opacity=".38" strokeWidth="1"/>
      {Array.from({length:8},(_,i)=>{
        const y=curve(100.5+i*13)
        return <rect key={i} x={94+i*13} y={y} width="13" height={109-y} strokeWidth="1.3" fill="currentColor" fillOpacity={.16+i*.04}/>
      })}
      <path d={line(t=>[32+t*173,curve(32+t*173)])}/>
    </>}
    {id==='lissajous' && <>
      <path d="M22 70H218M120 11V129" opacity=".45" strokeDasharray="3 5" strokeWidth="1"/>
      <path d={line(t=>{
        const p=position({fx:3,fy:2,phase:0},t)
        return [120+78*p.x,70-45*p.y]
      })}/>
      {dot(198,70-45*Math.sin(Math.PI/3))}
    </>}
  </svg>
}
