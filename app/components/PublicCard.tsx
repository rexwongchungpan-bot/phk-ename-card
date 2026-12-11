"use client";
import { useState } from "react";
import { ArrowLeft, Globe2, ShieldCheck } from "lucide-react";
import BusinessCard from "./BusinessCard";
import ShareDialog from "./ShareDialog";
import { LanguageSwitch, useLanguage } from "./LanguageProvider";
import type { Card, CompanySettings } from "../../lib/card-types";
export default function PublicCard({ card, company, isOwner }: { card: Card; company: CompanySettings; isOwner: boolean }) {
  const { language, t } = useLanguage(), [share, setShare] = useState(false);
  return <main className="public-page">
    <div className="public-toolbar">{isOwner ? <a href="/admin" className="back-link"><ArrowLeft size={16} />{t("返回管理")}</a> : <span className="public-wordmark">e-Name Card</span>}<div className="public-toolbar-end">{isOwner && <span className="public-private-note"><ShieldCheck size={14} />{t("私人試用")}{card.status === "draft" ? ` · ${t("草稿")}` : ""}</span>}<div className="public-language"><Globe2 size={15} /><LanguageSwitch /></div></div></div>
    <BusinessCard card={card} company={company} language={language} onQR={() => setShare(true)} />
    <p className="public-bottom">{language === "en" ? "Digital business card" : "電子名片"} · {company.companyEn}</p>
    {share && <ShareDialog card={card} company={company} language={language} publicView={!isOwner} onClose={() => setShare(false)} />}
  </main>;
}
