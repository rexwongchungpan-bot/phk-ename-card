import { getChatGPTUser } from "../../../chatgpt-auth";
import { findCard, getCompany } from "../../../../lib/card-store";
import { makeVCard } from "../../../../lib/card-files";
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params, found = await findCard(id), user = await getChatGPTUser();
  if (!found || (found.card.status !== "active" && found.owner !== user?.userId)) return new Response("Card unavailable", { status: 404 });
  if (found.card.status === "inactive") return new Response("Card deactivated", { status: 410 });
  const company = await getCompany(found.owner), origin = new URL(request.url).origin;
  return new Response(makeVCard(found.card, company, `https://rexwongchungpan-bot.github.io/phk-ename-card/?id=${id}`), { headers: {
    "Content-Type": "text/vcard; charset=utf-8",
    "Content-Disposition": `attachment; filename="${found.card.employeeCode}.vcf"`,
    "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
  } });
}
