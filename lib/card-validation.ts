import { z } from "zod";
import { PANASONIC_BLUE } from "./card-types";
import { MEDIA_PATH_PATTERN } from "./card-media-ref";
const line = (n: number) => z.string().trim().max(n).regex(/^[^\r\n\u0000-\u0008\u000b\u000c\u000e-\u001f]*$/, "請輸入單行文字");
const telephone = line(40).refine(s => !s || /^[+\d().\s-]+$/.test(s), "電話號碼格式不正確");
const imageURL = line(2000).refine(s => !s || MEDIA_PATH_PATTERN.test(s) || (() => { try { const u = new URL(s); return u.protocol === "https:" && !u.username && !u.password; } catch { return false; } })(), "請上載圖片或輸入有效的 HTTPS 圖片網址").optional().default("");
export const profileSchema = z.object({
  employeeCode: line(40).min(1, "請輸入員工編號").regex(/^[A-Za-z0-9_-]+$/, "員工編號只可使用英文字母、數字、- 或 _").transform(s => s.toUpperCase()),
  nameEn: line(100).min(1, "請輸入英文姓名"), nameZh: line(100),
  titleEn: line(120), titleZh: line(120), department: line(80),
  departmentZh: line(80).optional().default(""), sectionEn: line(100).optional().default(""), sectionZh: line(100).optional().default(""),
  email: line(254).refine(s => !s || z.string().email().safeParse(s).success, "Email 格式不正確"),
  phone: telephone, mobile: telephone, mobile2: telephone.optional().default(""), whatsapp: telephone,
  fax: telephone.optional().default(""),
  portraitUrl: imageURL,
  address: z.string().trim().max(500).refine(s => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s), "地址包含不支援的字元"),
  addressZh: z.string().trim().max(500).refine(s => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s), "地址包含不支援的字元").optional().default(""),
  status: z.enum(["active", "draft", "inactive"]), tint: z.enum(["blue", "teal", "plum", "gold"]), isDemo: z.boolean(),
});
export const companySchema = z.object({
  companyEn: line(150).min(1, "請輸入公司英文名稱"), companyZh: line(150),
  address: z.string().trim().max(500),
  addressZh: z.string().trim().max(500).optional().default(""),
  mainPhone: telephone.optional().default(""), fax: telephone.optional().default(""),
  website: line(500).refine(s => !s || (() => { try { const u = new URL(s); return u.protocol === "https:" && !u.username && !u.password; } catch { return false; } })(), "網站必須為有效的 HTTPS 網址"),
  brandColor: z.string().transform(s => s.toUpperCase()).pipe(z.literal(PANASONIC_BLUE, { errorMap: () => ({ message: "Panasonic Blue 必須為 #0041C0" }) })),
  coverUrl: imageURL,
  coverStyle: z.enum(["blueGold", "custom"]).optional(),
});
