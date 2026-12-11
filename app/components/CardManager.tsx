"use client";
import { useLanguage, LanguageSwitch } from "./LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CreditCard, Settings2, ShieldCheck, ArrowUpRight, Plus, Search, Upload, Download, QrCode, Pencil, Copy, Mail, ChevronRight, Users, CheckCircle2, FileEdit, MoreHorizontal, LoaderCircle, Check, RefreshCw, Power, X } from "lucide-react";
import { defaultCompany, initials, statusLabels, type Card, type CardProfile, type CompanySettings, type AuditEvent, type CardStatus } from "../../lib/card-types";
import { makeCSV, csvColumns } from "../../lib/card-files";
import BusinessCard from "./BusinessCard";
import CardForm from "./CardForm";
import ImportDialog from "./ImportDialog";
import ShareDialog, { downloadFile, copyText } from "./ShareDialog";
import SignatureDialog from "./SignatureDialog";
import CompanyForm from "./CompanyForm";
import Dialog from "./Dialog";

async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(path, { method, cache: "no-store", ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) });
  let data: T & { error?: string }; try { data = await response.json() as T & { error?: string }; } catch { throw new Error("未能讀取資料，請重新登入或稍後再試。"); }
  if (!response.ok) throw new Error(data.error || "操作未能完成，請重試。"); return data;
}
const date = (s: string, language: "en" | "zh") => new Intl.DateTimeFormat(language === "zh" ? "zh-HK" : "en-HK", { month: "short", day: "numeric", timeZone: "Asia/Hong_Kong" }).format(new Date(s));

export default function CardManager() {
  const { t, language: uiLanguage } = useLanguage();

  const [cards, setCards] = useState<Card[]>([]), [company, setCompany] = useState<CompanySettings>(defaultCompany), [audit, setAudit] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [tab, setTab] = useState<"cards" | "settings">("cards"), [selected, setSelected] = useState("");
  const [status, setStatus] = useState<"all" | CardStatus>("all"), [search, setSearch] = useState(""), [department, setDepartment] = useState("all");
  const [editing, setEditing] = useState<"new" | Card | null>(null), [sharing, setSharing] = useState<Card | null>(null), [signature, setSignature] = useState<Card | null>(null), [importing, setImporting] = useState(false), [deactivating, setDeactivating] = useState<Card | null>(null), [savingStatus, setSavingStatus] = useState(false);
  const [previewLanguage, setPreviewLanguage] = useState<"en" | "zh">("en");
  const load = useCallback(async () => {
    setError("");
    try { const data = await api<{ cards: Card[]; company: CompanySettings; audit: AuditEvent[] }>("/api/admin/cards"); const ordered = data.cards.sort((a, b) => a.nameEn.localeCompare(b.nameEn)); setCards(ordered); setCompany(data.company); setAudit(data.audit); setSelected(prev => ordered.some(c => c.id === prev) ? prev : ordered.find(c => c.status === "active")?.id || ordered[0]?.id || ""); }
    catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPreviewLanguage(uiLanguage); }, [uiLanguage]);
  useEffect(() => { if (!notice) return; const id = setTimeout(() => setNotice(""), 4500); return () => clearTimeout(id); }, [notice]);
  const current = cards.find(c => c.id === selected);
  const departments = useMemo(() => [...new Set(cards.map(c => c.department).filter(Boolean))].sort(), [cards]);
  const filtered = useMemo(() => cards.filter(c => (status === "all" || c.status === status) && (department === "all" || c.department === department) && [c.nameEn, c.nameZh, c.department, c.departmentZh, c.sectionEn, c.sectionZh, c.email, c.employeeCode].join(" ").toLowerCase().includes(search.toLowerCase().trim())), [cards, status, department, search]);
  const counts = { all: cards.length, active: cards.filter(c => c.status === "active").length, draft: cards.filter(c => c.status === "draft").length, inactive: cards.filter(c => c.status === "inactive").length };
  async function save(profile: CardProfile, old?: Card) {
    const result = await api<{ id: string }>(old ? `/api/admin/cards/${old.id}` : "/api/admin/cards", old ? "PUT" : "POST", old ? { ...profile, version: old.version } : profile);
    setEditing(null); setSelected(result.id); await load(); setNotice(old ? "名片已更新，原有連結保持有效。" : "電子名片已建立。");
  }
  async function importRows(rows: CardProfile[]) { const r = await api<{ created: number; updated: number }>("/api/admin/import", "POST", { rows }); setImporting(false); await load(); setNotice(`已新增 ${r.created} 張及更新 ${r.updated} 張名片。`); }
  async function saveCompany(value: CompanySettings) { await api("/api/admin/settings", "PUT", value); setCompany(value); await load(); setNotice("公司設定已更新。"); }
  async function deactivate() { if (!deactivating) return; setSavingStatus(true); try { await api(`/api/admin/cards/${deactivating.id}`, "PUT", { ...deactivating, status: "inactive", version: deactivating.version }); setDeactivating(null); await load(); setNotice("名片已停用，分享頁面不再顯示聯絡資料。"); } catch (e) { setError((e as Error).message); setDeactivating(null); } finally { setSavingStatus(false); } }
  async function copyLink(card: Card) { try { await copyText(`https://phk-ename-card.phk-office.workers.dev/#${card.id}`); setNotice("名片連結已複製。"); } catch (e) { setError((e as Error).message); } }
  const exportCSV = () => downloadFile("PHK_eNameCards.csv", makeCSV(cards.map(c => ({ ...c, id: c.id, link: `https://phk-ename-card.phk-office.workers.dev/#${c.id}` })), [...csvColumns, "id", "link"]), "text/csv;charset=utf-8");
  return <div className="app-shell">
    <aside className="sidebar"><a className="app-brand" href="/admin"><div className="brand-icon"><CreditCard size={24} /></div><div><strong>PHK</strong><span>e-Name Card</span></div></a><div className="sidebar-label">WORKSPACE</div><nav aria-label={t("管理導覽")}>
      <button className={tab === "cards" ? "active" : ""} onClick={() => setTab("cards")}><CreditCard size={19} /><span>{t("名片管理")}</span><span className="nav-count">{cards.length}</span></button>
      <button className={tab === "settings" ? "active" : ""} onClick={() => setTab("settings")}><Settings2 size={19} /><span>{t("公司設定")}</span></button>
    </nav></aside>
    <div className="main-shell"><header className="topbar"><div className="breadcrumb">{t("PHK 工作區 ")}<ChevronRight size={14} /><strong>{tab === "cards" ? t("名片管理") : t("公司設定")}</strong></div><div className="topbar-tools"><LanguageSwitch /></div></header>
      <main className="workspace"><div className="page-heading"><div><span className="eyebrow">{tab === "cards" ? "DIGITAL BUSINESS CARDS" : "COMPANY PROFILE"}</span><h1>{tab === "cards" ? t("名片管理") : t("公司設定")}</h1><p>{tab === "cards" ? t("統一管理同事的電子名片，讓每次聯繫更方便。") : t("統一品牌及公司資料，保持每張名片一致。")}</p></div>{tab === "cards" && <button className="btn btn-primary" onClick={() => setEditing("new")} disabled={loading || Boolean(error)}><Plus size={18} />{t("新增名片")}</button>}</div>
      {error && <div className="error-banner" role="alert"><span>{t(error)}</span><button className="btn btn-light" onClick={load}><RefreshCw size={15} />{t("重新載入")}</button></div>}
      {tab === "cards" && <><div className="stats-row">{[{ title: t("全部名片"), value: counts.all, icon: Users, note: t("集中管理所有同事資料"), cls: "blue" }, { title: t("已啟用"), value: counts.active, icon: CheckCircle2, note: t("名片資料已準備就緒"), cls: "green" }, { title: t("草稿"), value: counts.draft, icon: FileEdit, note: t("待確認或完善資料"), cls: "gold" }].map(s => <div className="stat" key={s.title}><div><span>{s.title}</span><strong>{loading ? "—" : s.value}<small>{t("張")}</small></strong><p>{s.note}</p></div><div className={`stat-icon ${s.cls}`}><s.icon size={23} /></div></div>)}</div>
      <div className="cards-layout"><section className="directory panel" aria-label={t("名片列表")}><div className="directory-heading"><h2>{t("同事名片 ")}<span>{cards.length}</span></h2><div><button className="btn btn-light btn-small" onClick={() => setImporting(true)} disabled={loading}><Upload size={15} /><span>{t("匯入 Excel")}</span></button><button className="btn btn-light btn-small" onClick={exportCSV} disabled={!cards.length}><Download size={15} /><span>{t("匯出")}</span></button></div></div><div className="filter-tabs" role="tablist" aria-label={t("名片狀態")}>{(["all", "active", "draft", "inactive"] as const).map(s => <button key={s} role="tab" aria-selected={s === status} className={status === s ? "selected" : ""} onClick={() => setStatus(s)}>{s === "all" ? t("全部") : t(statusLabels[s])}<span>{counts[s]}</span></button>)}</div><div className="filters"><label className="search"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("搜尋姓名、本部、部門或 Email…")} aria-label={t("搜尋名片")} />{search && <button className="icon-btn" aria-label={t("清除搜尋")} onClick={() => setSearch("")}><X size={15} /></button>}</label><select aria-label={t("篩選本部")} value={department} onChange={e => setDepartment(e.target.value)}><option value="all">{t("全部本部")}</option>{departments.map(d => <option key={d} value={d}>{uiLanguage === "zh" ? cards.find(c => c.department === d && c.departmentZh)?.departmentZh || d : d}</option>)}</select></div>
        <div className="table-scroll"><table className="cards-table"><thead><tr><th>{t("同事")}</th><th>{t("本部 / 部門")}</th><th>{t("狀態")}</th><th>{t("操作")}</th></tr></thead><tbody>{loading ? [0, 1, 2].map(i => <tr key={i}><td colSpan={4}><div className="skeleton-row"><span /><div /></div></td></tr>) : filtered.map(c => { const role = uiLanguage === "zh" ? c.titleZh || c.titleEn : c.titleEn || c.titleZh; const division = uiLanguage === "zh" ? c.departmentZh || c.department : c.department; const section = uiLanguage === "zh" ? c.sectionZh || c.sectionEn : c.sectionEn; return <tr key={c.id} className={selected === c.id ? "selected-row" : ""} onClick={() => setSelected(c.id)}><td><button className="person-cell" onClick={() => setSelected(c.id)} aria-label={t(`預覽 ${c.nameEn}`)}><span className={`avatar tint-${c.tint}`}>{initials(c.nameEn)}</span><span><strong>{c.nameEn}<small>{c.nameZh}</small></strong>{role && <span className="person-title">{role}</span>}<span className="person-email">{c.email || c.employeeCode}</span></span></button></td><td><strong className="department-text" title={division || section}>{division || section || "—"}</strong>{division && section && <span className="title-text" title={section}>{section}</span>}</td><td><span className={`status-pill status-${c.status}`}><i />{t(statusLabels[c.status])}</span>{c.isDemo && <span className="table-demo">{t("示範")}</span>}</td><td><div className="row-actions"><button className="icon-btn" aria-label={t(`分享 ${c.nameEn} QR Code`)} title="QR Code" disabled={c.status === "inactive"} onClick={e => { e.stopPropagation(); setSharing(c); }}><QrCode size={17} /></button><button className="icon-btn" aria-label={t(`編輯 ${c.nameEn}`)} title={t("編輯名片")} onClick={e => { e.stopPropagation(); setEditing(c); }}><Pencil size={16} /></button></div></td></tr>; })}</tbody></table></div>
        {!loading && !filtered.length && <div className="empty-state"><CreditCard size={32} /><h3>{cards.length ? t("找不到符合條件的名片") : t("建立第一張電子名片")}</h3><p>{cards.length ? t("試試其他關鍵字或本部。") : t("新增名片，或匯入 Excel 同事資料。")}</p><button className="btn btn-light" onClick={() => { if (cards.length) { setSearch(""); setDepartment("all"); setStatus("all"); } else setEditing("new"); }}>{cards.length ? t("清除篩選") : t("新增名片")}</button></div>}
        <div className="table-footer"><span>{t("顯示 ")}{filtered.length} / {cards.length} {t(" 張名片")}</span><span><span className="save-dot" />{t("資料自動保存")}</span></div>
      </section><aside className="preview-column"><div className="preview-heading"><h2>{t("名片預覽")}</h2><div className="language-switch"><button className={previewLanguage === "en" ? "selected" : ""} onClick={() => setPreviewLanguage("en")} aria-pressed={previewLanguage === "en"}>EN</button><button className={previewLanguage === "zh" ? "selected" : ""} onClick={() => setPreviewLanguage("zh")} aria-pressed={previewLanguage === "zh"}>{t("繁")}</button></div></div>{current ? <><BusinessCard card={current} company={company} language={previewLanguage} compact /><div className="preview-buttons"><a className={`btn btn-primary ${current.status === "inactive" ? "disabled-link" : ""}`} href={`./?id=${current.id}`} target="_blank" rel="noopener noreferrer">{t("檢視名片 ")}<ArrowUpRight size={16} /></a><button className="btn btn-light" onClick={() => setEditing(current)}><Pencil size={16} />{t("編輯")}</button></div><div className="preview-tools"><button disabled={current.status === "inactive"} onClick={() => setSharing(current)}><QrCode size={17} /><span>{t("分享 QR Code")}</span><ChevronRight size={15} /></button><button disabled={current.status === "inactive"} onClick={() => copyLink(current)}><Copy size={17} /><span>{t("複製名片連結")}</span><ChevronRight size={15} /></button><button disabled={current.status === "inactive"} onClick={() => setSignature(current)}><Mail size={17} /><span>{t("製作 Email 簽名")}</span><ChevronRight size={15} /></button>{current.status !== "inactive" && <button className="deactivate-tool" onClick={() => setDeactivating(current)}><Power size={16} /><span>{t("停用名片")}</span><ChevronRight size={15} /></button>}</div><p className="last-updated">{t("最近更新：")}{date(current.updatedAt, uiLanguage)} · {current.employeeCode}</p></> : <div className="preview-empty">{loading ? <LoaderCircle size={26} className="spin" /> : <CreditCard size={30} />}<p>{loading ? t("正在讀取名片…") : t("選擇名片即可預覽")}</p></div>}</aside></div>
      <div className="workspace-bottom"><div className="fixed-link-note"><div className="section-icon"><QrCode size={21} /></div><div><strong>{t("資料可更新，連結保持不變。")}</strong><p>{t("修改職位或聯絡資料後，原有 QR Code 和 NFC 連結仍然可用。")}</p></div></div>{audit.length > 0 && <div className="recent-change"><span>{t("最近操作")}</span><strong>{t(audit[0].action)} · {audit[0].detail}</strong><small>{date(audit[0].createdAt, uiLanguage)}</small></div>}</div>
      </>}
      {tab === "settings" && !loading && <CompanyForm key={JSON.stringify(company)} company={company} onSave={saveCompany} />}
      
      <footer className="workspace-footer"><span>PHK e-Name Card</span></footer></main>
    </div>
    {editing && <CardForm card={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSave={save} />}
    {sharing && <ShareDialog card={sharing} company={company} language={previewLanguage} onClose={() => setSharing(null)} />}
    {signature && <SignatureDialog card={signature} company={company} onClose={() => setSignature(null)} />}
    {importing && <ImportDialog existing={cards.map(c=>c.employeeCode)} onClose={() => setImporting(false)} onImport={importRows} />}
    {deactivating && <Dialog title={t("停用這張名片？")} subtitle={deactivating.nameEn} onClose={() => { if (!savingStatus) setDeactivating(null); }}><div className="form-body"><p>{t("停用後，分享頁面不再顯示聯絡資料，客戶亦無法下載聯絡人。你可在編輯名片時重新啟用。")}</p></div><div className="dialog-actions"><button className="btn btn-light" onClick={() => setDeactivating(null)} disabled={savingStatus}>{t("取消")}</button><button className="btn btn-danger" onClick={deactivate} disabled={savingStatus}>{savingStatus ? <LoaderCircle size={16} className="spin" /> : <Power size={16} />}{t("確認停用")}</button></div></Dialog>}
    {notice && <div className="toast" role="status"><Check size={18} />{t(notice)}</div>}
  </div>;
}
