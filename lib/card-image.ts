import type { Card, CompanySettings } from "./card-types";
import { htmlEscape } from "./card-files";

type ImageAssets = { logo: string; qr: string; language?: "en" | "zh" };
const W = 1080, H = 1440, LEFT = 88, CONTENT = W - LEFT * 2;
const imageData = /^data:image\/png;base64,[a-zA-Z0-9+/=]+$/;
const font = "'PUD Sans Serif-M', 'PHK Sans', Arial, sans-serif";
function estimatedWidth(text: string, size: number) {
  return [...text].reduce((sum, char) => sum + size * (/\s/.test(char) ? .3 : char.codePointAt(0)! > 0x2e80 ? 1 : /[MW@]/.test(char) ? .85 : .56), 0);
}
export function fitImageText(text: string, size: number, maxWidth: number, maxLines = 1) {
  const source = text.replace(/\s+/g, " ").trim();
  const result: string[] = [];
  let line = "";
  for (const ch of source) {
    if (line && estimatedWidth(line + ch, size) > maxWidth) { result.push(line.trimEnd()); line = ch.trimStart(); }
    else line += ch;
  }
  if (line) result.push(line.trimEnd());
  if (result.length > maxLines) {
    result.length = maxLines;
    let last = result[maxLines - 1];
    while (last && estimatedWidth(last + "…", size) > maxWidth) last = [...last].slice(0, -1).join("");
    result[maxLines - 1] = last.trimEnd() + "…";
  }
  return result;
}
// Vector layout with embedded logo/QR and escaped text. The PNG exporter paints
// the text separately on canvas so it uses the same loaded fonts as the website.
export function makeCardImageSVG(card: Card, company: CompanySettings, assets: ImageAssets) {
  if (!imageData.test(assets.logo) || !imageData.test(assets.qr)) throw new Error("名片圖片素材格式不正確。");
  const zh = assets.language === "zh", esc = htmlEscape;
  const name = zh ? card.nameZh || card.nameEn : card.nameEn;
  const title = zh ? card.titleZh || card.titleEn : card.titleEn || card.titleZh;
  const department = zh ? card.departmentZh || card.department : card.department;
  const section = zh ? card.sectionZh || card.sectionEn : card.sectionEn;
  const address = zh ? card.addressZh || card.address || company.addressZh || company.address : card.address || company.address;
  const fax = card.fax || company.fax;
  const companyName = zh ? company.companyZh || company.companyEn : company.companyEn;
  const text = (value: string, y: number, size: number, options: { color?: string; weight?: number; align?: "start" | "middle"; maxLines?: number; x?: number; width?: number } = {}) => {
    const align = options.align || "start", x = options.x ?? (align === "middle" ? W / 2 : LEFT);
    return fitImageText(value, size, options.width || CONTENT, options.maxLines || 1).map((line, i) => `<text x="${x}" y="${y + i * size * 1.25}" font-size="${size}" font-weight="${options.weight || 400}" fill="${options.color || "#1a2b3d"}" text-anchor="${align}">${esc(line)}</text>`).join("");
  };
  const nameWidth = 562, nameX = 430, nameSize = zh ? 48 : 40;
  let identity = "";
  // Place each group relative to the last visible baseline, including wrapped names.
  const details = (zh ? [section, title] : [title, section]).filter(item => item?.trim());
  const nameY = zh && details.length ? 185 + (details.length - 1) * 32 + 65 : 216;
  const nameBottom = nameY + (fitImageText(name, nameSize, nameWidth, 2).length - 1) * nameSize * 1.25;
  const detailY = zh ? 185 : nameBottom + 41;
  details.forEach((item, i) => {
    identity += text(item!, detailY + i * 32, 24, { x: nameX, width: nameWidth });
  });
  identity += text(name, nameY, nameSize, { x: nameX, width: nameWidth, maxLines: 2 });
  const identityBottom = !zh && details.length ? detailY + (details.length - 1) * 32 : nameBottom;
  const divisionY = identityBottom + (zh ? 78 : 62);
  const showDivision = !zh && !!department?.trim();
  const companyY = divisionY + (showDivision ? 40 : 0);
  const organization = zh ? [companyName,department].filter(Boolean).join("　　") : companyName;
  const orgSize=Math.min(28,28*CONTENT/Math.max(1,estimatedWidth(organization,28)));
  const addressY = companyY + 35;
  const addressParts = address ? address.split(/\r?\n/).flatMap(line => fitImageText(line, 22, CONTENT, 3)).slice(0, 3) : [];
  const addressText = addressParts.map((line, i) => text(line, addressY + i * 28, 22, { color: "#44566a" })).join("");
  const phoneItems = [company.mainPhone ? `${zh ? "電話" : "Tel"}: ${company.mainPhone}` : "", card.phone ? `${zh ? "直線" : "Direct Line"}: ${card.phone}` : "", fax ? `${zh ? "傳真" : "Fax"}: ${fax}` : ""].filter(Boolean);
  const nums=[card.mobile,card.mobile2].filter(Boolean);
  const mobileText=nums.length ? (zh?"手提":"Mobile")+": "+nums.join(",  ") : "";
  const separate=nums.length>1 || phoneItems.length>=3;
  if(mobileText&&!separate)phoneItems.push(mobileText);
  const phones=phoneItems.join("   "),mobiles=separate?mobileText:"";
  const phoneY = addressParts.length ? addressY + (addressParts.length - 1) * 28 + 35 : companyY + 35;
  const mobileY=phoneY+(phones?32:0), emailY=mobileY+(mobiles?32:0);
  const lineSize=(value:string)=>Math.min(20,20*CONTENT/Math.max(1,estimatedWidth(value,20)));
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)} digital business card">
<rect width="${W}" height="${H}" fill="#fff"/>
<g font-family="${font}">
<image x="${LEFT}" y="70" width="314" height="${314 * 226 / 1477}" xlink:href="${assets.logo}"/>
${card.isDemo ? `<text x="992" y="94" text-anchor="end" font-size="16" fill="#8c9bab">${zh ? "示範資料" : "DEMO PROFILE"}</text>` : ""}
${identity}
${showDivision ? text(department,divisionY,Math.min(24,24*CONTENT/Math.max(1,estimatedWidth(department,24)))) : ""}
${text(organization,companyY,orgSize,{weight:600})}
${addressText}
${text(phones, phoneY, lineSize(phones), { maxLines: 1, color: "#44566a" })}
${text(mobiles, mobileY, lineSize(mobiles), { maxLines: 1, color: "#44566a" })}
${text(card.email ? `E-mail: ${card.email}` : "", emailY, 22, { color: "#44566a" })}
<path d="M88 720H992" stroke="#e5eaf0" stroke-width="2"/>
<image x="330" y="782" width="420" height="420" xlink:href="${assets.qr}"/>
${text(zh ? "掃碼查看電子名片及儲存聯絡人" : "Scan to view profile and save contact", 1250, 22, { color: "#6e8094", align: "middle" })}
<path d="M88 1330H992" stroke="#e9edf2" stroke-width="2"/>
${text(zh ? "電子名片" : "Digital business card", 1375, 19, { color: "#9aa7b7", align: "middle" })}
</g></svg>`;
}

async function toImageDataURL(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("未能讀取 Logo 圖片。"));
    reader.readAsDataURL(blob);
  });
}
export async function createCardPNG(card: Card, company: CompanySettings, qr: string, language: "en" | "zh") {
  const loadedFonts = await Promise.all([
    document.fonts.load('400 24px "PUD Sans Serif-M"', "Panasonic"),
    document.fonts.load('400 24px "PHK Sans"', "松下電器香港本部部門陳"),
  ]).catch(() => { throw new Error("未能載入指定名片字體，請稍後再試。"); });
  if (loadedFonts.some(faces => !faces.length)) throw new Error("未能載入指定名片字體，請稍後再試。");
  const response = await fetch("./brand/panasonic-logo.png", { cache: "force-cache" });
  if (!response.ok) throw new Error("未能載入公司 Logo，請稍後再試。");
  const logo = await toImageDataURL(await response.blob());
  const svg = makeCardImageSVG(card, company, { logo, qr, language });
  const vector = new DOMParser().parseFromString(svg, "image/svg+xml");
  const labels = Array.from(vector.querySelectorAll("text"));
  for (const label of labels) label.remove();
  const background = new XMLSerializer().serializeToString(vector);
  const objectURL = URL.createObjectURL(new Blob([background], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("未能產生名片圖片，請重新嘗試。")); image.src = objectURL; });
    const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("此瀏覽器暫未支援名片圖片下載。");
    context.drawImage(image, 0, 0, W, H);
    context.textBaseline = "alphabetic";
    for (const label of labels) {
      const size = Number(label.getAttribute("font-size")), weight = label.getAttribute("font-weight") || "400";
      context.font = `${weight} ${size}px ${font}`;
      context.fillStyle = label.getAttribute("fill") || "#1a2b3d";
      context.textAlign = label.getAttribute("text-anchor") === "middle" ? "center" : label.getAttribute("text-anchor") === "end" ? "right" : "left";
      context.fillText(label.textContent || "", Number(label.getAttribute("x")), Number(label.getAttribute("y")));
    }
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("未能匯出 PNG 圖片。")), "image/png"));
  } finally { URL.revokeObjectURL(objectURL); }
}