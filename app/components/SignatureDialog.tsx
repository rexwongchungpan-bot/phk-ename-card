"use client";
import { useLanguage } from "./LanguageProvider";
import { useState } from "react";
import { Copy, Download, Check } from "lucide-react";
import Dialog from "./Dialog";
import { makeSignature } from "../../lib/card-files";
import { downloadFile } from "./ShareDialog";
import type { Card, CompanySettings } from "../../lib/card-types";
export default function SignatureDialog({ card, company, onClose }: { card: Card; company: CompanySettings; onClose: () => void }) {
  const { t } = useLanguage();

  const [copied, setCopied] = useState(false), [error, setError] = useState("");
  const url = `https://rexwongchungpan-bot.github.io/phk-ename-card/?id=${card.id}`, html = makeSignature(card, company, url);
  const copy = async () => {
    try { if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new Error("此瀏覽器未能複製格式，請下載簽名檔案，開啟後複製貼上。");
      const plain = [card.nameEn, card.nameZh, card.titleEn, company.companyEn, card.email, card.phone, card.mobile, card.mobile2, url].filter(Boolean).join("\n");
      await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([plain], { type: "text/plain" }) })]); setCopied(true);
    } catch (e) { setError((e as Error).message); }
  };
  return <Dialog title={t("Email 簽名")} subtitle={t("把固定名片連結放進日常 Email，方便客戶隨時查看。")} onClose={onClose}><div className="form-body"><div className="signature-preview" dangerouslySetInnerHTML={{ __html: html }} /><p className="signature-instructions">{t("複製後，貼到 Outlook 的簽名編輯器。不同 Email 軟件可能會調整字體及間距。")}</p><p className="private-share-note">{t("目前名片連結為私人試用，只供你登入後查看。")}</p>{error && <p className="form-error" role="alert">{t(error)}</p>}</div><div className="dialog-actions"><button className="btn btn-light" onClick={() => downloadFile(`${card.employeeCode}-signature.html`, `<!doctype html><html><head><meta charset="utf-8"><title>Email Signature</title></head><body>${html}</body></html>`, "text/html;charset=utf-8")}><Download size={17} />{t("下載 HTML")}</button><button className="btn btn-primary" onClick={copy}>{copied ? <Check size={17} /> : <Copy size={17} />}{copied ? t("已複製") : t("複製簽名")}</button></div></Dialog>;
}
