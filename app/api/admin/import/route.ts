import { requireAdmin, sameOrigin, readJSON, json, failure, APIError } from "../../../../lib/api-utils";
import { ensureWorkspace, db, auditStatement, listCards } from "../../../../lib/card-store";
import { profileSchema } from "../../../../lib/card-validation";
import type { CardProfile } from "../../../../lib/card-types";
import { verifyImageReferences } from "../../../../lib/card-media";
export async function POST(request: Request) { try {
  const u = await requireAdmin(); sameOrigin(request); await ensureWorkspace(u.userId);
  const body = await readJSON(request);
  if (!Array.isArray(body.rows) || !body.rows.length || body.rows.length > 500) throw new APIError("每次請匯入 1 至 500 張名片。");
  const seen = new Set<string>();
  const profiles: CardProfile[] = body.rows.map((row: unknown, i: number) => {
    const parsed = profileSchema.safeParse(row);
    if (!parsed.success) throw new APIError(`第 ${i + 2} 行：${parsed.error.issues[0].message}`);
    if (seen.has(parsed.data.employeeCode)) throw new APIError(`第 ${i + 2} 行：員工編號在檔案中重複。`);
    seen.add(parsed.data.employeeCode); return parsed.data;
  });
  const existing = new Set((await listCards(u.userId)).map(c => c.employeeCode));
  await verifyImageReferences(u.userId, profiles.map(p => p.portraitUrl));
  const now = new Date().toISOString(), database = db();
  await database.batch([
    ...profiles.map(p => database.prepare("INSERT INTO cards (id,owner_id,employee_code,profile,status,version,created_at,updated_at) VALUES (?,?,?,?,?,1,?,?) ON CONFLICT(owner_id,employee_code) DO UPDATE SET profile=excluded.profile,status=excluded.status,version=cards.version+1,updated_at=excluded.updated_at").bind(crypto.randomUUID(), u.userId, p.employeeCode, JSON.stringify(p), p.status, now, now)),
    auditStatement(u.userId, "匯入名片", `${profiles.length} 張名片`),
  ]);
  return json({ created: profiles.filter(p => !existing.has(p.employeeCode)).length, updated: profiles.filter(p => existing.has(p.employeeCode)).length });
} catch (e) { return failure(e); } }
