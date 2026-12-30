import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { Miniflare, Response } from 'miniflare'

const read = path => readFileSync(path, 'utf8')
const dir = 'dist/server'
const config = JSON.parse(read(dir + '/wrangler.json'))
const calls = []
const recorded = '<html><div>Your response has been recorded.</div></html>'
let reply = () => new Response(recorded)
let mf, db
const api = 'https://example.test/api/inquiries'
const sample = {
  name:'Test Élodie & Co', email:'check@example.com', business:'A+B / Cleaning',
  kind:'inquiry', phone:'+1 202-555-0100', website:'https://example.org/?x=1&y=2',
  service:'Paid Advertising', budget:'$500–$1,000', message:'One & two\n100% + বাংলা', fax:''
}
async function send(extra={},headers={}) {
  const res=await mf.dispatchFetch(api,{method:'POST',headers:{'content-type':'application/json',...headers},
    body:JSON.stringify({...sample,...extra})})
  const body=await res.text()
  if(res.status===201) assert.deepEqual(JSON.parse(body),{accepted:true})
  return res.status
}
async function find(email,state,result) {
  for(let n=0;n<60;n++) {
    const row=await db.prepare('SELECT i.*,g.state,g.attempts,g.result FROM inquiries i LEFT JOIN google_form_delivery g ON i.id=g.inquiry_id WHERE email=?').bind(email).first()
    if(row?.state===state && (!result || result===row.result))return row
    await delay(50)
  }
  assert.fail('Expected delivery state: '+state)
}
before(async()=>{
  // Isolated workerd. Never use a real D1 ID, live webhook, Google or production secrets.
  const paths = readdirSync(dir,{recursive:true}).filter(p=>p.endsWith('.js')||p.endsWith('.mjs'))
  mf=new Miniflare({
    compatibilityDate:config.compatibility_date,compatibilityFlags:['nodejs_compat'],
    modulesRoot:dir,modules:['index.js',...paths.filter(p=>p!=='index.js')].map(p=>({type:'ESModule',path:dir+'/'+p})),
    d1Databases:{DB:'local-only'},d1Persist:false,
    outboundService:async req=>{
      calls.push({url:req.url,method:req.method,headers:req.headers,body:new URLSearchParams(await req.text())})
      return reply()
    }
  })
  db=await mf.getD1Database('DB')
  await db.prepare(read('drizzle/0000_abnormal_maginty.sql')).run()
  await db.prepare("INSERT INTO inquiries VALUES ('historic',1,'old@example.org','audit','{}')").run()
  const migration=read('drizzle/0001_google_form_outbox.sql')
  for(const stmt of migration.split(/;\s*(?=CREATE |$)/))if(stmt.trim())await db.prepare(stmt+';').run()
})
after(async()=>{await mf?.dispose()})
test('historical submissions stay untouched and the retry trigger is packaged',async()=>{
  assert.deepEqual(config.triggers.crons,['*/5 * * * *'])
  assert.equal(await db.prepare("SELECT count(*) FROM google_form_delivery").first('count(*)'),0)
  assert.equal((await db.prepare("SELECT details FROM inquiries WHERE id='historic'").first()).details,'{}')
})
test('invalid requests, bots and cross-site posts never reach Google',async()=>{
  assert.equal(await send({email:'invalid'}),400)
  assert.equal(await send({fax:'trap'}),400)
  assert.equal(await send({},{'sec-fetch-site':'cross-site'}),403)
  assert.equal(calls.length,0)
})
for(const kind of ['inquiry','audit','cleaning','call'])test(kind+' saves first and sends all eight fields once',async()=>{
  const email=kind+'@example.com'
  const before=calls.length
  const data={...sample,kind,email,...(kind==='audit'?{phone:'',website:'',budget:'',service:'Marketing Audit'}:{})}
  assert.equal(await send(data),201)
  const row=await find(email,'confirmed')
  assert.deepEqual(JSON.parse(row.details),data)
  assert.equal(calls.length,before+1)
  const request=calls.at(-1)
  assert.equal(request.url,'https://docs.google.com/forms/d/e/1FAIpQLSdWtt4Rw8jFq4tbbcq3T9aqDxy8lDEtKYP9uRXdOr2k7_ND0g/formResponse?hl=en')
  assert.equal(request.method,'POST')
  assert.equal(request.headers.has('authorization'),false)
  assert.match(request.headers.get('content-type'),/^application\/x-www-form-urlencoded/)
  assert.equal(request.body.size,8)
  assert.deepEqual(Object.fromEntries(request.body),{
    'entry.1784891964':data.name,'entry.1230972533':email,'entry.1856298314':data.business,
    'entry.742247727':data.phone,'entry.20461104':data.website,'entry.2065562795':data.service,
    'entry.1004810044':data.budget,'entry.2052605113':data.message+'\n\n[Website: '+kind+' | UTC: '+new Date(row.created).toISOString()+' | D1: '+row.id+']'
  })
  assert.equal(await send(data),429)
  assert.equal(calls.length,before+1)
})
test('HTTP 200 with a validation page or a redirect does not count as confirmation',async()=>{
  for(const [code,html] of [[200,'<form action="/formResponse">Your response has been recorded.</form>'],[302,''],[500,'Error']]){
    reply=()=>new Response(html,{status:code})
    const email='failure'+code+'@example.com'
    assert.equal(await send({email}),201)
    const row=await find(email,'review')
    assert.equal(row.attempts,1)
    assert.equal(row.result,code===200?'unrecognized_page':'http_'+code)
  }
})
test('rate-limited rows are retried by cron and overlapping dispatch cannot duplicate them',async()=>{
  const email='retry@example.com'
  reply=()=>new Response('Busy',{status:429})
  assert.equal(await send({email}),201)
  const row=await find(email,'pending','http_429')
  const count=calls.length
  const worker=await mf.getWorker()
  await worker.scheduled({cron:'*/5 * * * *'})
  assert.equal(calls.length,count)
  await db.prepare('UPDATE google_form_delivery SET due=0 WHERE inquiry_id=?').bind(row.id).run()
  reply=()=>new Response(recorded)
  await Promise.all([worker.scheduled({cron:'*/5 * * * *'}),worker.scheduled({cron:'*/5 * * * *'})])
  assert.equal((await find(email,'confirmed')).attempts,2)
  assert.equal(calls.length,count+1)
})

test('cron recovers a missed handoff without replaying an interrupted POST',async()=>{
  const n=calls.length
  await db.prepare("INSERT INTO inquiries VALUES ('missed',1,'missed@example.org','audit',?)")
    .bind(JSON.stringify({...sample,email:'missed@example.org',kind:'audit'})).run()
  await db.prepare("INSERT INTO inquiries VALUES ('ambiguous',1,'ambiguous@example.org','call','{}')").run()
  await db.prepare("UPDATE google_form_delivery SET state='sending',due=0 WHERE inquiry_id='ambiguous'").run()
  await (await mf.getWorker()).scheduled({cron:'*/5 * * * *'})
  assert.equal((await find('ambiguous@example.org','review')).result,'interrupted')
  assert.equal((await find('missed@example.org','confirmed')).attempts,1)
  assert.equal(calls.length,n+1)
})

test('a rejected D1 insert never sends any information to Google',async()=>{
  const count=calls.length
  await db.prepare("CREATE TRIGGER reject_sample BEFORE INSERT ON inquiries WHEN NEW.email='dbfail@example.org' BEGIN SELECT RAISE(ABORT, 'simulated failure'); END;").run()
  const status=await send({email:'dbfail@example.org'})
  assert.ok(status>=500)
  assert.equal(await db.prepare("SELECT id FROM inquiries WHERE email='dbfail@example.org'").first(),null)
  assert.equal(calls.length,count)
})
