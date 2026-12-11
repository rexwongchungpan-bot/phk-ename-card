"use client";
import { useLanguage } from "./LanguageProvider";
import { useState, type FormEvent } from "react";
import { Building2, Save, LoaderCircle, Palette } from "lucide-react";
import { defaultCompany, PANASONIC_BLUE, phkCompanyTemplate, type CompanySettings } from "../../lib/card-types";
import ImageUploadField from "./ImageUploadField";
export default function CompanyForm({ company, onSave }: { company: CompanySettings; onSave: (c: CompanySettings) => Promise<void> }) {
  const { t } = useLanguage();

  const [value, setValue] = useState({ ...defaultCompany, ...company, brandColor: PANASONIC_BLUE }), [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false), [error, setError] = useState("");
  async function submit(e: FormEvent) { e.preventDefault(); if (uploading) return; setBusy(true); setError(""); try { await onSave(value); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }
  return <form onSubmit={submit} className="settings-panel panel">
    <div className="panel-heading"><div className="section-icon"><Building2 size={22} /></div><div><h2>{t("公司資料")}</h2><p>{t("以下設定會套用至工作區內的所有名片。")}</p></div></div>
    <div className="company-template-note"><div><strong>{t("使用你提供的 PHK 名片樣版資料")}</strong><p>{t("填入公司名稱、中英文地址、總機及傳真；核對後按儲存即可套用。")}</p></div><button className="btn btn-light btn-small" type="button" onClick={() => setValue(v => ({ ...v, ...phkCompanyTemplate }))}>{t("套用 PHK 樣版")}</button></div>
    <div className="form-grid">
      <label className="field"><span>{t("公司英文名稱 *")}</span><input required maxLength={150} value={value.companyEn} onChange={e => setValue(v => ({ ...v, companyEn: e.target.value }))} /></label>
      <label className="field"><span>{t("公司中文名稱")}</span><input maxLength={150} value={value.companyZh} onChange={e => setValue(v => ({ ...v, companyZh: e.target.value }))} /></label>
      <label className="field full-field"><span>{t("英文公司地址")}</span><textarea maxLength={500} rows={3} value={value.address} placeholder={t("填入公司核准的辦公室地址")} onChange={e => setValue(v => ({ ...v, address: e.target.value }))} /></label>
      <label className="field full-field"><span>{t("中文公司地址")}</span><textarea maxLength={500} rows={2} value={value.addressZh || ""} onChange={e => setValue(v => ({ ...v, addressZh: e.target.value }))} /></label>
      <label className="field"><span>{t("公司總機")}</span><input type="tel" maxLength={40} value={value.mainPhone || ""} placeholder="+852 2367 0181" onChange={e => setValue(v => ({ ...v, mainPhone: e.target.value }))} /></label>
      <label className="field"><span>{t("公司傳真")}</span><input type="tel" maxLength={40} value={value.fax || ""} placeholder="+852 2369 3551" onChange={e => setValue(v => ({ ...v, fax: e.target.value }))} /></label>
      <label className="field full-field"><span>{t("公司網站（HTTPS）")}</span><input type="url" maxLength={500} value={value.website} placeholder="https://…" onChange={e => setValue(v => ({ ...v, website: e.target.value }))} /></label>
      <div className="cover-design-picker full-field"><span className="image-upload-label">{t("封面設計")}</span><div className="cover-design-options" role="group" aria-label={t("封面設計")}><button type="button" className={(value.coverStyle || "blueGold") === "blueGold" ? "chosen" : ""} aria-pressed={(value.coverStyle || "blueGold") === "blueGold"} onClick={() => setValue(v => ({ ...v, coverStyle: "blueGold" }))}>{t("藍金城市設計")}</button><button type="button" disabled={!value.coverUrl} className={value.coverStyle === "custom" ? "chosen" : ""} aria-pressed={value.coverStyle === "custom"} onClick={() => setValue(v => ({ ...v, coverStyle: "custom" }))}>{t("使用上載圖片")}</button></div><p>{t("藍金設計會自動配合桌面直向及手機橫向比例。")}</p></div>
      <ImageUploadField label={t("自訂封面圖片（選填）")} kind="cover" value={value.coverUrl || ""} onChange={url => setValue(v => ({ ...v, coverUrl: url, coverStyle: url ? "custom" : "blueGold" }))} onBusyChange={setUploading} />
    </div>
    <div className="settings-divider" /><div className="panel-heading"><div className="section-icon"><Palette size={22} /></div><div><h2>Panasonic Blue</h2><p>{t("依照你提供的品牌指引，統一使用指定的網頁顏色。")}</p></div></div>
    <div className="official-brand-color"><span className="official-brand-swatch" style={{ background: PANASONIC_BLUE }} /><div><strong>#0041C0</strong><p>{t("網頁 RGB：0 / 65 / 192")}</p><p>{t("印刷 CMYK：100 / 64 / 0 / 0")}</p></div></div>
    <p className="settings-footnote">{t("Logo 使用原有透明背景 PNG，保留原色及比例，放在淺色資料區。")}</p>
    {error && <p className="form-error" role="alert">{t(error)}</p>}
    <div className="settings-actions"><button className="btn btn-primary" type="submit" disabled={busy || uploading}>{busy || uploading ? <LoaderCircle className="spin" size={17} /> : <Save size={17} />}{uploading ? t("圖片上載中…") : busy ? t("正在儲存…") : t("儲存公司設定")}</button></div>
  </form>;
}
