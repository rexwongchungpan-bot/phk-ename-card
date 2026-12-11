import { requireAdmin, sameOrigin, json, failure, APIError } from "../../../../lib/api-utils";
import { ensureWorkspace } from "../../../../lib/card-store";
import { imageBucket, mediaOwnerSegment, readImageForm } from "../../../../lib/card-media";
import { MAX_IMAGE_BYTES, inspectImage } from "../../../../lib/card-media-ref";
export async function POST(request: Request) { try {
  const user = await requireAdmin(); sameOrigin(request);
  const form = await readImageForm(request), file = form.get("file"), kind = form.get("kind");
  if (!(file instanceof File) || !file.size) throw new APIError("請選擇圖片。");
  if (kind !== "portrait" && kind !== "cover") throw new APIError("請選擇頭像或封面圖片。");
  if (file.size > MAX_IMAGE_BYTES) throw new APIError("圖片太大，請選擇較小的圖片。", 413);
  const bytes = new Uint8Array(await file.arrayBuffer()), image = inspectImage(bytes);
  if (!image || image.type !== file.type) throw new APIError("請上載有效的 JPG、PNG 或 WebP 圖片。", 415);
  await ensureWorkspace(user.userId);
  const owner = await mediaOwnerSegment(user.userId), filename = `${crypto.randomUUID()}.${image.extension}`;
  await imageBucket().put(`card-images/${owner}/${filename}`, bytes, { httpMetadata: { contentType: image.type }, customMetadata: { ownerId: user.userId, kind, uploadedAt: new Date().toISOString() } });
  return json({ url: `/media/${owner}/${filename}`, width: image.width, height: image.height }, 201);
} catch (e) { return failure(e); } }
