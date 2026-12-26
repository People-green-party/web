"use client";

import NextImage from "next/image";
import React from "react";
import { Navbar } from "../../../components/Navbar";
import { Footer } from "../../../components/Footer";
import { ArrowLeft, CheckCircle2, Building2, MapPin, ChevronRight, Trophy } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "../../../components/LanguageContext";
import ScrollReveal from '../../../components/ScrollReveal';
import { visionCards } from "@/data/visionData";

// Theme for Urban-Rural
const theme = {
    primary: "bg-orange-800",
    secondary: "bg-orange-50",
    accent: "text-orange-700",
    gradient: "from-orange-800 to-red-900",
    button: "bg-orange-700 hover:bg-orange-800",
    iconBg: "bg-orange-100",
};

// Data for Urban-Rural
const pageData = {
    en: {
        title: "Holistic Urban-Rural Development",
        subtitle: "Balanced Development, Limited Migration",
        missionTitle: "Current Challenge",
        description: "Unbalanced development has led to excessive burden on some cities and emptying of villages. We believe in balanced development of both urban and rural India, ensuring that prosperity reaches every corner.",
        image: "/party-images/DSC_0038.JPG",
        icon: Building2,
        strategyTitle: "Our Strategy",
        points: [
            "Areas with a population of two to two-and-a-half lakh (a cluster of 20-25 village panchayats or a combination of towns and rural areas) will be developed as Urban Growth Hubs. Older towns or entirely new towns will be developed as Small and Smart Towns.",
            "A high-quality super-specialty hospital will be established for each of these population clusters.",
            "A world-class education system will be developed within these clusters, including primary schools, high schools, colleges, skill development centers, and sports academies.",
            "A strong and modern commercial and industrial center will be developed in every cluster, ensuring that 10,000 youths can find dignified employment and work opportunities within a 5-10 kilometer radius of their homes.",
            "Citizens in this region will be guaranteed 24x7 drinking water, electricity, and world-class sanitation facilities.",
            "Every urban center will be well connected to all surrounding villages through modern public transport systems.",
            "World-class recreational and public facilities like cinemas, multiplexes, parks, open theaters, and auditoriums will be developed in every growth hub."
        ],
        outcomeTitle: "Expected Outcomes",
        outcomes: [
            "Progress where you are born. Decentralization of development, putting a stop to migration.",
            "Establishing a balanced network of sustainable smart towns across the state.",
            "Ensuring every citizen has access to modern infrastructure without leaving their community."
        ]
    },
    hi: {
        title: "शहरी–ग्रामीण समग्र विकास",
        subtitle: "जहाँ पैदा हुए, वहीं प्रगति हो",
        missionTitle: "हमारा लक्ष्य",
        description: "पलायन मजबूरी नहीं, चुनाव होना चाहिए। पीपल्स ग्रीन पार्टी हर क्षेत्र को इतना विकसित करेगी कि शिक्षा, रोजगार और स्वास्थ्य के लिए किसी को अपना घर न छोड़ना पड़े। हम 'अर्बन ग्रोथ हब' के माध्यम से गांवों में शहर जैसी सुविधाएं लाएंगे।",
        image: "/party-images/DSC_0038.JPG",
        icon: MapPin,
        strategyTitle: "हमारी रणनीति",
        points: [
            "हर दो ढाई लाख की आबादी वाले क्षेत्र (20-25 ग्राम पंचायतों के समूह या क़स्बा और ग्रामीण क्षेत्रों का समुच्चय) को एक अर्बन ग्रोथ हब के रूप में विकसित किया जाएगा। ऐसे पुराने क़स्बे या पूरी तरह से नए शहर को स्मॉल और स्मार्ट नगर के रूप में विकसित करना होगा।",
            "प्रत्येक स्मॉल नगर में एक या अधिक स्मॉल इकोनॉमिक ज़ोन भी विकसित किए जाएंगे जहाँ विभिन्न मैनुफैक्चरिंग इकाइयों को विकसित करने पर ज़ोर दिया जाएगा साथ ही कृषि, फूड Processing, छोटे उद्योग और सेवा क्षेत्र के लिए उत्पादन और व्यापार की सुविधाएँ उपलब्ध होंगी।",
            "प्रत्येक स्मॉल नगर में उच्च गुणवत्ता वाले स्कूल, कॉलेज, कौशल विकास संस्थान और प्रशिक्षण केंद्र स्थापित किए जाएंगे।",
            "प्रत्येक में आधुनिक स्वास्थ्य केंद्र, अस्पताल और चिकित्सा सुविधाएँ विकसित की जाएँगी।",
            "इन नए अर्बन ग्रोथ हब को आपस में और बड़े शहरों से सड़क, रेल, मेट्रो या तेज सार्वजनिक परिवहन नेटवर्क के माध्यम से जोड़ा जाएगा।",
            "हर ग्रोथ हब में हाई-स्पीड इंटरनेट, डिजिटल कनेक्टिविटी और ई-गवर्नेंस सेवाओं की पूर्ण व्यवस्था की जाएगी।",
            "हर स्मॉल शहर में खेल परिसरों, स्टेडियम और खेल प्रशिक्षण केंद्रों का विकास किया जाएगा।",
            "इस शहरीकरण से अतिरिक्त दूरस्थ क्षेत्रों, ग्रामों और ग्रामीण इलाक़ों में शहर के स्तर की सुविधाएं उपलब्ध कराई जाएगी।",
            "हर अर्बन ग्रोथ हब में एंटरटेनमेंट, सांस्कृतिक और सार्वजनिक सुविधाएँ विकसित की जाएँगी।",
            "ऐसी संतुलित विकास नीति लागू की जाएगी जिससे ग्रामीण पलायन को रोक सके आए और प्रत्येक क्षेत्र में सम्मानजनक जीवन के अवसर उपलब्ध हों।"
        ],
        outcomeTitle: "अपेक्षित परिणाम",
        outcomes: [
            "पलायन में कमी: गांवों से शहरों की ओर जबरन पलायन में भारी कमी। लोग अस्तित्व के लिए मजबूरी में नहीं, बल्कि विशेष अवसरों के लिए अपनी पसंद से आवागमन करेंगे।",
            "संतुलित विकास: विकेंद्रीकृत विकास जहां धन और अवसर देश भर में फैले होंगे। यह आर्थिक टापुओं के निर्माण को रोकेगा और एक समावेशी राष्ट्रीय विकास सुनिश्चित करेगा।",
            "असमानता में कमी: शहरी और ग्रामीण क्षेत्रों के बीच आर्थिक और सामाजिक खाई को पाटना, यह सुनिश्चित करना कि भूगोल किसी व्यक्ति की नियति तय न करे।"
        ]
    }
};

export default function UrbanRuralPage() {
    const { language } = useLanguage();
    const currentLang = language === 'hi' ? 'hi' : 'en';
    const content = pageData[currentLang];
    const Icon = content.icon;

    return (
        <div className={`bg-white min-h-screen font-sans selection:${theme.primary} selection:text-white`}>
            <Navbar />

            {/* 1. IMMERSIVE HERO SECTION WITH THEME GRADIENT */}
            <div className={`relative w-full min-h-[600px] lg:min-h-[85vh] flex flex-col justify-center mt-[70px] lg:mt-[90px] py-24 lg:py-32 overflow-visible`}>
                {/* Background Image */}
                <div className="absolute inset-0 z-0">
                    <NextImage
                        unoptimized loading="eager" width={1280} height={848}
                        src={content.image}
                        alt={content.title}
                        className="w-full h-full object-cover"
                    />
                </div>

                {/* Themed Overlay */}
                <div className={`absolute inset-0 z-10 opacity-90 bg-gradient-to-r ${theme.gradient}`} />

                {/* Content */}
                <div className="relative z-20 w-full max-w-[1320px] mx-auto px-4 lg:px-8 pt-10">
                    <ScrollReveal animation="fade-up" duration={800}>
                        <Link
                            href="/#vision"
                            className="inline-flex items-center gap-2 text-white/80 hover:text-white transition-colors mb-6 font-medium group px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm w-fit border border-white/10"
                        >
                            <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
                            {currentLang === 'hi' ? 'सभी विज़न देखें' : 'View All Visions'}
                        </Link>
                    </ScrollReveal>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                        <ScrollReveal animation="slide-right" delay={200} className="text-white">
                            <div className={`w-16 h-16 rounded-2xl ${theme.button} flex items-center justify-center mb-8 shadow-lg shadow-black/20 border border-white/20`}>
                                <Icon size={32} className="text-white" />
                            </div>
                            <h1 className="font-['Familjen_Grotesk'] font-bold text-[40px] md:text-[56px] lg:text-[72px] leading-[1.2] mb-8 drop-shadow-lg break-words overflow-visible">
                                {content.title}
                            </h1>
                            <p className="font-['Familjen_Grotesk'] text-[20px] lg:text-[26px] text-white/90 font-light tracking-wide max-w-2xl leading-relaxed whitespace-normal h-auto overflow-visible">
                                {content.subtitle}
                            </p>
                        </ScrollReveal>

                        {/* Decorative Graphic Element based on Theme */}
                        <ScrollReveal animation="fade-in" delay={400} className="hidden lg:flex justify-center opacity-60">
                            <div className={`w-[400px] h-[400px] rounded-full border-2 border-white/20 flex items-center justify-center relative`}>
                                <div className="absolute inset-0 rounded-full border border-white/10 scale-125 animate-pulse" />
                                <div className="absolute inset-0 rounded-full border border-white/5 scale-150" />
                                <Icon size={200} className="text-white/20" />
                            </div>
                        </ScrollReveal>
                    </div>
                </div>
            </div>

            {/* 2. OVERLAP CONTENT CARD SECTION */}
            <div className={`relative z-30 -mt-12 lg:-mt-32 px-4 pb-20`}>
                <div className="max-w-[1320px] mx-auto">
                    <ScrollReveal animation="fade-up" delay={300} className="overflow-visible">
                        <div className="bg-white rounded-[32px] shadow-2xl flex flex-col lg:flex-row border border-gray-100 min-h-fit overflow-visible">

                            {/* Left: Image Side (Desktop) */}
                            <div className="lg:w-2/5 h-[300px] lg:h-auto relative overflow-hidden rounded-t-[32px] lg:rounded-l-[32px] lg:rounded-tr-none">
                                <NextImage
                                    unoptimized loading="eager" width={1280} height={848}
                                    src={content.image}
                                    className="w-full h-full object-cover"
                                    alt="Vision Details"
                                />
                                <div className={`absolute inset-0 ${theme.primary} opacity-20 mix-blend-multiply`} />
                            </div>

                            {/* Right: Text Content */}
                            <div className="lg:w-3/5 p-8 lg:p-16 flex flex-col justify-center">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className={`h-[2px] w-12 ${theme.primary}`} />
                                    <span className={`font-bold uppercase tracking-wider text-sm ${theme.accent}`}>
                                        {content.missionTitle}
                                    </span>
                                </div>
                                <h3 className="font-['Familjen_Grotesk'] text-3xl font-bold text-gray-900 mb-6 drop-shadow-none">
                                    {content.subtitle}
                                </h3>
                                <p className="font-['Familjen_Grotesk'] text-lg text-gray-600 leading-[1.8] h-auto overflow-visible">
                                    {content.description}
                                </p>
                            </div>
                        </div>
                    </ScrollReveal>
                </div>
            </div>

            {/* 3. KEY INITIATIVES (STRATEGY) - STYLED GRID */}
            <div className={`w-full ${theme.secondary} py-20 px-4`}>
                <div className="max-w-[1320px] mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="font-['Familjen_Grotesk'] font-bold text-3xl md:text-4xl text-gray-900 mb-4">
                            {content.strategyTitle}
                        </h2>
                        <div className={`w-20 h-1 ${theme.primary} mx-auto rounded-full`} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 lg:gap-8">
                        {content.points.map((point: string, idx: number) => {
                            const [title, ...rest] = point.split(':');
                            const description = rest.join(':');
                            return (
                                <ScrollReveal
                                    key={idx}
                                    animation="fade-up"
                                    delay={idx * 100}
                                    className={`group p-8 bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 relative overflow-hidden`}
                                >
                                    <div className={`absolute top-0 left-0 w-2 h-full ${theme.primary} transform -translate-x-2 group-hover:translate-x-0 transition-transform duration-300`} />
                                    <div className="flex items-start gap-5">
                                        <div className={`w-12 h-12 rounded-xl ${theme.iconBg} flex items-center justify-center shrink-0 text-${theme.accent}`}>
                                            <CheckCircle2 size={24} className={`${theme.accent}`} />
                                        </div>
                                        <div>
                                            <h4 className="font-['Familjen_Grotesk'] font-bold text-lg text-gray-800 mb-2">
                                                {currentLang === 'hi' ? `रणनीति ${idx + 1}` : `Strategy ${idx + 1}`}
                                            </h4>
                                            <p className="font-['Familjen_Grotesk'] text-gray-600 leading-relaxed">
                                                {description ? (
                                                    <>
                                                        <span className="font-bold text-gray-900">{title}:</span> {description}
                                                    </>
                                                ) : (
                                                    point
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                </ScrollReveal>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* 4. EXPECTED OUTCOMES - STYLED GRID */}
            <div className={`w-full bg-white py-20 px-4`}>
                <div className="max-w-[1320px] mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="font-['Familjen_Grotesk'] font-bold text-3xl md:text-4xl text-gray-900 mb-4">
                            {content.outcomeTitle}
                        </h2>
                        <div className={`w-20 h-1 ${theme.primary} mx-auto rounded-full`} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
                        {content.outcomes.map((outcome: string, idx: number) => {
                            const [title, ...rest] = outcome.split(':');
                            const description = rest.join(':');
                            return (
                                <ScrollReveal
                                    key={idx}
                                    animation="fade-up"
                                    delay={idx * 100}
                                    className={`group p-8 ${theme.secondary} rounded-2xl shadow-sm border border-blue-100 hover:shadow-xl transition-all duration-300 relative overflow-hidden text-center`}
                                >
                                    <div className="flex flex-col items-center gap-4">
                                        <div className={`w-14 h-14 rounded-full ${theme.button} flex items-center justify-center shrink-0 text-white shadow-lg`}>
                                            <Trophy size={28} />
                                        </div>
                                        <p className="font-['Familjen_Grotesk'] text-lg text-gray-600 leading-relaxed">
                                            {description ? (
                                                <>
                                                    <span className="block mb-2 font-bold text-xl text-gray-900">{title}</span>
                                                    {description}
                                                </>
                                            ) : (
                                                <span className="font-semibold text-gray-800">{outcome}</span>
                                            )}
                                        </p>
                                    </div>
                                </ScrollReveal>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* 5. MORE VISIONS SECTION */}
            <div className="w-full bg-gray-50 py-20 px-4">
                <div className="max-w-[1320px] mx-auto">
                    <div className="text-center mb-12">
                        <h2 className="font-['Familjen_Grotesk'] font-bold text-3xl md:text-4xl text-gray-900 mb-4">
                            {currentLang === 'hi' ? 'अन्य विज़न' : "Our Vision's"}
                        </h2>
                        <div className={`w-20 h-1 ${theme.primary} mx-auto rounded-full`} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {visionCards.map((card, idx: number) => (
                            <ScrollReveal key={idx} animation="fade-up" delay={idx * 100}>
                                <Link href={card.link} className="block group h-full bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                                    <div className="relative h-48 overflow-hidden">
                                        <div className={`absolute inset-0 ${theme.primary} opacity-0 group-hover:opacity-20 transition-opacity z-10`} />
                                        <NextImage unoptimized loading="eager" fill src={card.image} alt={language === 'hi' ? card.hi.title : card.en.title} className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500" />
                                    </div>
                                    <div className="p-6">
                                        <h3 className="font-['Familjen_Grotesk'] font-bold text-lg text-gray-900 group-hover:text-green-700 transition-colors">
                                            {language === 'hi' ? card.hi.title : card.en.title}
                                        </h3>
                                    </div>
                                </Link>
                            </ScrollReveal>
                        ))}
                    </div>
                </div>
            </div>

            {/* 6. CTA SECTION */}
            <div className="w-full py-20 px-4 bg-white">
                <div className="max-w-[1000px] mx-auto text-center">
                    <ScrollReveal animation="scale-up" className={`bg-gradient-to-br ${theme.gradient} rounded-[40px] p-10 lg:p-16 shadow-2xl text-white relative overflow-hidden`}>
                        {/* Background Shapes */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32" />
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full blur-3xl -ml-32 -mb-32" />

                        <div className="relative z-10">
                            <h2 className="font-['Familjen_Grotesk'] font-bold text-3xl md:text-5xl mb-6">
                                {currentLang === 'hi' ? 'परिवर्तन का हिस्सा बनें' : 'Join the Movement'}
                            </h2>
                            <p className="text-lg text-white/90 mb-10 max-w-2xl mx-auto">
                                {currentLang === 'hi'
                                    ? 'हम साथ मिलकर एक बेहतर, निष्पक्ष और अधिक समृद्ध भविष्य का निर्माण कर सकते हैं।'
                                    : 'Together we can build a better, fairer, and more prosperous future. Your voice matters.'}
                            </p>
                            <Link
                                href="/join"
                                className="inline-flex items-center gap-2 bg-white text-gray-900 px-8 py-4 rounded-xl font-bold text-lg hover:scale-105 transition-transform shadow-lg"
                            >
                                {currentLang === 'hi' ? 'आज ही जुड़ें' : 'Join Us Today'}
                                <ChevronRight size={20} />
                            </Link>
                        </div>
                    </ScrollReveal>
                </div>
            </div>

            <Footer />
        </div>
    );
}
