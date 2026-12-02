import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useTranslation } from '../utils/translations';
import { ProblemCard } from './ProblemCard';
import { HeroSection } from './HeroSection';
import {
  Users,
  Cpu,
  Building,
  GraduationCap,
  PlusCircle,
  ArrowRight,
  ShieldCheck,
  FileCheck2,
  Sparkles,
} from 'lucide-react';

export const HomeFeed: React.FC = () => {
  const { problems, triggerChallengeSubmission, setActiveView, language, selectedCategory, setSelectedCategory } = useApp();
  const t = useTranslation(language);

  const [activeSort, setActiveSort] = useState<'recent' | 'supporters' | 'impact'>('recent');

  const categories = [
    'All',
    'Roads & Transport',
    'Water & Sanitation',
    'Energy',
    'Education',
    'Healthcare',
    'Agriculture',
    'Environment',
    'Digital/Public Services',
    'Other',
  ];

  const filtered = problems.filter((prob) => {
    if (!prob) return false;
    if (!selectedCategory || selectedCategory === 'All') return true;

    const probCat = (prob.category || '').toLowerCase();
    const selCat = selectedCategory.toLowerCase();

    if (probCat === selCat) return true;

    if (selCat === 'roads & transport') {
      return probCat.includes('road') || probCat.includes('transport') || probCat.includes('pothole');
    }
    if (selCat === 'water & sanitation') {
      return probCat.includes('water') || probCat.includes('sanitation') || probCat.includes('sewer') || probCat.includes('drain');
    }
    if (selCat === 'energy') {
      return probCat.includes('energy') || probCat.includes('electric') || probCat.includes('power') || probCat.includes('light') || probCat.includes('jbvnl');
    }
    if (selCat === 'education') {
      return probCat.includes('education') || probCat.includes('school') || probCat.includes('edtech') || probCat.includes('classroom') || probCat.includes('stem');
    }
    if (selCat === 'healthcare') {
      return probCat.includes('health') || probCat.includes('hospital') || probCat.includes('medical');
    }
    if (selCat === 'agriculture') {
      return probCat.includes('agri') || probCat.includes('crop') || probCat.includes('farmer');
    }
    if (selCat === 'environment') {
      return probCat.includes('environ') || probCat.includes('pollution') || probCat.includes('waste');
    }
    if (selCat === 'digital/public services') {
      return probCat.includes('digital') || probCat.includes('public') || probCat.includes('service');
    }

    return probCat.includes(selCat);
  });

  filtered.sort((a, b) => {
    if (activeSort === 'supporters') return (b.supporters ?? 0) - (a.supporters ?? 0);
    if (activeSort === 'impact') return (b.impactScore ?? 0) - (a.impactScore ?? 0);
    const timeB = b.createdTimestamp ? new Date(b.createdTimestamp).getTime() : (b.reportedAt ? new Date(b.reportedAt).getTime() : 0);
    const timeA = a.createdTimestamp ? new Date(a.createdTimestamp).getTime() : (a.reportedAt ? new Date(a.reportedAt).getTime() : 0);
    return timeB - timeA;
  });

  // Small recent set (top 6)
  const recentProblems = filtered.slice(0, 6);

  return (
    <div className="space-y-8 sm:space-y-12 pb-8 sm:pb-12">
      {/* 1. HERO / MAIN CTA */}
      <HeroSection />

      {/* 2. SHORT "WHAT IS CIVINOVA?" */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-5 sm:p-10 shadow-xs text-center space-y-3 sm:space-y-4">
          <div className="inline-flex items-center space-x-1.5 sm:space-x-2 px-3 py-1 rounded-full bg-emerald-50 text-[#006837] border border-emerald-200 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-[#006837]" />
            <span>{t.whatIsCiviNovaHeading}</span>
          </div>
          <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight leading-snug">
            {t.whatIsCiviNovaHeading}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-[#006837] max-w-2xl mx-auto leading-relaxed">
            {t.whatIsCiviNovaSub}
          </p>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl mx-auto pt-1">
            {t.whatIsCiviNovaBody}
          </p>
        </div>
      </section>

      {/* 4. "HOW CIVINOVA WORKS" — ONLY 4 SIMPLE STEPS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-6 sm:mb-10">
          <div className="inline-flex items-center space-x-1.5 sm:space-x-2 px-3 py-1 rounded-full bg-emerald-50 text-[#006837] border border-emerald-200 text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t.howItWorksSectionTitle}</span>
          </div>
          <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight leading-snug">
            {t.howItWorksSectionTitle}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
            {t.howItWorksSectionSub}
          </p>
        </div>

        {/* 4-Step Sequence Grid - 1 col on mobile, 2 col on sm, 4 col on lg */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Step 1 */}
          <div className="p-4 sm:p-5 rounded-xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xs hover:shadow-md transition space-y-2">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-50 text-[#006837] flex items-center justify-center font-black text-sm">
              <Users className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mt-2">
              {t.howStep1Title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t.howStep1Desc}
            </p>
          </div>

          {/* Step 2 */}
          <div className="p-4 sm:p-5 rounded-xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xs hover:shadow-md transition space-y-2">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center font-black text-sm">
              <Cpu className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mt-2">
              {t.howStep2Title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t.howStep2Desc}
            </p>
          </div>

          {/* Step 3 */}
          <div className="p-4 sm:p-5 rounded-xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xs hover:shadow-md transition space-y-2">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center font-black text-sm">
              <Building className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mt-2">
              {t.howStep3Title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t.howStep3Desc}
            </p>
          </div>

          {/* Step 4 */}
          <div className="p-4 sm:p-5 rounded-xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xs hover:shadow-md transition space-y-2">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-50 text-blue-800 flex items-center justify-center font-black text-sm">
              <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mt-2">
              {t.howStep4Title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t.howStep4Desc}
            </p>
          </div>
        </div>
      </section>

      {/* 5. "ONE CHALLENGE → TWO PATHS" */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-5 sm:p-10 shadow-xs space-y-4 sm:space-y-6">
          <div className="max-w-2xl mx-auto text-center">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">
              {t.twoPathsHeading}
            </span>
            <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight leading-snug">
              {t.twoPathsHeading}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-600">
              {t.twoPathsSub}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {/* Ground Action */}
            <div className="p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-amber-50/70 border-2 border-amber-200/80 space-y-2.5 sm:space-y-3">
              <div className="flex items-center space-x-2.5">
                <span className="text-2xl shrink-0">🏛️</span>
                <div>
                  <h3 className="font-black text-amber-950 text-base sm:text-lg">
                    {t.groundActionTitle}
                  </h3>
                  <span className="text-[11px] font-semibold text-amber-800 block">
                    {t.groundActionDesc}
                  </span>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-amber-900/90 leading-relaxed">
                {t.groundActionDetail}
              </p>
            </div>

            {/* Innovation & R&D */}
            <div className="p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-blue-50/70 border-2 border-blue-200/80 space-y-2.5 sm:space-y-3">
              <div className="flex items-center space-x-2.5">
                <span className="text-2xl shrink-0">🎓</span>
                <div>
                  <h3 className="font-black text-blue-950 text-base sm:text-lg">
                    {t.innovationRdTitle}
                  </h3>
                  <span className="text-[11px] font-semibold text-blue-800 block">
                    {t.innovationRdDesc}
                  </span>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-blue-900/90 leading-relaxed">
                {t.innovationRdDetail}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. SMALL "RECENT PUBLIC CHALLENGES" SECTION */}
      <section id="challenge-feed" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 pb-4 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#006837] border border-emerald-200 text-[10px] sm:text-xs font-bold uppercase mb-1">
              <span>{t.recentChallengesTitle}</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
              {t.recentChallengesTitle}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {t.recentChallengesSub}
            </p>
          </div>

          {/* Quick Sort Controls */}
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold self-stretch sm:self-auto border border-slate-200 overflow-x-auto">
            <button
              onClick={() => setActiveSort('recent')}
              className={`flex-1 sm:flex-initial text-center px-2.5 sm:px-3 py-1.5 rounded-lg transition cursor-pointer min-h-[36px] flex items-center justify-center touch-manipulation whitespace-nowrap ${
                activeSort === 'recent'
                  ? 'bg-white text-[#006837] font-bold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {language === 'hi' ? 'नवीनतम' : language === 'hinglish' ? 'Recent' : 'Recent'}
            </button>
            <button
              onClick={() => setActiveSort('supporters')}
              className={`flex-1 sm:flex-initial text-center px-2.5 sm:px-3 py-1.5 rounded-lg transition cursor-pointer min-h-[36px] flex items-center justify-center touch-manipulation whitespace-nowrap ${
                activeSort === 'supporters'
                  ? 'bg-white text-[#006837] font-bold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {language === 'hi' ? 'सर्वाधिक समर्थित' : language === 'hinglish' ? 'Most Supported' : 'Most Supported'}
            </button>
            <button
              onClick={() => setActiveSort('impact')}
              className={`flex-1 sm:flex-initial text-center px-2.5 sm:px-3 py-1.5 rounded-lg transition cursor-pointer min-h-[36px] flex items-center justify-center touch-manipulation whitespace-nowrap ${
                activeSort === 'impact'
                  ? 'bg-white text-[#006837] font-bold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {language === 'hi' ? 'उच्चतम प्रभाव' : language === 'hinglish' ? 'Highest Impact' : 'Highest Impact'}
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-6 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat === 'All' ? null : cat)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                (selectedCategory === cat || (!selectedCategory && cat === 'All'))
                  ? 'bg-[#006837] text-white shadow-2xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid of Recent Challenges */}
        {recentProblems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-[#006837] flex items-center justify-center mx-auto">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              {t.noPublicChallengesYet}
            </h3>
            <button
              onClick={() => {
                if (problems.length === 0) {
                  triggerChallengeSubmission();
                } else {
                  setSelectedCategory(null);
                }
              }}
              className="px-4 py-2 rounded-xl bg-[#006837] hover:bg-[#00522c] text-white text-xs font-bold transition shadow-2xs cursor-pointer inline-flex items-center space-x-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t.shareChallenge}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentProblems.map((problem) => (
              <ProblemCard key={problem.id} problem={problem} />
            ))}
          </div>
        )}

        {/* Explore All Challenges CTA */}
        {problems.length > 0 && (
          <div className="mt-8 text-center">
            <button
              onClick={() => setActiveView('search')}
              className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-white border border-slate-300 hover:border-[#006837] text-slate-800 hover:text-[#006837] font-bold text-xs sm:text-sm shadow-2xs hover:shadow-xs transition cursor-pointer"
            >
              <span>{t.exploreAllChallengesBtn}</span>
              <ArrowRight className="w-4 h-4 text-[#006837]" />
            </button>
          </div>
        )}
      </section>

      {/* 7. SIMPLE IMPACT / VALUE SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 shadow-xl border border-slate-800 space-y-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block mb-1">
              {t.portalName}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {t.impactSectionTitle}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
              {t.impactSectionSub}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-800">
            {/* Card 1 */}
            <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
                🏛️
              </div>
              <h3 className="font-bold text-xs sm:text-sm text-white">
                {t.impactCard1Title}
              </h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {t.impactCard1Desc}
              </p>
            </div>

            {/* Card 2 */}
            <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">
                🎓
              </div>
              <h3 className="font-bold text-xs sm:text-sm text-white">
                {t.impactCard2Title}
              </h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {t.impactCard2Desc}
              </p>
            </div>

            {/* Card 3 */}
            <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs">
                👥
              </div>
              <h3 className="font-bold text-xs sm:text-sm text-white">
                {t.impactCard3Title}
              </h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {t.impactCard3Desc}
              </p>
            </div>

            {/* Card 4 */}
            <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs">
                🔒
              </div>
              <h3 className="font-bold text-xs sm:text-sm text-white">
                {t.impactCard4Title}
              </h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {t.impactCard4Desc}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
