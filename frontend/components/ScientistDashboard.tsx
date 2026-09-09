import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Problem, ResearchProposal } from '../types';
import { ApiClient } from '../utils/apiClient';
import {
  FlaskConical,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Send,
  Building2,
  Award,
  Sparkles,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Activity,
  Layers,
  HelpCircle,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const ScientistDashboard: React.FC = () => {
  const { currentUser, problems, openProblemDetail, language, setActiveView } = useApp();
  const [activeTab, setActiveTab] = useState<'recommended' | 'mining-health' | 'my-proposals'>('recommended');
  const [proposals, setProposals] = useState<ResearchProposal[]>([]);
  const [isLoadingProposals, setIsLoadingProposals] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDomainFilter, setSelectedDomainFilter] = useState('All');

  // Proposal Submission Modal State
  const [selectedChallengeForProposal, setSelectedChallengeForProposal] = useState<Problem | null>(null);
  const [proposalTitle, setProposalTitle] = useState('');
  const [proposalAbstract, setProposalAbstract] = useState('');
  const [proposalMethodology, setProposalMethodology] = useState('');
  const [proposalExpectedOutcome, setProposalExpectedOutcome] = useState('');
  const [proposalRequiredResources, setProposalRequiredResources] = useState('');
  const [proposalTimeline, setProposalTimeline] = useState('6 Months');
  const [isSubmittingProposal, setIsSubmittingProposal] = useState(false);
  const [proposalError, setProposalError] = useState<string | null>(null);
  const [proposalSuccess, setProposalSuccess] = useState<string | null>(null);

  // Verification status
  const isVerified = currentUser?.role === 'government' || currentUser?.scientistVerificationStatus === 'VERIFIED';
  const isPending = currentUser?.role === 'scientist' && currentUser?.scientistVerificationStatus === 'PENDING_VERIFICATION';
  const isRejected = currentUser?.role === 'scientist' && currentUser?.scientistVerificationStatus === 'REJECTED';

  // Load scientist's research proposals if logged in
  useEffect(() => {
    if (currentUser) {
      loadProposals();
    }
  }, [currentUser]);

  const loadProposals = async () => {
    setIsLoadingProposals(true);
    try {
      if (isVerified) {
        const list = await ApiClient.getMyResearchProposals();
        setProposals(list);
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingProposals(false);
    }
  };

  // Filter challenges eligible for scientific R&D
  const eligibleChallenges = useMemo(() => {
    return problems.filter((p) => p.isScientistRdEligible === true || p.isRdSolutionUseful === true);
  }, [problems]);

  // Mining + Environmental Health Challenges
  const miningHealthChallenges = useMemo(() => {
    const keywords = ['mining', 'mine', 'coal', 'khadaan', 'colliery', 'jharia', 'dust', 'silicosis', 'respiratory', 'asthma', 'heavy metal', 'toxic', 'arsenic', 'lead', 'uranium', 'water contamination', 'leachate', 'tailings', 'pollution'];
    return eligibleChallenges.filter((p) => {
      const text = `${p.title} ${p.description} ${p.category} ${(p.requiredResearchExpertise || []).join(' ')}`.toLowerCase();
      return keywords.some((kw) => text.includes(kw));
    });
  }, [eligibleChallenges]);

  // Dynamic match percentage calculation from real expertise tag overlap
  const calculateMatchScore = (challenge: Problem): number => {
    const scientistExpertise: string[] = [
      ...(Array.isArray(currentUser?.areasOfExpertise) ? currentUser.areasOfExpertise : []),
      ...(currentUser?.researchField ? [currentUser.researchField] : []),
      ...(currentUser?.department ? [currentUser.department] : []),
    ]
      .filter((s): s is string => typeof s === 'string' && Boolean(s.trim()))
      .map((s) => s.toLowerCase().trim());

    const challengeReqs: string[] = [
      ...(Array.isArray(challenge.requiredResearchExpertise) ? challenge.requiredResearchExpertise : []),
      ...(Array.isArray(challenge.requiredExpertise) ? challenge.requiredExpertise : []),
      challenge.category,
      challenge.relevantDomain || '',
    ]
      .filter((s): s is string => typeof s === 'string' && Boolean(s.trim()))
      .map((s) => s.toLowerCase().trim());

    if (scientistExpertise.length === 0 || challengeReqs.length === 0) {
      return 65; // Baseline general match for verified scientist profile
    }

    let matches = 0;
    for (const exp of scientistExpertise) {
      for (const req of challengeReqs) {
        if (exp.includes(req) || req.includes(exp)) {
          matches += 2;
        } else {
          // Token overlap
          const expWords = (typeof exp === 'string' ? exp : String(exp || '')).split(/\s+/).filter((w) => w.length > 3);
          const reqWords = (typeof req === 'string' ? req : String(req || '')).split(/\s+/).filter((w) => w.length > 3);
          const common = expWords.filter((w) => reqWords.includes(w));
          if (common.length > 0) matches += 1;
        }
      }
    }

    const calculated = Math.min(98, Math.max(65, 65 + matches * 6));
    return calculated;
  };

  // Filtered and sorted challenges for display
  const displayChallenges = useMemo(() => {
    const sourceList = activeTab === 'mining-health' ? miningHealthChallenges : eligibleChallenges;
    return sourceList.filter((p) => {
      const matchesSearch =
        searchQuery === '' ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.district && p.district.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesDomain =
        selectedDomainFilter === 'All' ||
        p.category === selectedDomainFilter ||
        (p.requiredResearchExpertise && p.requiredResearchExpertise.some((e) => e.includes(selectedDomainFilter)));

      return matchesSearch && matchesDomain;
    });
  }, [activeTab, eligibleChallenges, miningHealthChallenges, searchQuery, selectedDomainFilter]);

  // Open proposal submission modal
  const handleOpenProposalModal = (challenge: Problem) => {
    if (!isVerified) {
      alert('Access Restricted: Only verified scientists can submit research proposals. Your account is currently under review.');
      return;
    }
    setSelectedChallengeForProposal(challenge);
    setProposalTitle(`R&D Investigation: ${challenge.title}`);
    setProposalAbstract('');
    setProposalMethodology('');
    setProposalExpectedOutcome('');
    setProposalRequiredResources('');
    setProposalTimeline('6 Months');
    setProposalError(null);
    setProposalSuccess(null);
  };

  // Submit Proposal Handler
  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChallengeForProposal) return;
    setProposalError(null);

    if (!proposalTitle.trim()) {
      setProposalError('Proposal title is required.');
      return;
    }
    if (!proposalAbstract.trim()) {
      setProposalError('Executive abstract / hypothesis is required.');
      return;
    }
    if (!proposalMethodology.trim()) {
      setProposalError('Scientific methodology is required.');
      return;
    }

    setIsSubmittingProposal(true);
    try {
      const created = await ApiClient.submitResearchProposal({
        challengeId: selectedChallengeForProposal.id,
        title: proposalTitle.trim(),
        abstract: proposalAbstract.trim(),
        methodology: proposalMethodology.trim(),
        expectedOutcome: proposalExpectedOutcome.trim() || undefined,
        requiredResources: proposalRequiredResources.trim() || undefined,
        timeline: proposalTimeline.trim() || undefined,
      });

      setProposals((prev) => [created, ...prev]);
      setProposalSuccess('Research proposal successfully submitted! Official review initiated.');
      try {
        confetti({ particleCount: 60, spread: 70 });
      } catch {}

      setTimeout(() => {
        setSelectedChallengeForProposal(null);
        setActiveTab('my-proposals');
      }, 1200);
    } catch (err: any) {
      setProposalError(err.message || 'Failed to submit proposal.');
    } finally {
      setIsSubmittingProposal(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Header & Scientist Profile Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-indigo-950/80 border border-emerald-500/20 p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 -mb-16 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <FlaskConical className="w-3.5 h-3.5" />
                  Scientist & Researcher R&D Track
                </span>

                {isVerified ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-900/60 text-emerald-300 border border-emerald-500/50">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    VERIFIED SCIENTIST (ACTIVE R&D ACCESS)
                  </span>
                ) : isPending ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-900/60 text-amber-300 border border-amber-500/50">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    PENDING ADMINISTRATIVE VERIFICATION
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-900/60 text-red-300 border border-red-500/50">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                    VERIFICATION REQUIRED
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
                {currentUser?.fullName || currentUser?.name || 'Scientific Research Portal'}
              </h1>

              <div className="text-sm text-slate-300 flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  {currentUser?.organization || currentUser?.institution || 'Autonomous Research Institute'}
                </span>
                {currentUser?.country && (
                  <span className="text-xs font-semibold bg-blue-900/50 text-blue-300 border border-blue-700/60 px-2.5 py-0.5 rounded-full">
                    🌍 {currentUser.country}
                  </span>
                )}
                {currentUser?.researchField && (
                  <span className="flex items-center gap-1.5 text-cyan-300 font-medium">
                    <Layers className="w-4 h-4 text-cyan-400" />
                    {currentUser.researchField}
                  </span>
                )}
                {currentUser?.orcidId && (
                  <span className="text-xs font-mono bg-slate-800/80 px-2.5 py-0.5 rounded border border-slate-700 text-emerald-400">
                    ORCID: {currentUser.orcidId}
                  </span>
                )}
              </div>
            </div>

            {/* Quick Action / Status */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                onClick={() => setActiveTab('my-proposals')}
                className="px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-white text-xs font-bold border border-slate-700 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-emerald-400" />
                My Proposals ({proposals.length})
              </button>
            </div>
          </div>

          {/* Pending Verification Notice Banner */}
          {isPending && (
            <div className="mt-6 p-4 rounded-2xl bg-amber-950/40 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-amber-300">
                  Scientific Credentials Review in Progress
                </p>
                <p className="text-amber-200/90 leading-relaxed">
                  Your scientist credentials (Institution, ORCID, Research Field) are currently undergoing verification by CiviNova Platform Administrators.
                  You can explore and review societal R&D opportunities in preview mode. Research proposal submission permissions will be activated upon approval.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Key Metrics Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">R&D Opportunities</p>
              <p className="text-2xl font-black text-white mt-1">{eligibleChallenges.length}</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <FlaskConical className="w-6 h-6" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Mining & Health Track</p>
              <p className="text-2xl font-black text-amber-400 mt-1">{miningHealthChallenges.length}</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Activity className="w-6 h-6" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">My Proposals</p>
              <p className="text-2xl font-black text-cyan-400 mt-1">{proposals.length}</p>
            </div>
            <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <FileText className="w-6 h-6" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Active Peer Review</p>
              <p className="text-2xl font-black text-indigo-400 mt-1">
                {proposals.filter((p) => p.status === 'Under Review' || p.status === 'Approved').length}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 gap-2 sm:gap-4 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveTab('recommended')}
            className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer border-b-2 ${
              activeTab === 'recommended'
                ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            Recommended R&D Opportunities ({eligibleChallenges.length})
          </button>

          <button
            onClick={() => setActiveTab('mining-health')}
            className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer border-b-2 ${
              activeTab === 'mining-health'
                ? 'bg-amber-950/40 text-amber-400 border-amber-500'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            <Activity className="w-4 h-4 text-amber-400" />
            Mining & Environmental Health Spotlight ({miningHealthChallenges.length})
          </button>

          <button
            onClick={() => setActiveTab('my-proposals')}
            className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer border-b-2 ${
              activeTab === 'my-proposals'
                ? 'bg-cyan-950/40 text-cyan-400 border-cyan-500'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            <FileText className="w-4 h-4 text-cyan-400" />
            My Submitted Proposals ({proposals.length})
          </button>
        </div>

        {/* Content Section: Recommended or Mining-Health Challenges */}
        {(activeTab === 'recommended' || activeTab === 'mining-health') && (
          <div className="space-y-6">
            {/* Search & Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search R&D challenges by keyword, district, or scientific discipline..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400 shrink-0" />
                <select
                  value={selectedDomainFilter}
                  onChange={(e) => setSelectedDomainFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                >
                  <option value="All">All Scientific Domains</option>
                  <option value="Environment">Environment & Pollution</option>
                  <option value="Water & Sanitation">Water Toxicology</option>
                  <option value="Healthcare">Public & Pulmonary Health</option>
                  <option value="Energy">Clean Energy</option>
                  <option value="Agriculture">Soil & Agritech</option>
                </select>
              </div>
            </div>

            {/* List of Challenges */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {displayChallenges.map((challenge) => {
                const matchScore = calculateMatchScore(challenge);
                return (
                  <div
                    key={challenge.id}
                    className="flex flex-col justify-between rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 p-6 transition-all shadow-xl hover:shadow-emerald-950/30 group"
                  >
                    <div className="space-y-4">
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                            {challenge.id}
                          </span>
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-500/30">
                            {challenge.category}
                          </span>
                        </div>

                        {/* Real Calculated Match Percentage */}
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-gradient-to-r from-emerald-950 to-teal-950 text-emerald-300 border border-emerald-500/40 shadow-xs">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{matchScore}% Profile Match</span>
                        </div>
                      </div>

                      {/* Title & Description */}
                      <div>
                        <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors line-clamp-2 leading-snug">
                          {challenge.title}
                        </h3>
                        <p className="text-xs text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                          {challenge.description}
                        </p>
                      </div>

                      {/* Scientific R&D Recommendation Note */}
                      {challenge.scientistRdRecommendation && (
                        <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/20 text-emerald-200 text-xs space-y-1">
                          <p className="font-bold text-emerald-400 flex items-center gap-1.5">
                            <FlaskConical className="w-3.5 h-3.5" />
                            Scientific R&D Track Guidance
                          </p>
                          <p className="text-[11px] text-emerald-200/90 leading-normal">
                            {challenge.scientistRdRecommendation}
                          </p>
                        </div>
                      )}

                      {/* Required Research Expertise Tags */}
                      {challenge.requiredResearchExpertise && challenge.requiredResearchExpertise.length > 0 && (
                        <div>
                          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                            Required Research Disciplines
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {challenge.requiredResearchExpertise.map((exp, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-800/80 text-cyan-300 border border-slate-700/80"
                              >
                                {exp}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Footer Actions */}
                    <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                      <button
                        onClick={() => openProblemDetail(challenge.id)}
                        className="text-xs font-semibold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer transition"
                      >
                        View Full Details
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleOpenProposalModal(challenge)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-900/30 flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Submit Proposal
                      </button>
                    </div>
                  </div>
                );
              })}

              {displayChallenges.length === 0 && (
                <div className="col-span-full text-center py-12 rounded-2xl bg-slate-900/50 border border-slate-800 text-slate-400 space-y-2">
                  <FlaskConical className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-sm font-semibold">No challenges match the active filter criteria.</p>
                  <p className="text-xs text-slate-500">Try adjusting your keyword or domain filters.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Content Section: My Submitted Proposals Tab */}
        {activeTab === 'my-proposals' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Submitted Scientific Proposals</h2>
                <p className="text-xs text-slate-400">Track peer-review milestones, statutory endorsements, and lab collaborations.</p>
              </div>
            </div>

            <div className="space-y-4">
              {proposals.map((prop) => (
                <div
                  key={prop.id}
                  className="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 space-y-4 hover:border-slate-700 transition"
                >
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono font-bold text-slate-400">{prop.id}</span>
                        <span className="text-xs text-slate-500">•</span>
                        <span className="text-xs font-medium text-slate-400">{new Date(prop.createdAt).toLocaleDateString()}</span>
                      </div>
                      <h3 className="text-base font-bold text-white">{prop.title}</h3>
                      <p className="text-xs font-medium text-emerald-400 mt-0.5">
                        Target Challenge: {prop.challengeTitle || prop.challengeId}
                      </p>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        prop.status === 'Approved'
                          ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/40'
                          : prop.status === 'Under Review'
                          ? 'bg-cyan-950/60 text-cyan-400 border-cyan-500/40'
                          : prop.status === 'Revision Requested'
                          ? 'bg-amber-950/60 text-amber-400 border-amber-500/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {prop.status}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs text-slate-300">
                    <div>
                      <span className="font-bold text-slate-400">Executive Abstract: </span>
                      <span>{prop.abstract}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-400">Methodology: </span>
                      <span>{prop.methodology}</span>
                    </div>
                    {prop.expectedOutcome && (
                      <div>
                        <span className="font-bold text-slate-400">Expected Outcome: </span>
                        <span>{prop.expectedOutcome}</span>
                      </div>
                    )}
                  </div>

                  {prop.reviewNotes && (
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-slate-200">
                      <span className="font-bold text-cyan-300">Reviewer Notes: </span>
                      <span>{prop.reviewNotes}</span>
                    </div>
                  )}

                  <div className="pt-2 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/80">
                    <span>Proposed Timeline: {prop.timeline || '6 Months'}</span>
                    <button
                      onClick={() => openProblemDetail(prop.challengeId)}
                      className="text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                    >
                      Open Linked Challenge
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {proposals.length === 0 && !isLoadingProposals && (
                <div className="text-center py-12 rounded-2xl bg-slate-900/50 border border-slate-800 text-slate-400 space-y-3">
                  <FileText className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-sm font-semibold">No scientific proposals submitted yet.</p>
                  <p className="text-xs text-slate-500">
                    Browse the Recommended Opportunities tab to submit your first research proposal.
                  </p>
                  <button
                    onClick={() => setActiveTab('recommended')}
                    className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer"
                  >
                    Browse Opportunities
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Proposal Submission Modal */}
        {selectedChallengeForProposal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-500/30 uppercase tracking-wider">
                    Scientific R&D Proposal
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold text-white mt-1">
                    Submit Research Proposal
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    For: <span className="text-emerald-300 font-semibold">{selectedChallengeForProposal.title}</span>
                  </p>
                </div>

                <button
                  onClick={() => setSelectedChallengeForProposal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {proposalError && (
                <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{proposalError}</span>
                </div>
              )}

              {proposalSuccess && (
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{proposalSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSubmitProposal} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Research Proposal Title
                  </label>
                  <input
                    type="text"
                    required
                    value={proposalTitle}
                    onChange={(e) => setProposalTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Executive Abstract & Scientific Hypothesis
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={proposalAbstract}
                    onChange={(e) => setProposalAbstract(e.target.value)}
                    placeholder="Outline your research hypothesis, technical objective, and scientific rationale..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Scientific Methodology & Experimental Protocol
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={proposalMethodology}
                    onChange={(e) => setProposalMethodology(e.target.value)}
                    placeholder="Detailed investigative protocol, field testing approach, sensor telemetry, or laboratory assays..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Expected Societal & Technical Outcome
                    </label>
                    <input
                      type="text"
                      value={proposalExpectedOutcome}
                      onChange={(e) => setProposalExpectedOutcome(e.target.value)}
                      placeholder="e.g. 95% particulate filtration filter design"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Proposed Research Timeline
                    </label>
                    <select
                      value={proposalTimeline}
                      onChange={(e) => setProposalTimeline(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    >
                      <option value="3 Months">3 Months (Rapid Pilot)</option>
                      <option value="6 Months">6 Months (Standard R&D Track)</option>
                      <option value="12 Months">12 Months (Comprehensive Longitudinal Study)</option>
                      <option value="18 Months">18 Months (Multi-institutional Trial)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Required Equipment / Lab Resources (Optional)
                  </label>
                  <input
                    type="text"
                    value={proposalRequiredResources}
                    onChange={(e) => setProposalRequiredResources(e.target.value)}
                    placeholder="e.g. Spectrophotometer, PM2.5 Air Samplers, ICP-MS analysis"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div className="pt-4 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedChallengeForProposal(null)}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmittingProposal}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/50 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingProposal ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        Submit Proposal
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
