import type { Card, CompanySettings } from "./card-types";
import { htmlEscape } from "./card-files";

type ImageAssets = { logo: string; qr: string; language?: "en" | "zh" };
const W = 1440, H = 720, LEFT = 54, CONTENT = W - LEFT * 2;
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
  const label=(v:string|undefined,x:number,y:number,size:number,width:number,weight=400)=>v?.trim()? `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" data-width="${width}" fill="#171717">${esc(v.trim())}</text>`:"";
  const rows:string[]=[];
  const mobiles=[card.mobile,card.mobile2].map(v=>v?.trim()).filter(Boolean);
  const numbers=[[zh?"電話":"Tel",company.mainPhone],[zh?"直線":"Direct Line",card.phone],[zh?"傳真":"Fax",fax]].filter(([,v])=>v?.trim()).map(([k,v])=>k+": "+v);
  if(mobiles.length===1 && numbers.length<3)numbers.push((zh?"手提":"Mobile")+": "+mobiles[0]);
  else if(mobiles.length)rows.push((zh?"手提":"Mobile")+": "+mobiles.join(",  "));
  if(numbers.length)rows.unshift(numbers.join("    "));
  if(card.email)rows.push("E-mail: "+card.email);
  const addressRows=(address||"").split(/\r?\n/).flatMap(v=>fitImageText(v,30,CONTENT,3)).slice(0,3);
  const org=zh?label([companyName,department].filter(Boolean).join("　　"),LEFT,372,44,CONTENT,600):
    label(department,LEFT,333,36,CONTENT)+label(companyName,LEFT,392,47,CONTENT,600);
  const identity=zh?label(section,420,86,36,745)+label(title,420,142,36,745)+label(name,420,250,83,745):
    label(name,420,122,71,745)+label(title,420,185,34,745)+label(section,420,233,34,745);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}"><rect width="100%" height="100%" fill="white"/><image x="54" y="66" width="308" height="48" xlink:href="${assets.logo}"/><image x="1190" y="45" width="202" height="202" xlink:href="${assets.qr}"/>${identity}${org}${[...addressRows,...rows].map((v,i)=>label(v,LEFT,460+i*43,30,CONTENT)).join("")}</svg>`;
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
      context.fillText(label.textContent || "", Number(label.getAttribute("x")), Number(label.getAttribute("y")), Number(label.getAttribute("data-width")));
    }
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("未能匯出 PNG 圖片。")), "image/png"));
  } finally { URL.revokeObjectURL(objectURL); }
}
