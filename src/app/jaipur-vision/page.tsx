"use client";

import NextImage from "next/image";
import React from "react";
import Link from "next/link";
import { Navbar } from "../../components/Navbar";
import { Footer } from "../../components/Footer";
import { useLanguage } from "../../components/LanguageContext";

import { ArrowRight, Leaf, MapPin, Recycle, Zap } from "lucide-react";

export default function JaipurVisionPage() {
    return (
        <JaipurVisionContent />
    );
}

const JaipurVisionContent = () => {
    const { t } = useLanguage();

    const copy: typeof t & {
        jaipurVisionPage?: {
            title: string; subtitle: string; intro: string;
            points: { title: string; desc: string }[];
        };
    } = t;
    const pageData = copy.jaipurVisionPage || {
        title: "Jaipur Vision 2030",
        subtitle: "Restoring Glory, Building Future",
        intro: "Our vision for Jaipur balances its rich heritage with the needs of a modern, sustainable metropolis.",
        points: []
    };

    const icons = [Zap, MapPin, Recycle, Leaf];

    return (
        <div className="bg-white min-h-screen flex flex-col font-sans">
            <Navbar />

            <div className="flex-1 mt-[70px] lg:mt-[90px]">
                {/* Hero Section */}
                <section className="relative w-full h-[400px] lg:h-[500px] flex items-center justify-center bg-[#04330B] overflow-hidden">
                    <div className="absolute inset-0 opacity-40">
                        {/* Use a real party image for Jaipur Vision */}
                        <NextImage unoptimized loading="eager" width={1280} height={848} src="/party-images/DSC_0041.JPG" alt="Jaipur Vision" className="w-full h-full object-cover" />
                    </div>
                    <div className="relative z-10 px-4 text-center max-w-[800px]">
                        <h1 className="font-['Familjen_Grotesk'] font-bold text-[40px] md:text-[56px] lg:text-[72px] text-white leading-[1.1] mb-4">
                            {pageData.title}
                        </h1>
                        <p className="font-['Familjen_Grotesk'] text-[18px] lg:text-[24px] text-white/90">
                            {pageData.subtitle}
                        </p>
                    </div>
                </section>

                {/* Intro Section */}
                <section className="py-[60px] lg:py-[100px] px-4">
                    <div className="w-full max-w-[1000px] mx-auto text-center">
                        <p className="font-['Familjen_Grotesk'] text-[20px] lg:text-[28px] text-[#04330B] leading-[1.4] font-medium">
                            &quot;{pageData.intro}&quot;
                        </p>
                    </div>
                </section>

                {/* Points Grid */}
                <section className="pb-[80px] lg:pb-[120px] px-4">
                    <div className="w-full max-w-[1320px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-[32px]">
                        {pageData.points.map((point, index: number) => {
                            const Icon = icons[index % icons.length];
                            return (
                                <div key={index} className="bg-[#F3F9F6] p-[32px] rounded-[16px] border border-[#E4F2EA] hover:shadow-lg transition-shadow group">
                                    <div className="w-[60px] h-[60px] bg-white rounded-full flex items-center justify-center text-[#0D5229] mb-[24px] shadow-sm group-hover:scale-110 transition-transform">
                                        <Icon size={32} />
                                    </div>
                                    <h3 className="font-['Familjen_Grotesk'] font-bold text-[24px] text-[#04330B] mb-[12px]">
                                        {point.title}
                                    </h3>
                                    <p className="font-['Familjen_Grotesk'] text-[16px] lg:text-[18px] text-[#587E67] leading-[1.5]">
                                        {point.desc}
                                    </p>
                                </div>
                            )
                        })}
                    </div>
                </section>

                {/* Call to Action */}
                <section className="bg-[#04330B] py-[60px] px-4 text-center">
                    <h2 className="text-white font-['Familjen_Grotesk'] text-[32px] font-bold mb-[24px]">Join the Movement for a Better Jaipur</h2>
                    <Link href="/join" className="inline-flex items-center gap-2 bg-white text-[#04330B] px-8 py-4 rounded-[8px] font-bold text-[18px] hover:bg-green-50 transition-colors">
                        Join Us <ArrowRight />
                    </Link>
                </section>
            </div>

            <Footer />
        </div>
    );
};
