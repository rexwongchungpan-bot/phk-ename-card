"use client";
import { useLanguage } from "./LanguageProvider";
import { useState, type FormEvent } from "react";
import { Save, LoaderCircle } from "lucide-react";
import NfcPanel from "./NfcPanel";
import Dialog from "./Dialog";
import ImageUploadField from "./ImageUploadField";
import { blankProfile, type Card, type CardProfile } from "../../lib/card-types";
export default function CardForm({ card, onClose, onSave }: { card?: Card; onClose: () => void; onSave: (profile: CardProfile, card?: Card) => Promise<void> }) {
  const { t } = useLanguage();

  const [profile, setProfile] = useState<CardProfile>({ ...blankProfile, ...card }), [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false), [error, setError] = useState("");
  const field = (key: keyof CardProfile, label: string, options: { required?: boolean; placeholder?: string; type?: string; full?: boolean; maxLength?: number } = {}) => <label className={options.full ? "field full-field" : "field"} key={key}><span>{label}{options.required && <em> *</em>}</span><input value={String(profile[key] ?? "")} required={options.required} placeholder={options.placeholder} type={options.type || "text"} maxLength={options.maxLength || 120} onChange={e => setProfile(p => ({ ...p, [key]: e.target.value }))} /></label>;
  async function submit(e: FormEvent) { e.preventDefault(); if (uploading) return; setBusy(true); setError(""); try { await onSave(profile, card); } catch (e) { setError((e as Error).message); setBusy(false); } }
  return <Dialog title={card ? t("編輯電子名片") : t("新增電子名片")} subtitle={card ? t("更新資料後，原有 QR Code 及分享連結仍然可用。") : t("建立名片後，可預覽並產生分享 QR Code。")} onClose={() => { if (!busy) onClose(); }} wide>
    <form onSubmit={submit}>
      <div className="form-body">{card?.status==="active" && <NfcPanel key={card.id} id={card.id}/>}<p className="organization-hierarchy">{t("公司 → 本部 → 部門")}</p><div className="form-section-title">{t("基本資料 ")}<span>PROFILE</span></div><div className="form-grid">
        {field("employeeCode", t("員工編號"), { required: true, placeholder: t("例如 PHK-001"), maxLength: 40 })}
        <label className="field"><span>{t("名片狀態")}</span><select value={profile.status} onChange={e => setProfile(p => ({ ...p, status: e.target.value as CardProfile["status"] }))}><option value="active">{t("已啟用")}</option><option value="draft">{t("草稿")}</option><option value="inactive">{t("已停用")}</option></select></label>
        {field("nameEn", t("英文姓名"), { required: true, placeholder: "Alex Chan", maxLength: 100 })}{field("nameZh", t("中文姓名"), { placeholder: "陳大文", maxLength: 100 })}
        {field("titleEn", t("英文職位"), { placeholder: "Sales Executive" })}{field("titleZh", t("中文職位"), { placeholder: "營業主任" })}
        {field("department", t("本部（英文）"), { placeholder: "Sales Division", maxLength: 80 })}{field("departmentZh", t("本部（中文）"), { placeholder: "松下電器機電（香港）本部", maxLength: 80 })}
        {field("sectionEn", t("部門（英文）"), { placeholder: "Sales Department", maxLength: 100 })}{field("sectionZh", t("部門（中文）"), { placeholder: "電子材料營業部", maxLength: 100 })}
        <label className="field"><span>{t("頭像顏色")}</span><select value={profile.tint} onChange={e => setProfile(p => ({ ...p, tint: e.target.value as CardProfile["tint"] }))}><option value="blue">{t("深藍")}</option><option value="teal">{t("青綠")}</option><option value="plum">{t("紫灰")}</option><option value="gold">{t("暖金")}</option></select></label>
        <ImageUploadField label={t("員工照片（選填）")} kind="portrait" value={profile.portraitUrl || ""} onChange={url => setProfile(p => ({ ...p, portraitUrl: url }))} onBusyChange={setUploading} />
      </div><div className="form-section-title">{t("聯絡資料 ")}<span>CONTACT</span></div><div className="form-grid">
        {field("email", "Email", { type: "email", placeholder: "name@example.com", full: true, maxLength: 254 })}
        {field("phone", t("電話／直線"), { type: "tel", placeholder: "+852 1234 5678", maxLength: 40 })}{field("fax", t("傳真（選填）"), { type: "tel", placeholder: t("留空則使用公司傳真"), maxLength: 40 })}
        {field("mobile", t("手提電話 1（選填）"), { type: "tel", placeholder: "+852 9123 4567", maxLength: 40 })}{field("mobile2", t("手提電話 2（內地／其他，選填）"), { type: "tel", placeholder: "+86 138 0013 8000", maxLength: 40 })}
        {field("whatsapp", t("WhatsApp 號碼（選填）"), { type: "tel", placeholder: t("包括國際區號，例如 +852 9123 4567"), full: true, maxLength: 40 })}
        <label className="field full-field"><span>{t("英文地址（選填）")}</span><textarea rows={2} maxLength={500} value={profile.address} placeholder={t("留空則使用公司設定中的地址")} onChange={e => setProfile(p => ({ ...p, address: e.target.value }))} /></label>
        <label className="field full-field"><span>{t("中文地址（選填）")}</span><textarea rows={2} maxLength={500} value={profile.addressZh || ""} placeholder={t("留空則使用公司設定中的中文地址")} onChange={e => setProfile(p => ({ ...p, addressZh: e.target.value }))} /></label>
      </div><label className="checkbox-label"><input type="checkbox" checked={profile.isDemo} onChange={e => setProfile(p => ({ ...p, isDemo: e.target.checked }))} />{t("標示為示範資料")}</label>
      {error && <p className="form-error" role="alert">{t(error)}</p>}</div>
      <div className="dialog-actions"><button className="btn btn-light" type="button" onClick={onClose} disabled={busy}>{t("取消")}</button><button className="btn btn-primary" disabled={busy || uploading} type="submit">{busy || uploading ? <LoaderCircle size={17} className="spin" /> : <Save size={17} />}{uploading ? t("圖片上載中…") : busy ? t("正在儲存…") : t("儲存名片")}</button></div>
    </form>
  </Dialog>;
}
