export type CardStatus = "active" | "draft" | "inactive";
export type CardProfile = {
  employeeCode: string;
  nameEn: string;
  nameZh: string;
  titleEn: string;
  titleZh: string;
  // Keep persisted field names compatible: department = Division,
  // departmentZh = Division (Chinese), sectionEn/sectionZh = Department.
  department: string;
  departmentZh?: string;
  sectionEn?: string;
  sectionZh?: string;
  email: string;
  phone: string;
  mobile: string;
  mobile2?: string;
  whatsapp: string;
  address: string;
  addressZh?: string;
  fax?: string;
  portraitUrl?: string;
  status: CardStatus;
  tint: "blue" | "teal" | "plum" | "gold";
  isDemo: boolean;
};
export type Card = CardProfile & { id: string; version: number; createdAt: string; updatedAt: string };
export type CompanySettings = { companyEn: string; companyZh: string; address: string; addressZh?: string; mainPhone?: string; fax?: string; website: string; brandColor: string; coverUrl?: string; coverStyle?: "blueGold" | "custom" };
export type AuditEvent = { id: string; action: string; detail: string; createdAt: string };
// Display RGB from the user-supplied Panasonic Blue guide; print uses C100 M64 Y0 K0.
export const PANASONIC_BLUE = "#0041C0";
export const BLUE_GOLD_COVER = { portrait: "./brand/phk-blue-gold-cover-portrait.png", landscape: "./brand/phk-blue-gold-cover-landscape.png" };
export const defaultCompany: CompanySettings = {
  companyEn: "Panasonic Hong Kong Co., Limited",
  companyZh: "松下電器香港有限公司",
  address: "",
  addressZh: "", mainPhone: "", fax: "",
  website: "",
  brandColor: PANASONIC_BLUE,
  coverStyle: "blueGold",
};
// Shared company details transcribed from the user-supplied PHK sample; personal
// email and direct-line details from that sample are deliberately not a preset.
export const phkCompanyTemplate = {
  companyEn: "Panasonic Hong Kong Co., Limited",
  companyZh: "松下電器香港有限公司",
  address: "Level 9, Tower II, Grand Century Place,\n193 Prince Edward Road West, Mongkok, Kowloon, Hong Kong",
  addressZh: "香港九龍旺角太子道西193號\n新世紀廣場2期9樓",
  mainPhone: "+852 2367 0181",
  fax: "+852 2369 3551",
} satisfies Partial<CompanySettings>;
export const blankProfile: CardProfile = {
  employeeCode: "", nameEn: "", nameZh: "", titleEn: "", titleZh: "", department: "",
  email: "", phone: "", mobile: "", mobile2: "", whatsapp: "", address: "", status: "draft", tint: "blue", isDemo: false,
  departmentZh: "", sectionEn: "", sectionZh: "", addressZh: "", fax: "", portraitUrl: "",
};
export const statusLabels: Record<CardStatus, string> = { active: "已啟用", draft: "草稿", inactive: "已停用" };
export function initials(name: string) { return name.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join("").toUpperCase(); }
