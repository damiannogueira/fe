"use client";

import { Env } from "@/types";
import i18next from "i18next";
import { Lang } from "need4deed-sdk";
import { useEffect, useState } from "react";
import { I18nextProvider, initReactI18next } from "react-i18next";
import deTranslation from "../../public/locales/de/translations.json";
import enTranslation from "../../public/locales/en/translations.json";

i18next.use(initReactI18next).init({
  fallbackLng: Lang.DE,
  debug: process.env.NODE_ENV === Env.DEVELOPMENT,
  resources: {
    [Lang.EN]: { translation: enTranslation },
    [Lang.DE]: { translation: deTranslation },
  },
  interpolation: { escapeValue: false },
});

interface I18nProviderProps {
  children: React.ReactNode;
  initialLang: Lang;
}

export function I18nProvider({ children, initialLang }: I18nProviderProps) {
  // Server renders run concurrently, so each gets its own instance; the browser keeps the global one for axios and toasts.
  const [i18n] = useState(() =>
    typeof window === "undefined" ? i18next.cloneInstance({ lng: initialLang }) : i18next,
  );
  if (i18n.language !== initialLang) i18n.changeLanguage(initialLang);

  useEffect(() => {
    document.documentElement.lang = initialLang;
  }, [initialLang]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
