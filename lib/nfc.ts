import {db,findCard,auditStatement} from './card-store';
import {requireAdmin,sameOrigin,readJSON,json,failure,APIError} from './api-utils';
export async function manageNfc(req:Request){try{
 const {userId}=await requireAdmin();const database=db();
 await database.prepare('CREATE TABLE IF NOT EXISTS nfc_tags(token TEXT PRIMARY KEY, serial TEXT NOT NULL, card_id TEXT NOT NULL, owner_id TEXT NOT NULL, issued TEXT NOT NULL, revoked TEXT, UNIQUE(owner_id,serial));').run();
 if(req.method==='GET')return json((await database.prepare('SELECT token,serial,card_id,issued,revoked FROM nfc_tags WHERE owner_id=? ORDER BY issued DESC').bind(userId).all()).results);
 if(req.method!=='POST')return json({},405);
 sameOrigin(req);const b=await readJSON(req),now=new Date().toISOString();
 if(b.action==='revoke'){const row=await database.prepare('SELECT serial FROM nfc_tags WHERE token=? AND owner_id=? AND revoked IS NULL').bind(b.token,userId).first();if(!row)throw new APIError('Card unavailable',404);await database.batch([database.prepare('UPDATE nfc_tags SET revoked=? WHERE token=? AND owner_id=?').bind(now,b.token,userId),auditStatement(userId,'停用 NFC',String(row.serial))]);return json({ok:true})}
 const serial=String(b.serial||'').trim().toUpperCase();if(b.action!=='issue'||!/^[-A-Z0-9]{1,40}$/.test(serial))throw new APIError('Invalid NFC serial');
 const card=await findCard(b.cardId);if(card?.owner!==userId||card.card.status!=='active')throw new APIError('Active card required');const token=crypto.randomUUID();
 if(await database.prepare('SELECT 1 FROM nfc_tags WHERE owner_id=? AND serial=?').bind(userId,serial).first())throw new APIError('Duplicate NFC serial',409);
 await database.batch([database.prepare('INSERT INTO nfc_tags(token,serial,card_id,owner_id,issued) VALUES(?,?,?,?,?)').bind(token,serial,b.cardId,userId,now),auditStatement(userId,'發出 NFC',serial)]);return json({token},201)
}catch(e){return failure(e)}}
export async function tap(req:Request,token:string){const row=await db().prepare("SELECT c.id FROM nfc_tags n JOIN cards c ON c.id=n.card_id AND c.owner_id=n.owner_id WHERE n.token=? AND n.revoked IS NULL AND c.status='active'").bind(token).first<{id:string}>();return new Response(row?null:'名片未能使用 / Card unavailable',{status:row?302:404,headers:{'Cache-Control':'no-store',...(row?{Location:new URL('/#'+row.id,req.url).href}:{})}})}
