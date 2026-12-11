import type { Card, CompanySettings } from "./card-types";
const escapeVCard = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
// Fold by UTF-8 octets without splitting a Unicode character (RFC 6350).
function foldLine(line: string) {
  let out = "", length = 0;
  const encoder = new TextEncoder();
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (length + size > 75) { out += "\r\n "; length = 1; }
    out += ch; length += size;
  }
  return out;
}
export function makeVCard(card: Card, company: CompanySettings, url: string) {
  const name = card.nameEn + (card.nameZh ? ` ${card.nameZh}` : "");
  const title = [card.titleEn, card.titleZh].filter(Boolean).join(" / ");
  const address = card.address || company.address || card.addressZh || company.addressZh;
  const fax = card.fax || company.fax;
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N;CHARSET=UTF-8:;${escapeVCard(name)};;;`, `FN;CHARSET=UTF-8:${escapeVCard(name)}`, `ORG;CHARSET=UTF-8:${[company.companyEn, card.department, card.sectionEn || ""].map(escapeVCard).join(";")}`];
  if (title) lines.push(`TITLE;CHARSET=UTF-8:${escapeVCard(title)}`);
  if (card.email) lines.push(`EMAIL;TYPE=work:${escapeVCard(card.email)}`);
  if (card.phone) lines.push(`TEL;TYPE=work:${card.phone.replace(/[^+\d]/g, "")}`);
  if (company.mainPhone && company.mainPhone.replace(/\D/g, "") !== card.phone.replace(/\D/g, "")) lines.push(`TEL;TYPE=work:${company.mainPhone.replace(/[^+\d]/g, "")}`);
  if (fax) lines.push(`TEL;TYPE=work,fax:${fax.replace(/[^+\d]/g, "")}`);
  for (const mobile of [card.mobile, card.mobile2]) if (mobile) lines.push(`TEL;TYPE=cell:${mobile.replace(/[^+\d]/g, "")}`);
  if (address) lines.push(`ADR;CHARSET=UTF-8;TYPE=work:;;${escapeVCard(address)};;;;`);
  lines.push(`URL:${url}`, `UID:urn:uuid:${card.id}`, `REV:${card.updatedAt.replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`, "END:VCARD");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
export const csvColumns = ["employeeCode", "nameEn", "nameZh", "titleEn", "titleZh", "divisionEn", "divisionZh", "departmentEn", "departmentZh", "email", "phone", "mobile", "mobile2", "whatsapp", "fax", "address", "addressZh", "portraitUrl", "status", "tint", "isDemo"] as const;
export function makeCSV(rows: Record<string, unknown>[], columns: readonly string[] = csvColumns) {
  const cell = (value: unknown) => {
    let str = String(value ?? "");
    // Prevent an exported text value from becoming an Excel formula.
    if (/^[=+@-]/.test(str) || /^[\t\r]/.test(str)) str = "'" + str;
    return `"${str.replace(/"/g, '""')}"`;
  };
  const canonical = columns.includes("divisionEn") || columns.includes("departmentEn");
  const legacyKey: Record<string, string> = { divisionEn: "department", divisionZh: "departmentZh", departmentEn: "sectionEn", departmentZh: "sectionZh" };
  return "\ufeff" + [columns.map(cell).join(","), ...rows.map(r => columns.map(c => cell(r[canonical ? legacyKey[c] || c : c])).join(","))].join("\r\n");
}
export function parseCSV(text: string): Record<string, string>[] {
  if (text.length > 1_000_000) throw new Error("CSV 檔案太大，請限制在 1 MB 內。");
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false, afterQuote = false;
  const src = text.replace(/^\ufeff/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else { quoted = false; afterQuote = true; } }
      else cell += ch;
    } else if (ch === '"' && cell === "" && !afterQuote) quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; afterQuote = false; }
    else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); if (row.some(x => x.trim())) rows.push(row); row = []; cell = ""; afterQuote = false;
    } else { if (afterQuote && ch.trim()) throw new Error("CSV 引號格式不正確。"); if (!afterQuote) cell += ch; }
  }
  if (quoted) throw new Error("CSV 有未關閉的引號。");
  row.push(cell); if (row.some(x => x.trim())) rows.push(row);
  const headers = rows.shift()?.map(x => x.trim()) ?? [];
  if (!headers.includes("employeeCode") || !headers.includes("nameEn")) throw new Error("CSV 必須包含 employeeCode 和 nameEn 欄位。請先下載範本。");
  if (new Set(headers).size !== headers.length) throw new Error("CSV 有重複的欄位名稱。");
  if (rows.length > 500) throw new Error("每次最多匯入 500 張名片。");
  if (!rows.length) throw new Error("CSV 沒有名片資料。");
  return rows.map((r, i) => {
    if (r.length !== headers.length) throw new Error(`第 ${i + 2} 行的欄位數量不正確。`);
    const values = Object.fromEntries(headers.map((h, j) => [h, r[j].replace(/^'(?=[=+@-])/, "")]));
    if (headers.includes("divisionEn") || headers.includes("departmentEn") || headers.includes("divisionZh")) {
      const { divisionEn, divisionZh, departmentEn, departmentZh, ...rest } = values;
      return { ...rest, department: divisionEn || "", departmentZh: divisionZh || "", sectionEn: departmentEn || "", sectionZh: departmentZh || "" };
    }
    return values;
  });
}
export function htmlEscape(s: string) { return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!)); }
export function makeSignature(card: Card, company: CompanySettings, url: string) {
  const e = htmlEscape;
  return `<table role="presentation" style="font-family:Arial,sans-serif;font-size:13px;color:#27374a;border-left:3px solid ${e(company.brandColor)};padding-left:14px"><tr><td style="font-weight:bold;font-size:16px">${e(card.nameEn)} ${e(card.nameZh)}</td></tr><tr><td>${e(card.titleEn)}${card.department ? " | " + e(card.department) : ""}</td></tr><tr><td style="font-weight:bold;padding-top:6px;color:${e(company.brandColor)}">${e(company.companyEn)}</td></tr>${card.phone ? `<tr><td>Tel: ${e(card.phone)}</td></tr>` : ""}${card.mobile ? `<tr><td>Mobile 1: ${e(card.mobile)}</td></tr>` : ""}${card.mobile2 ? `<tr><td>Mobile 2: ${e(card.mobile2)}</td></tr>` : ""}${card.email ? `<tr><td><a href="mailto:${e(card.email)}">${e(card.email)}</a></td></tr>` : ""}<tr><td style="padding-top:8px"><a href="${e(url)}" style="color:${e(company.brandColor)}">View my digital business card</a></td></tr></table>`;
}
