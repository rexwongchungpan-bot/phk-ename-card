import { getChatGPTUser } from "../app/chatgpt-auth";
export class APIError extends Error { constructor(message: string, public status = 400) { super(message); } }
export async function requireAdmin() { const user = await getChatGPTUser(); if (!user) throw new APIError("請先登入後再管理名片。", 401); return user; }
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) throw new APIError("請從管理頁面提交操作。", 403);
}
export async function readJSON(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new APIError("請使用 JSON 格式提交資料。", 415);
  const text = await request.text();
  if (text.length > 1_000_000) throw new APIError("提交的資料太大。", 413);
  try { return JSON.parse(text); } catch { throw new APIError("資料格式不正確。"); }
}
export function json(data: unknown, status = 200) { return Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } }); }
export function failure(error: unknown) {
  if (error instanceof APIError) return json({ error: error.message }, error.status);
  console.error("Card operation failed", error instanceof Error ? error.message : "unknown");
  return json({ error: "暫時未能儲存或讀取資料，請稍後重試。" }, 500);
}
