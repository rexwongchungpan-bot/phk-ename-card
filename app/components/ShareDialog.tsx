"use client";
import { useLanguage } from "./LanguageProvider";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, Download, Check, Link2, Nfc, ImageDown, LoaderCircle } from "lucide-react";
import Dialog from "./Dialog";
import type { Card, CompanySettings } from "../../lib/card-types";
import { createCardPNG } from "../../lib/card-image";
export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 3000);
}
export async function copyText(text: string) {
  if (navigator.clipboard?.writeText) { try { await navigator.clipboard.writeText(text); return; } catch {} }
  const area = document.createElement("textarea"); area.value = text; area.style.position = "fixed"; area.style.opacity = "0"; document.body.appendChild(area); area.select();
  const ok = document.execCommand("copy"); area.remove(); if (!ok) throw new Error("未能自動複製，請手動選取連結。");
}
export default function ShareDialog({ card, company, language = "en", onClose, publicView = false }: { card: Card; company: CompanySettings; language?: "en" | "zh"; onClose: () => void; publicView?: boolean }) {
  const { t } = useLanguage();

  const [image, setImage] = useState(""), [error, setError] = useState(""), [copied, setCopied] = useState(false), [url, setURL] = useState("");
  const [savingImage, setSavingImage] = useState(false), [imageLanguage, setImageLanguage] = useState<"en" | "zh">(language);
  useEffect(() => {
    const link = `https://rexwongchungpan-bot.github.io/phk-ename-card/?id=${card.id}`; setURL(link);
    QRCode.toDataURL(link, { width: 1024, margin: 4, errorCorrectionLevel: "M", color: { dark: "#11243b", light: "#ffffff" } }).then(setImage).catch(() => setError("未能產生 QR Code，請重新開啟。"));
  }, [card.id]);
  const copy = async () => { try { await copyText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch (e) { setError((e as Error).message); } };
  const saveCardImage = async () => {
    if (!image) return;
    setSavingImage(true); setError("");
    try {
      const blob = await createCardPNG(card, company, image, imageLanguage), link = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = link; a.download = `${card.employeeCode}-eNameCard-${imageLanguage}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(link), 30_000);
    } catch (e) { setError((e as Error).message); } finally { setSavingImage(false); }
  };
  return <Dialog title={publicView ? t("Share contact · 分享名片") : t("分享電子名片")} subtitle={card.nameEn + (card.nameZh ? " · " + card.nameZh : "")} onClose={onClose}>
    <div className="share-content">
      <div className="qr-frame">{image ? <img src={image} alt={t(`${card.nameEn} 的名片 QR Code`)} width={240} height={240} /> : <span>{t("正在產生 QR Code…")}</span>}</div>
      <p className="qr-caption">{t("Scan to connect · 掃碼開啟名片")}</p>
      <div className="link-box"><Link2 size={17} /><input aria-label={t("名片固定連結")} value={url} readOnly onFocus={e => e.target.select()} /><button className="icon-btn" type="button" aria-label={t("複製連結")} onClick={copy}>{copied ? <Check size={18} /> : <Copy size={18} />}</button></div>
      {error && <p className="form-error" role="alert">{t(error)}</p>}
      <div className="share-buttons"><button className="btn btn-primary" type="button" onClick={copy}>{copied ? <Check size={17} /> : <Copy size={17} />}{copied ? t("已複製") : t("複製連結")}</button><a className="btn btn-light" href={image || undefined} download={`${card.employeeCode}-QR.png`} aria-disabled={!image} onClick={e => { if (!image) e.preventDefault(); }}><Download size={17} />{t("下載 QR Code")}</a></div>
      <div className="card-image-download"><div><strong>{t("儲存完整名片到手機")}</strong><p>{t("Logo、姓名及 QR Code 合成一張圖片，方便從相簿出示。")}</p></div><div className="card-image-options"><label><span className="sr-only">{t("圖片語言")}</span><select value={imageLanguage} onChange={e => setImageLanguage(e.target.value as "en" | "zh")} disabled={savingImage}><option value="en">English</option><option value="zh">{t("繁體中文")}</option></select></label><button className="btn btn-light" disabled={!image || savingImage} onClick={saveCardImage}>{savingImage ? <LoaderCircle size={17} className="spin" /> : <ImageDown size={17} />}{savingImage ? t("正在製作…") : t("下載名片圖片")}</button></div></div>
      {!publicView && <><p className="private-share-note">{t("目前為私人試用版，分享連結只有你登入後可開啟。草稿及停用名片不供客戶使用。")}</p><div className="info-inline"><Nfc size={20} /><div><strong>{t("日後加入 NFC 卡")}</strong><p>{t("將以上固定連結寫入相容 NFC 卡，即可感應開啟同一張名片。")}</p></div></div></>}
    </div>
  </Dialog>;
}
