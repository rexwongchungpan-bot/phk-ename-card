"use client";
import { useLanguage } from "./LanguageProvider";
import { useState } from "react";
import { Upload, Download, FileSpreadsheet, LoaderCircle } from "lucide-react";
import Dialog from "./Dialog";
import type { CardProfile } from "../../lib/card-types";
import { EXCEL_TEMPLATE_URL, parseExcelRows, readImportFile, type ImportSheet } from "../../lib/card-import";

export default function ImportDialog({ existing,onClose, onImport }: { existing:string[]; onClose: () => void; onImport: (rows: CardProfile[]) => Promise<void> }) {
  const { t, language } = useLanguage();
  const [rows, setRows] = useState<CardProfile[]>([]), [sheets, setSheets] = useState<ImportSheet[]>([]), [selected, setSelected] = useState(0);
  const [name, setName] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), [reading, setReading] = useState(false);
  function chooseSheet(sheet: ImportSheet, index: number) {
    setSelected(index); setError(""); setRows([]);
    try { setRows(sheet.profiles || parseExcelRows(sheet.rows)); }
    catch (e) { setError((e as Error).message); }
  }
  async function fileChosen(file?: File) {
    setError(""); setRows([]); setSheets([]); setName(file?.name || ""); if (!file) return;
    setReading(true);
    try {
      const loaded = await readImportFile(file);
      setSheets(loaded);
      const index = Math.max(0, loaded.findIndex(s => s.profiles?.length || s.rows.length));
      if (!loaded[index]) throw new Error("檔案沒有名片資料。");
      chooseSheet(loaded[index], index);
    } catch (e) { setError((e as Error).message); }
    finally { setReading(false); }
  }
  const updates=rows.filter(r=>existing.includes(r.employeeCode)).length, duplicates=new Set(rows.map(r=>r.employeeCode)).size!==rows.length;
  async function submit() { setBusy(true); setError(""); try { await onImport(rows); } catch (e) { setError((e as Error).message); setBusy(false); } }
  return <Dialog title={t("批量匯入名片")} subtitle={t("直接上載 Excel（.xlsx），一次建立或更新多張名片；亦支援原有 CSV。")} onClose={() => { if (!busy) onClose(); }} wide>
    <div className="form-body">
      <div className="import-intro"><FileSpreadsheet size={24} /><div><strong>{t("先下載 Excel 範本，填入同事資料")}</strong><p>{t("相同員工編號會更新原有名片並保留連結；新的編號會建立新名片。")}</p></div><a className="btn btn-light" href={EXCEL_TEMPLATE_URL} download="PHK_eNameCard_Import_Template.xlsx"><Download size={16} />{t("下載 Excel 範本")}</a></div>
      <p className="import-help">{t("請覆寫範例行並保留欄名。電話欄請使用文字格式，連同 +852／+86 區號填寫；第二個手提號碼可留空。")}</p>
      <label className="upload-zone">{reading ? <LoaderCircle size={28} className="spin" /> : <Upload size={28} />}<strong>{reading ? t("正在讀取檔案…") : name || t("選擇 Excel 或 CSV 檔案")}</strong><span>{t(".xlsx（5 MB）／CSV（1 MB）· 最多 500 張名片")}</span><input type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" aria-label={t("選擇 Excel 或 CSV 檔案")} disabled={busy || reading} onChange={e => fileChosen(e.target.files?.[0])} /></label>
      <p className="import-help">{t("舊版 .xls 請先在 Excel 另存為 .xlsx，再匯入。")}</p>
      {sheets.length > 1 && <label className="field import-sheet"><span>{t("選擇工作表")}</span><select value={selected} disabled={busy || reading} onChange={e => chooseSheet(sheets[Number(e.target.value)], Number(e.target.value))}>{sheets.map((sheet, i) => <option key={i} value={i}>{sheet.name}</option>)}</select></label>}
      {!!rows.length && <div className="import-summary"><p>{language==="zh"?"新增 / 更新":"New / updates"}: {rows.length-updates} / {updates}</p>{duplicates&&<p role="alert">{language==="zh"?"員工編號重複":"Duplicate employee codes"}</p>}<strong>{t("已讀取 ")}{rows.length} {t(" 張名片")}</strong><p>{t("請確認以下預覽。正式名片請將示範資料設為 false；名片狀態可填 active、draft 或 inactive。")}</p><div className="mini-table"><table><thead><tr><th>{t("員工編號")}</th><th>{t("姓名")}</th><th>{t("本部")}</th><th>{t("部門")}</th><th>{t("手提電話 1")}</th><th>{t("手提電話 2")}</th></tr></thead><tbody>{rows.slice(0, 5).map((r, i) => <tr key={i}><td>{r.employeeCode}</td><td>{language === "zh" ? r.nameZh || r.nameEn : r.nameEn}</td><td>{language === "zh" ? r.departmentZh || r.department : r.department}</td><td>{language === "zh" ? r.sectionZh || r.sectionEn : r.sectionEn}</td><td>{r.mobile || "—"}</td><td>{r.mobile2 || "—"}</td></tr>)}</tbody></table></div>{rows.length > 5 && <small>{t("另有 ")}{rows.length - 5} {t(" 張名片")}</small>}</div>}
      {error && <p className="form-error" role="alert">{t(error)}</p>}
    </div><div className="dialog-actions"><button className="btn btn-light" onClick={onClose} disabled={busy}>{t("取消")}</button><button className="btn btn-primary" onClick={submit} disabled={busy || reading || duplicates || !rows.length}>{busy ? <LoaderCircle size={17} className="spin" /> : <Upload size={17} />}{busy ? t("正在匯入…") : t(`確認匯入${rows.length ? ` ${rows.length} 張` : ""}`)}</button></div>
  </Dialog>;
}
