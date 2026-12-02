import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  Problem,
  InnovationSubmission,
  CompanyPartnership,
  PartnershipSupportType,
  PartnershipStatus,
} from '../types';
import { useTranslation } from '../utils/translations';
import { apiClient } from '../utils/apiClient';
import {
  Building2,
  Cpu,
  GraduationCap,
  Sparkles,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
  PlusCircle,
  Briefcase,
  FileText,
  MapPin,
  Globe,
  Mail,
  User,
  AlertTriangle,
  Search,
  Filter,
  Layers,
  Send,
  Check,
  Edit3,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { INDIAN_STATES } from '../data/locationData';

export const IndustryPortal: React.FC = () => {
  const {
    problems,
    openProblemDetail,
    currentUser,
    role,
    setIsLoginModalOpen,
    language,
    login,
  } = useApp();

  const t = useTranslation(language);

  // Active Tab: 6 real tabs
  const [activeTab, setActiveTab] = useState<
    'challenges' | 'innovations' | 'requests' | 'active' | 'csr-support' | 'profile'
  >('challenges');

  // Real Data States
  const [allInnovations, setAllInnovations] = useState<InnovationSubmission[]>([]);
  const [loadingInnovations, setLoadingInnovations] = useState(false);
  const [myPartnerships, setMyPartnerships] = useState<CompanyPartnership[]>([]);
  const [loadingPartnerships, setLoadingPartnerships] = useState(false);

  // Filters
  const [challengeSearch, setChallengeSearch] = useState('');
  const [challengeSector, setChallengeSector] = useState('All');
  const [challengeDistrict, setChallengeDistrict] = useState('All');
  const [innovationSearch, setInnovationSearch] = useState('');

  // Offer Partnership Modal & Form State
  const [showPartnershipModal, setShowPartnershipModal] = useState(false);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>('');
  const [selectedInnovationId, setSelectedInnovationId] = useState<string>('');
  const [selectedSupportTypes, setSelectedSupportTypes] = useState<string[]>([
    'CSR Funding / Financial Support',
  ]);
  const [proposedAmount, setProposedAmount] = useState('₹5,00,000');
  const [timeline, setTimeline] = useState('6 Months');
  const [expectedImpact, setExpectedImpact] = useState('');
  const [proposedContribution, setProposedContribution] = useState('');
  const [partnershipMessage, setPartnershipMessage] = useState('');
  const [isSubmittingPartnership, setIsSubmittingPartnership] = useState(false);
  const [partnershipSuccessBanner, setPartnershipSuccessBanner] = useState<string | null>(null);
  const [partnershipError, setPartnershipError] = useState<string | null>(null);

  // Available Support Types
  const SUPPORT_TYPE_OPTIONS = [
    { id: 'CSR Funding / Financial Support', label: 'CSR Funding / Financial Support', icon: '💰' },
    { id: 'Technology / Equipment', label: 'Technology / Equipment', icon: '💻' },
    { id: 'Technical Team / Engineers', label: 'Technical Team / Engineers', icon: '👨‍💻' },
    { id: 'Student/University Project Sponsorship', label: 'Student/University Project Sponsorship', icon: '🎓' },
    { id: 'Implementation Support', label: 'Implementation Support', icon: '🛠️' },
    { id: 'Expert Mentorship', label: 'Expert Mentorship', icon: '🧭' },
  ];

  const toggleSupportType = (st: string) => {
    setSelectedSupportTypes((prev) => {
      if (prev.includes(st)) {
        if (prev.length === 1) return prev; // Keep at least one
        return prev.filter((item) => item !== st);
      } else {
        return [...prev, st];
      }
    });
  };

  // Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editCompanyName, setEditCompanyName] = useState(currentUser?.organization || currentUser?.name || '');
  const [editCompanyType, setEditCompanyType] = useState(currentUser?.companyType || 'Private Limited');
  const [editIndustryDomain, setEditIndustryDomain] = useState(currentUser?.industryDomain || 'Smart Infrastructure & Civil Tech');
  const [editWebsite, setEditWebsite] = useState(currentUser?.website || '');
  const [editContactPerson, setEditContactPerson] = useState(currentUser?.fullName || currentUser?.name || '');
  const [editCompanyDescription, setEditCompanyDescription] = useState(currentUser?.companyDescription || '');
  const [editAreasOfExpertise, setEditAreasOfExpertise] = useState((currentUser?.areasOfExpertise || []).join(', '));
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState<string | null>(null);

  // Fetch real innovations on mount
  useEffect(() => {
    setLoadingInnovations(true);
    apiClient
      .getAllInnovations()
      .then((data) => {
        if (Array.isArray(data)) {
          setAllInnovations(data);
        }
      })
      .catch((err) => console.error('Failed to load innovations:', err))
      .finally(() => setLoadingInnovations(false));
  }, []);

  // Fetch company partnerships if authenticated
  useEffect(() => {
    if (currentUser) {
      setLoadingPartnerships(true);
      apiClient
        .getMyPartnerships()
        .then((data) => {
          if (Array.isArray(data)) {
            setMyPartnerships(data);
          }
        })
        .catch((err) => console.error('Failed to load partnerships:', err))
        .finally(() => setLoadingPartnerships(false));
    }
  }, [currentUser]);

  // Sync profile editing fields when currentUser changes
  useEffect(() => {
    if (currentUser) {
      setEditCompanyName(currentUser.organization || currentUser.name || '');
      setEditCompanyType(currentUser.companyType || 'Private Limited');
      setEditIndustryDomain(currentUser.industryDomain || 'Smart Infrastructure & Civil Tech');
      setEditWebsite(currentUser.website || '');
      setEditContactPerson(currentUser.fullName || currentUser.name || '');
      setEditCompanyDescription(currentUser.companyDescription || '');
      setEditAreasOfExpertise((currentUser.areasOfExpertise || []).join(', '));
    }
  }, [currentUser]);

  // Filtered Challenges
  const filteredChallenges = useMemo(() => {
    return problems
      .filter((p) => {
        const matchSearch =
          !challengeSearch.trim() ||
          p.title.toLowerCase().includes(challengeSearch.toLowerCase()) ||
          p.description.toLowerCase().includes(challengeSearch.toLowerCase());
        const matchSector = challengeSector === 'All' || p.category === challengeSector;
        const matchDistrict = challengeDistrict === 'All' || p.district === challengeDistrict;
        return matchSearch && matchSector && matchDistrict;
      })
      .sort((a, b) => {
        const timeB = b.createdTimestamp ? new Date(b.createdTimestamp).getTime() : (b.reportedAt ? new Date(b.reportedAt).getTime() : 0);
        const timeA = a.createdTimestamp ? new Date(a.createdTimestamp).getTime() : (a.reportedAt ? new Date(a.reportedAt).getTime() : 0);
        return timeB - timeA;
      });
  }, [problems, challengeSearch, challengeSector, challengeDistrict]);

  // Filtered Innovations
  const filteredInnovations = useMemo(() => {
    return allInnovations.filter((inv) => {
      if (!innovationSearch.trim()) return true;
      const q = innovationSearch.toLowerCase();
      return (
        inv.title.toLowerCase().includes(q) ||
        inv.proposedSolution.toLowerCase().includes(q) ||
        (inv.technologyUsed && (Array.isArray(inv.technologyUsed) ? inv.technologyUsed : [inv.technologyUsed]).some((t: string) => t.toLowerCase().includes(q))) ||
        (inv.authorInstitution && inv.authorInstitution.toLowerCase().includes(q))
      );
    });
  }, [allInnovations, innovationSearch]);

  // Filter Active Partnerships
  const activePartnerships = useMemo(() => {
    return myPartnerships.filter(
      (p) => p.status === 'Accepted' || p.status === 'Active'
    );
  }, [myPartnerships]);

  // Unique sectors and districts from real problems
  const sectors = useMemo(() => {
    const set = new Set<string>();
    problems.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ['All', ...Array.from(set)];
  }, [problems]);

  const districts = useMemo(() => {
    const set = new Set<string>();
    problems.forEach((p) => {
      if (p.district) set.add(p.district);
    });
    return ['All', ...Array.from(set)];
  }, [problems]);

  // Submit Partnership Offer Handler
  const handleSubmitPartnership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setIsLoginModalOpen(true);
      return;
    }

    setPartnershipError(null);

    if (selectedSupportTypes.length === 0) {
      setPartnershipError('Please select at least one Support / Investment type.');
      return;
    }

    if (!partnershipMessage.trim()) {
      setPartnershipError(t.partnershipMessage + ' is required.');
      return;
    }

    setIsSubmittingPartnership(true);
    try {
      const selectedChallenge = problems.find((p) => p.id === selectedChallengeId);
      const selectedInnovation = allInnovations.find((inv) => inv.id === selectedInnovationId);

      const created = await apiClient.createPartnership({
        challengeId: selectedChallengeId || undefined,
        challengeTitle: selectedChallenge?.title || undefined,
        innovationId: selectedInnovationId || undefined,
        innovationTitle: selectedInnovation?.title || undefined,
        supportType: selectedSupportTypes[0] as any,
        supportTypes: selectedSupportTypes,
        proposedContribution: proposedContribution.trim() || (proposedAmount ? `Proposed: ${proposedAmount}` : 'CSR Co-Innovation'),
        proposedAmount: proposedAmount.trim() || undefined,
        timeline: timeline.trim() || undefined,
        expectedImpact: expectedImpact.trim() || undefined,
        message: partnershipMessage.trim(),
      });

      setMyPartnerships((prev) => [created, ...prev]);
      setPartnershipSuccessBanner('Investment & partnership proposal successfully submitted to State Innovation Registry!');
      setShowPartnershipModal(false);
      setProposedContribution('');
      setProposedAmount('₹5,00,000');
      setTimeline('6 Months');
      setExpectedImpact('');
      setPartnershipMessage('');

      try {
        confetti({ particleCount: 60, spread: 80 });
      } catch {}

      setActiveTab('requests');
    } catch (err: any) {
      setPartnershipError(err.message || 'Failed to submit partnership offer.');
    } finally {
      setIsSubmittingPartnership(false);
    }
  };

  // Handle Save Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setIsSavingProfile(true);
    setProfileSaveSuccess(null);

    try {
      const areas = (typeof editAreasOfExpertise === 'string' ? editAreasOfExpertise : String(editAreasOfExpertise || ''))
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const updated = await apiClient.updateProfile({
        organization: editCompanyName.trim() || undefined,
        companyType: editCompanyType,
        industryDomain: editIndustryDomain,
        website: editWebsite.trim() || undefined,
        fullName: editContactPerson.trim() || undefined,
        companyDescription: editCompanyDescription.trim() || undefined,
        areasOfExpertise: areas,
      });

      login(updated.user);
      setIsEditingProfile(false);
      setProfileSaveSuccess('Company profile updated successfully.');
      setTimeout(() => setProfileSaveSuccess(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Failed to update company profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const getStatusBadge = (status: PartnershipStatus) => {
    switch (status) {
      case 'Accepted':
      case 'Active':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>{status === 'Active' ? t.statusActive : t.statusAccepted}</span>
          </span>
        );
      case 'Under Review':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>{t.statusUnderReview}</span>
          </span>
        );
      case 'Declined':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 border border-red-300">
            {t.statusDeclined}
          </span>
        );
      case 'Completed':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-300">
            {t.statusCompleted}
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>{t.statusPending}</span>
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-sans">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-emerald-900/60 relative overflow-hidden">
        <div className="max-w-3xl space-y-2 relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold uppercase tracking-wider">
            <Briefcase className="w-3.5 h-3.5" />
            <span>Pan-India Industry & Corporate CSR Co-Innovation Exchange</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {t.companyDashboardTitle || 'Company & Industry Partner Dashboard'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {t.companyDashboardSub ||
              'Support Jharkhand civic innovation through CSR, technology pilots, mentorship, and implementation partnerships.'}
          </p>
        </div>

        {/* Authenticated User Status Strip */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center font-bold text-white">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-white text-sm">
                {currentUser?.organization || currentUser?.name || 'Industry Partner Portal'}
              </div>
              <div className="text-emerald-400 text-[11px]">
                {currentUser?.companyType || 'Corporate Partner'} • {currentUser?.city || 'India'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!currentUser && (
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition cursor-pointer flex items-center gap-1.5"
              >
                <span>Sign In as Company</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            {currentUser && currentUser.role === 'industry' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedChallengeId('');
                  setSelectedInnovationId('');
                  setShowPartnershipModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition cursor-pointer flex items-center gap-1.5"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>{t.offerPartnership || 'Offer Partnership'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Success Notification Banner */}
      {partnershipSuccessBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-bold">{partnershipSuccessBanner}</span>
          </div>
          <button
            onClick={() => setPartnershipSuccessBanner(null)}
            className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* 6 Clean Dashboard Tabs */}
      <div className="flex border-b border-slate-200 bg-white rounded-2xl p-1.5 shadow-xs overflow-x-auto gap-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('challenges')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'challenges'
              ? 'bg-[#006837] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>{t.tabDiscoverChallenges || 'Discover Challenges'}</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/20">
            {problems.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('innovations')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'innovations'
              ? 'bg-[#006837] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>{t.tabInnovationOpportunities || 'Innovation Opportunities'}</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/20">
            {allInnovations.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'requests'
              ? 'bg-[#006837] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>{t.tabPartnershipRequests || 'Partnership Requests'}</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/20">
            {myPartnerships.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'active'
              ? 'bg-[#006837] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{t.tabActivePartnerships || 'Active Partnerships'}</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/20">
            {activePartnerships.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('csr-support')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'csr-support'
              ? 'bg-[#006837] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{t.tabCsrTechSupport || 'CSR & Technology Support'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-[#006837] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>{t.tabCompanyProfile || 'Company Profile'}</span>
        </button>
      </div>

      {/* TAB 1: DISCOVER CHALLENGES */}
      {activeTab === 'challenges' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={challengeSearch}
                onChange={(e) => setChallengeSearch(e.target.value)}
                placeholder="Search challenges by keyword..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <select
                value={challengeSector}
                onChange={(e) => setChallengeSector(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
              >
                {sectors.map((s) => (
                  <option key={s} value={s}>
                    Sector: {s}
                  </option>
                ))}
              </select>

              <select
                value={challengeDistrict}
                onChange={(e) => setChallengeDistrict(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
              >
                {districts.map((d) => (
                  <option key={d} value={d}>
                    District: {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Challenges Grid or Empty State */}
          {filteredChallenges.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {t.noChallengesYet || 'No challenges yet'}
              </h3>
              <p className="text-xs text-slate-500">
                Civic challenges reported by citizens will appear here for industry partnership.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredChallenges.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {p.category}
                      </span>
                      <span className="text-slate-500 font-medium flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{p.district}, Jharkhand</span>
                      </span>
                    </div>

                    <h3
                      onClick={() => openProblemDetail(p.id)}
                      className="font-bold text-slate-900 text-sm hover:text-emerald-800 cursor-pointer line-clamp-2"
                    >
                      {p.title}
                    </h3>

                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {p.description}
                    </p>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Ground: <strong className="text-slate-800">{p.authorityStatus || 'Reported'}</strong></span>
                      <span>R&D: <strong className="text-blue-700">{p.rdStatus || 'Matched'}</strong></span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openProblemDetail(p.id)}
                      className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer text-center"
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChallengeId(p.id);
                        setSelectedInnovationId('');
                        setShowPartnershipModal(true);
                      }}
                      className="flex-1 py-2 rounded-xl bg-[#006837] hover:bg-[#00522c] text-white text-xs font-bold transition cursor-pointer text-center flex items-center justify-center gap-1 shadow-xs"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Support Solution</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INNOVATION OPPORTUNITIES */}
      {activeTab === 'innovations' && (
        <div className="space-y-6">
          {/* Search */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={innovationSearch}
                onChange={(e) => setInnovationSearch(e.target.value)}
                placeholder="Search innovations by tech, keywords, student, university..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <span className="text-xs text-slate-500 font-semibold hidden sm:inline">
              {filteredInnovations.length} Proposals
            </span>
          </div>

          {loadingInnovations ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Loading innovation proposals...
            </div>
          ) : filteredInnovations.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {t.noInnovationsYet || 'No innovation proposals yet'}
              </h3>
              <p className="text-xs text-slate-500">
                Student and university engineering proposals for Jharkhand civic challenges will appear here for CSR and technical mentorship.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredInnovations.map((inv) => (
                <div
                  key={inv.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                        {inv.status || 'Idea Submitted'}
                      </span>
                      {(inv.aiAnalysis?.aiMatchScore !== undefined || inv.aiMatchScore !== undefined) && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                          AI Match: {inv.aiAnalysis?.aiMatchScore ?? inv.aiMatchScore}%
                        </span>
                      )}
                    </div>

                    <h4 className="font-bold text-slate-900 text-sm leading-snug">
                      {inv.title}
                    </h4>

                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {inv.proposedSolution}
                    </p>

                    {inv.technologyUsed && (
                      <div className="flex flex-wrap gap-1">
                        {(Array.isArray(inv.technologyUsed)
                          ? inv.technologyUsed
                          : typeof inv.technologyUsed === 'string'
                          ? (inv.technologyUsed as string).split(',')
                          : []
                        ).slice(0, 3).map((tech: any, i: number) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold"
                          >
                            {typeof tech === 'string' ? tech.trim() : String(tech || '').trim()}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 space-y-0.5">
                      <div>
                        By: <strong className="text-slate-800">{inv.authorName}</strong>
                      </div>
                      <div className="text-slate-400">
                        {inv.authorInstitution || 'Student Innovator'} ({inv.authorState || 'India'})
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    {inv.prototypeUrl && (
                      <a
                        href={inv.prototypeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center justify-center"
                        title="Prototype URL"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedInnovationId(inv.id);
                        setSelectedChallengeId(inv.challengeId);
                        setShowPartnershipModal(true);
                      }}
                      className="flex-1 py-2 rounded-xl bg-[#006837] hover:bg-[#00522c] text-white text-xs font-bold transition cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <Briefcase className="w-3.5 h-3.5" />
                      <span>Invest / Sponsor</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PARTNERSHIP REQUESTS */}
      {activeTab === 'requests' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              {t.tabPartnershipRequests || 'Partnership Requests'} ({myPartnerships.length})
            </h3>
            <button
              type="button"
              onClick={() => {
                setSelectedChallengeId('');
                setSelectedInnovationId('');
                setShowPartnershipModal(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>New Offer</span>
            </button>
          </div>

          {loadingPartnerships ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Loading partnership records...
            </div>
          ) : myPartnerships.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {t.noPartnershipRequestsYet || 'No partnership requests yet'}
              </h3>
              <p className="text-xs text-slate-500">
                When your company submits an offer to support a civic challenge or student prototype, it will be tracked here.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="divide-y divide-slate-200">
                {myPartnerships.map((p) => {
                  const types = (p.supportTypes && p.supportTypes.length > 0) ? p.supportTypes : [p.supportType];
                  return (
                    <div key={p.id} className="p-5 hover:bg-slate-50/70 transition space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {types.map((st, i) => (
                              <span key={i} className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                {st}
                              </span>
                            ))}
                            <span className="text-xs text-slate-400 font-mono">
                              {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : 'Recent'}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900">
                            {p.challengeTitle || p.innovationTitle || 'Civic Innovation Partnership'}
                          </h4>
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(p.status)}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                        <div>
                          <span className="font-bold text-slate-500 block text-[10px] uppercase tracking-wider mb-0.5">
                            Proposed Funding / Value:
                          </span>
                          <span className="text-slate-900 font-bold">{p.proposedAmount || p.proposedContribution}</span>
                        </div>
                        <div>
                          <span className="font-bold text-slate-500 block text-[10px] uppercase tracking-wider mb-0.5">
                            Execution Timeline:
                          </span>
                          <span className="text-slate-900 font-semibold">{p.timeline || 'Not specified'}</span>
                        </div>
                        <div>
                          <span className="font-bold text-slate-500 block text-[10px] uppercase tracking-wider mb-0.5">
                            Expected Civic Impact:
                          </span>
                          <span className="text-slate-900 font-medium line-clamp-2">{p.expectedImpact || 'High civic value'}</span>
                        </div>
                      </div>

                      <div className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-100">
                        <strong className="text-slate-800 block mb-1">Detailed Contribution Scope:</strong>
                        <p className="leading-relaxed">{p.message}</p>
                      </div>

                      {p.feedbackOrNotes && (
                        <div className="text-xs p-3 rounded-xl bg-blue-50/80 text-blue-900 border border-blue-200/70">
                          <strong>University / Authority Feedback:</strong> {p.feedbackOrNotes}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ACTIVE PARTNERSHIPS */}
      {activeTab === 'active' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              {t.tabActivePartnerships || 'Active Partnerships'} ({activePartnerships.length})
            </h3>
          </div>

          {activePartnerships.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {t.noActivePartnershipsYet || 'No active partnerships yet'}
              </h3>
              <p className="text-xs text-slate-500">
                Partnerships approved by universities or government authorities become active and can be tracked here across all milestones.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activePartnerships.map((p) => {
                const types = (p.supportTypes && p.supportTypes.length > 0) ? p.supportTypes : [p.supportType];
                const milestones = p.milestones && p.milestones.length > 0 ? p.milestones : [
                  { id: 'm1', title: 'Proposal Approved & MoA Signed', status: 'Completed' },
                  { id: 'm2', title: 'Resources & Funding Dispatched', status: 'In Progress' },
                  { id: 'm3', title: 'Field Pilot & Technology Integration', status: 'Pending' },
                  { id: 'm4', title: 'Civic Impact Validation', status: 'Pending' },
                ];
                const completedCount = milestones.filter((m: any) => m.status === 'Completed').length;
                const progressPct = Math.round((completedCount / milestones.length) * 100);

                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl border-2 border-emerald-300 p-5 shadow-xs space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1">
                        {types.map((st, i) => (
                          <span key={i} className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {st}
                          </span>
                        ))}
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white">
                        Active Partnership
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-base leading-snug">
                      {p.challengeTitle || p.innovationTitle}
                    </h4>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">Funding:</span>
                        <span className="font-bold text-slate-900">{p.proposedAmount || p.proposedContribution}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">Timeline:</span>
                        <span className="font-bold text-slate-900">{p.timeline || 'Active'}</span>
                      </div>
                    </div>

                    {/* Milestones Progress Tracker */}
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span>Milestones & Progress</span>
                        <span className="text-emerald-700">{progressPct}% Complete</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <div className="space-y-1.5 pt-1">
                        {milestones.map((m: any, idx: number) => (
                          <div key={m.id || idx} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50">
                            <span className="flex items-center gap-2">
                              <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                m.status === 'Completed' ? 'bg-emerald-600 text-white' : m.status === 'In Progress' ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-600'
                              }`}>
                                {m.status === 'Completed' ? '✓' : idx + 1}
                              </span>
                              <span className={m.status === 'Completed' ? 'line-through text-slate-500' : 'text-slate-800 font-medium'}>
                                {m.title}
                              </span>
                            </span>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              m.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' : m.status === 'In Progress' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {m.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Measurable Impact Highlight (if completed or available) */}
                    {(p.measurableImpact || p.status === 'Completed') && (
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-950 space-y-1">
                        <span className="font-black text-emerald-900 flex items-center gap-1.5 text-xs">
                          🎯 Validated Measurable Impact:
                        </span>
                        <p className="leading-relaxed font-semibold">
                          {p.measurableImpact || p.expectedImpact || 'Validated civic transformation recorded.'}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: CSR / TECHNOLOGY SUPPORT FORM */}
      {activeTab === 'csr-support' && (
        <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Section 135 CSR & Technological Partnership</span>
            </div>
            <h3 className="text-lg font-black text-slate-900">
              {t.tabCsrTechSupport || 'CSR & Technology Support'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Pledge CSR funds, IoT/hardware testbeds, cloud credits, or mentorship directly to verified Jharkhand challenges and student prototypes.
            </p>
          </div>

          <form onSubmit={handleSubmitPartnership} className="space-y-4 text-xs">
            {partnershipError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{partnershipError}</span>
              </div>
            )}

            {/* Select Target Challenge (Optional) */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Target Civic Challenge (Optional):
              </label>
              <select
                value={selectedChallengeId}
                onChange={(e) => setSelectedChallengeId(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="">-- Select a Civic Challenge (or General CSR) --</option>
                {problems.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.district})
                  </option>
                ))}
              </select>
            </div>

            {/* Select Target Innovation (Optional) */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Target Student Innovation Proposal (Optional):
              </label>
              <select
                value={selectedInnovationId}
                onChange={(e) => setSelectedInnovationId(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="">-- Select an Innovation Prototype (Optional) --</option>
                {allInnovations.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.title} (by {inv.authorName})
                  </option>
                ))}
              </select>
            </div>

            {/* Support Type Multi-Select */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Support / Investment Type (Select one or more):
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SUPPORT_TYPE_OPTIONS.map((opt) => {
                  const isSelected = selectedSupportTypes.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleSupportType(opt.id)}
                      className={`p-2.5 rounded-xl border text-left flex items-center justify-between text-xs transition cursor-pointer ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/80 text-emerald-900 font-bold shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span>{opt.icon}</span>
                        <span>{opt.label}</span>
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Proposed Funding / Value (₹):
                </label>
                <input
                  type="text"
                  value={proposedAmount}
                  onChange={(e) => setProposedAmount(e.target.value)}
                  placeholder="e.g. ₹5,00,000"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Estimated Timeline:
                </label>
                <input
                  type="text"
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  placeholder="e.g. 6 Months, Phase 1 Pilot"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Proposed Contribution */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Contribution Summary / Details:
              </label>
              <input
                type="text"
                required
                value={proposedContribution}
                onChange={(e) => setProposedContribution(e.target.value)}
                placeholder="e.g. ₹5,00,000 Direct Capstone Funding + 50 IoT telemetry modules"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Expected Civic & Innovation Impact:
              </label>
              <input
                type="text"
                value={expectedImpact}
                onChange={(e) => setExpectedImpact(e.target.value)}
                placeholder="e.g. 10,000 citizens impacted, 20% reduction in municipal water contamination"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Proposal Scope & Message */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t.partnershipMessage || 'Partnership Proposal / Scope'}:
              </label>
              <textarea
                rows={4}
                required
                value={partnershipMessage}
                onChange={(e) => setPartnershipMessage(e.target.value)}
                placeholder="Describe your company's support offer, intended milestones, technical facilities, or CSR alignment..."
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingPartnership}
              className="w-full py-3 bg-[#006837] hover:bg-[#00522c] text-white font-bold rounded-xl text-xs sm:text-sm shadow-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmittingPartnership ? 'Submitting...' : 'Submit Investment Proposal'}</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 6: COMPANY PROFILE */}
      {activeTab === 'profile' && (
        <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-black text-slate-900">
                {t.tabCompanyProfile || 'Company Profile'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Authenticated industry credentials and areas of expertise on CiviNova.
              </p>
            </div>
            {currentUser && currentUser.role === 'industry' && !isEditingProfile && (
              <button
                type="button"
                onClick={() => setIsEditingProfile(true)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>

          {profileSaveSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs border border-emerald-200 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>{profileSaveSuccess}</span>
            </div>
          )}

          {!isEditingProfile ? (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    {t.companyName || 'Company Name'}
                  </span>
                  <span className="font-bold text-slate-900 text-sm block">
                    {currentUser?.organization || currentUser?.name || 'Not provided'}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    {t.companyType || 'Company Type'}
                  </span>
                  <span className="font-bold text-slate-900 block">
                    {currentUser?.companyType || 'Enterprise / Private Limited'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    {t.industryDomain || 'Industry / Domain'}
                  </span>
                  <span className="font-bold text-slate-900 block">
                    {currentUser?.industryDomain || 'Smart Infrastructure & Civil Tech'}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    {t.officialWebsite || 'Official Website'}
                  </span>
                  {currentUser?.website ? (
                    <a
                      href={currentUser.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-emerald-700 hover:underline flex items-center gap-1"
                    >
                      <span>{currentUser.website}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-slate-400 font-semibold">Not provided</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Location
                  </span>
                  <span className="font-bold text-slate-900 block">
                    {currentUser?.city ? `${currentUser.city}, ` : ''}{currentUser?.state || 'India'}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Contact Person & Email
                  </span>
                  <span className="font-bold text-slate-900 block">
                    {currentUser?.fullName || currentUser?.name || 'Authorized Representative'}
                  </span>
                  <span className="text-slate-500 font-mono text-[11px] block mt-0.5">
                    {currentUser?.email || 'Confidential'}
                  </span>
                </div>
              </div>

              {/* Areas of Expertise */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  {t.areasOfExpertise || 'Areas of Expertise'}
                </span>
                {currentUser?.areasOfExpertise && currentUser.areasOfExpertise.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {currentUser.areasOfExpertise.map((item, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 font-bold text-[11px] border border-emerald-200"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-slate-400">No specific areas listed.</span>
                )}
              </div>

              {/* Description */}
              {currentUser?.companyDescription && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    {t.companyDescription || 'Company Description'}
                  </span>
                  <p className="text-slate-700 leading-relaxed">
                    {currentUser.companyDescription}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t.companyName}</label>
                  <input
                    type="text"
                    required
                    value={editCompanyName}
                    onChange={(e) => setEditCompanyName(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t.companyType}</label>
                  <select
                    value={editCompanyType}
                    onChange={(e) => setEditCompanyType(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 text-xs bg-white"
                  >
                    <option value="Private Limited">Private Limited</option>
                    <option value="Public Limited / Enterprise">Public Limited / Enterprise</option>
                    <option value="Startup / MSME">Startup / MSME</option>
                    <option value="PSU / State Enterprise">PSU / State Enterprise</option>
                    <option value="CSR Foundation / Non-Profit">CSR Foundation / Non-Profit</option>
                    <option value="Technology Corporation">Technology Corporation</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t.industryDomain}</label>
                  <select
                    value={editIndustryDomain}
                    onChange={(e) => setEditIndustryDomain(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 text-xs bg-white"
                  >
                    <option value="Smart Infrastructure & Civil Tech">Smart Infrastructure & Civil Tech</option>
                    <option value="Water, Sanitation & Environment">Water, Sanitation & Environment</option>
                    <option value="Clean Energy & EV">Clean Energy & EV</option>
                    <option value="AI, IoT & Telemetry">AI, IoT & Telemetry</option>
                    <option value="Healthcare & Life Sciences">Healthcare & Life Sciences</option>
                    <option value="Agritech & Rural Tech">Agritech & Rural Tech</option>
                    <option value="Corporate CSR & Social Impact">Corporate CSR & Social Impact</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t.officialWebsite}</label>
                  <input
                    type="url"
                    value={editWebsite}
                    onChange={(e) => setEditWebsite(e.target.value)}
                    placeholder="https://company.com"
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Contact Person Name</label>
                <input
                  type="text"
                  required
                  value={editContactPerson}
                  onChange={(e) => setEditContactPerson(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.areasOfExpertise} (Comma-separated)
                </label>
                <input
                  type="text"
                  value={editAreasOfExpertise}
                  onChange={(e) => setEditAreasOfExpertise(e.target.value)}
                  placeholder="e.g. AI Vision, Solar Microgrids, Civil Materials, Water Sensors"
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{t.companyDescription}</label>
                <textarea
                  rows={3}
                  value={editCompanyDescription}
                  onChange={(e) => setEditCompanyDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="px-5 py-2 rounded-xl bg-[#006837] hover:bg-[#00522c] text-white font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSavingProfile ? 'Saving...' : 'Save Profile'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* POPUP MODAL: OFFER PARTNERSHIP */}
      {showPartnershipModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-150 border border-slate-200">
            <div className="flex items-center gap-2 mb-1">
              <Briefcase className="w-5 h-5 text-emerald-700" />
              <h3 className="text-lg font-bold text-slate-900">
                {t.offerPartnership || 'Offer Industry Partnership'}
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Pledge corporate CSR funding, specialized technology, mentoring, or ground pilot execution.
            </p>

            <form onSubmit={handleSubmitPartnership} className="space-y-4 text-xs">
              {partnershipError && (
                <div className="p-3 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{partnershipError}</span>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Target Challenge</label>
                <select
                  value={selectedChallengeId}
                  onChange={(e) => setSelectedChallengeId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                >
                  <option value="">-- Select Challenge (or General Jharkhand Innovation) --</option>
                  {problems.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.district})
                    </option>
                  ))}
                </select>
              </div>

              {allInnovations.length > 0 && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Target Student Innovation (Optional)
                  </label>
                  <select
                    value={selectedInnovationId}
                    onChange={(e) => setSelectedInnovationId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="">-- None / Challenge General --</option>
                    {allInnovations.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.title} (by {inv.authorName})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Support Type Multi-Select */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Support / Investment Type (Select one or more):
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SUPPORT_TYPE_OPTIONS.map((opt) => {
                    const isSelected = selectedSupportTypes.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleSupportType(opt.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between text-xs transition cursor-pointer ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-50/80 text-emerald-900 font-bold shadow-xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span>{opt.icon}</span>
                          <span>{opt.label}</span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Proposed Funding / Value (₹):
                  </label>
                  <input
                    type="text"
                    value={proposedAmount}
                    onChange={(e) => setProposedAmount(e.target.value)}
                    placeholder="e.g. ₹5,00,000"
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Estimated Timeline:
                  </label>
                  <input
                    type="text"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    placeholder="e.g. 6 Months, Phase 1 Pilot"
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Contribution Summary / Details:
                </label>
                <input
                  type="text"
                  required
                  value={proposedContribution}
                  onChange={(e) => setProposedContribution(e.target.value)}
                  placeholder="e.g. ₹5,00,000 Prototype Co-Financing & Hardware Testing"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Expected Civic & Innovation Impact:
                </label>
                <input
                  type="text"
                  value={expectedImpact}
                  onChange={(e) => setExpectedImpact(e.target.value)}
                  placeholder="e.g. 10,000 citizens impacted, 20% reduction in water contamination"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.partnershipMessage}
                </label>
                <textarea
                  rows={3}
                  required
                  value={partnershipMessage}
                  onChange={(e) => setPartnershipMessage(e.target.value)}
                  placeholder="Detail how your company will support or pilot this solution..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPartnershipModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPartnership}
                  className="px-5 py-2 rounded-xl bg-[#006837] hover:bg-[#00522c] text-white font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmittingPartnership ? 'Submitting...' : 'Submit Investment Proposal'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
