import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Problem } from '../types';
import { useTranslation } from '../utils/translations';
import { JHARKHAND_DISTRICTS } from '../data/locationData';
import { formatSupporters } from '../utils/safeFormat';
import {
  Sparkles,
  MapPin,
  Flame,
  Clock,
  ArrowRight,
  Code,
  CheckCircle2,
  GraduationCap,
  Users,
  Search,
  Filter,
  SlidersHorizontal,
  Lightbulb,
  ShieldAlert,
} from 'lucide-react';

const CIVIC_CATEGORIES = [
  'All',
  'Education',
  'Healthcare',
  'Agriculture',
  'Roads & Transport',
  'Water & Sanitation',
  'Environment',
  'Energy',
  'Digital/Public Services',
  'Livelihood',
  'Accessibility',
  'Women & Child Welfare',
  'Rural Development',
  'Other',
];

type SortOption = 'supported' | 'priority' | 'newest' | 'skills';

export const StudentChallenges: React.FC = () => {
  const { problems, openProblemDetail, triggerContributeIdea, language, currentUser } = useApp();
  const t = useTranslation(language);

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [onlyPromoted, setOnlyPromoted] = useState<boolean>(false);

  const filteredAndSortedProblems = useMemo(() => {
    let result = problems.filter((p) => {
      // Category filter
      if (selectedCategory !== 'All') {
        const catMatch =
          p.category === selectedCategory ||
          (selectedCategory === 'Education' && p.category.toLowerCase().includes('education')) ||
          (selectedCategory === 'Education' && p.category.toLowerCase().includes('classroom')) ||
          (selectedCategory === 'Education' && p.category.toLowerCase().includes('tutoring')) ||
          (selectedCategory === 'Education' && p.category.toLowerCase().includes('stem'));
        if (!catMatch) return false;
      }

      // District filter
      if (selectedDistrict !== 'All' && p.district !== selectedDistrict) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = (p.title || '').toLowerCase().includes(q);
        const inDesc = (p.description || '').toLowerCase().includes(q);
        const inCat = (p.category || '').toLowerCase().includes(q);
        const inLoc = (p.district || '').toLowerCase().includes(q) || (p.village && p.village.toLowerCase().includes(q));
        if (!inTitle && !inDesc && !inCat && !inLoc) return false;
      }

      // Feature 7: Only official government promoted challenges
      if (onlyPromoted && !p.isPromotedChallenge && !p.clusterId) {
        return false;
      }

      return true;
    });

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'supported') {
        return (b.supporters ?? 0) - (a.supporters ?? 0);
      }
      if (sortBy === 'priority') {
        return (b.impactScore ?? 0) - (a.impactScore ?? 0);
      }
      if (sortBy === 'newest') {
        const dateB = b.createdTimestamp ? new Date(b.createdTimestamp).getTime() : (b.reportedAt ? new Date(b.reportedAt).getTime() : 0);
        const dateA = a.createdTimestamp ? new Date(a.createdTimestamp).getTime() : (a.reportedAt ? new Date(a.reportedAt).getTime() : 0);
        return (isNaN(dateB) ? 0 : dateB) - (isNaN(dateA) ? 0 : dateA);
      }
      if (sortBy === 'skills') {
        // Skill relevance score
        const userBranch = currentUser?.branch?.toLowerCase() || '';
        const aRelevance = (a.requiredExpertise || []).some((e) => userBranch.includes((e || '').toLowerCase())) ? 2 : 0;
        const bRelevance = (b.requiredExpertise || []).some((e) => userBranch.includes((e || '').toLowerCase())) ? 2 : 0;
        return bRelevance - aRelevance || (b.supporters ?? 0) - (a.supporters ?? 0);
      }
      return 0;
    });

    return result;
  }, [problems, selectedCategory, selectedDistrict, searchQuery, sortBy, currentUser]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-300">
      {/* Hero Banner: Jharkhand Challenges Open for Innovation */}
      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-indigo-900/60 relative overflow-hidden">
        <div className="max-w-3xl space-y-3 relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.jharkhandChallengesOpenHeading}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight">
            {t.jharkhandChallengesOpenHeading}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {t.jharkhandChallengesOpenSub}
          </p>

          {/* Dual Track Clarity Notice */}
          <div className="bg-amber-500/15 border border-amber-400/30 rounded-xl p-3 text-xs text-amber-200 flex items-start gap-2.5 mt-3">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block text-white">{t.allIndiaStudentNotice}</span>
              <span className="text-amber-200/90 text-[11px]">{t.physicalRepairNotice}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-700 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          {/* Search Input */}
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search challenges by keyword, district, or technology..."
              className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Controls: District & Sort */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
            {/* District Selector */}
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="All">{t.allDistricts}</option>
              {JHARKHAND_DISTRICTS.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>

            {/* Sort Selector */}
            <div className="flex items-center space-x-1 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-2 py-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-gray-500 ml-1" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-transparent text-xs font-semibold text-gray-700 dark:text-gray-300 p-1 focus:outline-none"
              >
                <option value="supported">{t.sortMostSupported}</option>
                <option value="priority">{t.sortHighestPriority}</option>
                <option value="newest">{t.sortNewest}</option>
                <option value="skills">{t.sortMostRelevant}</option>
              </select>
            </div>
          </div>
        </div>

        {/* 12-Category Scrollable Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-gray-100 dark:border-gray-700">
          <span className="text-xs font-bold text-gray-400 uppercase mr-1 shrink-0">
            {t.categoryFilterLabel}:
          </span>
          {CIVIC_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300'
                }`}
              >
                {cat === 'All' ? t.allSectors : cat}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setOnlyPromoted(!onlyPromoted)}
            className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center space-x-1.5 ${
              onlyPromoted
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
            }`}
          >
            <span>🏛️</span>
            <span>Official Govt Challenges</span>
          </button>
        </div>
      </div>

      {/* Results Count Strip */}
      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-1">
        <span>
          Showing <strong>{filteredAndSortedProblems.length}</strong> Jharkhand civic challenges open for national technology solutions
        </span>
        {currentUser?.state && (
          <span className="bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold px-2.5 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
            Browsing from: {currentUser.state}
          </span>
        )}
      </div>

      {/* Challenges Grid or Empty State */}
      {filteredAndSortedProblems.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-200 dark:border-gray-700 p-12 text-center max-w-xl mx-auto space-y-3 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            No challenges match your filter criteria.
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Try adjusting your search query, sector, or district filters to discover open innovation challenges.
          </p>
          <button
            onClick={() => {
              setSelectedCategory('All');
              setSelectedDistrict('All');
              setSearchQuery('');
            }}
            className="mt-2 px-4 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 transition"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAndSortedProblems.map((prob) => {
            return (
              <div
                key={prob.id}
                onClick={() => openProblemDetail(prob.id)}
                className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 hover:border-indigo-400 p-5 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between space-y-4 cursor-pointer group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 text-[11px] font-bold border border-indigo-200 dark:border-indigo-800">
                        {prob.category}
                      </span>
                      {(prob.isPromotedChallenge || prob.clusterId) && (
                        <span className="px-2 py-0.5 rounded-lg bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 text-[10px] font-black border border-purple-300 dark:border-purple-700">
                          🏛️ Govt Challenge
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-1 text-xs font-black bg-slate-900 text-white px-2 py-0.5 rounded-lg shadow-2xs">
                      <Flame className="w-3 h-3 text-amber-400" />
                      <span>{prob.impactScore}/100</span>
                    </div>
                  </div>

                  <h3 className="font-bold text-gray-900 dark:text-white text-base leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                    {prob.title}
                  </h3>

                  <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 mt-1 space-x-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">{prob.district || 'Jharkhand'}, Jharkhand</span>
                    <span>•</span>
                    <span>{formatSupporters(prob.supporters)} supporters</span>
                  </div>

                  <p className="mt-2 text-xs text-gray-600 dark:text-gray-300 line-clamp-2 leading-relaxed">
                    {prob.description}
                  </p>

                  {/* Required Expertise & Tech Suggestion */}
                  <div className="mt-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-700 text-xs space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                      Target R&D Solution
                    </span>
                    <p className="text-gray-800 dark:text-gray-200 font-semibold text-xs line-clamp-1">
                      {prob.requiredLabExpertise || (prob.requiredExpertise && prob.requiredExpertise.join(', ')) || 'AI Vision, IoT Sensors, Web Dashboard'}
                    </p>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-gray-400 font-medium">
                    {prob.rdStatus || 'Matched'}
                  </span>

                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerContributeIdea(prob.id);
                      }}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center space-x-1 cursor-pointer"
                    >
                      <span>💡</span>
                      <span>{t.contributeIdea}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openProblemDetail(prob.id);
                      }}
                      className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                      title="View Details"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
