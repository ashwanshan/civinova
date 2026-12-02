import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Problem, TeamMember, LifecycleStage, InnovationSubmission, CompanyPartnership } from '../types';
import { apiClient } from '../utils/apiClient';
import { useTranslation } from '../utils/translations';
import {
  GraduationCap,
  Users,
  CheckCircle2,
  FolderGit2,
  Clock,
  PlusCircle,
  Building,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Award,
  ExternalLink,
  Code2,
  Send,
  Building2,
  Mail,
  User,
  Check,
  Trash2,
  Briefcase,
  AlertTriangle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { formatPopulation } from '../utils/safeFormat';
import { IdeaAssessmentCard } from './IdeaAssessmentCard';

export const UniversityDashboard: React.FC = () => {
  const {
    problems,
    openProblemDetail,
    formStudentTeam,
    advanceLifecycle,
    acceptProblemByUniversity,
    currentUser,
    setIsLoginModalOpen,
    language,
  } = useApp();

  const t = useTranslation(language);

  const [activeTab, setActiveTab] = useState<
    'open' | 'assigned' | 'innovations' | 'partnerships' | 'active' | 'teams' | 'completed' | 'profile'
  >('open');

  // Real Innovations State
  const [innovations, setInnovations] = useState<InnovationSubmission[]>([]);
  const [loadingInnovations, setLoadingInnovations] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedInnovation, setSelectedInnovation] = useState<InnovationSubmission | null>(null);
  const [innovationNextStage, setInnovationNextStage] = useState('Prototype');
  const [innovationStageNotes, setInnovationStageNotes] = useState('');
  const [isUpdatingInnovation, setIsUpdatingInnovation] = useState(false);
  const [expandedAssessmentId, setExpandedAssessmentId] = useState<string | null>(null);

  // Dynamic Team Formation (2 to 6 members)
  const [showTeamModal, setShowTeamModal] = useState<boolean>(false);
  const [selectedProblemForTeam, setSelectedProblemForTeam] = useState<Problem | null>(null);
  const [selectedInnovationForTeam, setSelectedInnovationForTeam] = useState<InnovationSubmission | null>(null);
  const [teamAssociationType, setTeamAssociationType] = useState<'challenge' | 'innovation'>('challenge');
  const [teamName, setTeamName] = useState<string>('');
  const [teamMembersList, setTeamMembersList] = useState<TeamMember[]>([
    { name: '', role: 'Team Lead', department: '', institution: '' },
    { name: '', role: 'Technical / Developer', department: '', institution: '' },
  ]);
  const [teamFormError, setTeamFormError] = useState<string | null>(null);
  const [isSubmittingTeam, setIsSubmittingTeam] = useState(false);

  // Real Industry Partnerships State
  const [allPartnerships, setAllPartnerships] = useState<CompanyPartnership[]>([]);
  const [loadingPartnerships, setLoadingPartnerships] = useState(false);
  const [partnershipActionLoading, setPartnershipActionLoading] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<{ [id: string]: string }>({});
  const [impactInput, setImpactInput] = useState<{ [id: string]: string }>({});

  const addTeamMember = () => {
    if (teamMembersList.length >= 6) return;
    setTeamMembersList((prev) => [
      ...prev,
      { name: '', role: 'Student Researcher', department: currentUser?.department || '' },
    ]);
  };

  const removeTeamMember = (index: number) => {
    if (teamMembersList.length <= 2) return;
    setTeamMembersList((prev) => prev.filter((_, i) => i !== index));
  };

  const updateTeamMember = (index: number, field: keyof TeamMember, value: string) => {
    setTeamMembersList((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: value } : m))
    );
  };

  // Fetch real innovations and partnerships on mount
  useEffect(() => {
    setLoadingInnovations(true);
    apiClient
      .getAllInnovations()
      .then((data) => {
        if (Array.isArray(data)) setInnovations(data);
      })
      .catch((err) => console.error('Failed to load innovations in UniversityDashboard:', err))
      .finally(() => setLoadingInnovations(false));

    setLoadingPartnerships(true);
    apiClient
      .getAllPartnerships()
      .then((data) => {
        if (Array.isArray(data)) setAllPartnerships(data);
      })
      .catch((err) => console.error('Failed to load partnerships in UniversityDashboard:', err))
      .finally(() => setLoadingPartnerships(false));
  }, []);

  // Milestone advance modal state
  const [showMilestoneModal, setShowMilestoneModal] = useState<boolean>(false);
  const [selectedProblemForMilestone, setSelectedProblemForMilestone] = useState<Problem | null>(null);
  const [nextStage, setNextStage] = useState<LifecycleStage>('Prototype');
  const [milestoneNotes, setMilestoneNotes] = useState<string>('');

  const isOpenForUniversity = (p: Problem) => {
    if (p.authorityStatus === 'Resolved') return false;
    if (p.title?.toLowerCase().includes('incomplete problem report')) return false;
    if (p.description?.toLowerCase().includes('incomplete problem report')) return false;
    const uni = (p.assignedUniversity || '').trim().toLowerCase();
    return !uni || uni === 'none' || uni.includes('open for voluntary') || uni === 'unassigned';
  };

  const openChallenges = problems
    .filter(isOpenForUniversity)
    .sort((a, b) => {
      const timeB = b.createdTimestamp ? new Date(b.createdTimestamp).getTime() : (b.reportedAt ? new Date(b.reportedAt).getTime() : 0);
      const timeA = a.createdTimestamp ? new Date(a.createdTimestamp).getTime() : (a.reportedAt ? new Date(a.reportedAt).getTime() : 0);
      return timeB - timeA;
    });

  const assignedProblems = problems
    .filter(
      (p) =>
        !isOpenForUniversity(p) &&
        !p.title?.toLowerCase().includes('incomplete problem report') &&
        !p.description?.toLowerCase().includes('incomplete problem report')
    )
    .sort((a, b) => {
      const timeB = b.createdTimestamp ? new Date(b.createdTimestamp).getTime() : (b.reportedAt ? new Date(b.reportedAt).getTime() : 0);
      const timeA = a.createdTimestamp ? new Date(a.createdTimestamp).getTime() : (a.reportedAt ? new Date(a.reportedAt).getTime() : 0);
      return timeB - timeA;
    });

  const activeProjects = problems.filter(
    (p) =>
      (p.status as string) === 'In Progress' ||
      p.status === 'Verified' ||
      p.status === 'Team Formed' ||
      p.status === 'Solution Proposed' ||
      p.status === 'Prototype' ||
      p.status === 'Testing' ||
      p.status === 'Pilot'
  );

  const completedSolutions = problems.filter(
    (p) => p.status === 'Deployed' || p.status === 'Impact Measured'
  );

  const totalInnovators = problems.reduce(
    (sum, p) => sum + (p.activeTeam?.students?.length || 0),
    0
  );

  const handleFormTeamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setIsLoginModalOpen(true);
      return;
    }
    setTeamFormError(null);

    if (teamMembersList.length < 2 || teamMembersList.length > 6) {
      setTeamFormError('A team must contain between 2 and 6 members.');
      return;
    }

    const hasEmptyName = teamMembersList.some((m) => !m.name || !m.name.trim());
    if (hasEmptyName) {
      setTeamFormError('Please enter a valid name for each team member.');
      return;
    }

    setIsSubmittingTeam(true);
    try {
      if (teamAssociationType === 'challenge') {
        if (!selectedProblemForTeam) {
          setTeamFormError('Please select a civic challenge to associate this team with.');
          return;
        }
        formStudentTeam(selectedProblemForTeam.id, teamName, teamMembersList);
      } else {
        if (!selectedInnovationForTeam) {
          setTeamFormError('Please select a student innovation proposal to associate this team with.');
          return;
        }
        const updatedInn = await apiClient.updateInnovationTeam(selectedInnovationForTeam.id, teamMembersList);
        setInnovations((prev) => prev.map((inn) => (inn.id === updatedInn.id ? updatedInn : inn)));
      }

      setShowTeamModal(false);
      try {
        confetti({ particleCount: 50, spread: 70 });
      } catch {}
    } catch (err: any) {
      setTeamFormError(err.message || 'Failed to form team');
    } finally {
      setIsSubmittingTeam(false);
    }
  };

  const handleReviewPartnership = async (id: string, status: 'Active' | 'Under Review' | 'Declined' | 'Completed') => {
    if (!currentUser) {
      setIsLoginModalOpen(true);
      return;
    }
    setPartnershipActionLoading(id);
    try {
      const notes = reviewNotes[id] || (status === 'Active' ? 'Approved by University Academic Research Council' : status === 'Under Review' ? 'Feedback requested on methodology & milestone alignment' : status === 'Completed' ? 'Milestones validated and project deployment finalized' : 'Declined');
      const measurable = impactInput[id] || undefined;
      const updated = await apiClient.updatePartnershipStatus(id, status, notes, undefined, measurable);
      setAllPartnerships((prev) => prev.map((p) => (p.id === id ? updated : p)));
      if (status === 'Active' || status === 'Completed') {
        try { confetti({ particleCount: 60, spread: 75 }); } catch {}
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update partnership status');
    } finally {
      setPartnershipActionLoading(null);
    }
  };

  const handleAdvanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setIsLoginModalOpen(true);
      return;
    }
    if (!selectedProblemForMilestone) return;

    advanceLifecycle(
      selectedProblemForMilestone.id,
      nextStage,
      'University Innovation Council',
      milestoneNotes
    );
    setShowMilestoneModal(false);
    confetti({
      particleCount: 50,
      spread: 70,
    });
  };

  const handleUpdateInnovationStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setIsLoginModalOpen(true);
      return;
    }
    if (!selectedInnovation) return;
    setIsUpdatingInnovation(true);
    try {
      const updated = await apiClient.updateInnovationStatus(
        selectedInnovation.id,
        innovationNextStage,
        innovationStageNotes
      );
      setInnovations((prev) =>
        prev.map((inv) => (inv.id === updated.id ? updated : inv))
      );
      setShowStatusModal(false);
      setInnovationStageNotes('');
      try {
        confetti({ particleCount: 50, spread: 70 });
      } catch {}
    } catch (err: any) {
      alert(err.message || 'Failed to update innovation stage');
    } finally {
      setIsUpdatingInnovation(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-300">
      {/* Public vs Authenticated Information Notice */}
      {!currentUser && (
        <div className="bg-blue-50/90 border border-blue-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-2xs">
          <div className="flex items-center space-x-2 text-blue-950">
            <GraduationCap className="w-4 h-4 text-blue-700 shrink-0" />
            <span>
              {language === 'hi'
                ? 'यह विश्वविद्यालय और अनुसंधान लैब का सार्वजनिक नवाचार शोकेस है। अनुसंधान दल बनाने या मील के पत्थर अपडेट करने के लिए संकाय/छात्र के रूप में लॉगिन करें।'
                : 'Public innovation directory. Sign in as faculty or student researcher to form research teams, submit prototypes, or update milestone telemetry.'}
            </span>
          </div>
          <button
            onClick={() => setIsLoginModalOpen(true)}
            className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-bold shrink-0 shadow-2xs transition cursor-pointer"
          >
            {language === 'hi' ? 'संकाय एवं अनुसंधान लॉगिन' : language === 'hinglish' ? 'Faculty & Research Sign In' : 'Faculty & Research Sign In'}
          </button>
        </div>
      )}
      {/* University Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-blue-900/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 text-xs font-bold uppercase tracking-wider">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Jharkhand University R&D & Scalable Technology Innovation Hub</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              University R&D & Engineering Innovation Hub (BIT Mesra / IIT ISM / NIT JSR / SKMU)
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Design scalable software, AI, IoT telemetry, computer vision models, and engineering prototypes for citizen challenges diagnosed by Master AI. Physical civic repairs are executed in parallel by statutory municipal authorities.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-slate-800/80 p-4 rounded-2xl border border-slate-700">
            <Award className="w-10 h-10 text-amber-400 shrink-0" />
            <div>
              <div className="text-xl font-black text-white">#1 in Eastern India</div>
              <div className="text-xs text-slate-400">Institutional Tech Innovation Rank</div>
            </div>
          </div>
        </div>

        {/* University Metric Counters */}
        <div className="mt-8 pt-6 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 text-[11px] font-bold block">Assigned R&D Challenges</span>
            <span className="text-2xl font-black text-white">{assignedProblems.length}</span>
          </div>
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 text-[11px] font-bold block">Active Lab Projects</span>
            <span className="text-2xl font-black text-emerald-400">{activeProjects.length}</span>
          </div>
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 text-[11px] font-bold block">Student Innovators</span>
            <span className="text-2xl font-black text-purple-400">{totalInnovators}</span>
          </div>
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 text-[11px] font-bold block">Deployed Solutions</span>
            <span className="text-2xl font-black text-blue-400">{completedSolutions.length}</span>
          </div>
        </div>
      </div>

      {/* Dual-Track Architectural Notice for Academics */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 rounded-2xl p-4 sm:p-5 text-xs text-blue-950 flex items-start space-x-3.5 shadow-2xs">
        <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 font-bold text-sm">
          🎓
        </div>
        <div className="space-y-1">
          <span className="font-black text-sm text-blue-900 block">
            Academic & R&D Scope: Software, IoT, AI & Scalable Engineering Solutions
          </span>
          <p className="text-blue-800 leading-relaxed">
            Universities, faculty labs, and student innovators design and build software platforms, computer vision models, hardware telemetry, and sensor prototypes. <strong>Ground-level physical repairs (pothole patching, water pipe welding, streetlight replacement) are simultaneously routed to statutory authorities (RCD, RMC, DWSD, JBVNL) for physical execution.</strong>
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 space-x-2 sm:space-x-4 overflow-x-auto">
        {[
          { id: 'open', label: `Open for Collaboration (${openChallenges.length})` },
          { id: 'assigned', label: `Accepted R&D (${assignedProblems.length})` },
          { id: 'innovations', label: `Student Innovations (${innovations.length})` },
          { id: 'partnerships', label: `CSR & Industry Partnerships (${allPartnerships.length})` },
          { id: 'active', label: `Active Projects (${activeProjects.length})` },
          { id: 'teams', label: 'Formed Student Teams' },
          { id: 'completed', label: `Completed & Impact (${completedSolutions.length})` },
          { id: 'profile', label: 'Institution Profile' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 0: Open for Collaboration (Voluntary Opt-In) */}
      {activeTab === 'open' && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-3">
            <span className="text-xl">ℹ️</span>
            <div>
              <span className="font-bold block text-amber-950">Voluntary University / Lab Opt-In Model</span>
              <span>
                CiviNova strictly does not auto-assign institutions or students to citizen complaints. Review real civic issues below and click <strong>"Interested in Solving / Join Challenge"</strong> to explicitly opt in and mobilize faculty research.
              </span>
            </div>
          </div>

          {openChallenges.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">No open challenges right now.</h3>
              <p className="text-xs text-slate-500">
                All submitted civic complaints have either been joined or resolved.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {openChallenges.map((prob) => (
                <div
                  key={prob.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition space-y-3 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-800 text-[11px] font-bold border border-indigo-200">
                        {prob.category || 'Civic Issue'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
                        Dept: {prob.assignedDepartment || prob.authorityDepartment || prob.department || 'Government Dept'}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-base leading-snug">
                      {prob.title}
                    </h3>
                    <div className="text-xs text-slate-500 mt-1">
                      {prob.district || 'Jharkhand'} • {formatPopulation(prob.affectedPopulation ?? prob.populationImpacted)} citizens affected
                    </div>

                    <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                      {prob.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => openProblemDetail(prob.id)}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      View Full Details
                    </button>

                    <button
                      onClick={async () => {
                        if (!currentUser) {
                          setIsLoginModalOpen(true);
                          return;
                        }
                        const uniName = currentUser?.organization || currentUser?.name || 'Academic Innovation Cell';
                        await acceptProblemByUniversity(prob.id, uniName, 'Faculty Coordinator');
                        confetti({ particleCount: 60, spread: 80 });
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
                    >
                      <GraduationCap className="w-4 h-4" />
                      <span>🎓 Interested in Solving / Join Challenge</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: Assigned Problems */}
      {activeTab === 'assigned' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Problems where CIVINOVA AI detected high capability alignment with your departments:
            </p>
          </div>

          {assignedProblems.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">No new challenges available.</h3>
              <p className="text-xs text-slate-500">
                When citizens submit problems in your district or domain, Master AI will route them here for faculty mentorship and student prototyping.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assignedProblems.map((prob) => {
                const match = prob.solutionMatches?.[0];
                return (
                  <div
                    key={prob.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition space-y-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-800 text-[11px] font-bold border border-blue-200">
                          {prob.category}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white text-xs font-black">
                          {match?.matchScore || 92}% AI Match
                        </span>
                      </div>

                      <h3 className="font-bold text-slate-900 text-base leading-snug">
                        {prob.title}
                      </h3>
                      <div className="text-xs text-slate-500 mt-1">
                        {prob.district || 'Jharkhand'} • {formatPopulation(prob.affectedPopulation ?? prob.populationImpacted)} citizens affected
                      </div>

                      <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                        <span className="font-bold text-slate-800 block mb-1">
                          Matched Department:
                        </span>
                        {match?.department || 'Department of Technology'}
                        <div className="text-[11px] text-slate-500 mt-1 italic">
                          "{match?.reason}"
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => openProblemDetail(prob.id)}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        View AI Diagnosis
                      </button>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => {
                            if (!currentUser) {
                              setIsLoginModalOpen(true);
                              return;
                            }
                            setSelectedProblemForTeam(prob);
                            setShowTeamModal(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition flex items-center space-x-1 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Form Student Team</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Active Projects */}
      {activeTab === 'active' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-500">
            University lab teams actively prototyping, conducting tests, or piloting solutions on the ground:
          </p>

          {activeProjects.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
                <FolderGit2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">No active lab projects in progress.</h3>
              <p className="text-xs text-slate-500">
                Accept an assigned challenge to form a student research team and begin prototyping.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeProjects.map((prob) => (
                <div
                  key={prob.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-purple-700 uppercase tracking-wider block">
                        {prob.activeTeam?.teamName || 'Innovators Team'} ({prob.activeTeam?.university || 'University'})
                      </span>
                      <h3 className="font-bold text-slate-900 text-base mt-0.5">{prob.title}</h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 text-xs font-bold border border-purple-200 shrink-0">
                      {prob.status}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="flex items-center justify-between mb-1 text-[11px] font-bold">
                      <span className="text-slate-700">Milestone:</span>
                      <span className="text-blue-700">{prob.activeTeam?.progress || 50}%</span>
                    </div>
                    <div className="text-slate-600 font-medium mb-2">
                      {prob.activeTeam?.milestone || 'Laboratory testing & field validation'}
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-blue-600 h-full rounded-full"
                        style={{ width: `${prob.activeTeam?.progress || 50}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-xs">
                    <button
                      onClick={() => openProblemDetail(prob.id)}
                      className="font-semibold text-slate-600 hover:text-slate-900"
                    >
                      View Project Details
                    </button>

                    <button
                      onClick={() => {
                        if (!currentUser) {
                          setIsLoginModalOpen(true);
                          return;
                        }
                        setSelectedProblemForMilestone(prob);
                        setShowMilestoneModal(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition flex items-center space-x-1 cursor-pointer"
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Advance Stage</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Formed Student Teams */}
      {activeTab === 'teams' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
            <div>
              <h3 className="text-base font-bold text-slate-900">Formed Student & Faculty Research Teams</h3>
              <p className="text-xs text-slate-500">
                Interdisciplinary teams (2 to 6 members) across engineering, computer science, civil IoT, and academic mentorship.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedProblemForTeam(problems[0] || null);
                setSelectedInnovationForTeam(innovations[0] || null);
                setTeamAssociationType('challenge');
                setShowTeamModal(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-xs shrink-0"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Form New Team (2–6 Members)</span>
            </button>
          </div>

          {problems.filter((p) => p.activeTeam).length === 0 && innovations.filter((inv) => Array.isArray(inv.teamMembers) && inv.teamMembers.length > 0).length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">No student teams formed yet.</h3>
              <p className="text-xs text-slate-500">
                Form multidisciplinary student research teams (2 to 6 members) for assigned civic challenges or innovation proposals.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Teams on Challenges */}
              {problems
                .filter((p) => p.activeTeam)
                .map((prob) => {
                  const team = prob.activeTeam!;
                  return (
                    <div key={prob.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="font-black text-sm text-slate-900">{team.teamName}</span>
                        <span className="text-xs text-purple-700 font-semibold bg-purple-50 px-2 py-0.5 rounded">
                          {team.university}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600">
                        <div>Mentor: <strong>{team.mentor}</strong></div>
                        <div className="text-slate-500 mt-1 line-clamp-1">Challenge: {prob.title}</div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Roster ({team.students.length} Members):
                        </span>
                        {team.students.map((st, i) => (
                          <div key={i} className="flex justify-between text-xs bg-slate-50 p-2 rounded-lg">
                            <span className="font-semibold text-slate-800">{st.name}</span>
                            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">{st.role}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}

              {/* Teams on Innovations */}
              {innovations
                .filter((inv) => {
                  if (Array.isArray(inv.teamMembers)) return inv.teamMembers.length > 0;
                  if (typeof inv.teamMembers === 'string') {
                    try { return JSON.parse(inv.teamMembers).length > 0; } catch { return false; }
                  }
                  return false;
                })
                .map((inv) => {
                  const membersList: any[] = Array.isArray(inv.teamMembers)
                    ? inv.teamMembers
                    : typeof inv.teamMembers === 'string'
                    ? (() => { try { return JSON.parse(inv.teamMembers); } catch { return []; } })()
                    : [];

                  return (
                    <div key={inv.id} className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-xs space-y-3">
                      <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
                        <span className="font-black text-sm text-slate-900">{inv.title}</span>
                        <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                          Innovation Team
                        </span>
                      </div>

                      <div className="text-xs text-slate-600">
                        <div>Lead Author: <strong>{inv.authorName}</strong></div>
                        <div className="text-slate-500 mt-0.5">{inv.authorInstitution || 'Student Lab'}</div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Roster ({membersList.length} Members):
                        </span>
                        {membersList.map((st: any, i: number) => (
                          <div key={i} className="flex justify-between text-xs bg-slate-50 p-2 rounded-lg">
                            <span className="font-semibold text-slate-800">{st.name}</span>
                            <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">{st.role}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Completed & Impact */}
      {activeTab === 'completed' && (
        <div className="space-y-4">
          {completedSolutions.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">No completed solutions yet.</h3>
              <p className="text-xs text-slate-500">
                Deployed solutions and validated transformations will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {completedSolutions.map((prob) => (
                <div key={prob.id} className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                      Deployed & Active
                    </span>
                    <span className="text-xs font-mono text-slate-400">{prob.id}</span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">{prob.title}</h3>
                  <p className="text-xs text-slate-600">{prob.description}</p>
                  <div className="p-3 bg-emerald-50 rounded-xl text-xs text-emerald-900 font-medium">
                    Verified impact on {formatPopulation(prob.affectedPopulation ?? prob.populationImpacted)} citizens in {prob.district || 'Jharkhand'}.
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: Student Innovations & R&D Review */}
      {activeTab === 'innovations' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              National student innovation proposals for Jharkhand civic challenges, open for university review, faculty mentorship, and R&D milestone advancement:
            </p>
          </div>

          {loadingInnovations ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Loading innovation proposals...
            </div>
          ) : innovations.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {t.noInnovationsYet || 'No innovation proposals yet'}
              </h3>
              <p className="text-xs text-slate-500">
                Proposals submitted by student innovators from across India will appear here for academic review and R&D advancement.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {innovations.map((inv) => (
                <div
                  key={inv.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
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

                    <h4 className="font-bold text-slate-900 text-sm">{inv.title}</h4>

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
                        ).map((tech: any, i: number) => (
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
                        Innovator: <strong className="text-slate-800">{inv.authorName}</strong>
                      </div>
                      <div className="text-slate-400">
                        {inv.authorInstitution || 'Student Innovator'} ({inv.authorState || 'India'})
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    {inv.prototypeUrl && (
                      <a
                        href={inv.prototypeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                      >
                        <span>Prototype / Repo</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={() => setExpandedAssessmentId(expandedAssessmentId === inv.id ? null : inv.id)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{expandedAssessmentId === inv.id ? 'Hide Assessment' : 'AI Assessment'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedInnovationForTeam(inv);
                          setSelectedProblemForTeam(null);
                          setTeamAssociationType('innovation');
                          setShowTeamModal(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Assign Team</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedInnovation(inv);
                          setInnovationNextStage(inv.status === 'Idea Submitted' ? 'Under Review' : 'Prototype');
                          setShowStatusModal(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Update R&D Stage</span>
                      </button>
                    </div>
                  </div>

                  {expandedAssessmentId === inv.id && (
                    <div className="pt-3 border-t border-slate-100">
                      <IdeaAssessmentCard
                        innovationId={inv.id}
                        onOpenProblem={openProblemDetail}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: CSR & Industry Partnerships Review */}
      {activeTab === 'partnerships' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Industry Investment & CSR Partnerships ({allPartnerships.length})
              </h3>
              <p className="text-xs text-slate-500">
                Review, approve, or request modifications for corporate CSR grants, engineering mentorship, and technology testbeds submitted by industry partners across India.
              </p>
            </div>
          </div>

          {loadingPartnerships ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Loading partnership proposals...
            </div>
          ) : allPartnerships.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">No industry partnership offers yet.</h3>
              <p className="text-xs text-slate-500">
                When companies offer CSR funding, engineering testbeds, or technology sponsorships, they will appear here for university faculty review.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {allPartnerships.map((p) => {
                const types = (p.supportTypes && p.supportTypes.length > 0) ? p.supportTypes : [p.supportType];
                const isLoadingThis = partnershipActionLoading === p.id;
                return (
                  <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="font-bold text-xs text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                            🏢 {p.companyName || 'Verified Corporate Partner'}
                          </span>
                          {types.map((st, i) => (
                            <span key={i} className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {st}
                            </span>
                          ))}
                          <span className="text-[11px] text-slate-400 font-mono">
                            {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : 'Recent'}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-slate-900">
                          Target: {p.challengeTitle || p.innovationTitle || 'State Civic Innovation'}
                        </h4>
                      </div>
                      <div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          p.status === 'Active' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                          p.status === 'Completed' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                          p.status === 'Under Review' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                          p.status === 'Declined' ? 'bg-red-100 text-red-800 border border-red-200' :
                          'bg-purple-100 text-purple-800 border border-purple-200'
                        }`}>
                          {p.status}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                      <div>
                        <span className="font-bold text-slate-500 block text-[10px] uppercase tracking-wider mb-0.5">
                          Proposed Amount / Investment:
                        </span>
                        <span className="text-slate-900 font-bold text-sm text-emerald-700">{p.proposedAmount || p.proposedContribution}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-500 block text-[10px] uppercase tracking-wider mb-0.5">
                          Proposed Timeline:
                        </span>
                        <span className="text-slate-900 font-semibold">{p.timeline || '6 Months'}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-500 block text-[10px] uppercase tracking-wider mb-0.5">
                          Target Civic Impact:
                        </span>
                        <span className="text-slate-900 font-medium">{p.expectedImpact || 'High direct impact'}</span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-700 bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                      <strong className="text-slate-800 block mb-1">Company Proposal Details:</strong>
                      <p className="leading-relaxed">{p.message}</p>
                    </div>

                    {p.feedbackOrNotes && (
                      <div className="text-xs p-3 rounded-xl bg-blue-50/80 text-blue-900 border border-blue-200">
                        <strong>Council Feedback / Notes:</strong> {p.feedbackOrNotes}
                      </div>
                    )}

                    {/* Validated Measurable Impact (if completed) */}
                    {(p.measurableImpact || p.status === 'Completed') && (
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-950 space-y-1">
                        <span className="font-black text-emerald-900 flex items-center gap-1.5 text-xs">
                          🎯 Validated Measurable Impact:
                        </span>
                        <p className="leading-relaxed font-semibold">
                          {p.measurableImpact || 'Validated civic transformation completed.'}
                        </p>
                      </div>
                    )}

                    {/* Actions bar */}
                    <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                      {(p.status === 'Pending' || p.status === 'Under Review') && (
                        <>
                          <input
                            type="text"
                            placeholder="Council feedback / notes (optional)..."
                            value={reviewNotes[p.id] || ''}
                            onChange={(e) => setReviewNotes((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            className="flex-1 p-2 rounded-xl border border-slate-200 text-xs bg-white"
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={isLoadingThis}
                              onClick={() => handleReviewPartnership(p.id, 'Active')}
                              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50 flex items-center gap-1 shadow-xs"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{isLoadingThis ? 'Updating...' : 'Approve & Activate'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isLoadingThis}
                              onClick={() => handleReviewPartnership(p.id, 'Under Review')}
                              className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50"
                            >
                              Request Changes
                            </button>
                            <button
                              type="button"
                              disabled={isLoadingThis}
                              onClick={() => handleReviewPartnership(p.id, 'Declined')}
                              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-600 font-bold text-xs transition cursor-pointer disabled:opacity-50"
                            >
                              Decline
                            </button>
                          </div>
                        </>
                      )}

                      {p.status === 'Active' && (
                        <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <input
                            type="text"
                            placeholder="Enter measurable impact (e.g. 10,000 residents reached, 98% sensor uptime)..."
                            value={impactInput[p.id] || ''}
                            onChange={(e) => setImpactInput((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            className="flex-1 p-2 rounded-xl border border-slate-200 text-xs bg-white font-medium"
                          />
                          <button
                            type="button"
                            disabled={isLoadingThis}
                            onClick={() => handleReviewPartnership(p.id, 'Completed')}
                            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shrink-0 shadow-xs"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>{isLoadingThis ? 'Saving...' : 'Mark Completed & Record Impact'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: Institution Profile */}
      {activeTab === 'profile' && (
        <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-lg font-black text-slate-900">
              Institution & Research Lab Profile
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified academic institution credentials on CiviNova.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Institution Name
                </span>
                <span className="font-bold text-slate-900 text-sm block">
                  {currentUser?.organization || currentUser?.name || 'Birla Institute of Technology, Mesra'}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Department / Lab
                </span>
                <span className="font-bold text-slate-900 block">
                  {currentUser?.department || 'Department of Computer Science & Civil IoT'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Location
                </span>
                <span className="font-bold text-slate-900 block">
                  {currentUser?.city ? `${currentUser.city}, ` : ''}{currentUser?.state || 'Jharkhand'}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Faculty Contact & Email
                </span>
                <span className="font-bold text-slate-900 block">
                  {currentUser?.fullName || currentUser?.name || 'Academic Mentor'}
                </span>
                <span className="text-slate-500 font-mono text-[11px] block mt-0.5">
                  {currentUser?.email || 'mentor@institution.edu.in'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Form Student & Research Team (2 to 6 members) */}
      {showTeamModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150 space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-slate-900">
                  Form Interdisciplinary Research Team
                </h3>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                  {teamMembersList.length}/6 Members
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Form a collaborative multidisciplinary team (minimum 2, up to 6 members) including Team Lead, Student Researchers, Technical/Developer members, and Faculty Mentors.
              </p>
            </div>

            {teamFormError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{teamFormError}</span>
              </div>
            )}

            <form onSubmit={handleFormTeamSubmit} className="space-y-4 text-xs">
              {/* Association Type Selector */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Associate Team With:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTeamAssociationType('challenge')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      teamAssociationType === 'challenge'
                        ? 'border-blue-600 bg-blue-50 text-blue-900 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>🏛️ Civic Challenge</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTeamAssociationType('innovation')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      teamAssociationType === 'innovation'
                        ? 'border-purple-600 bg-purple-50 text-purple-900 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>💡 Innovation Proposal</span>
                  </button>
                </div>
              </div>

              {/* Target Dropdown */}
              {teamAssociationType === 'challenge' ? (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Select Target Civic Challenge:
                  </label>
                  <select
                    value={selectedProblemForTeam?.id || ''}
                    onChange={(e) => {
                      const found = problems.find((p) => p.id === e.target.value);
                      setSelectedProblemForTeam(found || null);
                    }}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="">-- Select a Civic Challenge --</option>
                    {problems.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.district})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Select Target Student Innovation Proposal:
                  </label>
                  <select
                    value={selectedInnovationForTeam?.id || ''}
                    onChange={(e) => {
                      const found = innovations.find((inv) => inv.id === e.target.value);
                      setSelectedInnovationForTeam(found || null);
                    }}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  >
                    <option value="">-- Select an Innovation Proposal --</option>
                    {innovations.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.title} (by {inv.authorName})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Team Name */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Team Name:</label>
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. ShikshaTech R&D Innovators"
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 text-xs bg-white font-medium"
                  required
                />
              </div>

              {/* Dynamic Members List (2 to 6) */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs">
                    Team Members Roster (Min 2, Max 6):
                  </span>
                  <button
                    type="button"
                    disabled={teamMembersList.length >= 6}
                    onClick={addTeamMember}
                    className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-xs transition cursor-pointer disabled:opacity-40 flex items-center gap-1"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Add Member ({teamMembersList.length}/6)</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {teamMembersList.map((m, idx) => (
                    <div key={idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                        <span>Member {idx + 1} {idx === 0 ? '(Primary / Lead)' : ''}</span>
                        {teamMembersList.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeTeamMember(idx)}
                            className="text-red-500 hover:text-red-700 flex items-center gap-1 cursor-pointer font-semibold"
                            title="Remove member"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          value={m.name}
                          onChange={(e) => updateTeamMember(idx, 'name', e.target.value)}
                          placeholder="Full Name"
                          className="p-2 rounded-xl border border-slate-200 text-xs bg-white font-medium"
                        />
                        <select
                          value={m.role}
                          onChange={(e) => updateTeamMember(idx, 'role', e.target.value as any)}
                          className="p-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-800"
                        >
                          <option value="Team Lead">Team Lead</option>
                          <option value="Student Researcher">Student Researcher</option>
                          <option value="Technical / Developer">Technical / Developer</option>
                          <option value="Faculty Mentor">Faculty Mentor</option>
                          <option value="Domain Expert">Domain Expert</option>
                        </select>
                        <input
                          type="text"
                          value={m.department || ''}
                          onChange={(e) => updateTeamMember(idx, 'department', e.target.value)}
                          placeholder="Department / Branch"
                          className="p-2 rounded-xl border border-slate-200 text-xs bg-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowTeamModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTeam}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition cursor-pointer disabled:opacity-50 shadow-xs flex items-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>{isSubmittingTeam ? 'Assembling Team...' : 'Form & Deploy Team'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Advance Project Stage */}
      {showMilestoneModal && selectedProblemForMilestone && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Advance Project Lifecycle Stage
            </h3>
            <p className="text-xs text-slate-500 mb-4 line-clamp-1">
              {selectedProblemForMilestone.title}
            </p>

            <form onSubmit={handleAdvanceSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Promote to Next Stage:</label>
                <select
                  value={nextStage}
                  onChange={(e) => setNextStage(e.target.value as LifecycleStage)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="Solution Proposed">Solution Proposed</option>
                  <option value="Prototype">Prototype Built</option>
                  <option value="Testing">Lab & Field Testing</option>
                  <option value="Pilot">Village Pilot Deployed</option>
                  <option value="Deployed">Full Scale Deployed</option>
                  <option value="Impact Measured">Impact Measured</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Milestone Results & Field Notes:</label>
                <textarea
                  rows={3}
                  value={milestoneNotes}
                  onChange={(e) => setMilestoneNotes(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
                  required
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowMilestoneModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Confirm Promotion
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Advance Innovation Stage */}
      {showStatusModal && selectedInnovation && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Advance Innovation R&D Milestone
            </h3>
            <p className="text-xs text-slate-500 mb-4 line-clamp-1">
              {selectedInnovation.title}
            </p>

            <form onSubmit={handleUpdateInnovationStatus} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">R&D Milestone Stage:</label>
                <select
                  value={innovationNextStage}
                  onChange={(e) => setInnovationNextStage(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold text-slate-800"
                >
                  <option value="Idea Submitted">Idea Submitted</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Prototype">Prototype</option>
                  <option value="Pilot">Pilot</option>
                  <option value="Deployment">Deployment</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Faculty & Lab Review Notes:</label>
                <textarea
                  rows={3}
                  value={innovationStageNotes}
                  onChange={(e) => setInnovationStageNotes(e.target.value)}
                  placeholder="e.g. Prototype code verified, IoT telemetry hardware validated on test bench."
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowStatusModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingInnovation}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {isUpdatingInnovation ? 'Updating...' : 'Update Stage'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
