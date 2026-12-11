import { requireAdmin, sameOrigin, readJSON, json, failure, APIError } from "../../../../../lib/api-utils";
import { findCard, db, auditStatement } from "../../../../../lib/card-store";
import { profileSchema } from "../../../../../lib/card-validation";
import { verifyImageReferences } from "../../../../../lib/card-media";
export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const u = await requireAdmin(); sameOrigin(request);
    const { id } = await context.params, body = await readJSON(request);
    const found = await findCard(id);
    if (!found || found.owner !== u.userId) throw new APIError("找不到這張名片。", 404);
    if (!Number.isInteger(body.version) || body.version !== found.card.version) throw new APIError("名片已在另一個頁面更新，請重新載入後再修改。", 409);
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) throw new APIError(parsed.error.issues[0].message);
    const p = parsed.data, database = db(), now = new Date().toISOString();
    await verifyImageReferences(u.userId, [p.portraitUrl]);
    const duplicate = await database.prepare("SELECT id FROM cards WHERE owner_id=? AND employee_code=? AND id<>?").bind(u.userId, p.employeeCode, id).first();
    if (duplicate) throw new APIError("這個員工編號已有另一張名片。", 409);
    let results;
    try { results = await database.batch([
      database.prepare("UPDATE cards SET employee_code=?,profile=?,status=?,version=version+1,updated_at=? WHERE id=? AND owner_id=? AND version=?").bind(p.employeeCode, JSON.stringify(p), p.status, now, id, u.userId, body.version),
      database.prepare("INSERT INTO audit (id,owner_id,action,detail,created_at) SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM cards WHERE id=? AND owner_id=? AND version=? AND updated_at=?)").bind(crypto.randomUUID(), u.userId, "更新名片", p.nameEn, now, id, u.userId, body.version + 1, now),
    ]); } catch (e) { if (String(e).includes("UNIQUE")) throw new APIError("這個員工編號已有另一張名片。", 409); throw e; }
    if (!results[0].meta.changes) throw new APIError("名片已更新，請重新載入後再修改。", 409);
    return json({ id });
  } catch (e) { return failure(e); }
}
