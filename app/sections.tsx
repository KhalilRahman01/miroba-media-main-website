'use client'
import Magnet from './magnet'
import {useState,useEffect} from 'react'
import {Sun,Moon,Megaphone,UserRoundCheck,Layers,PanelsTopLeft,Workflow,ChartNoAxesCombined,Check,MessageCircleMore,Handshake,Plus,Clock3,ArrowUpRight,Menu,X,ShieldCheck} from 'lucide-react'
import {config as c,services,waUrl} from './config'

type EventName='whatsapp_click'|'call_click'|'audit_requested'|'inquiry_submitted'|'consultation_booked'|'qualified_lead'
function optedIn(){try{return localStorage.getItem('analytics')==='yes'}catch{return false}}
function track(event:EventName){
 window.dispatchEvent(new CustomEvent('miroba',{detail:event}))
 if(!optedIn())return
 const w=window as any
 if(c.GTM_ID)w.dataLayer?.push({event})
 else {w.gtag?.('event',event);w.fbq?.('trackCustom',event)}
}
function Measurement(){
 const [active,set]=useState(false)
 useEffect(()=>{
 if(!optedIn())return
 set(true)
 const w=window as any
 if(w.mirobaLoaded)return
 w.mirobaLoaded=true
 function script(src:string){const s=document.createElement('script');s.async=true;s.src=src;document.head.appendChild(s)}
 w.dataLayer=w.dataLayer||[]
 if(/^GTM-[A-Z0-9]+$/.test(c.GTM_ID)){
 w.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'})
 script('https://www.googletagmanager.com/gtm.js?id='+c.GTM_ID)
 return}
 if(/^G-[A-Z0-9]+$/.test(c.GOOGLE_ANALYTICS_ID)){
 w.gtag=function(){w.dataLayer.push(arguments)}
 w.gtag('js',new Date());w.gtag('config',c.GOOGLE_ANALYTICS_ID)
 script('https://www.googletagmanager.com/gtag/js?id='+c.GOOGLE_ANALYTICS_ID)}
 if(/^\d+$/.test(c.META_PIXEL_ID)){
 const f:any=function(){if(f.callMethod)f.callMethod.apply(f,arguments);else f.queue.push(arguments)}
 f.queue=[];f.loaded=true;f.version='2.0';w.fbq=w._fbq=f
 f('init',c.META_PIXEL_ID);f('track','PageView')
 script('https://connect.facebook.net/en_US/fbevents.js')}
 },[])
 if(!(c.GTM_ID||c.GOOGLE_ANALYTICS_ID||c.META_PIXEL_ID))return null
 return <div style={{padding:'1rem 5% 6rem'}}>Optional analytics and advertising cookies are {active?'on':'off'}. <button style={{textDecoration:'underline'}} onClick={()=>{try{localStorage.setItem('analytics',active?'no':'yes');location.reload()}catch{alert('Your browser blocked preference storage.')}}}>{active?'Turn off':'Allow measurement'}</button></div>
}
function Whats({page='',floating=false}:{page?:string,floating?:boolean}){
if(!/^[1-9]\d{7,14}$/.test(c.WHATSAPP_NUMBER))return null
return <a className={floating?'float':'btn chat'} aria-label="Chat on WhatsApp" title="Chat with us on WhatsApp" href={waUrl(page)} onClick={()=>track('whatsapp_click')} target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 32 32" fill="currentColor"><path fillRule="evenodd" d="M16 1a14.6 14.6 0 0 0-12.6 22L1 31l8.2-2.2A14.7 14.7 0 1 0 16 1zm0 2.6a12.1 12.1 0 1 1-6.4 22.4l-4.9 1.3 1.4-4.8A12.1 12.1 0 0 1 16 3.6z"/><path d="M10 8.7q-4 3.4 1.1 9.2c4.2 5.4 10.8 7.1 12 2.3l.1-1.3-4.4-2.1-1.9 2.1q-3.4-1.4-5-4.5l1.5-2-1.7-4z"/></svg>{!floating&&'Chat on WhatsApp'}</a>}
function Call({label="Book a Free Strategy Call",clean=false}:{label?:string,clean?:boolean}){return <a className="btn blue" href={c.CALENDLY_URL||('/book-a-call'+(clean?'?from=cleaning':''))} onClick={()=>track('call_click')}>{label}<ArrowUpRight size={19}/></a>}
function Brand(){return <a href="/" className="brand"><img src="/brand.webp" width="132" height="52" alt="Miroba Media"/></a>}
const nav=[['','Home'],['services','Services'],['how-it-works','How It Works'],['about','About Us'],['contact','Contact']]
function Header({page}:{page:string}){const [open,set]=useState(false)
return <header onKeyDown={e=>{if(e.key==='Escape')set(false)}}><div className="wrap bar"><Brand/><nav id="nav" className={open?'open':''}>{nav.map(([url,t])=><a key={t} href={'/'+url} aria-current={url===page?'page':undefined}>{t}</a>)}<Whats page={page}/></nav><Theme/><Call clean={page==='cleaning'} label="Book a Free Call"/><button className="menu" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="nav" onClick={()=>set(!open)}>{open?<X/>:<Menu/>}</button></div></header>}
function Theme(){
 const [night,setNight]=useState(false)
 useEffect(()=>{setNight(document.documentElement.dataset.theme==='dark')},[])
 const label=night?'Switch to light mode':'Switch to dark mode'
 return <button className="theme" aria-label={label} title={label} onClick={()=>{
 const theme=night?'light':'dark'
 document.documentElement.dataset.theme=theme
 setNight(!night)
 try{localStorage.setItem('miroba-theme',theme)}catch{}
 }}><Sun size={20}/><Moon size={20}/></button>
}
function Hero({clean=false}:{clean?:boolean}){
 return <section className="hero"><div className="wrap heroIn">
 <div className="intro"><div className="eyebrow">{clean?'Residential cleaning marketing':'Digital marketing & customer acquisition'}</div>
 <h1>{clean?<>Book more<br/><em>recurring cleans.</em></>:<><span>The way customers</span> <span>buy is changing.</span> <em>Your marketing<br/>should too.</em></>}</h1>
 <p>{clean?'We run ads for your cleaning business and help you follow up with homeowners who want weekly or biweekly service.':'We help businesses reach the right people, capture their attention, and turn interest into customers through strategic advertising, creative content, and intelligent automation.'}</p>
 <div className="actions"><Call clean={clean}/><Whats page={clean?'cleaning':''}/></div>
 <small><Clock3 size={15}/> Free 30-minute call. No obligation.</small></div>
 {clean?<img className="clean" src="/clean.webp" alt="Cleaner wiping a bright kitchen counter"/>:<Magnet action={<Call/>}/>}
 </div></section>
}
const items=[
 [Megaphone,'Reach people looking for what you offer.'],
 [UserRoundCheck,'Find out which inquiries fit your business.'],
 [Layers,'Give people a reason to stop and click.'],
 [PanelsTopLeft,'Turn clicks into calls and quote requests.'],
 [Workflow,'Send new leads to your team for follow-up.'],
 [ChartNoAxesCombined,'See which ads lead to bookings and sales.']
] as const
function Services({full=false}){
 const Title=full?'h1':'h2'
 return <section className="wrap pad"><div className="eyebrow">Our services</div>
 <Title>What we do</Title>
 <div className="grid">{items.map(([Icon,copy],i)=><article key={i}><span className="tile"><Icon size={25}/></span><div><h3>{services[i]}</h3><p>{copy}</p></div></article>)}</div>
 {full&&<a className="audit" href="/audit">Unsure where to start? Request a free audit <ArrowUpRight/></a>}</section>
}
function Journey({full=false,clean=false}){
 const [step,set]=useState(0)
 const Title=full?'h1':'h2'
 const steps=[
 ['Ads','Put your offer in front of the right people',clean?'Choose your service area and promote recurring cleans to nearby homeowners.':'We agree on a budget and an offer, then test ads with the people you want to reach.',Megaphone],
 ['Leads','Make it easy to get in touch',clean?'Ask about ZIP code, home size and preferred cleaning frequency before quoting.':'An interested visitor lands on a focused page and can request a quote or a call.',MessageCircleMore],
 ['Customers','Follow up while interest is high',clean?'Your team confirms the quote. We track which ads lead to repeat bookings.':'Your team follows up. We use your booking and sales feedback to improve the next round of ads.',Handshake]
 ] as const
 return <section className="band"><div className="wrap pad split"><div><div className="eyebrow">How it works</div><Title>From first click<br/>to {clean?'repeat booking.':'paying customer.'}</Title></div>
 <div><div className="steps">{steps.map(([name,,,Icon],i)=><button key={name} aria-pressed={i===step} onClick={()=>set(i)}><Icon/>{name}</button>)}</div>
 <div className="explain" key={step} aria-live="polite"><h3>{steps[step][1]}</h3><p>{steps[step][2]}</p></div></div></div></section>
}
function About({full=false}){
 const Title=full?'h1':'h2'
 return <section className="wrap pad split"><div><div className="eyebrow">{full?'About Miroba Media':'Why Miroba'}</div><Title>See where your<br/>ad budget goes.</Title>
 {full&&<><p>Founded by {c.FOUNDER_NAME}, Miroba Media is based in India and works remotely with global businesses.</p><p>We connect advertising, landing pages, and follow-up so you can see what happens after someone clicks.</p></>}</div>
 <div>{['You own your ad accounts and data.','You speak directly with the person running your ads.','You see what you spent and which leads became customers.'].map(t=><div className="point" key={t}><Check size={21}/>{t}</div>)}</div></section>
}
function FAQ(){
 return <section className="band"><div className="wrap pad split faq"><div><div className="eyebrow">FAQ</div><h2>Common questions</h2></div><div>{[
 ['Which ads should I run?','We choose where to advertise based on your customers, goals, and budget.'],
 ['How much does it cost?','We quote a management fee after the free call. You approve and pay the ad budget separately.'],
 ['Do I need a website?','No. We can build a focused landing page for your offer.'],
 ['Can you guarantee sales?','No. Results depend on your offer, demand, and follow-up. We review actual inquiries and sales with you.']
 ].map(([q,a])=><details key={q}><summary>{q}<Plus size={18}/></summary><p>{a}</p></details>)}</div></div></section>
}
function Contact({page}:{page:string}){const call=page==='book-a-call',audit=page==='audit',clean=page==='cleaning'
const [status,set]=useState(''),[from,setFrom]=useState(false)
useEffect(()=>setFrom(new URLSearchParams(window.location.search).get('from')==='cleaning'),[])
async function send(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(status==='Sending…')return;set('Sending…')
try{const body=Object.fromEntries(new FormData(e.currentTarget));const r=await fetch('/api/inquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,kind:call?'call':audit?'audit':clean?'cleaning':'inquiry'})})
if(r.ok&&(await r.json() as {accepted?:boolean}).accepted){try{track(audit?'audit_requested':'inquiry_submitted')}catch{};set('sent')}else set(r.status===429?'Please wait a minute before sending again.':r.status===400?'Check your email and fill in the required fields.':'We couldn’t save your request. Please try WhatsApp.')}catch{set('Connection interrupted. Please check with us on WhatsApp.')}}
return <section className="soft pad"><div className="wrap split contact"><div><div className="eyebrow">{audit?'Free marketing audit':call?'30-minute strategy call':'Contact Miroba'}</div><h1>{call?'Let’s Discuss Your Business Growth.':audit?'Where Could You Improve Your Marketing?':'Let’s Start a Conversation.'}</h1><p>{call?'We’ll review your current marketing, identify opportunities and suggest a next step. No obligation.':audit?'Share your website or social profile. We’ll review your offer, customer journey and follow-up process.':'Tell us what you want to achieve and where you’re running into challenges.'}</p>{c.EMAIL_CONFIRMED&&<a className="emailLink" href={'mailto:'+c.BUSINESS_EMAIL}>{c.BUSINESS_EMAIL}</a>}<div className="actions">{!call&&<Call label="Book a Free Call" clean={clean}/>}<Whats page={from?'cleaning':page}/></div></div>
{status==='sent'?<div role="status" className="form"><ShieldCheck/><h2>Thank you.</h2><p>Your request has been saved. {call?'Your time is pending confirmation.':''} For an immediate way to share more details, message us on WhatsApp.</p><Whats page={page}/></div>:call&&c.CALENDLY_URL?<Call label="Choose a time on Calendly"/>:<form className="form" onSubmit={send}>
{[['name','Full name'],['email','Business email'],['business','Business name'],['phone','Phone (optional)'],['website','Website (optional)']].map(([n,l],i)=><label key={n}>{l}<input name={n} maxLength={[150,254,150,40,300][i]} required={i<3} type={i===1?'email':i===3?'tel':'text'}/></label>)}
<label>Service of interest<select name="service" defaultValue={audit?services[6]:clean||from?services[1]:services[0]}>{services.map(t=><option key={t}>{t}</option>)}</select></label>
<label className="wide">Monthly ad budget (optional)<select name="budget">{['Not sure yet','Under $500','$500–$1,000','$1,000–$2,500','$2,500–$5,000','$5,000+'].map(t=><option key={t}>{t}</option>)}</select></label>
<label className="wide">{call?'Preferred times, time zone and goals':audit?'What should we review?':'Message'}<textarea name="message" required rows={4} maxLength={1800}/></label>
<input type="hidden" name="fax" value=""/>
<small className="wide">We’ll use your details to respond to this request. <a href="/privacy-policy">Privacy policy</a></small>
<button disabled={status==='Sending…'} className="btn blue wide">{call?'Request a Call':audit?'Request My Free Audit':'Send My Inquiry'}</button>{status&&<span className="wide" role="status">{status}</span>}</form>}</div></section>}
function Legal({privacy}:{privacy:boolean}){return <section className="pad wrap legal"><h1>{privacy?'Privacy Policy':'Terms of Service'}</h1>{(privacy?[['Information you provide','We store your submitted business and contact details, message and submission time to review requests, schedule calls and prevent abuse. Please leave out sensitive personal information.'],['How we process requests','Our team operates from India. Hosting and database providers process submissions for us. We keep inquiries while needed to respond, maintain business records or meet legal obligations.'],['External services','WhatsApp and any external scheduling service you choose to open have their own privacy policies. We use local storage for preferences. Optional measurement tools only load with your permission.'],['Your choices','Contact Miroba Media on WhatsApp to request access, correction or deletion of your information.']]:[['Website use','Use our forms for genuine business inquiries. Do not send spam, unlawful content or confidential credentials.'],['Consultations and services','A request does not confirm an appointment. Fees, deliverables and account permissions are governed by a separate written agreement. Advertising spend is paid separately.'],['Campaign examples','Demonstrations illustrate a process. We cannot guarantee sales, bookings or financial returns.'],['Ownership and questions','Miroba Media and its licensors retain rights to the materials on this site. Please contact us before reusing them.']]).map(([h,d])=><article key={h}><h3>{h}</h3><p>{d}</p></article>)}<Whats/></section>}
function Footer({page}:{page:string}){return <footer className="dark"><div className="wrap"><div className="foot"><div><Brand/><p>Paid advertising and lead generation for global businesses.</p></div><div>{nav.map(([u,t])=><a key={u} href={'/'+u}>{t}</a>)}</div><div><a onClick={()=>track("call_click")} href={c.CALENDLY_URL||"/book-a-call"}>Book a Strategy Call</a><a href="/audit">Free Marketing Audit</a><a href="/privacy-policy">Privacy Policy</a><a href="/terms-of-service">Terms of Service</a>{c.EMAIL_CONFIRMED&&<a className="emailLink" href={'mailto:'+c.BUSINESS_EMAIL}>{c.BUSINESS_EMAIL}</a>}{[c.INSTAGRAM_URL,c.FACEBOOK_URL,c.LINKEDIN_URL].map((url,i)=>url?<a key={url} href={url}>{['Instagram','Facebook','LinkedIn'][i]}</a>:null)}</div><Whats page={page}/></div><small>© {new Date().getFullYear()} {c.BUSINESS_NAME}. All rights reserved.</small></div></footer>}
export default function Site({page}:{page:string}){
const home=!page,clean=page==='cleaning'
return <><a href="#content" className="skip">Skip to content</a><Header page={page}/><main id="content">
{(home||clean)&&<Hero clean={clean}/>}
{(home||page==='services')&&<Services full={!home}/>}
{(home||page==='how-it-works'||clean)&&<Journey full={!home&&!clean} clean={clean}/>}
{(home||page==='about')&&<About full={!home}/>}
{(home||page==='services')&&<FAQ/>}
{['contact','cleaning','book-a-call','audit'].includes(page)&&<Contact page={page}/>}
{['terms-of-service','privacy-policy'].includes(page)&&<Legal privacy={page==='privacy-policy'}/>}
{(home||['services','about','how-it-works'].includes(page))&&<section className="cta dark pad"><div className="wrap"><h2>Who do you want to reach?</h2><p>Tell us about your ideal customer. We’ll talk through how to reach them.</p><div className="actions"><Call/><Whats page={page}/></div></div></section>}
</main><Footer page={page}/><Whats floating page={page}/><Measurement/></>}
