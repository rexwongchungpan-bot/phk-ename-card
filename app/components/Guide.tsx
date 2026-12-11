"use client";
import { useLanguage } from "./LanguageProvider";
import { Building2, CreditCard, QrCode, Globe, Nfc, Info, Check } from "lucide-react";
export default function Guide() {
  const { t } = useLanguage();
 return <div className="guide-content"><div className="guide-intro panel"><span className="eyebrow">GETTING STARTED</span><h2>{t("由一張名片開始。")}</h2><p>{t("先完成公司設定，再建立名片，便可預覽中英文版本及測試聯絡人下載。")}</p></div><div className="guide-grid">{[
  { icon: Building2, step: "01", title: t("設定公司資料"), text: t("在「公司設定」填入核准的公司名稱、地址及網站。共用資料更新後，所有名片會使用最新設定。") },
  { icon: CreditCard, step: "02", title: t("建立或匯入名片"), text: t("逐張新增，或下載 Excel 範本批量匯入。員工編號須唯一；相同編號會更新名片並保留連結。示範名片使用虛構資料。") },
  { icon: QrCode, step: "03", title: t("預覽及分享"), text: t("按「檢視名片」切換 EN／繁，測試儲存聯絡人。分享視窗可下載完整 PNG 名片圖片（Logo、姓名、QR Code），儲存在手機相簿出示；亦可單獨下載 QR Code。") },
  { icon: Globe, step: "04", title: t("接駁正式對外網址"), text: t("目前為私人試用版，只有你可存取。正式客戶使用前，需要公司 IT 認可的對外網址、管理員權限及持續維護安排。") },
].map(s => <article className="guide-step panel" key={s.step}><div className="guide-step-top"><s.icon size={24} /><span>{s.step}</span></div><h3>{s.title}</h3><p>{s.text}</p></article>)}</div><div className="guide-notes panel"><h3><Info size={20} />{t("使用時要知道")}</h3><p><Check size={16} />{t("更新姓名、電話或職位後，原有分享網址及 QR Code 仍然可用。")}</p><p><Check size={16} />{t("停用名片後，名片頁面及聯絡人下載會停止提供資料。")}</p><p><Info size={16} />{t("客戶已儲存在手機的聯絡人不會隨網頁更新，需重新儲存。")}</p><p><Nfc size={16} />{t("NFC 卡只需寫入固定 HTTPS 連結。實際感應及開啟方式取決於手機支援。")}</p></div></div>; }
