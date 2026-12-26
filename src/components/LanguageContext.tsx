"use client";

import React, { useEffect, useContext, createContext, useSyncExternalStore, useMemo, useCallback } from "react";
import { translations } from "./translations";

type Language = keyof typeof translations;
type LanguageValue = {
    language: Language;
    setLanguage: (next: Language) => void;
    t: (typeof translations)[Language];
};

const LanguageContext = createContext<LanguageValue | null>(null);

export const useLanguage = () => {
    const value = useContext(LanguageContext);
    if (!value) throw new Error("LanguageProvider is required");
    return value;
};

function readLanguage(): Language {
    return localStorage.getItem("pgp_ui_lang") === "en" ? "en" : "hi";
}

// The browser storage event does not fire in the tab that changed the language.
function subscribe(onChange: () => void) {
    window.addEventListener("pgp-language-change", onChange);
    return () => window.removeEventListener("pgp-language-change", onChange);
}

const defaultLanguage = (): Language => "hi";

export const LanguageProvider = ({ children }: { children: React.ReactNode }) => {
    // Hindi is the primary / default language for the public site.
    const language = useSyncExternalStore(subscribe, readLanguage, defaultLanguage);

    useEffect(() => {
        // New key so older English defaults don't override Hindi-first policy.
        const savedLang = localStorage.getItem("pgp_ui_lang");
        if (savedLang !== "hi" && savedLang !== "en") {
            localStorage.setItem("pgp_ui_lang", "hi");
            localStorage.removeItem("pgp_language");
        }
    }, []);

    useEffect(() => {
        if (typeof document !== "undefined") {
            document.documentElement.lang = language;
        }
    }, [language]);

    const updateLanguage = useCallback((newLang: Language) => {
        localStorage.setItem("pgp_ui_lang", newLang);
        window.dispatchEvent(new Event("pgp-language-change"));
    }, []);

    const value = useMemo(
        () => ({
            language,
            setLanguage: updateLanguage,
            t: translations[language] || translations.hi,
        }),
        [language, updateLanguage]
    );

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
};
