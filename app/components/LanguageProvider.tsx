"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LANGUAGE_STORAGE_KEY, resolveLanguage, translateText, type UILanguage } from "../../lib/ui-language";
const LanguageContext = createContext({ language: "zh" as UILanguage, setLanguage: (_language: UILanguage) => {}, t: (text: string) => text });
export function LanguageProvider({ children, initialLanguage = "zh" }: { children: ReactNode; initialLanguage?: UILanguage }) {
  const [language, updateLanguage] = useState<UILanguage>(initialLanguage);
  useEffect(() => { let saved: string | null = null; try { saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY); } catch {} updateLanguage(resolveLanguage(saved, navigator.language)); }, []);
  useEffect(() => { document.documentElement.lang = language === "zh" ? "zh-Hant" : "en"; }, [language]);
  const setLanguage = useCallback((value: UILanguage) => { updateLanguage(value); try { window.localStorage.setItem(LANGUAGE_STORAGE_KEY, value); } catch {} }, []);
  const value = useMemo(() => ({ language, setLanguage, t: (text: string) => translateText(language, text) }), [language, setLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage() { return useContext(LanguageContext); }
export function LanguageSwitch() {
  const { language, setLanguage, t } = useLanguage();
  return <div className="language-switch site-language-switch" role="group" aria-label={t("網站語言")}><button type="button" className={language === "en" ? "selected" : ""} onClick={() => setLanguage("en")} aria-pressed={language === "en"} aria-label="Switch to English">EN</button><button type="button" className={language === "zh" ? "selected" : ""} onClick={() => setLanguage("zh")} aria-pressed={language === "zh"} aria-label="切換繁體中文">繁</button></div>;
}
