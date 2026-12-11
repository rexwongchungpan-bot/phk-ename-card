"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { ArrowUpRight, Building2, Check, Download, Globe, Mail, MapPin, MessageCircle, Phone, Printer, QrCode, Share2, Smartphone } from "lucide-react";
import { BLUE_GOLD_COVER, initials, type Card, type CompanySettings } from "../../lib/card-types";
import { copyText } from "./ShareDialog";
import FitSingleLine from "./FitSingleLine";

type Panel = "profile" | "company" | "contact";
const phoneURL = (value: string) => "tel:" + value.replace(/[^+\d]/g, "");
function websiteLabel(value: string) { try { return new URL(value).hostname; } catch { return value; } }
function Detail({ icon, label, children, href }: { icon: ReactNode; label: string; children: ReactNode; href?: string }) {
  const content = <><span className="profile-detail-icon">{icon}</span><span className="profile-detail-copy"><small>{label}</small><strong>{children}</strong></span>{href && <ArrowUpRight size={16} className="profile-detail-arrow" />}</>;
  return href ? <a className="profile-detail" href={href} {...(href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{content}</a> : <div className="profile-detail">{content}</div>;
}

export default function BusinessCard({ card, company, language = "en", compact = false, onQR }: { card: Card; company: CompanySettings; language?: "en" | "zh"; compact?: boolean; onQR?: () => void }) {
  const zh = language === "zh";
  const [panel, setPanel] = useState<Panel>("profile"), [photoFailed, setPhotoFailed] = useState(false), [coverFailed, setCoverFailed] = useState(false), [shareNotice, setShareNotice] = useState("");
  const uid = useId(), tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => { setPhotoFailed(false); setPanel("profile"); setShareNotice(""); }, [card.id, card.portraitUrl]);
  useEffect(() => { setCoverFailed(false); }, [company.coverUrl]);
  const name = zh ? card.nameZh || card.nameEn : card.nameEn;
  const alternateName = zh ? (card.nameZh ? card.nameEn : "") : card.nameZh;
  const title = zh ? card.titleZh || card.titleEn : card.titleEn || card.titleZh;
  const department = zh ? card.departmentZh || card.department : card.department;
  const section = zh ? card.sectionZh || card.sectionEn : card.sectionEn;
  const companyName = zh ? company.companyZh || company.companyEn : company.companyEn;
  const address = zh ? card.addressZh || card.address || company.addressZh || company.address : card.address || company.address || card.addressZh || company.addressZh;
  const companyAddress = zh ? company.addressZh || company.address : company.address || company.addressZh;
  const fax = card.fax || company.fax;
  const tabs: { id: Panel; en: string; zh: string }[] = [{ id: "profile", en: "Profile", zh: "個人名片" }, { id: "company", en: "Company", zh: "公司資料" }, { id: "contact", en: "Contact", zh: "聯絡方式" }];
  const callNumber = card.mobile || card.mobile2 || card.phone;
  const hasCompanyDetails = Boolean(companyAddress || company.mainPhone || company.fax || company.website);
  const useCustomCover = company.coverStyle === "custom" && Boolean(company.coverUrl) && !coverFailed;
  async function shareCard() {
    const url = `https://rexwongchungpan-bot.github.io/phk-ename-card/?id=${card.id}`;
    setShareNotice("");
    try {
      if (navigator.share) await navigator.share({ title: `${card.nameEn} · ${company.companyEn}`, url });
      else { await copyText(url); setShareNotice(zh ? "名片連結已複製" : "Card link copied"); }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        try { await copyText(url); setShareNotice(zh ? "名片連結已複製" : "Card link copied"); }
        catch { setShareNotice(zh ? "請按 QR Code 查看分享連結" : "Open QR code to view the sharing link"); }
      }
    }
  }
  function changeTab(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault(); setPanel(tabs[next].id); tabRefs.current[next]?.focus();
  }
  const identity = <div className="profile-identity">
    <div className={`profile-portrait tint-${card.tint}`}>
      {card.portraitUrl && !photoFailed ? <img src={card.portraitUrl} alt={name} width={96} height={96} referrerPolicy="no-referrer" onError={() => setPhotoFailed(true)} /> : <span aria-hidden="true">{initials(card.nameEn)}</span>}
    </div>
    <div className="profile-name-block"><p className="profile-overline">{zh ? "個人名片" : "PERSONAL PROFILE"}</p><h1>{name}</h1>{alternateName && <p className="profile-alternate">{alternateName}</p>}</div>
    {(title || section || department) && <div className="profile-role">
      {title && <p>{title}</p>}
      {(department || section) && <dl className="profile-organization-list">
        {department && <div className="profile-organization"><dt>{zh ? "本部" : "Division"}</dt><dd>{department}</dd></div>}
        {section && <div className="profile-organization"><dt>{zh ? "部門" : "Department"}</dt><dd>{section}</dd></div>}
      </dl>}
    </div>}
  </div>;
  const quickActions = <div className="profile-quick-actions">
    {callNumber && <a href={phoneURL(callNumber)} aria-label={zh ? `致電 ${callNumber}` : `Call ${callNumber}`}><span><Phone size={19} /></span><small>{zh ? "致電" : "Call"}</small></a>}
    {card.email && <a href={`mailto:${card.email}`} aria-label={zh ? `電郵 ${card.email}` : `Email ${card.email}`}><span><Mail size={19} /></span><small>{zh ? "電郵" : "Email"}</small></a>}
    {card.whatsapp && <a href={`https://wa.me/${card.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><span><MessageCircle size={19} /></span><small>WhatsApp</small></a>}
  </div>;
  const logo = <div className="profile-inline-logo"><img src="./brand/panasonic-logo.png" alt="Panasonic" width={1477} height={226} /></div>;
  return <article className={`profile-experience ${compact ? "profile-compact" : ""}`} style={{ "--profile-accent": company.brandColor } as CSSProperties} lang={zh ? "zh-Hant" : "en"}>
    {compact && logo}
    <aside className={`profile-cover ${useCustomCover ? "custom-cover" : "blue-gold-cover"}`} aria-label={zh ? "公司品牌封面" : "Company cover"}>
      <picture className="profile-cover-art" aria-hidden="true">{!compact && <source media="(max-width: 760px)" srcSet={BLUE_GOLD_COVER.landscape} />}<img src={compact ? BLUE_GOLD_COVER.landscape : BLUE_GOLD_COVER.portrait} alt="" decoding="async" /></picture>
      {useCustomCover && <img className="profile-cover-photo" src={company.coverUrl} alt="" referrerPolicy="no-referrer" onError={() => setCoverFailed(true)} />}
      <div className="profile-cover-shade" />
      {card.isDemo && <span className="profile-demo">{zh ? "示範名片" : "DEMO PROFILE"}</span>}
      <div className="profile-cover-caption"><span className="profile-cover-kicker">HONG KONG</span><div className="profile-cover-line" /><FitSingleLine maxSize={24}>{companyName}</FitSingleLine>{company.companyZh && <p>{zh ? company.companyEn : company.companyZh}</p>}</div>
    </aside>
    {compact ? <div className="profile-compact-body">{identity}<p className="profile-compact-company">{companyName}</p>{quickActions}<div className="profile-compact-meta">{card.email && <span>{card.email}</span>}{card.phone && <span>{card.phone}</span>}{card.mobile && <span>{zh ? "手提 1" : "Mobile 1"}: {card.mobile}</span>}{card.mobile2 && <span>{zh ? "手提 2" : "Mobile 2"}: {card.mobile2}</span>}</div></div> : <div className="profile-details">
      {logo}
      <nav className="profile-tabs" role="tablist" aria-label={zh ? "名片內容" : "Card sections"}>{tabs.map((tab, i) => <button key={tab.id} ref={node => { tabRefs.current[i] = node; }} type="button" role="tab" id={`${uid}-tab-${tab.id}`} aria-controls={`${uid}-panel-${tab.id}`} aria-selected={panel === tab.id} tabIndex={panel === tab.id ? 0 : -1} className={panel === tab.id ? "active" : ""} onClick={() => { setPanel(tab.id); setShareNotice(""); }} onKeyDown={e => changeTab(e, i)}><span>0{i + 1}</span>{zh ? tab.zh : tab.en}</button>)}</nav>
      <div className="profile-panel" role="tabpanel" id={`${uid}-panel-profile`} aria-labelledby={`${uid}-tab-profile`} hidden={panel !== "profile"} tabIndex={0}>
        {identity}<div className="profile-affiliation"><Building2 size={16} /><span>{companyName}</span></div>{quickActions}
        <button type="button" className="profile-detail-link" onClick={() => { setPanel("contact"); tabRefs.current[2]?.focus(); }}>{zh ? "查看完整聯絡資料" : "View contact details"}<ArrowUpRight size={16} /></button>
      </div>
      <div className="profile-panel" role="tabpanel" id={`${uid}-panel-company`} aria-labelledby={`${uid}-tab-company`} hidden={panel !== "company"} tabIndex={0}>
        <p className="profile-overline">{zh ? "公司資料" : "OUR COMPANY"}</p><h2 className="profile-section-title">{companyName}</h2>{company.companyZh && <p className="profile-section-subtitle">{zh ? company.companyEn : company.companyZh}</p>}
        <div className="profile-detail-list">
          {companyAddress && <Detail icon={<MapPin size={19} />} label={zh ? "公司地址" : "OFFICE ADDRESS"}>{companyAddress}</Detail>}
          {company.mainPhone && <Detail icon={<Phone size={19} />} label={zh ? "公司總機" : "MAIN LINE"} href={phoneURL(company.mainPhone)}>{company.mainPhone}</Detail>}
          {company.fax && <Detail icon={<Printer size={19} />} label={zh ? "傳真" : "FAX"}>{company.fax}</Detail>}
          {company.website && <Detail icon={<Globe size={19} />} label={zh ? "官方網站" : "COMPANY WEBSITE"} href={company.website}>{websiteLabel(company.website)}</Detail>}
        </div>
        {!hasCompanyDetails && <div className="profile-company-contact"><Building2 size={25} /><span>{[section, department].filter(Boolean).join(" / ") || company.companyEn}</span></div>}
      </div>
      <div className="profile-panel" role="tabpanel" id={`${uid}-panel-contact`} aria-labelledby={`${uid}-tab-contact`} hidden={panel !== "contact"} tabIndex={0}>
        <p className="profile-overline">{zh ? "保持聯繫" : "GET IN TOUCH"}</p><h2 className="profile-section-title">{zh ? "聯絡方式" : "Let’s connect."}</h2><p className="profile-section-subtitle">{name}</p>
        <div className="profile-detail-list">
          {card.email && <Detail icon={<Mail size={19} />} label={zh ? "電郵" : "EMAIL"} href={`mailto:${card.email}`}>{card.email}</Detail>}
          {card.phone && <Detail icon={<Phone size={19} />} label={zh ? "電話／直線" : "DIRECT LINE"} href={phoneURL(card.phone)}>{card.phone}</Detail>}
          {card.mobile && <Detail icon={<Smartphone size={19} />} label={zh ? "手提電話 1" : "MOBILE 1"} href={phoneURL(card.mobile)}>{card.mobile}</Detail>}
          {card.mobile2 && <Detail icon={<Smartphone size={19} />} label={zh ? "手提電話 2" : "MOBILE 2"} href={phoneURL(card.mobile2)}>{card.mobile2}</Detail>}
          {card.whatsapp && <Detail icon={<MessageCircle size={19} />} label="WHATSAPP" href={`https://wa.me/${card.whatsapp.replace(/\D/g, "")}`}>{card.whatsapp}</Detail>}
          {fax && <Detail icon={<Printer size={19} />} label={zh ? "傳真" : "FAX"}>{fax}</Detail>}
          {address && <Detail icon={<MapPin size={19} />} label={zh ? "辦公室" : "OFFICE"}>{address}</Detail>}
        </div>
      </div>
      <footer className="profile-action-footer"><div className="profile-primary-actions"><a className="profile-save" href={`${(window as any).phkWorker || location.origin}/c/${card.id}/contact.vcf`}><Download size={19} /><span>{zh ? "儲存聯絡人" : "Save my contact"}</span></a><button className="profile-utility" type="button" onClick={onQR} aria-label={zh ? "顯示 QR Code" : "Show QR code"} title="QR Code"><QrCode size={20} /></button><button className="profile-utility" type="button" onClick={shareCard} aria-label={zh ? "分享名片" : "Share card"} title={zh ? "分享名片" : "Share card"}><Share2 size={19} /></button></div><p className="profile-share-notice" role="status">{shareNotice ? <><Check size={13} />{shareNotice}</> : <>{zh ? "儲存姓名及聯絡資料到通訊錄" : "Keep my details in your address book"}</>}</p></footer>
    </div>}
  </article>;
}
