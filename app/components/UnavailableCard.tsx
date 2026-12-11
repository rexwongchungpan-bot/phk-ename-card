"use client";
import { CreditCard, ArrowLeft } from "lucide-react";
import { LanguageSwitch, useLanguage } from "./LanguageProvider";
export default function UnavailableCard({ inactive, canManage }: { inactive: boolean; canManage: boolean }) {
  const { t } = useLanguage();
  return <main className="unavailable-page"><LanguageSwitch /><CreditCard size={42} /><h1>{t(inactive ? "名片已停用" : "名片暫未開放")}</h1><p>{t("這張電子名片目前未能提供聯絡資料。")}</p>{canManage && <a className="btn btn-light" href="/admin"><ArrowLeft size={16} />{t("返回管理")}</a>}</main>;
}
