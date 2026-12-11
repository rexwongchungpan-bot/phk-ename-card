import { getChatGPTUser } from "../../../chatgpt-auth";
import { imageBucket } from "../../../../lib/card-media";
import { mediaObjectKey } from "../../../../lib/card-media-ref";
import { db } from "../../../../lib/card-store";
import { failure } from "../../../../lib/api-utils";
const missing = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
export async function GET(_request: Request, context: { params: Promise<{ owner: string; file: string }> }) { try {
  const params = await context.params, path = `/media/${params.owner}/${params.file}`, key = mediaObjectKey(path);
  if (!key) return missing();
  const object = await imageBucket().get(key), owner = object?.customMetadata?.ownerId;
  if (!object || !owner) return missing();
  const user = await getChatGPTUser();
  if (user?.userId !== owner) {
    const allowed = await db().prepare("SELECT 1 AS allowed FROM cards WHERE owner_id=? AND status='active' AND json_extract(profile,'$.portraitUrl')=? UNION ALL SELECT 1 AS allowed FROM workspaces WHERE owner_id=? AND json_extract(settings,'$.coverUrl')=? AND COALESCE(json_extract(settings,'$.coverStyle'),'custom')='custom' AND EXISTS (SELECT 1 FROM cards WHERE owner_id=? AND status='active') LIMIT 1").bind(owner, path, owner, path, owner).first();
    if (!allowed) return missing();
  }
  const type = object.httpMetadata?.contentType;
  if (!type || !["image/jpeg", "image/png", "image/webp"].includes(type)) return missing();
  return new Response(object.body, { headers: { "Content-Type": type, "Content-Length": String(object.size), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox", ETag: object.httpEtag } });
} catch (e) { return failure(e); } }
