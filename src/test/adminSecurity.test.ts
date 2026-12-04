import {describe,it,expect,vi,afterEach} from 'vitest';
import {createInMemoryD1,createPagesContext} from './helpers/d1TestHelper';
import {admitAdminLogin,LOGIN_IP_LIMIT,LOGIN_GLOBAL_LIMIT,LOGIN_WINDOW_SECONDS} from '../../functions/lib/loginLimits';
import {onRequestPost as login} from '../../functions/api/admin/login';
import {onRequestGet as list} from '../../functions/api/admin/projects';
import {onRequestGet as detail} from '../../functions/api/admin/projects/[id]';
import {onRequestPost as proposal} from '../../functions/api/admin/projects/[id]/proposals';
import {onRequestPost as attach} from '../../functions/api/admin/projects/[id]/proposals/[version]/pdf';
import {onRequestPost as start} from '../../functions/api/admin/projects/[id]/start-production';
import {onRequestGet as publicProposal} from '../../functions/api/proposals/[token]';
import {onRequestGet as publicPdf} from '../../functions/api/proposals/[token]/pdf';
import {onRequestPost as feedback} from '../../functions/api/proposals/[token]/feedback';
import {buildSessionCookieHeader,createAdminSessionToken,requireAdminAuth} from '../../functions/lib/auth';
import type {PortalEnv} from '../../functions/lib/env';
const secret='test-only-independent-session-secret-2026';
const password='test-only-password';
const req=(ip='192.0.2.1',provided=password,extra:Record<string,string>={})=>new Request('https://portal.example/api/admin/login',{
 method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':ip,...extra},body:JSON.stringify({password:provided}),
});
const setup=()=>{const s=createInMemoryD1();return {...s,env:{DB:s.db,ADMIN_PASSWORD:password,ADMIN_SESSION_SECRET:secret} as PortalEnv};};
afterEach(()=>vi.restoreAllMocks());
describe('Persistent atomic administrative login admission',()=>{
 it('limits password guessing, including correct credentials after the limit, and does not issue a session',async()=>{
  const {env}=setup();
  for(let i=0;i<LOGIN_IP_LIMIT;i++)expect((await login(createPagesContext(req(undefined,'wrong'),env))).status).toBe(401);
  const blocked=await login(createPagesContext(req(),env));expect(blocked.status).toBe(429);
  expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);expect(blocked.headers.get('Set-Cookie')).toBeNull();
  expect(blocked.headers.get('Cache-Control')).toBe('no-store');
 });
 it('persists between new service/env objects and ignores spoofed X-Forwarded-For',async()=>{
  const {db,env}=setup();for(let i=0;i<LOGIN_IP_LIMIT;i++)await admitAdminLogin(db,req(),secret,1000);
  expect((await admitAdminLogin({...db,prepare:db.prepare,batch:db.batch} as D1Database,req(undefined,password,{'X-Forwarded-For':'198.51.100.7'}),secret,1001)).allowed).toBe(false);
  expect((await admitAdminLogin(db,req('192.0.2.2'),secret,1001)).allowed).toBe(true);
  expect(env.DB).toBe(db);
 });
 it('serializes concurrent reservations with exactly five admissions',async()=>{
  const {db}=setup();const results=await Promise.all(Array.from({length:20},()=>admitAdminLogin(db,req(),secret,1000)));
  expect(results.filter(r=>r.allowed)).toHaveLength(LOGIN_IP_LIMIT);
 });
 it('caps distributed attempts and stops new rows after the global limit',async()=>{
  const {db,sqlite}=setup();for(let i=0;i<LOGIN_GLOBAL_LIMIT;i++)expect((await admitAdminLogin(db,req(`192.0.2.${i}`),secret,1000)).allowed).toBe(true);
  const rows=sqlite.prepare('SELECT COUNT(*) AS n FROM admin_login_limits').get()!.n;
  expect(await admitAdminLogin(db,req('198.51.100.1'),secret,1001)).toEqual({allowed:false,retryAfter:899});
  expect(sqlite.prepare('SELECT COUNT(*) AS n FROM admin_login_limits').get()!.n).toBe(rows);
 });
 it('does not let a blocked IP exhaust global allowance',async()=>{
  const {db,sqlite}=setup();for(let i=0;i<30;i++)await admitAdminLogin(db,req(),secret,1000);
  expect(sqlite.prepare("SELECT attempts FROM admin_login_limits WHERE key_hash='admin-login:global'").get()!.attempts).toBe(5);
 });
 it('expires exactly at the window boundary and prunes inactive identifiers',async()=>{
  const {db,sqlite}=setup();for(let i=0;i<5;i++)await admitAdminLogin(db,req(),secret,1000);
  expect(await admitAdminLogin(db,req(),secret,1899)).toMatchObject({allowed:false,retryAfter:1});
  expect((await admitAdminLogin(db,req('192.0.2.2'),secret,1000+LOGIN_WINDOW_SECONDS)).allowed).toBe(true);
  expect(sqlite.prepare('SELECT COUNT(*) AS n FROM admin_login_limits').get()!.n).toBe(2);
 });
 it('stores no raw IP, password or session secret',async()=>{
  const {db,sqlite}=setup();await admitAdminLogin(db,req(),secret,1000);
  const stored=JSON.stringify(sqlite.prepare('SELECT * FROM admin_login_limits').all());
  for(const value of ['192.0.2.1',password,secret])expect(stored).not.toContain(value);
 });
 it('fails closed if D1/schema is unavailable, without leaking an exception or cookie',async()=>{
  const {env,sqlite}=setup();sqlite.exec('DROP TABLE admin_login_limits');
  const res=await login(createPagesContext(req(),env));expect(res.status).toBe(503);expect(res.headers.get('Set-Cookie')).toBeNull();
  expect(await res.text()).not.toContain('SQLITE');
 });
 it('leaves successful logins counted and sends protected HTTPS cookies',async()=>{
  const {env}=setup();const res=await login(createPagesContext(req(),env));expect(res.status).toBe(200);
  const cookie=res.headers.get('Set-Cookie')!;for(const flag of ['; Secure','; HttpOnly','; SameSite=Lax','; Path=/','Max-Age=43200'])expect(cookie).toContain(flag);
  expect(cookie).not.toContain(password);expect(cookie).not.toContain(secret);
  for(let i=1;i<5;i++)await login(createPagesContext(req(),env));expect((await login(createPagesContext(req(),env))).status).toBe(429);
 });
 it('uses a shared conservative bucket when Cloudflare client IP is absent',async()=>{
  const {db}=setup();for(let i=0;i<5;i++)await admitAdminLogin(db,new Request('https://portal.example'),secret,1000);
  expect((await admitAdminLogin(db,new Request('https://portal.example', {headers:{'X-Forwarded-For':'192.0.2.99'}}),secret,1000)).allowed).toBe(false);
 });
});
describe('Admin authorization, origins and client isolation',()=>{
 it('rejects cross-origin login before touching the limiter',async()=>{
  const {env,sqlite}=setup();expect((await login(createPagesContext(req(undefined,password,{Origin:'https://attacker.example'}),env))).status).toBe(403);
  expect(sqlite.prepare('SELECT COUNT(*) AS n FROM admin_login_limits').get()!.n).toBe(0);
 });
 it('protects every privileged read/write handler without a session',async()=>{
  const {env}=setup();const params={id:'other-client',version:'1'};
  expect((await list(createPagesContext(new Request('https://portal.example/api/admin/projects'),env))).status).toBe(401);
  expect((await detail(createPagesContext(new Request('https://portal.example/api/admin/projects/other-client'),env,params))).status).toBe(401);
  for(const handler of [proposal,attach,start])expect((await handler(createPagesContext(new Request('https://portal.example/api/admin/projects/other-client',{method:'POST'}),env,params))).status).toBe(401);
 });
 it('denies cross-origin writes even with a valid session, and accepts same-origin writes',async()=>{
  const {env}=setup();const token=await createAdminSessionToken(secret),cookie=buildSessionCookieHeader(new Request('https://portal.example'),token).split(';')[0];
  const request=(origin:string)=>new Request('https://portal.example/api/admin/projects/a',{method:'POST',headers:{Cookie:cookie,Origin:origin}});
  expect(await requireAdminAuth(request('https://attacker.example'),env)).toMatchObject({ok:false,response:{status:403}});
  expect(await requireAdminAuth(request('https://portal.example'),env)).toEqual({ok:true});
 });
 it('scopes public proposals, PDFs and feedback to the token rather than supplied project IDs',async()=>{
  const {env,sqlite}=setup();for(const id of ['a','b']){
   sqlite.prepare("INSERT INTO projects (id,request_code,dedup_key,name,email,whatsapp,answers_json,status,current_version,created_at,updated_at) VALUES (?,?,?,?,?,?,?,'under_review',1,'2026-12-04','2026-12-04')").run(id,id,id,`Client ${id}`,`${id}@example.invalid`,'555','{}');
   sqlite.prepare("INSERT INTO proposals (id,project_id,version,token,content_json,pdf_filename,pdf_size_bytes,pdf_storage_key,created_at) VALUES (?,?,1,?,?,?,8,?,'2026-12-04')").run(`p-${id}`,id,`token-${id}`,JSON.stringify({title:`Proposal ${id}`}),`${id}.pdf`,`pdf-${id}`);
   sqlite.prepare("INSERT INTO proposal_pdfs VALUES (?,?,'application/pdf',8,?,'2026-12-04')").run(`pdf-${id}`,`p-${id}`,Buffer.from(`PDF-${id}`).toString('base64'));
  }
  const url='https://portal.example/api/proposals/token-a?project_id=b';
  const pub=await publicProposal(createPagesContext(new Request(url),env,{token:'token-a'}));const body=await pub.text();expect(pub.status).toBe(200);
  expect(body).toContain('Proposal a');expect(body).not.toContain('Proposal b');expect(body).not.toContain('a@example.invalid');expect(body).not.toContain('b@example.invalid');
  const pdf=await publicPdf(createPagesContext(new Request(`${url}/pdf`),env,{token:'token-a'}));expect(await pdf.text()).toBe('PDF-a');
  const response=await feedback(createPagesContext(new Request(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({decision:'approved',approverName:'Example',comments:'',projectId:'b',proposalId:'p-b'})}),env,{token:'token-a'}));
  expect(response.status).toBe(200);expect(sqlite.prepare("SELECT status FROM projects WHERE id='b'").get()!.status).toBe('under_review');
  expect(sqlite.prepare('SELECT project_id,proposal_id FROM feedback').get()).toMatchObject({project_id:'a',proposal_id:'p-a'});
  expect((await publicProposal(createPagesContext(new Request(url),env,{token:'unknown'}))).status).toBe(404);
 });
});
