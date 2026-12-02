import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ProblemCard } from './ProblemCard';
import { JHARKHAND_DISTRICTS } from '../data/civicData';
import { Search, Filter, RotateCcw, Flame, MapPin, Layers } from 'lucide-react';

export const SearchPage: React.FC = () => {
  const {
    problems,
    searchQuery,
    setSearchQuery,
    selectedDistrict,
    setSelectedDistrict,
    selectedCategory,
    setSelectedCategory,
  } = useApp();

  const [filterPriority, setFilterPriority] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [minImpactScore, setMinImpactScore] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'supporters' | 'impact' | 'recent'>('recent');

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
    'Livelihood',
    'Accessibility',
    'Women & Child Welfare',
    'Rural Development',
    'Other',
  ];

  const priorities = ['All', 'Critical', 'High', 'Medium'];
  const statuses = [
    'All',
    'Reported',
    'AI Matched',
    'University Assigned',
    'Team Formed',
    'Solution Proposed',
    'Prototype',
    'Testing',
    'Pilot',
    'Deployed',
    'Impact Measured',
  ];

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedDistrict(null);
    setSelectedCategory(null);
    setFilterPriority('All');
    setFilterStatus('All');
    setMinImpactScore(0);
    setSortBy('recent');
  };

  // Filter problems
  let filtered = problems.filter((prob) => {
    if (!prob) return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (prob.title || '').toLowerCase().includes(q);
      const matchDesc = (prob.description || '').toLowerCase().includes(q);
      const matchDist = (prob.district || '').toLowerCase().includes(q);
      const matchCat = (prob.category || '').toLowerCase().includes(q);
      const matchUniv = (prob.solutionMatches || []).some((m) =>
        (m.universityName || '').toLowerCase().includes(q)
      );
      if (!matchTitle && !matchDesc && !matchDist && !matchCat && !matchUniv) {
        return false;
      }
    }

    // District
    if (selectedDistrict && (prob.district || '').toLowerCase() !== selectedDistrict.toLowerCase()) {
      return false;
    }

    // Category
    if (selectedCategory && selectedCategory !== 'All') {
      const probCat = (prob.category || '').toLowerCase();
      const selCat = selectedCategory.toLowerCase();
      let matchesCategory = probCat === selCat;
      if (!matchesCategory) {
        if (selCat === 'roads & transport') matchesCategory = probCat.includes('road') || probCat.includes('transport') || probCat.includes('pothole');
        else if (selCat === 'water & sanitation') matchesCategory = probCat.includes('water') || probCat.includes('sanitation') || probCat.includes('sewer') || probCat.includes('drain');
        else if (selCat === 'energy') matchesCategory = probCat.includes('energy') || probCat.includes('electric') || probCat.includes('power') || probCat.includes('light');
        else if (selCat === 'education') matchesCategory = probCat.includes('education') || probCat.includes('school') || probCat.includes('edtech') || probCat.includes('classroom');
        else if (selCat === 'healthcare') matchesCategory = probCat.includes('health') || probCat.includes('hospital') || probCat.includes('medical');
        else if (selCat === 'agriculture') matchesCategory = probCat.includes('agri') || probCat.includes('crop') || probCat.includes('farmer');
        else if (selCat === 'environment') matchesCategory = probCat.includes('environ') || probCat.includes('pollution') || probCat.includes('waste');
        else if (selCat === 'digital/public services') matchesCategory = probCat.includes('digital') || probCat.includes('public');
        else matchesCategory = probCat.includes(selCat);
      }
      if (!matchesCategory) return false;
    }

    // Priority
    if (filterPriority !== 'All' && prob.priority !== filterPriority) {
      return false;
    }

    // Status
    if (filterStatus !== 'All' && prob.status !== filterStatus) {
      return false;
    }

    // Impact Score
    if ((prob.impactScore ?? 0) < minImpactScore) {
      return false;
    }

    return true;
  });

  // Sort problems
  filtered.sort((a, b) => {
    if (sortBy === 'supporters') return (b.supporters ?? 0) - (a.supporters ?? 0);
    if (sortBy === 'impact') return (b.impactScore ?? 0) - (a.impactScore ?? 0);
    const dateB = b.createdTimestamp ? new Date(b.createdTimestamp).getTime() : (b.reportedAt ? new Date(b.reportedAt).getTime() : 0);
    const dateA = a.createdTimestamp ? new Date(a.createdTimestamp).getTime() : (a.reportedAt ? new Date(a.reportedAt).getTime() : 0);
    return (isNaN(dateB) ? 0 : dateB) - (isNaN(dateA) ? 0 : dateA);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Search Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="max-w-3xl space-y-2 mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Civic Discovery Engine
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            Explore Societal Challenges & Solutions Across Jharkhand
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Search {problems.length} geotagged community issues by district, category, impact severity, or university research lab.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search problems, districts (Ranchi, Dhanbad...), or university solutions (BIT Mesra, IIT ISM)..."
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 text-sm shadow-xs"
          />
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
            >
              Clear
            </button>
          )}
        </div>

        {/* Filter Toolbar */}
        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 text-xs">
          {/* District Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">District:</label>
            <select
              value={selectedDistrict || ''}
              onChange={(e) => setSelectedDistrict(e.target.value || null)}
              className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
            >
              <option value="">All 24 Districts</option>
              {JHARKHAND_DISTRICTS.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name} ({d.hindiName})
                </option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Category:</label>
            <select
              value={selectedCategory || 'All'}
              onChange={(e) => setSelectedCategory(e.target.value === 'All' ? null : e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Priority Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Priority:</label>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
            >
              {priorities.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Lifecycle Stage:</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Sort By:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold text-emerald-800"
            >
              <option value="supporters">Most Supported (People's Priority)</option>
              <option value="impact">Highest Impact Score</option>
              <option value="recent">Recently Reported</option>
            </select>
          </div>
        </div>

        {/* Active Filters Bar */}
        <div className="mt-4 flex items-center justify-between text-xs text-slate-500 pt-2">
          <div>
            Showing <strong>{filtered.length}</strong> matching challenges across Jharkhand
          </div>

          <button
            onClick={handleResetFilters}
            className="flex items-center space-x-1 text-slate-500 hover:text-slate-800 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All Filters</span>
          </button>
        </div>
      </div>

      {/* Problems Results Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3 max-w-xl mx-auto">
          <p className="text-slate-800 font-bold text-base">
            {problems.length === 0 ? 'No complaints submitted yet.' : 'No problems match your selected criteria.'}
          </p>
          <p className="text-slate-500 text-xs">
            {problems.length === 0 ? 'Be the first citizen to report a school or civic issue.' : 'Try resetting your search query or filters.'}
          </p>
          {problems.length > 0 && (
            <button
              onClick={handleResetFilters}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((problem) => (
            <ProblemCard key={problem.id} problem={problem} />
          ))}
        </div>
      )}
    </div>
  );
};
