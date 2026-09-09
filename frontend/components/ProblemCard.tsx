import React, { useState } from 'react';
import { Problem } from '../types';
import { useApp } from '../context/AppContext';
import { useTranslation } from '../utils/translations';
import {
  MapPin,
  Users,
  ArrowRight,
  Flame,
  CheckCircle2,
  BookOpen,
  Monitor,
  Languages,
  Cpu,
  UserCheck,
  Accessibility,
  Wrench,
  GraduationCap,
  Leaf,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { formatPopulation, formatSupporters } from '../utils/safeFormat';

interface ProblemCardProps {
  problem: Problem;
}

export const ProblemCard: React.FC<ProblemCardProps> = ({ problem }) => {
  const { triggerSupportChallenge, triggerContributeIdea, openProblemDetail, language } = useApp();
  const t = useTranslation(language);
  const [expandedMobile, setExpandedMobile] = useState(false);

  if (!problem) return null;

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'Smart Classrooms & Digital EdTech':
        return Monitor;
      case 'Vernacular & Multilingual AI Tutoring':
        return Languages;
      case 'STEM, Robotics & Virtual Science Labs':
        return Cpu;
      case 'Dropout Prevention & Student Retention':
        return UserCheck;
      case 'Special Needs & Inclusive Education':
        return Accessibility;
      case 'Vocational & Skill-Based Training (NEP 2020)':
        return Wrench;
      case 'Teacher Enablement & Adaptive Pedagogy':
        return GraduationCap;
      case 'School Infrastructure & Student Nutrition':
        return Leaf;
      default:
        return BookOpen;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Impact Measured':
      case 'Deployed':
      case 'Resolved':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Pilot':
      case 'Testing':
      case 'Prototype':
      case 'Work In Progress':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Team Formed':
      case 'University Assigned':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200';
    }
  };

  const CategoryIcon = getCategoryIcon(problem.category || '');
  const topMatch = problem.solutionMatches?.[0];

  const handleSupport = (e: React.MouseEvent) => {
    e.stopPropagation();
    const supportedNow = triggerSupportChallenge(problem.id);
    if (supportedNow && !problem.isSupportedByMe) {
      confetti({
        particleCount: 35,
        spread: 60,
        origin: { y: 0.8 },
      });
    }
  };

  return (
    <article
      onClick={() => openProblemDetail(problem.id)}
      className="group relative bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 shadow-2xs hover:shadow-lg transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer active:scale-[0.99] touch-manipulation"
    >
      {/* Top Banner with Badges & Impact Score */}
      <div className="p-4 sm:p-5 pb-3">
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {/* Category Pill */}
            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold max-w-[180px] sm:max-w-none truncate">
              <CategoryIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="truncate">{problem.category || 'Civic Challenge'}</span>
            </span>

            {/* District Pill */}
            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-100 shrink-0">
              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{problem.district || 'Jharkhand'}</span>
            </span>
          </div>

          {/* Impact Score Pill */}
          <div className="flex items-center space-x-1 bg-slate-900 text-white px-2.5 py-1 rounded-xl shadow-2xs shrink-0">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <div className="text-right leading-none">
              <span className="text-xs font-black">{problem.impactScore ?? 50}</span>
              <span className="text-[9px] text-slate-400">/100</span>
            </div>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition line-clamp-2 leading-snug">
          {language === 'hi' && problem.titleHi ? problem.titleHi : (problem.title || 'Untitled Challenge')}
        </h3>

        {/* Village & Masked Reporter */}
        <div className="flex items-center text-xs text-slate-500 mt-1.5 space-x-1.5">
          <span className="truncate font-medium">{problem.village || problem.district || 'Jharkhand'}</span>
          <span className="text-slate-300">•</span>
          <span className="text-[11px] text-slate-400 shrink-0">{t.communityMember}</span>
        </div>

        {/* Excerpt */}
        <p className="mt-2 text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
          {language === 'hi' && problem.descriptionHi ? problem.descriptionHi : (problem.description || '')}
        </p>

        {/* Quick Metrics Bar */}
        <div className="mt-3 grid grid-cols-2 gap-2 py-2 px-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
              {language === 'hi' ? 'प्रभावित आबादी' : 'Affected People'}
            </span>
            <span className="font-bold text-slate-800 truncate block">
              ~{formatPopulation(problem.affectedPopulation ?? problem.populationImpacted)} ({(problem.affectedVillagesCount ?? 1)} {t.villageTownLabel || 'Villages'})
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
              {language === 'hi' ? 'स्थिति' : 'Lifecycle Stage'}
            </span>
            <span className={`inline-block font-semibold px-2 py-0.5 rounded text-[11px] border ${getStatusColor(problem.status || 'Reported')}`}>
              {problem.status || 'Reported'}
            </span>
          </div>
        </div>

        {/* Mobile Accordion Toggle for Dual-Track details */}
        <div className="sm:hidden mt-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpandedMobile(!expandedMobile);
            }}
            className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-600 hover:text-slate-900 py-1"
          >
            <span>{expandedMobile ? (language === 'hi' ? 'विवरण छुपाएं' : 'Hide Dual-Track Info') : (language === 'hi' ? 'द्वि-स्तरीय विवरण देखें' : 'View Dual-Track Info')}</span>
            {expandedMobile ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
          </button>
        </div>

        {/* Dual-Track Routing Strip: Authority & R&D */}
        <div className={`mt-2 pt-2 border-t border-slate-100 space-y-1.5 text-[11px] ${expandedMobile ? 'block' : 'hidden sm:block'}`}>
          {/* Track 1: Ground Authority with Hierarchy & Escalation */}
          <div className={`flex items-center justify-between p-1.5 px-2 rounded-lg border ${
            problem.isEscalated
              ? 'bg-rose-50/90 border-rose-300 text-rose-950'
              : 'bg-amber-50/80 border-amber-200/60 text-amber-950'
          }`}>
            <div className="flex items-center space-x-1.5 truncate mr-2">
              <span className="text-xs shrink-0">🏛️</span>
              <span className="font-bold truncate text-[10px] sm:text-[11px]">
                {problem.currentAuthority || problem.assignedAuthority ||
                  (problem.category === 'Roads & Transport'
                    ? 'Road Construction Dept (RCD)'
                    : 'Statutory Local Authority')}
              </span>
              {problem.currentAuthorityLevel && (
                <span className="text-[9px] px-1 py-0.2 rounded font-semibold bg-slate-200 text-slate-800 shrink-0">
                  {problem.currentAuthorityLevel === 'state' ? 'L3 State' :
                   problem.currentAuthorityLevel === 'district' ? 'L2 DC' :
                   problem.currentAuthorityLevel === 'subdivision' ? 'L1 SDO' : 'L0 Local'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {problem.isEscalated && (
                <span className="px-1 py-0.5 rounded text-[8px] sm:text-[9px] font-black bg-rose-600 text-white animate-pulse">
                  ESCALATED
                </span>
              )}
              <span className={`px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-bold ${
                (problem.authorityStatus || 'Assigned') === 'Resolved' || (problem.authorityStatus || 'Assigned') === 'Verified'
                  ? 'bg-emerald-200/80 text-emerald-900'
                  : 'bg-amber-200/80 text-amber-900'
              }`}>
                {problem.authorityStatus || 'Assigned'}
              </span>
            </div>
          </div>

          {/* Track 2: University R&D */}
          <div className="flex items-center justify-between p-1.5 px-2 rounded-lg bg-blue-50/80 border border-blue-200/60 text-blue-950">
            <div className="flex items-center space-x-1.5 truncate mr-2">
              <span className="text-xs shrink-0">🎓</span>
              <span className="font-bold truncate text-[10px] sm:text-[11px]">
                {problem.suggestedUniversity || topMatch?.universityName || 'BIT Mesra AI & Civil Lab'}
              </span>
            </div>
            <span className="px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-bold bg-blue-200/80 text-blue-900 shrink-0">
              {problem.rdStatus || 'Matched'}
            </span>
          </div>
        </div>
      </div>

      {/* Card Footer with Democratic "People's Priority" Action */}
      <div className="px-4 sm:px-5 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2">
        {/* Supporter Count */}
        <div className="flex items-center space-x-1.5 min-w-0">
          <Users className="w-4 h-4 text-emerald-600 shrink-0" />
          <div className="truncate">
            <div className="text-xs font-bold text-slate-800 truncate">
              {formatSupporters(problem.supporters)} {language === 'hi' ? 'समर्थक' : 'supporters'}
            </div>
            <div className="text-[10px] text-emerald-700 font-medium truncate hidden sm:block">
              {t.peoplesPriority || "People's Priority"}
            </div>
          </div>
        </div>

        {/* Interactive Support & Innovation Buttons (Thumb-friendly >= 44px touch height) */}
        <div className="flex items-center space-x-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerContributeIdea(problem.id);
            }}
            className="min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 border border-blue-200 text-blue-700 bg-blue-50/80 hover:bg-blue-100 cursor-pointer active:scale-95 touch-manipulation"
            title={t.contributeIdea}
          >
            <span>💡</span>
            <span className="hidden md:inline">{t.contributeIdea}</span>
          </button>

          <button
            type="button"
            onClick={handleSupport}
            className={`min-h-[44px] px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-2xs cursor-pointer active:scale-95 touch-manipulation ${
              problem.isSupportedByMe
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-white border border-slate-300 text-slate-700 hover:border-emerald-500 hover:text-emerald-700'
            }`}
            title="Support this issue"
          >
            {problem.isSupportedByMe ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t.supported}</span>
              </>
            ) : (
              <>
                <span>{t.plusOneSupport || '+1 Support'}</span>
              </>
            )}
          </button>

          <span className="p-1.5 text-slate-400 group-hover:text-emerald-600 transition shrink-0">
            <ArrowRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </article>
  );
};
