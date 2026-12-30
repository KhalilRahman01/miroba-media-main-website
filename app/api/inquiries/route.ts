import {getDb} from '../../../db'
import {inquiries} from '../../../db/schema'
import {and,eq,gt} from 'drizzle-orm'
import {z} from 'zod'
import {env, waitUntil} from 'cloudflare:workers'
import {deliver} from '../../../worker/google-form.js'
const field=z.string().trim().min(1).max(150)
const schema=z.object({kind:z.enum(['inquiry','call','audit','cleaning']),name:field,email:z.string().trim().toLowerCase().email().max(254),business:field,phone:z.string().max(40),website:z.string().max(300),service:field,budget:z.string().max(50),message:z.string().trim().min(1).max(1800),fax:z.literal('')})
export async function POST(req:Request){
 const fail=(status:number)=>new Response('Request rejected',{status})
 if(req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json'))return fail(403)
 if(Number(req.headers.get('content-length'))>12000)return fail(413)
 const parsed=schema.safeParse(await req.json().catch(()=>null))
 if(!parsed.success)return fail(400)
 const d=parsed.data,db=getDb(),created=Date.now(),id=crypto.randomUUID()
 const last=await db.select({id:inquiries.id}).from(inquiries).where(and(eq(inquiries.email,d.email),gt(inquiries.created,created-60000))).limit(1)
 if(last.length)return fail(429)
 await db.insert(inquiries).values({id,created,email:d.email,kind:d.kind,details:JSON.stringify(d)})
 if (import.meta.env.PROD) waitUntil(deliver(env.DB!, id).catch(() => console.warn('Google Form delivery interrupted', id)))
 const {LEAD_WEBHOOK,LEAD_SECRET}=env as unknown as Record<string,string>
 if(LEAD_WEBHOOK?.startsWith('https://')&&LEAD_SECRET){
 try{const r=await fetch(LEAD_WEBHOOK,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+LEAD_SECRET},body:JSON.stringify({id,created,...d}),signal:AbortSignal.timeout(4000)});if(!r.ok)console.warn('Notification failed',id)}catch{console.warn('Notification failed',id)}
 }
 return Response.json({accepted:true},{status:201})
}
