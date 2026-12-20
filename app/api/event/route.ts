import { env } from "cloudflare:workers";
export const dynamic = "force-dynamic";
type Event={id:number,owner:string,name:string,date:string,budget:string,note:string,invite:string,status:string,draw_id:string|null};
type Person={id:string,name:string,parent:string,email:string,wish:string,created:string,encrypted:string|null,delivery:string};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
const trim=(v:unknown,max:number)=>typeof v==="string"?v.trim().slice(0,max):"";
const uuid=()=>crypto.randomUUID();
const publicEvent=(e:Event)=>({name:e.name,date:e.date,budget:e.budget,note:e.note,status:e.status});
const emailReady=()=>!!(env.RESEND_API_KEY&&env.EMAIL_FROM&&env.DRAW_SECRET);
const db=()=>{if(!env.DB)throw Error("Base de datos no disponible");return env.DB};
const getEvent=()=>db().prepare("SELECT * FROM events WHERE id=1").first<Event>();
const getPeople=async()=> (await db().prepare("SELECT id,name,parent,email,wish,created,encrypted,delivery FROM participants ORDER BY created").all<Person>()).results;
const key=async()=>{if(!env.DRAW_SECRET)throw Error("Clave no configurada");return crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",new TextEncoder().encode(env.DRAW_SECRET)),"AES-GCM",false,["encrypt","decrypt"])};
const encode=(a:Uint8Array)=>btoa(String.fromCharCode(...a));
async function encrypt(data:unknown){const iv=crypto.getRandomValues(new Uint8Array(12));const bytes=await crypto.subtle.encrypt({name:"AES-GCM",iv},await key(),new TextEncoder().encode(JSON.stringify(data)));return encode(iv)+"."+encode(new Uint8Array(bytes));}
async function decrypt(s:string){const [a,b]=s.split(".").map(x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0)));return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:a},await key(),b)));}
function random(n:number){const a=new Uint32Array(1);const limit=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n;}
function assignments(p:Person[]){let q:Person[];do{q=[...p];for(let i=q.length-1;i>0;i--){const j=random(i+1);[q[i],q[j]]=[q[j],q[i]]}}while(q.some((x,i)=>x.id===p[i].id));return q;}
async function adminData(e:Event){const people=(await getPeople()).map(({encrypted,...p})=>p);return {event:{...publicEvent(e),invite:e.invite},people,emailReady:emailReady()};}
export async function GET(req:Request){try{const e=await getEvent();const user=req.headers.get("oai-authenticated-user-id");const invite=new URL(req.url).searchParams.get("invite");if(invite){if(!e||e.invite!==invite)return json({error:"Este enlace no es válido."},404);return json({event:publicEvent(e)});}if(!user)return json({error:"Inicia sesión como organizador."},401);if(!e)return json({setup:true,emailReady:emailReady()});if(e.owner!==user)return json({error:"No tienes permiso para acceder a la organización."},403);return json(await adminData(e));}catch{return json({error:"No se ha podido cargar el evento."},500)}}
export async function POST(req:Request){try{
 const origin=req.headers.get("origin");if(!origin||origin!==new URL(req.url).origin)return json({error:"Solicitud no válida."},403);
 if(!(req.headers.get("content-type")||"").includes("application/json"))return json({error:"Formato no válido."},415);
 const raw=await req.text();if(raw.length>12000)return json({error:"Solicitud demasiado grande."},413);
 const b=JSON.parse(raw);const e=await getEvent();const user=req.headers.get("oai-authenticated-user-id");const action=b.action;
 if(action==="register"){
 if(!e||b.invite!==e.invite||e.status!=="open")return json({error:"Las inscripciones no están disponibles."},409);
 const name=trim(b.name,80),parent=trim(b.parent,80),email=trim(b.email,200).toLowerCase(),wish=trim(b.wish,240);
 if(name.length<2||parent.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||b.consent!==true)return json({error:"Revisa los datos y acepta la información de privacidad."},400);
 const res=await db().prepare("INSERT OR IGNORE INTO participants (id,name,parent,email,normalized,wish,created,delivery) SELECT ?,?,?,?,?,?,?,'pending' WHERE EXISTS (SELECT 1 FROM events WHERE id=1 AND status='open' AND invite=?) AND (SELECT COUNT(*) FROM participants)<100").bind(uuid(),name,parent,email,name.toLocaleLowerCase("es").normalize("NFKC"),wish,new Date().toISOString(),e.invite).run();
 if(!res.meta.changes)return json({error:"No se ha podido inscribir. Comprueba si ya está inscrito o contacta con el organizador."},409);
 return json({ok:true});
 }
 if(!user)return json({error:"Acceso restringido."},401);
 if(action==="create"&&!e){const name=trim(b.name,100),date=trim(b.date,10),budget=trim(b.budget,40),note=trim(b.note,400);if(!name||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!budget)return json({error:"Completa el nombre, fecha y presupuesto."},400);
 await db().prepare("INSERT OR IGNORE INTO events (id,owner,name,date,budget,note,invite,status) VALUES (1,?,?,?,?,?,?,'open')").bind(user,name,date,budget,note,uuid()).run();
 const fresh=await getEvent();if(!fresh||fresh.owner!==user)return json({error:"Acceso restringido."},403);return json(await adminData(fresh));}
 if(!e||e.owner!==user)return json({error:"Acceso restringido."},403);
 if(action==="close"||action==="reopen"){await db().prepare("UPDATE events SET status=? WHERE id=1 AND status=?").bind(action==="close"?"closed":"open",action==="close"?"open":"closed").run();}
 else if(action==="delete"){await db().prepare("DELETE FROM participants WHERE id=? AND EXISTS (SELECT 1 FROM events WHERE id=1 AND status IN ('open','closed'))").bind(trim(b.id,100)).run();}
 else if(action==="purge"){if(e.status!=="drawn"||b.confirm!==true)return json({error:"Acción no permitida."},409);await db().prepare("DELETE FROM participants WHERE EXISTS (SELECT 1 FROM events WHERE id=1 AND status='drawn')").run();}
 else if(action==="draw"){
 if(e.status!=="closed"||b.confirm!==true)return json({error:"Cierra las inscripciones y confirma el sorteo."},409);
 if(!emailReady())return json({error:"Configura primero el servicio de correo."},409);
 const people=await getPeople();if(people.length<2)return json({error:"Se necesitan al menos dos participantes."},400);
 const receivers=assignments(people);const draw=uuid();
 const encrypted=await Promise.all(receivers.map(p=>encrypt({name:p.name,wish:p.wish})));
 const statements=[db().prepare("UPDATE events SET status='drawn',draw_id=? WHERE id=1 AND status='closed' AND (SELECT COUNT(*) FROM participants)=?").bind(draw,people.length),...people.map((p,i)=>db().prepare("UPDATE participants SET encrypted=?,delivery='pending' WHERE id=? AND EXISTS (SELECT 1 FROM events WHERE id=1 AND draw_id=?)").bind(encrypted[i],p.id,draw))];
 const result=await db().batch(statements);if(!result[0].meta.changes)return json({error:"El evento ha cambiado; recarga antes de continuar."},409);
 }
 else if(action==="send"){
 if(e.status!=="drawn"||!emailReady()||b.confirm!==true)return json({error:"No se puede enviar todavía."},409);
 const list=(await getPeople()).filter(p=>p.encrypted&&(p.delivery==="pending"||p.delivery==="failed")).slice(0,8);
 for(const p of list){const claim=await db().prepare("UPDATE participants SET delivery='sending' WHERE id=? AND delivery IN ('pending','failed')").bind(p.id).run();if(!claim.meta.changes)continue;
 try{const target=await decrypt(p.encrypted!);const result=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":e.draw_id+"/"+p.id},body:JSON.stringify({from:env.EMAIL_FROM,to:[p.email],subject:"Tu amigo invisible de "+e.name,text:"Hola, "+p.parent+":\n\nEl amigo invisible de "+p.name+" es: "+target.name+".\n"+(target.wish?"Ideas de regalo: "+target.wish+"\n":"")+"Presupuesto: "+e.budget+"\nFecha: "+e.date+"\n\n¡Guardad el secreto y disfrutad de la sorpresa!"})});
 await db().prepare("UPDATE participants SET delivery=?,encrypted=CASE WHEN ?='sent' THEN NULL ELSE encrypted END WHERE id=?").bind(result.ok?"sent":"failed",result.ok?"sent":"failed",p.id).run();
 }catch{await db().prepare("UPDATE participants SET delivery='uncertain' WHERE id=?").bind(p.id).run();}}
 }
 else return json({error:"Acción desconocida."},400);
 return json(await adminData((await getEvent())!));
 }catch{return json({error:"No se ha podido completar la operación. Actualiza el panel antes de intentarlo de nuevo."},500)}}
