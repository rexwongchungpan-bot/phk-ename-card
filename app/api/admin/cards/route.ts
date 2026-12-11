import { requireAdmin, sameOrigin, readJSON, json, failure, APIError } from "../../../../lib/api-utils";
import { ensureWorkspace, listCards, getCompany, listAudit, db, auditStatement } from "../../../../lib/card-store";
import { profileSchema } from "../../../../lib/card-validation";
import { verifyImageReferences } from "../../../../lib/card-media";
export async function GET() { try { const u = await requireAdmin(); await ensureWorkspace(u.userId); return json({ cards: await listCards(u.userId), company: await getCompany(u.userId), audit: await listAudit(u.userId) }); } catch (e) { return failure(e); } }
export async function POST(request: Request) {
  try {
    const u = await requireAdmin(); sameOrigin(request); await ensureWorkspace(u.userId);
    const result = profileSchema.safeParse(await readJSON(request));
    if (!result.success) throw new APIError(result.error.issues[0].message);
    const p = result.data, database = db();
    await verifyImageReferences(u.userId, [p.portraitUrl]);
    const exists = await database.prepare("SELECT id FROM cards WHERE owner_id=? AND employee_code=?").bind(u.userId, p.employeeCode).first();
    if (exists) throw new APIError("這個員工編號已有名片，請使用另一個編號。", 409);
    const id = crypto.randomUUID(), now = new Date().toISOString();
    try { await database.batch([
      database.prepare("INSERT INTO cards (id,owner_id,employee_code,profile,status,version,created_at,updated_at) VALUES (?,?,?,?,?,1,?,?)").bind(id, u.userId, p.employeeCode, JSON.stringify(p), p.status, now, now),
      auditStatement(u.userId, "新增名片", p.nameEn),
    ]); } catch (e) { if (String(e).includes("UNIQUE")) throw new APIError("這個員工編號已有名片。", 409); throw e; }
    return json({ id }, 201);
  } catch (e) { return failure(e); }
}
