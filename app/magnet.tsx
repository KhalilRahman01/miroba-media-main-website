'use client'
import {useEffect,useRef,useState,type ReactNode,type PointerEvent} from 'react'
import {MousePointer2,RotateCcw,Volume2,VolumeX,UsersRound,Check,Pause,Play,Hand} from 'lucide-react'
const people=[[27,17,'#c6baff'],[72,15,'#abdafe'],[91,47,'#ffc5ac'],[75,81,'#89e8de'],[28,83,'#ffdd91'],[9,48,'#bbccff']] as const
const clamp=(n:number)=>Math.min(99,Math.max(1,n))
type Model={paint:(x:number,y:number)=>void,dispose:()=>void}
export default function Magnet({action}:{action:ReactNode}){
 const field=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null)
 const target=useRef({x:50,y:50,playing:false}),got=useRef(new Set<number>())
 const [wins,score]=useState<number[]>([])
 const [sound,mute]=useState(false),[paused,pause]=useState(false)
 const audio=useRef<AudioContext|null>(null)
 const settings=useRef({sound,paused})
 useEffect(()=>{settings.current={sound,paused}},[sound,paused])
 const done=wins.length===people.length
 function ping(i:number){
 const ctx=audio.current
 if(!ctx||ctx.state!=='running')return
 const tone=ctx.createOscillator(),volume=ctx.createGain(),t=ctx.currentTime
 tone.frequency.setValueAtTime(430+i*45,t);tone.frequency.exponentialRampToValueAtTime(820+i*85,t+.09)
 volume.gain.setValueAtTime(.045,t);volume.gain.exponentialRampToValueAtTime(.0001,t+.19)
 tone.connect(volume).connect(ctx.destination);tone.start();tone.stop(t+.21)
 }
 function replay(){
 pause(false);got.current.clear();score([]);target.current={x:50,y:50,playing:false}
 field.current?.focus({preventScroll:true})
 }
 function move(e:PointerEvent<HTMLDivElement>){
 if(done||paused||e.pointerType==='touch'&&e.type==='pointermove'&&!e.buttons)return
 const rect=e.currentTarget.getBoundingClientRect()
 target.current={x:clamp((e.clientX-rect.left)/rect.width*100),y:clamp((e.clientY-rect.top)/rect.height*100),playing:true}
 }
 useEffect(()=>()=>{audio.current?.close()},[])
 useEffect(()=>{
 const el=field.current!,surface=canvas.current!,low=matchMedia('(prefers-reduced-motion: reduce)')
 let model:Model|undefined,disposed=false,visible=true,frame=0,x=50,y=50,vx=0,vy=0,last=0,px=999,py=999
 const faces=Array.from(el.querySelectorAll<HTMLElement>('.person'))
 const lose=()=>{el.classList.remove('gpu');model?.dispose();model=undefined}
 surface.addEventListener('webglcontextlost',lose)
 if('WebGL2RenderingContext' in window && surface.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})){
 import('../vendor/field.js').then(mod=>mod.mount(surface)).then((obj:Model|undefined)=>{
 if(!obj){console.info("Magnet: using rendered artwork");return}
 if(disposed){obj.dispose();return}
 model=obj;px=999;model.paint(0,0);el.classList.add('gpu')
 }).catch(err=>{console.warn("Magnet: model unavailable",err);lose()})
 }else console.info("Magnet: no WebGL 2 context. Using rendered artwork.")
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting})
 observer.observe(el)
 function tick(t:number){
 frame=requestAnimationFrame(tick)
 if(!visible||settings.current.paused||got.current.size===people.length||t-last<15)return
 const dt=Math.min(2,(t-last)/16.67);last=t
 const a=target.current,playing=a.playing&&got.current.size<people.length
 const tx=playing?a.x:50,ty=playing?a.y:50
 vx=(vx+(tx-x)*.09*dt)*Math.pow(.64,dt);vy=(vy+(ty-y)*.09*dt)*Math.pow(.64,dt)
 x=low.matches?tx:x+vx*dt;y=low.matches?ty:y+vy*dt
 const dx=(x-50)/50,dy=(y-50)/50
 const f=low.matches||playing?0:Math.sin(t/830)
 el.style.setProperty('--mx',(50+dx*33)+'%');el.style.setProperty('--my',(50+dy*31+f*.95)+'%')
 const ax=dx+f*.24,ay=dy+f*.17
 if(Math.abs(ax-px)+Math.abs(ay-py)>.017){
 px=ax;py=ay;model?.paint(ax,ay)
 el.style.setProperty('--turn',ax*13+'deg')
 }
 if(!playing){for(const face of faces)if(face.style.getPropertyValue("--pullX")){face.style.removeProperty("--pullX");face.style.removeProperty("--pullY")}return}
 people.forEach(([u,v],i)=>{
 if(got.current.has(i))return
 const dist=Math.hypot(u-x,v-y)
 const force=low.matches?0:Math.max(0,1-dist/25)**2
 const face=faces[i]
 face.style.setProperty('--pullX',(x-u)*force*4+'%')
 face.style.setProperty('--pullY',(y-v)*force*4+'%')
 if(dist<12){
 face.style.setProperty("--pullX","0%");face.style.setProperty("--pullY","0%")
 got.current.add(i);score([...got.current]);if(settings.current.sound)ping(got.current.size)
 if(got.current.size===people.length)target.current.playing=false
 }
 })
 }
 frame=requestAnimationFrame(tick)
 return ()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();surface.removeEventListener('webglcontextlost',lose);lose()}
 },[])
 return <div className={'magnetGame'+(paused?' still':'')+(done?' won':'')} role="group" aria-label="Customer Magnet mini-game">
 <div className="playfield" ref={field} tabIndex={0} aria-label="Customer magnet. Move your pointer or tap a customer. Use arrow keys to move, or press Enter to attract the next customer." onPointerMove={move}
 onPointerDown={e=>{if(e.pointerType==='touch')e.currentTarget.setPointerCapture(e.pointerId);move(e)}}
 onPointerLeave={e=>{if(e.pointerType==='mouse')target.current.playing=false}}
 onPointerCancel={()=>{target.current.playing=false}}
 onKeyDown={e=>{
 if(done||paused)return
 const a=target.current
 if(e.key==='Enter'||e.key===' '){
 e.preventDefault();const next=people.find((_,i)=>!got.current.has(i))
 if(next)target.current={x:next[0],y:next[1],playing:true}
 }else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
 e.preventDefault();target.current={x:clamp(a.x+(e.key==='ArrowRight'?6:e.key==='ArrowLeft'?-6:0)),y:clamp(a.y+(e.key==='ArrowDown'?6:e.key==='ArrowUp'?-6:0)),playing:true}
 }}}>
 <div className="fieldRings" aria-hidden="true"><i/><i/><i/><i/></div>
 <div className="mag" aria-hidden="true"><img src="/magnet.webp" alt="" width="640" height="640"/><canvas ref={canvas} width="560" height="560"/></div>
 <svg className="charges" aria-hidden="true" viewBox="0 0 500 500">
 <path d="M244 39l-31 37 20-3 -13 31 39-48 -24 6zM344 101l-27 23 16 2 -15 20 39-29 -21-1z" fill="currentColor"/>
 {[[73,129,1],[413,324,.7],[184,356,.86],[298,60,.52],[441,159,.5],[84,305,.5]].map(([x,y,r])=><path key={x} transform={'translate('+x+' '+y+') scale('+r+')'} d="M0 -13Q1 -1 12 0Q1 1 0 13Q-1 1 -12 0Q-1 -1 0 -13Z" fill="currentColor"/>)}
 </svg>
 {people.map(([u,v,tint],i)=><div aria-hidden="true" className={'person'+(wins.includes(i)?' captured':'')} key={i} style={{left:u+'%',top:v+'%',animationDelay:-i*.6+'s'}}>
 <div style={{background:'linear-gradient(155deg, white -15%, '+tint+' 87%)'}}><img src={'/face'+i+'.webp'} alt="" width="212" height="212"/></div>
 {wins.includes(i)&&<><span><Check size={22}/></span>{[0,60,120,180,240,300].map(a=><b key={a} style={{rotate:a+'deg'}}/>)}</>}
 </div>)}
 {done&&<div className="finish"><strong>Imagine what we could do for your business.</strong>{action}<button onClick={replay}><RotateCcw size={16}/> Play again</button></div>}
 </div>
 <div className="gameControls"><span aria-live="polite"><UsersRound size={19}/> {wins.length} / 6 <span>collected</span></span>
 <button onClick={()=>pause(!paused)} aria-label={paused?'Resume game':'Pause game'}>{paused?<Play/>:<Pause/>}</button>
 <button onClick={()=>{if(!sound&&window.AudioContext){audio.current??=new AudioContext();audio.current.resume().then(()=>ping(0))}mute(!sound)}} aria-label={sound?'Mute sound':'Enable sound'}>{sound?<Volume2/>:<VolumeX/>}</button>
 <button onClick={replay} aria-label="Restart game"><RotateCcw/></button></div>
 <div className="tip">{paused?'Game paused. Press play to resume.':done?'You collected all six customers!':<><span><MousePointer2 size={16}/> Move your cursor to attract customers</span><span><Hand size={16}/> Tap or drag to attract customers</span></>}</div>
 </div>
}
