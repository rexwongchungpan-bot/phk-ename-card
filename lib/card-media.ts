import { env } from "cloudflare:workers";
import { APIError } from "./api-utils";
import { MAX_IMAGE_BYTES, MEDIA_PATH_PATTERN, mediaObjectKey } from "./card-media-ref";

export function imageBucket() { if (!env.BUCKET) throw new APIError("圖片服務暫時未連接，請稍後再試。", 503); return env.BUCKET; }
export async function mediaOwnerSegment(owner: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(owner));
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
export async function verifyImageReferences(owner: string, values: (string | undefined)[]) {
  const paths = [...new Set(values.filter((s): s is string => Boolean(s?.startsWith("/media/"))))];
  if (!paths.length) return;
  const segment = await mediaOwnerSegment(owner), bucket = imageBucket();
  await Promise.all(paths.map(async path => {
    const match = MEDIA_PATH_PATTERN.exec(path), key = mediaObjectKey(path);
    if (!match || !key || match[1] !== segment) throw new APIError("請使用此工作區上載的圖片。", 400);
    const object = await bucket.head(key);
    if (!object || object.customMetadata?.ownerId !== owner) throw new APIError("找不到已上載的圖片，請重新選圖上載。", 400);
  }));
}
export async function readImageForm(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;")) throw new APIError("請使用圖片上載表格。", 415);
  const limit = MAX_IMAGE_BYTES + 16_384;
  const reader = request.body?.getReader();
  if (!reader) throw new APIError("請選擇圖片。");
  const parts: Uint8Array[] = []; let total = 0;
  try {
    while (true) { const { done, value } = await reader.read(); if (done) break; total += value.byteLength; if (total > limit) { await reader.cancel(); throw new APIError("圖片太大，請選擇較小的圖片。", 413); } parts.push(value); }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total); let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
  try { return await new Response(bytes, { headers: { "Content-Type": request.headers.get("content-type")! } }).formData(); }
  catch { throw new APIError("圖片上載格式不正確。"); }
}
