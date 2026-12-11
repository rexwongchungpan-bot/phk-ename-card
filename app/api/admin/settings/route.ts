import { requireAdmin, sameOrigin, readJSON, json, failure, APIError } from "../../../../lib/api-utils";
import { db, auditStatement, ensureWorkspace } from "../../../../lib/card-store";
import { companySchema } from "../../../../lib/card-validation";
import { verifyImageReferences } from "../../../../lib/card-media";
export async function PUT(request: Request) { try {
  const u = await requireAdmin(); sameOrigin(request); await ensureWorkspace(u.userId);
  const parsed = companySchema.safeParse(await readJSON(request));
  if (!parsed.success) throw new APIError(parsed.error.issues[0].message);
  await verifyImageReferences(u.userId, [parsed.data.coverUrl]);
  const company = { ...parsed.data, coverStyle: parsed.data.coverStyle || (parsed.data.coverUrl ? "custom" : "blueGold") };
  await db().batch([db().prepare("UPDATE workspaces SET settings=? WHERE owner_id=?").bind(JSON.stringify(company), u.userId), auditStatement(u.userId, "更新公司設定", company.companyEn)]);
  return json({ company });
} catch (e) { return failure(e); } }
