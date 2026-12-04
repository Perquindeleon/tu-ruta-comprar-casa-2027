export const LOGIN_WINDOW_SECONDS=15*60;
export const LOGIN_IP_LIMIT=5;
export const LOGIN_GLOBAL_LIMIT=100;
const globalKey='admin-login:global';

async function privateIpKey(request:Request,secret:string){
  // Cloudflare supplies/overwrites this header. Never trust X-Forwarded-For.
  const value=request.headers.get('CF-Connecting-IP')?.trim().toLowerCase();
  const ip=value&&value.length<=64?value:'unknown';
  const encoder=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const digest=await crypto.subtle.sign('HMAC',key,encoder.encode(`admin-login:ip:${ip}`));
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
type Admission={allowed:number;global_blocked:number;global_reset:number|null;ip_reset:number|null};
export async function admitAdminLogin(db:D1Database,request:Request,secret:string,now=Math.floor(Date.now()/1000)){
  const ipKey=await privateIpKey(request,secret),requestId=crypto.randomUUID(),end=now+LOGIN_WINDOW_SECONDS;
  // All four statements execute in one D1 transaction. Admission is reserved before
  // checking a password, so concurrent requests cannot race past either limit.
  const results=await db.batch<Admission>([
    db.prepare('DELETE FROM admin_login_limits WHERE window_ends <= ?').bind(now),
    db.prepare(`INSERT INTO admin_login_limits (key_hash, attempts, window_ends, request_id)
      SELECT ?, 1, ?, ? WHERE NOT EXISTS (
        SELECT 1 FROM admin_login_limits WHERE key_hash = ? AND attempts >= ? AND window_ends > ?
      ) ON CONFLICT(key_hash) DO UPDATE SET attempts = attempts + 1, request_id = excluded.request_id
      WHERE admin_login_limits.attempts < ?`)
      .bind(ipKey,end,requestId,globalKey,LOGIN_GLOBAL_LIMIT,now,LOGIN_IP_LIMIT),
    // A blocked IP cannot consume the global allowance or allocate further IP rows
    // once the global limit is reached. A successful login does not reset limits.
    db.prepare(`INSERT INTO admin_login_limits (key_hash, attempts, window_ends, request_id)
      SELECT ?, 1, ?, ? WHERE EXISTS (
        SELECT 1 FROM admin_login_limits WHERE key_hash = ? AND request_id = ?
      ) ON CONFLICT(key_hash) DO UPDATE SET attempts = attempts + 1, request_id = excluded.request_id
      WHERE admin_login_limits.attempts < ?`)
      .bind(globalKey,end,requestId,ipKey,requestId,LOGIN_GLOBAL_LIMIT),
    db.prepare(`SELECT
      (EXISTS(SELECT 1 FROM admin_login_limits WHERE key_hash = ? AND request_id = ?)
        AND EXISTS(SELECT 1 FROM admin_login_limits WHERE key_hash = ? AND request_id = ?)) AS allowed,
      EXISTS(SELECT 1 FROM admin_login_limits WHERE key_hash = ? AND attempts >= ?) AS global_blocked,
      (SELECT window_ends FROM admin_login_limits WHERE key_hash = ?) AS global_reset,
      (SELECT window_ends FROM admin_login_limits WHERE key_hash = ?) AS ip_reset`)
      .bind(ipKey,requestId,globalKey,requestId,globalKey,LOGIN_GLOBAL_LIMIT,globalKey,ipKey),
  ]);
  const row=results[3]?.results?.[0];
  if(results.some(r=>!r.success)||!row)throw new Error('Login admission unavailable');
  return {allowed:row.allowed===1,retryAfter:Math.max(1,((row.global_blocked?row.global_reset:row.ip_reset)??end)-now)};
}
