"use client";

import Image from "next/image";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    MapPin, Phone, Mail, Youtube, Facebook, Instagram, X, type LucideIcon
} from 'lucide-react';
import { useLanguage } from "./LanguageContext";
import ScrollReveal from './ScrollReveal';
import { SITE_DETAILS } from "../lib/siteDetails";

// ECI main notification dated 10 October 2025, register entry 759.
const registerUrl = "https://www.eci.gov.in/eci-backend/public/api/download?url=LMAhAK6sOPBp%2FNFF0iRfXbEB1EVSLT41NNLRjYNJJP1KivrUxbfqkDatmHy12e%2FzX%2FLARKC1lI3JwqUiIIk3e9HYdsDSOOoKzHBTgo61tQsaFCpJnTM9W7IfBseG0cyV8MmwGonP8HZlVGypKW3n0g%3D%3D#page=37";
const auditYearEnds = [2025, 2024, 2023, 2022, 2021, 2020, 2018, 2017, 2016];

type DisclosureType = "audit" | "eci" | "criminal";

const SocialIcon = ({ Icon, href, label }: { Icon: LucideIcon, href: string, label: string }) => (
    <a aria-label={label} href={href} target="_blank" rel="noopener noreferrer" className="w-[48px] h-[48px] rounded-[8px] border border-[#E4F2EA] bg-white p-[12px] flex items-center justify-center text-[#04330B] hover:bg-[#EAF7EE] transition-colors cursor-pointer">
        <Icon size={24} strokeWidth={1.5} />
    </a>
);

export const Footer = () => {
    const { language, t } = useLanguage();
    const address = language === "hi" ? SITE_DETAILS.addressHi : SITE_DETAILS.address;
    const addressLines = language === "hi" ? SITE_DETAILS.addressLinesHi : SITE_DETAILS.addressLines;
    const dialog = useRef<HTMLDialogElement>(null);
    const opener = useRef<HTMLButtonElement | null>(null);
    const [disclosureType, setDisclosureType] = useState<DisclosureType | null>(null);
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        if (disclosureType && dialog.current && !dialog.current.open) {
            dialog.current.showModal();
            dialog.current.querySelector("button")?.focus();
        }
    }, [disclosureType]);

    // The browser queues the native close event. Clear state synchronously so
    // a late event cannot dismiss the next document the user opens.
    const closeDialog = () => {
        dialog.current?.close();
        setDisclosureType(null);
        opener.current?.focus({ preventScroll: true });
    };

    const handleDialogKeys = (event: React.KeyboardEvent<HTMLDialogElement>) => {
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>("button, a[href]");
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (document.activeElement === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
        }
    };

    const disclosureCopy = {
        audit: {
            title: language === "hi" ? "लेखापरीक्षित वार्षिक खाते" : "Audited Annual Accounts",
            description: language === "hi"
                ? "वित्तीय वर्ष चुनें। 2018–19 और 2025–26 की रिपोर्ट इस वेबसाइट पर उपलब्ध नहीं हैं।"
                : "Choose a financial year. Reports for 2018–19 and 2025–26 are unavailable on this website.",
        },
        eci: {
            title: language === "hi" ? "भारत निर्वाचन आयोग के प्रकटीकरण" : "Election Commission of India Disclosures",
            description: language === "hi"
                ? "भारत निर्वाचन आयोग की 10 अक्टूबर 2025 की अधिसूचना में पंजीकृत गैर-मान्यता प्राप्त दलों की सूची देखें। पीडीएफ़ के पृष्ठ 37 पर क्रमांक 759 देखें।"
                : "The Election Commission’s register of registered unrecognised political parties lists Indian Peoples Green Party at entry 759 on PDF page 37 of the 10 October 2025 notification.",
        },
        criminal: {
            title: language === "hi" ? "उम्मीदवारों के आपराधिक पूर्ववृत्त की घोषणा" : "Candidate Criminal Antecedent Declarations",
            description: language === "hi"
                ? "जहाँ लागू हो, अधिकृत पार्टी कार्यालय से सत्यापित उम्मीदवार-विशिष्ट घोषणाएँ मिलने के बाद यहाँ प्रकाशित की जाएंगी।"
                : "Where applicable, verified candidate-specific declarations will be published here after receipt from the authorised party office.",
        },
    }[disclosureType ?? "audit"];

    const handleLogoClick = (e: React.MouseEvent) => {
        e.preventDefault();
        if (pathname === '/') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            if (typeof window !== 'undefined') {
                window.sessionStorage.setItem('scroll-to-top', 'true');
            }
            router.push('/');
        }
    };

    return (
        <footer className="bg-white pt-[60px] lg:pt-[120px] overflow-x-hidden">
            <div className="w-full max-w-[1380px] mx-auto px-4 lg:px-8 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1.05fr_0.85fr_1.25fr_1.35fr] gap-10 xl:gap-8 items-start">

                <ScrollReveal animation="fade-up" duration={800} className="flex flex-col w-full min-w-0">
                    <Link href="/" onClick={handleLogoClick}>
                        <Image width={114} height={60} src="/PGPlogo.svg" alt="PGP Logo" className="w-[150px] lg:w-[220px] h-auto object-contain mb-[24px] cursor-pointer" />
                    </Link>

                    <div className="flex flex-col gap-[20px] w-full max-w-[280px]">
                        <h3 className="font-['Familjen_Grotesk'] font-semibold text-[24px] leading-[30px] tracking-[-0.3px] text-[#04330B]">
                            {t.footer.follow}
                        </h3>

                        <div className="flex flex-nowrap gap-[8px]">
                            {[
                                { Icon: Youtube, label: "YouTube", href: "https://www.youtube.com/channel/UCI6LEG8xFb2EvwvyG4qnwGg" },
                                { Icon: Facebook, label: "Facebook", href: "https://www.facebook.com/peoplesgreen" },
                                { Icon: Instagram, label: "Instagram", href: "https://www.instagram.com/drsudhanshu_green/?__pwa=1#" },
                                { Icon: X, label: "X", href: "https://x.com/drsudhanshupgp" }
                            ].map((social, i) => (
                                <SocialIcon key={i} label={social.label} Icon={social.Icon} href={social.href} />
                            ))}
                        </div>
                    </div>

                </ScrollReveal>

                <ScrollReveal animation="fade-up" duration={800} delay={200} className="flex flex-col w-full min-w-0">
                    <div className="flex flex-col gap-[20px] w-full">
                        <h3 className="font-['Familjen_Grotesk'] font-semibold text-[24px] leading-[30px] tracking-[-0.3px] text-[#04330B]">
                            {t.footer.useful}
                        </h3>
                        <div className="grid w-full grid-cols-2 gap-x-5 gap-y-3 xl:auto-rows-[40px] xl:gap-y-0">
                            {[
                                { label: t.nav.home, href: "/" },
                                { label: t.nav.about, href: "/about" },
                                { label: t.nav.join, href: "/join" },
                                { label: language === "hi" ? "हमारा विजन" : "Our Vision", href: "/our-vision" },
                                { label: t.nav.leaders, href: "/leaders" },
                                { label: t.nav.news, href: "/news" },
                                { label: t.nav.constitution, href: "/constitution" },
                                { label: language === "hi" ? "दान करें" : "Donate", href: "/donation" },
                                { label: language === "hi" ? "वी आर अरावली" : "We Are Aravali", href: "https://wearearavali.org/" },
                                { label: language === "hi" ? "संपर्क करें" : "Contact Us", href: "/contact" },
                            ].map((link, i) => (
                                <Link
                                    key={i}
                                    href={link.href}
                                    target={link.href.startsWith("http") ? "_blank" : undefined}
                                    rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}
                                    className="whitespace-nowrap font-['Familjen_Grotesk'] font-semibold text-[16px] leading-[22px] tracking-[-0.3px] text-[#587E67] hover:text-[#04330B] transition-colors"
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </div>
                    </div>
                </ScrollReveal>

                <ScrollReveal animation="fade-up" duration={800} delay={300} className="flex flex-col gap-[20px] w-full min-w-0">
                    <h3 className="font-['Familjen_Grotesk'] font-semibold text-[24px] leading-[30px] tracking-[-0.3px] text-[#04330B]">
                        {t.footer.additional}
                    </h3>

                    <div className="grid w-full items-start gap-2 xl:auto-rows-[64px] xl:gap-0">
                        {[
                            { label: t.footer.audit, type: "audit" as const },
                            { label: t.footer.eci, type: "eci" as const },
                            { label: t.footer.criminal, type: "criminal" as const },
                        ].map((item, i) => (
                            <button
                                key={i}
                                type="button"
                                aria-haspopup="dialog"
                                onClick={event => {
                                    opener.current = event.currentTarget;
                                    setDisclosureType(item.type);
                                }}
                                className="flex h-fit w-fit items-start p-0 text-left font-['Familjen_Grotesk'] font-semibold text-[16px] leading-[22px] tracking-[-0.3px] text-[#587E67] hover:text-[#04330B] transition-colors"
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </ScrollReveal>

                <ScrollReveal animation="fade-up" duration={800} delay={400} className="flex flex-col w-full min-w-0">
                    <h3 className="font-['Familjen_Grotesk'] font-semibold text-[24px] leading-[30px] tracking-[-0.3px] text-[#04330B] mb-[20px]">
                        {t.footer.contact}
                    </h3>

                    <div className="grid w-full gap-[24px] lg:gap-[32px] xl:auto-rows-[64px] xl:gap-0">
                        <div className="flex items-start gap-[12px] w-full">
                            <div className="w-[48px] h-[48px] shrink-0 rounded-[8px] border border-[#E4F2EA] bg-white flex items-center justify-center text-[#04330B] p-[12px]">
                                <MapPin size={24} strokeWidth={1.5} />
                            </div>
                            <p className="min-w-0 flex-1 font-['Familjen_Grotesk'] font-semibold text-[15px] leading-[22px] tracking-[-0.3px] text-[#04330B] opacity-70 break-words">
                                {addressLines.map((line) => (
                                    <span key={line} className="block lg:whitespace-nowrap">{line}</span>
                                ))}
                            </p>
                        </div>

                        <div className="flex items-center gap-[16px]">
                            <div className="w-[48px] h-[48px] shrink-0 rounded-[8px] border border-[#E4F2EA] bg-white flex items-center justify-center text-[#04330B] p-[12px]">
                                <Phone size={24} strokeWidth={1.5} />
                            </div>
                            <a href={`tel:+91${SITE_DETAILS.phone}`} className="font-['Familjen_Grotesk'] font-semibold text-[16px] leading-[22px] tracking-[-0.3px] text-[#04330B] opacity-70 hover:opacity-100">
                                +91 {SITE_DETAILS.phone}
                            </a>
                        </div>

                        <div className="flex items-center gap-[16px]">
                            <div className="w-[48px] h-[48px] shrink-0 rounded-[8px] border border-[#E4F2EA] bg-white flex items-center justify-center text-[#04330B] p-[12px]">
                                <Mail size={24} strokeWidth={1.5} />
                            </div>
                            <a href={`mailto:${SITE_DETAILS.email}`} className="min-w-0 break-all font-['Familjen_Grotesk'] font-semibold text-[16px] leading-[22px] tracking-[-0.3px] text-[#04330B] opacity-70 hover:opacity-100">
                                {SITE_DETAILS.email}
                            </a>
                        </div>

                    </div>
                </ScrollReveal>

            </div>

            <div className="mt-12 bg-[#04330B] text-white lg:mt-16">
                <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-5 px-4 py-7 lg:px-8">
                    <nav aria-label={language === "hi" ? "नियम और नीतियाँ" : "Legal and policy links"} className="flex flex-wrap items-center gap-y-3">
                        {[
                            { label: language === "hi" ? "गोपनीयता नीति" : "Privacy Policy", href: "/privacy-policy" },
                            { label: language === "hi" ? "नियम और शर्तें" : "Terms & Conditions", href: "/terms-and-conditions" },
                            { label: language === "hi" ? "रिफंड और रद्दीकरण" : "Refund & Cancellation", href: "/refund-cancellation-policy" },
                            { label: language === "hi" ? "डिलीवरी और शिपिंग नीति" : "Delivery & Shipping Policy", href: "/delivery-shipping-policy" },
                            { label: language === "hi" ? "संपर्क करें" : "Contact Us", href: "/contact" },
                        ].map((link, index) => (
                            <React.Fragment key={link.href}>
                                {index > 0 && <span aria-hidden="true" className="mx-4 h-5 w-px bg-white/35" />}
                                <Link
                                    href={link.href}
                                    className="font-['Familjen_Grotesk'] text-[15px] font-semibold text-white/75 transition-colors hover:text-white"
                                >
                                    {link.label}
                                </Link>
                            </React.Fragment>
                        ))}
                    </nav>

                    <div className="flex flex-col gap-2 border-t border-white/15 pt-5 font-['Familjen_Grotesk'] text-[14px] font-medium leading-6 text-white/65 lg:flex-row lg:items-center lg:justify-between">
                        <p>{address}</p>
                        <p className="shrink-0">Copyright © {new Date().getFullYear()} {SITE_DETAILS.legalName}</p>
                    </div>
                </div>
            </div>

            {disclosureType && (
                <dialog
                    ref={dialog}
                    aria-labelledby="document-modal-title"
                    aria-describedby="document-modal-description"
                    className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-[500px] overflow-y-auto rounded-2xl bg-white text-[#04330B] shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
                    onKeyDown={handleDialogKeys}
                    onClick={event => {
                        if (event.target === event.currentTarget) closeDialog();
                    }}
                    onCancel={event => {
                        event.preventDefault();
                        closeDialog();
                    }}
                >
                    <div className="relative p-6 lg:p-8">
                        <button
                            type="button"
                            onClick={closeDialog}
                            className="absolute right-2 top-2 flex size-11 items-center justify-center rounded-lg text-gray-600 hover:text-black focus-visible:outline-2"
                            aria-label={language === "hi" ? "दस्तावेज़ चयन बंद करें" : "Close document selection"}
                        >
                            <X size={24} aria-hidden="true" />
                        </button>
                        <h3 id="document-modal-title" className="mb-4 px-7 text-center text-2xl font-semibold">
                            {disclosureCopy.title}
                        </h3>
                        <p id="document-modal-description" className="mb-6 text-center text-[15px] leading-6 text-[#435F64]">
                            {disclosureCopy.description}
                        </p>
                        {disclosureType === "audit" && (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {auditYearEnds.map(year => (
                                    <a
                                        key={year}
                                        href={`/${year}.pdf`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="rounded-lg bg-[#E4F2EA] py-3 text-center font-semibold hover:bg-[#04330B] hover:text-white focus-visible:outline-2"
                                    >
                                        {year - 1}–{String(year).slice(-2)}
                                        <span className="sr-only">{language === "hi" ? " (पीडीएफ़, नया टैब)" : " (PDF, opens in a new tab)"}</span>
                                    </a>
                                ))}
                            </div>
                        )}
                        {disclosureType === "eci" && (
                            <div className="space-y-4">
                                <p className="text-sm">
                                    {language === "hi" ? "इस अधिसूचना में मुख्यालय का पता" : "Headquarters in this notification"}
                                    <span lang="en" className="mt-1 block font-semibold">19, Shubham Enclave, C-Scheme, Jaipur, Rajasthan</span>
                                </p>
                                <a
                                    href={registerUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block rounded-lg bg-[#04330B] p-3 text-center font-semibold text-white focus-visible:outline-offset-4"
                                >
                                    {language === "hi" ? "आयोग की सूची देखें (PDF, 32 MB, नया टैब)" : "Open ECI register (PDF, 32 MB, new tab)"}
                                </a>
                                <a href="/2022.pdf" target="_blank" rel="noopener noreferrer" className="block py-2 text-center underline">
                                    {language === "hi" ? "पार्टी की लेखापरीक्षा रिपोर्ट 2021–22 (PDF, नया टैब)" : "Party audit report 2021–22 (PDF, new tab)"}
                                </a>
                            </div>
                        )}
                    </div>
                </dialog>
            )}
        </footer>
    );
};
