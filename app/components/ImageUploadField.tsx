"use client";
import { useLanguage } from "./LanguageProvider";
import { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, Trash2, Upload } from "lucide-react";
import { prepareImage } from "../../lib/image-upload-client";
export default function ImageUploadField({ label, kind, value, onChange, onBusyChange }: { label: string; kind: "portrait" | "cover"; value: string; onChange: (url: string) => void; onBusyChange: (busy: boolean) => void }) {
  const { t } = useLanguage();

  const id = useId(), input = useRef<HTMLInputElement>(null), controller = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [imageFailed, setImageFailed] = useState(false);
  useEffect(() => () => { controller.current?.abort(); }, []);
  useEffect(() => { setImageFailed(false); }, [value]);
  async function upload(file: File) {
    if (busy) return;
    const abort = new AbortController(); controller.current = abort;
    setError(""); setBusy(true); onBusyChange(true);
    try {
      const prepared = await prepareImage(file, kind);
      if (abort.signal.aborted) return;
      const form = new FormData(); form.set("file", prepared); form.set("kind", kind);
      const response = await fetch("/api/admin/images", { method: "POST", body: form, credentials: "same-origin", signal: abort.signal });
      const raw: unknown = await response.json().catch(() => ({}));
      const data = raw && typeof raw === "object" ? raw as { url?: unknown; error?: unknown } : {};
      if (!response.ok || typeof data.url !== "string") throw new Error(typeof data.error === "string" ? data.error : "圖片上載失敗，請稍後重試。");
      onChange(data.url);
    } catch (e) { if ((e as Error).name !== "AbortError") setError((e as Error).message); }
    finally { if (!abort.signal.aborted) { setBusy(false); onBusyChange(false); } if (input.current) input.current.value = ""; }
  }
  return <div className={`image-upload-field image-upload-${kind} full-field`}>
    <span className="image-upload-label" id={`${id}-label`}>{label}</span>
    <div className={`image-upload-box ${value ? "has-image" : ""}`}>
      <div className="image-upload-preview">{value && !imageFailed ? <img src={value} alt={t(`${label}預覽`)} referrerPolicy="no-referrer" onError={() => setImageFailed(true)} /> : <ImagePlus size={26} />}</div>
      <div className="image-upload-content"><strong>{busy ? t("正在處理及上載…") : value ? t("已選擇圖片") : kind === "portrait" ? t("加入員工照片") : t("加入公司封面")}</strong><p>{t("JPG、PNG 或 WebP，原圖最大 10 MB。")}<br />{kind === "portrait" ? t("會以圓形顯示，建議人物位於中央。") : t("封面會按裝置裁切，建議主體位於中央。")}</p><div className="image-upload-actions"><button type="button" className="btn btn-light btn-small" onClick={() => input.current?.click()} disabled={busy}>{busy ? <LoaderCircle size={14} className="spin" /> : <Upload size={14} />}{value ? t("更換圖片") : t("選擇圖片上載")}</button>{value && <button type="button" className="image-remove" onClick={() => { onChange(""); setError(""); }} disabled={busy}><Trash2 size={13} />{t("移除")}</button>}</div></div>
    </div>
    <input className="sr-only" id={`${id}-file`} ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-labelledby={`${id}-label`} disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); }} />
    {value && <p className="image-upload-hint">{t("按儲存後，圖片才會套用至名片。")}</p>}
    {imageFailed && value && <p className="image-upload-error">{t("未能顯示這張圖片，請重新上載或更換網址。")}</p>}
    {error && <p className="image-upload-error" role="alert">{t(error)}</p>}
    <details className="image-url-option"><summary>{t("或使用 HTTPS 圖片網址")}</summary><input type="url" maxLength={2000} value={value.startsWith("/media/") ? "" : value} placeholder="https://…" aria-label={t(`${label}網址`)} disabled={busy} onChange={e => onChange(e.target.value)} /></details>
  </div>;
}
