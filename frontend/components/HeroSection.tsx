import React from 'react';
import { useApp } from '../context/AppContext';
import { useTranslation } from '../utils/translations';
import {
  PlusCircle,
  ShieldCheck,
  ArrowRight,
  GraduationCap,
} from 'lucide-react';

export const HeroSection: React.FC = () => {
  const { language, triggerChallengeSubmission, setActiveView } = useApp();
  const t = useTranslation(language);

  return (
    <div className="relative bg-gradient-to-b from-slate-50 via-white to-slate-50/60 text-slate-900 border-b border-slate-200">
      {/* Subtle National Accent Line */}
      <div className="w-full h-1 flex">
        <div className="w-1/3 bg-[#FF9933]"></div>
        <div className="w-1/3 bg-white"></div>
        <div className="w-1/3 bg-[#138808]"></div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-12 pb-8 sm:pb-14 text-center">
        {/* Platform Identity Badge */}
        <div className="inline-flex items-center space-x-1.5 sm:space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#006837] text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4 shadow-2xs max-w-full">
          <ShieldCheck className="w-3.5 h-3.5 text-[#006837] shrink-0" />
          <span className="truncate">{t.independentPlatform}</span>
        </div>

        {/* Main Heading & Subtitle */}
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 font-sans leading-tight">
          {t.heroTitle}
        </h1>

        <div className="text-base sm:text-xl lg:text-2xl font-extrabold text-[#006837] mt-1.5 sm:mt-2 tracking-tight leading-snug max-w-xl mx-auto">
          {t.heroSubtitle}
        </div>

        {/* Short Supporting Message */}
        <p className="mt-3 sm:mt-4 text-xs sm:text-sm md:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed px-1">
          {t.heroDescription}
        </p>

        {/* Distinct Action Cards: "Share a Challenge" vs "Contribute an Innovation" */}
        <div className="mt-6 sm:mt-8 grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5 max-w-3xl mx-auto text-left w-full">
          {/* Card 1: Share a Challenge (Jharkhand Residents) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-emerald-500/40 hover:border-emerald-600 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-3 w-full">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                  {language === 'hi' ? 'झारखंड निवासी' : language === 'hinglish' ? 'Jharkhand Residents' : 'Jharkhand Residents'}
                </span>
                <span className="text-[11px] text-emerald-800/90 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                  24 Districts
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-[#006837] shrink-0" />
                <span>{t.shareAChallenge || 'Share a Challenge'}</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {language === 'hi'
                  ? 'सड़क, जल, बिजली, स्वास्थ्य या स्थानीय समस्या दर्ज करें। AI विश्लेषण द्वारा सीधे संबंधित विभाग को भेजा जाएगा।'
                  : language === 'hinglish'
                  ? 'Road, paani, bijli, swasthya ya community samasya report karein. AI auto-route karega.'
                  : 'Report roads, water, power, sanitation, or civic needs across Jharkhand. AI automatically routes to statutory departments.'}
              </p>
            </div>

            <button
              type="button"
              onClick={triggerChallengeSubmission}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#006837] hover:bg-[#00522c] active:scale-[0.99] text-white font-bold text-xs sm:text-sm shadow-xs hover:shadow transition flex items-center justify-center space-x-2 cursor-pointer touch-manipulation"
            >
              <span>{language === 'hi' ? 'चुनौती साझा करें' : language === 'hinglish' ? 'Challenge Share Karein' : 'Share a Challenge'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Card 2: Contribute an Innovation (Pan-India Students & Universities) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-blue-500/30 hover:border-blue-600 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-3 w-full">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900">
                  {language === 'hi' ? 'अखिल भारतीय नवाचार' : language === 'hinglish' ? 'Pan-India Innovators' : 'Pan-India Innovators'}
                </span>
                <span className="text-[11px] text-blue-800/90 font-bold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                  36 States &amp; UTs
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-[#0b3c5d] shrink-0" />
                <span>{language === 'hi' ? 'नवाचार योगदान करें' : language === 'hinglish' ? 'Contribute an Innovation' : 'Contribute an Innovation'}</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {language === 'hi'
                  ? 'पूरे भारत के छात्र व विश्वविद्यालय झारखंड की चुनौतियों के लिए तकनीकी, सॉफ्टवेयर व AI समाधान प्रस्तुत करें।'
                  : language === 'hinglish'
                  ? 'Pan-India students aur research labs real Jharkhand problems ke liye tech solutions submit karein.'
                  : 'Students, researchers, and university labs across India discover civic challenges and contribute technical innovations.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveView('student')}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0b3c5d] hover:bg-[#082b42] active:scale-[0.99] text-white font-bold text-xs sm:text-sm shadow-xs hover:shadow transition flex items-center justify-center space-x-2 cursor-pointer touch-manipulation"
            >
              <span>{language === 'hi' ? 'छात्र नवाचार हब देखें' : language === 'hinglish' ? 'Explore Student Hub' : 'Contribute Innovation'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Architectural Pillars Quick Bar - 1 column on mobile, 2 on tablet, 4 on desktop */}
        <div className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 max-w-4xl mx-auto text-left text-xs w-full">
          <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200">
            <span className="text-[10px] font-bold text-[#006837] block">01. Jharkhand Reporting</span>
            <span className="text-[11px] text-slate-600 font-medium leading-snug block mt-0.5">Verified local civic problems across 24 districts</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200">
            <span className="text-[10px] font-bold text-[#006837] block">02. Ground Authority</span>
            <span className="text-[11px] text-slate-600 font-medium leading-snug block mt-0.5">Physical repairs executed by statutory departments</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200">
            <span className="text-[10px] font-bold text-[#0b3c5d] block">03. Pan-India R&amp;D</span>
            <span className="text-[11px] text-slate-600 font-medium leading-snug block mt-0.5">University labs &amp; student software/IoT solutions</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200">
            <span className="text-[10px] font-bold text-purple-700 block">04. Gemini AI Engine</span>
            <span className="text-[11px] text-slate-600 font-medium leading-snug block mt-0.5">Automated triage, deduplication &amp; routing</span>
          </div>
        </div>
      </div>
    </div>
  );
};
