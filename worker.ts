import {manageNfc,tap} from './lib/nfc';
import {identity} from './app/chatgpt-auth';import * as cards from './app/api/admin/cards/route';import * as card from './app/api/admin/cards/[id]/route';import * as images from './app/api/admin/images/route';import * as settings from './app/api/admin/settings/route';import * as bulk from './app/api/admin/import/route';import * as media from './app/media/[owner]/[file]/route';import * as contact from './app/c/[id]/contact.vcf/route';import {findCard,getCompany} from './lib/card-store';
const pages='https://rexwongchungpan-bot.github.io/phk-ename-card/';
async function digest(s:string){return new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))}
export default {async fetch(req:Request,env:any){const u=new URL(req.url),p=u.pathname,parts=p.split('/');const auth=req.headers.get('Authorization')||'';let ok=false;if(env.ADMIN_PASSWORD && auth){const a=await digest(auth),b=await digest('Basic '+btoa('admin:'+env.ADMIN_PASSWORD));ok=a.reduce((v,n,i)=>v|(n^b[i]),0)===0}
return identity.run(ok?{userId:'phk-admin'}:null,async()=>{let res:Response;
if(req.method==='GET'&&/^\/n\/[a-f0-9-]{36}$/.test(p))return tap(req,parts[2]);
if(p==='/api/admin/nfc')return manageNfc(req);
if(req.method==='GET'&&p.startsWith('/public/')){const f=await findCard(parts[2]);res=!f||f.card.status==='draft'&&!ok?new Response(null,{status:404}):f.card.status==='inactive'?new Response(null,{status:410}):Response.json({card:f.card,company:await getCompany(f.owner),isOwner:ok&&f.owner==='phk-admin'})}
else if(req.method==='GET'&&p.startsWith('/media/'))res=await media.GET(req,{params:Promise.resolve({owner:parts[2],file:parts[3]})});
else if(req.method==='GET'&&p.startsWith('/c/')&&parts[3]==='contact.vcf')res=await contact.GET(req,{params:Promise.resolve({id:parts[2]})});
else if((req.method==='GET'||req.method==='HEAD')&&(p==='/'||/^\/(assets|fonts|brand|templates)\//.test(p)))return env.ASSETS.fetch(req);
else if(!ok)return new Response('Admin sign-in required',{status:401,headers:{'WWW-Authenticate':'Basic realm="PHK admin", charset="UTF-8"','Cache-Control':'no-store'}});
else if(p==='/admin')return env.ASSETS.fetch(new Request(new URL('/',u),{method:'GET'}));
else if(p.startsWith('/api/')){const routes:any={'/api/admin/cards':cards,'/api/admin/images':images,'/api/admin/settings':settings,'/api/admin/import':bulk};const handler=(routes[p]||(/^\/api\/admin\/cards\/[^/]+$/.test(p)?card:{}))[req.method];res=typeof handler==='function'?await handler(req,{params:Promise.resolve({id:parts[4]})}):new Response(null,{status:405})}
else return env.ASSETS.fetch(req);
const h=new Headers(res.headers);h.set('Cache-Control','no-store');h.set('Access-Control-Allow-Origin',new URL(pages).origin);return new Response(res.body,{status:res.status,headers:h})})}}
