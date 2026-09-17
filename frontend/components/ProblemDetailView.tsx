import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useTranslation } from '../utils/translations';
import { LifecycleStage, AuthorityStatus, RdStatus, InnovationSubmission, ResearchProposal } from '../types';
import { ApiClient } from '../utils/apiClient';
import {
  ArrowLeft,
  MapPin,
  Flame,
  Users,
  Sparkles,
  CheckCircle2,
  Cpu,
  Building,
  GraduationCap,
  Layers,
  HelpCircle,
  Share2,
  Calendar,
  AlertTriangle,
  FolderGit2,
  DollarSign,
  PlusCircle,
  Clock,
  ArrowRight,
  Trash2,
  ShieldCheck,
  Hammer,
  Wrench,
  FileCheck,
  ExternalLink,
  Code2,
  FlaskConical,
  Camera,
  Upload,
  Check,
  Send,
  X,
  Award,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { formatPopulation, formatSupporters, formatNumber } from '../utils/safeFormat';
import { IdeaAssessmentCard } from './IdeaAssessmentCard';

export const ProblemDetailView: React.FC = () => {
  const {
    problems,
    selectedProblemId,
    setSelectedProblemId,
    setActiveView,
    supportProblem,
    triggerSupportChallenge,
    triggerContributeIdea,
    setIsLoginModalOpen,
    acceptProblemByUniversity,
    pledgeIndustrySupport,
    mergeProblems,
    advanceLifecycle,
    withdrawChallenge,
    updateAuthorityStatus,
    updateRdStatus,
    currentUser,
    role,
    language,
  } = useApp();

  const t = useTranslation(language);

  // Contributed innovations
  const [innovations, setInnovations] = useState<InnovationSubmission[]>([]);
  const [loadingInnovations, setLoadingInnovations] = useState<boolean>(false);

  // Scientist Research Proposals for this challenge
  const [proposals, setProposals] = useState<ResearchProposal[]>([]);
  const [loadingProposals, setLoadingProposals] = useState<boolean>(false);
  const [showScientistProposalModal, setShowScientistProposalModal] = useState<boolean>(false);
  const [proposalTitle, setProposalTitle] = useState<string>('');
  const [proposalAbstract, setProposalAbstract] = useState<string>('');
  const [proposalMethodology, setProposalMethodology] = useState<string>('');
  const [proposalExpectedOutcome, setProposalExpectedOutcome] = useState<string>('');
  const [proposalRequiredResources, setProposalRequiredResources] = useState<string>('');
  const [proposalTimeline, setProposalTimeline] = useState<string>('6 Months');
  const [isSubmittingProposal, setIsSubmittingProposal] = useState<boolean>(false);
  const [proposalError, setProposalError] = useState<string | null>(null);
  const [proposalSuccess, setProposalSuccess] = useState<string | null>(null);

  // Official Resolution Evidence Photo Modal State
  const [showResolutionPhotoModal, setShowResolutionPhotoModal] = useState<boolean>(false);
  const [resolutionPhotoUrl, setResolutionPhotoUrl] = useState<string>('');
  const [resolutionPhotoNotes, setResolutionPhotoNotes] = useState<string>('');
  const [isUploadingResolutionPhoto, setIsUploadingResolutionPhoto] = useState<boolean>(false);
  const [resolutionPhotoError, setResolutionPhotoError] = useState<string | null>(null);

  // Modals state
  const [showPledgeModal, setShowPledgeModal] = useState<boolean>(false);
  const [selectedNeedId, setSelectedNeedId] = useState<string | null>(null);
  const [pledgePartnerName, setPledgePartnerName] = useState<string>('Tata Steel CSR');
  const [pledgeAmount, setPledgeAmount] = useState<string>('₹1,50,000');

  const [showAcceptModal, setShowAcceptModal] = useState<boolean>(false);
  const [acceptingUniversityName, setAcceptingUniversityName] = useState<string>('');
  const [assignedMentor, setAssignedMentor] = useState<string>('Dr. Rajeshwar Prasad (Prof, Dept of Tech)');

  // Dual-Track Resolution State
  const [showAuthorityModal, setShowAuthorityModal] = useState<boolean>(false);
  const [targetAuthorityStatus, setTargetAuthorityStatus] = useState<AuthorityStatus>('Work In Progress');
  const [targetDepartment, setTargetDepartment] = useState<string>('');
  const [targetAuthority, setTargetAuthority] = useState<string>('');
  const [authorityEvidenceInput, setAuthorityEvidenceInput] = useState<string>('');
  const [isUploadingEvidence, setIsUploadingEvidence] = useState<boolean>(false);
  const [authorityNotesInput, setAuthorityNotesInput] = useState<string>('');
  const [isSavingAuthority, setIsSavingAuthority] = useState<boolean>(false);

  // Geo-Tagged Camera Evidence State
  const [geoMediaList, setGeoMediaList] = useState<any[]>([]);
  const [loadingGeoMedia, setLoadingGeoMedia] = useState<boolean>(false);

  // Feature 1 & 3: AI/GIS Nearby Related Complaints State
  const [nearbyData, setNearbyData] = useState<{
    complaintId: string;
    radiusMeters: number;
    totalNearby: number;
    matches: Array<{
      complaint: any;
      distanceMeters: number;
      similarityScore: number;
      isSameProblem: boolean;
      reasons: string[];
    }>;
  } | null>(null);
  const [loadingNearby, setLoadingNearby] = useState<boolean>(false);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(null);

  // Government Hierarchy & Escalation State
  const [showEscalateModal, setShowEscalateModal] = useState<boolean>(false);
  const [escalateReason, setEscalateReason] = useState<string>('');
  const [isEscalating, setIsEscalating] = useState<boolean>(false);
  const [escalateMessage, setEscalateMessage] = useState<string | null>(null);

  const [showRdModal, setShowRdModal] = useState<boolean>(false);
  const [targetRdStatus, setTargetRdStatus] = useState<RdStatus>('Prototype');
  const [prototypeOutputInput, setPrototypeOutputInput] = useState<string>('');
  const [rdNotesInput, setRdNotesInput] = useState<string>('');
  const [isSavingRd, setIsSavingRd] = useState<boolean>(false);

  // Individual withdrawal and lifecycle advancement state
  const [isWithdrawing, setIsWithdrawing] = useState<boolean>(false);
  const [selectedNextStage, setSelectedNextStage] = useState<LifecycleStage>('Verified');
  const [stageNotes, setStageNotes] = useState<string>('');
  const [isUpdatingStage, setIsUpdatingStage] = useState<boolean>(false);
  const getSafeReporter = (reportedBy?: string) => {
    // For public visitors, reporter identity strictly appears as "Community Member"
    if (!currentUser || currentUser.role !== 'government') {
      return t.communityMember;
    }
    if (!reportedBy || reportedBy.includes('@') || /[0-9]{7,}/.test(reportedBy) || /^[0-9a-fA-F-]{20,}$/.test(reportedBy)) {
      return t.communityMember;
    }
    if (/citizen/i.test(reportedBy) || /community/i.test(reportedBy) || /reporter/i.test(reportedBy)) {
      return t.communityMember;
    }
    return reportedBy;
  };

  const problem = problems.find((p) => p.id === selectedProblemId) || problems[0];

  useEffect(() => {
    if (problem?.id) {
      setLoadingInnovations(true);
      ApiClient
        .getInnovationsForChallenge(problem.id)
        .then((res) => {
          if (Array.isArray(res)) {
            setInnovations(res);
          }
        })
        .catch((err) => console.error('Failed to load innovations:', err))
        .finally(() => setLoadingInnovations(false));

      setLoadingProposals(true);
      ApiClient
        .getChallengeResearchProposals(problem.id)
        .then((res) => {
          if (Array.isArray(res)) {
            setProposals(res);
          }
        })
        .catch((err) => console.error('Failed to load research proposals:', err))
        .finally(() => setLoadingProposals(false));

      setLoadingNearby(true);
      ApiClient.getNearbyRelatedComplaints(problem.id)
        .then((res) => setNearbyData(res))
        .catch((err) => console.warn('Could not load nearby complaints:', err))
        .finally(() => setLoadingNearby(false));

      setLoadingGeoMedia(true);
      ApiClient.getComplaintGeoMedia(problem.id)
        .then((res) => {
          if (Array.isArray(res)) setGeoMediaList(res);
        })
        .catch((err) => console.warn('Could not load geo media:', err))
        .finally(() => setLoadingGeoMedia(false));
    }
  }, [problem?.id]);

  const handleOpenScientistProposalModal = () => {
    if (!currentUser) {
      setIsLoginModalOpen(true);
      return;
    }
    const isVerified = currentUser.role === 'government' || currentUser.scientistVerificationStatus === 'VERIFIED';
    if (!isVerified) {
      alert('Access Restricted: Only verified scientists can submit research proposals. Your scientist account is currently under review.');
      return;
    }
    setProposalTitle(`Scientific Investigation: ${problem.title}`);
    setProposalAbstract('');
    setProposalMethodology('');
    setProposalExpectedOutcome('');
    setProposalRequiredResources('');
    setProposalTimeline('6 Months');
    setProposalError(null);
    setProposalSuccess(null);
    setShowScientistProposalModal(true);
  };

  const handleScientistProposalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProposalError(null);
    if (!proposalTitle.trim()) { setProposalError('Proposal title is required.'); return; }
    if (!proposalAbstract.trim()) { setProposalError('Executive abstract is required.'); return; }
    if (!proposalMethodology.trim()) { setProposalError('Methodology is required.'); return; }

    setIsSubmittingProposal(true);
    try {
      const created = await ApiClient.submitResearchProposal({
        challengeId: problem.id,
        title: proposalTitle.trim(),
        abstract: proposalAbstract.trim(),
        methodology: proposalMethodology.trim(),
        expectedOutcome: proposalExpectedOutcome.trim() || undefined,
        requiredResources: proposalRequiredResources.trim() || undefined,
        timeline: proposalTimeline.trim() || undefined,
      });
      setProposals((prev) => [created, ...prev]);
      setProposalSuccess('Research proposal successfully submitted for peer & administrative review!');
      confetti({ particleCount: 50, spread: 70 });
      setTimeout(() => {
        setShowScientistProposalModal(false);
      }, 1200);
    } catch (err: any) {
      setProposalError(err.message || 'Failed to submit proposal.');
    } finally {
      setIsSubmittingProposal(false);
    }
  };

  const handleResolutionPhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResolutionPhotoError(null);
    if (!resolutionPhotoUrl.trim()) {
      setResolutionPhotoError('Resolution photo URL is required.');
      return;
    }

    setIsUploadingResolutionPhoto(true);
    try {
      const updated = await ApiClient.uploadResolutionEvidence(
        problem.id,
        resolutionPhotoUrl.trim(),
        resolutionPhotoNotes.trim() || undefined
      );
      if (updated && updated.resolutionPhotos) {
        problem.resolutionPhotos = updated.resolutionPhotos;
      }
      setShowResolutionPhotoModal(false);
      setResolutionPhotoUrl('');
      setResolutionPhotoNotes('');
      confetti({ particleCount: 50, spread: 70 });
    } catch (err: any) {
      setResolutionPhotoError(err.message || 'Failed to upload resolution evidence.');
    } finally {
      setIsUploadingResolutionPhoto(false);
    }
  };

  const handleEscalateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!problem) return;
    setIsEscalating(true);
    setEscalateMessage(null);
    try {
      const res = await ApiClient.escalateChallenge(
        problem.id,
        escalateReason.trim() || 'Manual escalation by authorized officer due to SLA breach or critical emergency.'
      );
      if (res && res.challenge) {
        problem.currentAuthority = res.challenge.currentAuthority;
        problem.currentAuthorityLevel = res.challenge.currentAuthorityLevel;
        problem.escalationLevel = res.challenge.escalationLevel;
        problem.escalationHistory = res.challenge.escalationHistory;
        problem.isEscalated = true;
      }
      setEscalateMessage('Complaint successfully escalated to senior authority in the hierarchy!');
      setTimeout(() => {
        setShowEscalateModal(false);
        setEscalateMessage(null);
        setEscalateReason('');
      }, 1500);
      confetti({ particleCount: 40, spread: 60 });
    } catch (err: any) {
      alert(err.message || 'Failed to escalate complaint');
    } finally {
      setIsEscalating(false);
    }
  };

  if (!problem) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center">
        <p className="text-slate-500">Problem not found.</p>
        <button
          onClick={() => setActiveView('home')}
          className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-lg"
        >
          Return Home
        </button>
      </div>
    );
  }

  const allStages: LifecycleStage[] = [
    'Submitted',
    'Reported',
    'Verified',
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

  const currentStageIndex = allStages.indexOf(problem.status);

  const handleSupportClick = () => {
    const executed = triggerSupportChallenge(problem.id);
    if (executed && !problem.isSupportedByMe) {
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.7 },
      });
    }
  };

  const handleMergeDuplicates = () => {
    if (!problem.aiAnalysis) return;
    if (confirm(`Consolidate ${problem.aiAnalysis.similarProblemsCount || 0} duplicate village reports into ticket ${problem.id}?`)) {
      mergeProblems(problem.id, problem.aiAnalysis.similarProblemIds || []);
      confetti({
        particleCount: 40,
        spread: 60,
      });
    }
  };

  const handlePledgeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedNeedId) {
      pledgeIndustrySupport(problem.id, selectedNeedId, `${pledgePartnerName} (${pledgeAmount})`);
      setShowPledgeModal(false);
      confetti({
        particleCount: 60,
        spread: 80,
      });
    }
  };

  const handleUniversityAccept = (e: React.FormEvent) => {
    e.preventDefault();
    const uniName = (acceptingUniversityName || currentUser?.organization || currentUser?.name || 'Academic Innovation Cell').trim();
    acceptProblemByUniversity(problem.id, uniName, assignedMentor);
    setShowAcceptModal(false);
    confetti({
      particleCount: 60,
      spread: 80,
    });
  };

  const handleAuthorityStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAuthority(true);
    await updateAuthorityStatus(
      problem.id,
      targetAuthorityStatus,
      undefined,
      authorityEvidenceInput.trim() ? [authorityEvidenceInput.trim()] : undefined,
      authorityNotesInput.trim() ? authorityNotesInput.trim() : undefined,
      targetDepartment.trim() ? targetDepartment.trim() : undefined,
      targetAuthority.trim() ? targetAuthority.trim() : undefined
    );
    setIsSavingAuthority(false);
    setShowAuthorityModal(false);
    setAuthorityEvidenceInput('');
    setAuthorityNotesInput('');
    confetti({ particleCount: 50, spread: 70 });
  };

  const handleRdStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingRd(true);
    await updateRdStatus(
      problem.id,
      targetRdStatus,
      prototypeOutputInput.trim() ? prototypeOutputInput.trim() : undefined,
      rdNotesInput.trim() ? rdNotesInput.trim() : undefined
    );
    setIsSavingRd(false);
    setShowRdModal(false);
    setPrototypeOutputInput('');
    setRdNotesInput('');
    confetti({ particleCount: 50, spread: 70 });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-300">
      {/* Back Button & Problem ID Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setActiveView('home')}
          className="inline-flex items-center space-x-2 text-xs font-bold text-slate-600 hover:text-emerald-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backToFeed}</span>
        </button>

        <div className="flex items-center space-x-2">
          {currentUser && (currentUser.role === 'government' || currentUser.role === 'university') ? (
            <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold font-mono">
              ID: {problem.id}
            </span>
          ) : (
            <span className="px-3 py-1 rounded-lg bg-emerald-50 text-[#006837] text-xs font-bold border border-emerald-200">
              {language === 'hi' ? 'सार्वजनिक चुनौती' : language === 'hinglish' ? 'Public Challenge' : 'Public Challenge'}
            </span>
          )}
          <button
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              alert('Tracking link copied to clipboard!');
            }}
            className="p-2 bg-white rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 shadow-2xs transition"
            title="Share problem"
          >
            <Share2 className="w-4 h-4" />
          </button>

          {/* Individual Challenge Withdrawal (Authenticated Only) */}
          {currentUser && (
            <button
              type="button"
              disabled={isWithdrawing}
              onClick={async () => {
                if (
                  confirm(
                    `Are you sure you want to withdraw challenge "${problem.id}"? This will officially withdraw and remove the record from the active registry.`
                  )
                ) {
                  setIsWithdrawing(true);
                  const success = await withdrawChallenge(problem.id);
                  setIsWithdrawing(false);
                  if (success) {
                    alert(`Challenge ${problem.id} has been withdrawn.`);
                    setActiveView('home');
                  } else {
                    alert('Unable to withdraw challenge. Please check network connection.');
                  }
                }
              }}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs border border-red-200 shadow-2xs transition cursor-pointer"
              title={t.withdrawBtn}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isWithdrawing ? t.withdrawingBtn : t.withdrawBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                {problem.category}
              </span>
              <span className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-bold">
                {problem.district}
              </span>
              <span className="px-3 py-1 rounded-lg bg-red-50 text-red-700 text-xs font-bold border border-red-200">
                {problem.priority} Priority
              </span>
              <span className="px-3 py-1 rounded-lg bg-blue-50 text-blue-800 text-xs font-bold border border-blue-200">
                Stage: {problem.status}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 leading-tight">
              {language === 'hi' && problem.titleHi ? problem.titleHi : problem.title}
            </h1>

            <div className="flex items-center text-xs text-slate-500 space-x-4">
              <span className="flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{problem.village}</span>
              </span>
              <span className="flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Reported: {problem.reportedAt}</span>
              </span>
              <span className="hidden sm:inline">
                {language === 'hi' ? 'द्वारा' : 'By'}: {getSafeReporter(problem.reportedBy)}
              </span>
            </div>

            {/* Prominent Problem Summary First */}
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5">
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 text-xs">
                <span className="font-bold text-emerald-950 block text-[11px] uppercase tracking-wider mb-1 flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{t.citizenSummaryLabel}:</span>
                </span>
                <p className="text-slate-800 leading-relaxed text-xs font-medium">
                  {problem.aiAnalysis?.summary || problem.description}
                </p>
              </div>

              {problem.description && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                  <span className="font-bold text-slate-700 block text-[11px] mb-1">
                    {t.describeChallengeOrNeed}:
                  </span>
                  <p className="text-slate-600 leading-relaxed text-xs">
                    {problem.description}
                  </p>
                </div>
              )}

              {/* Geo-Tagged Evidence & Ground Telemetry Card */}
              {((problem.photos && problem.photos.length > 0) || geoMediaList.length > 0 || problem.coordinates) && (
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-emerald-600" />
                      Geo-Tagged Evidence & Location Dossier
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono font-bold border border-emerald-200">
                      WGS-84 VERIFIED
                    </span>
                  </div>

                  {/* Evidence Media Grid */}
                  {((problem.photos && problem.photos.length > 0) || geoMediaList.length > 0) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(geoMediaList.length > 0
                        ? geoMediaList
                        : (problem.photos || (problem as any).evidencePhotos || []).map((img: string, i: number) => ({
                            id: `photo-${i}`,
                            imageUrl: img,
                            latitude: problem.coordinates?.lat || 23.3441,
                            longitude: problem.coordinates?.lng || 85.3096,
                            accuracy: 10,
                            address: `${problem.village ? problem.village + ', ' : ''}${problem.district}, Jharkhand`,
                            capturedAt: problem.reportedAt || '2026-09-14',
                            cameraSource: 'CiviNova Geo Camera',
                          }))
                      ).map((media: any, idx: number) => (
                        <div key={idx} className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 flex flex-col">
                          <div className="relative aspect-video bg-black overflow-hidden flex items-center justify-center">
                            <img
                              src={media.imageUrl}
                              alt="Geo-tagged complaint evidence"
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="p-3 text-xs space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                              <span className="font-mono font-bold text-slate-900 flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-emerald-600" />
                                {media.latitude?.toFixed(4)}, {media.longitude?.toFixed(4)}
                              </span>
                              <span>±{media.accuracy || 10}m</span>
                            </div>
                            <p className="text-[11px] text-slate-700 truncate">
                              {media.address || `${problem.village || ''}, ${problem.district}`}
                            </p>
                            <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-100">
                              <span>{new Date(media.capturedAt).toLocaleDateString('en-IN')}</span>
                              <a
                                href={`https://www.openstreetmap.org/?mlat=${media.latitude}&mlon=${media.longitude}&zoom=16`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-emerald-700 hover:underline font-bold inline-flex items-center gap-0.5"
                              >
                                <span>View Map</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Location Telemetry Coordinates */}
                  <div className="p-3 rounded-xl bg-slate-900 text-white text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-emerald-400" />
                      <span>
                        {problem.village ? `${problem.village}, ` : ''}{problem.district}, Jharkhand
                      </span>
                    </div>
                    <div className="font-mono text-emerald-300 text-[11px]">
                      Lat: {problem.coordinates?.lat || 23.3441}°, Lng: {problem.coordinates?.lng || 85.3096}°
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Action Box: People's Priority Support + Impact Score Gauge */}
          <div className="lg:w-80 shrink-0 bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-5 shadow-lg border border-slate-700 space-y-4">
            {/* Impact Score Radial */}
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
                  AI Calculated
                </span>
                <span className="text-sm font-bold text-white">Societal Impact Score</span>
              </div>
              <div className="flex items-center space-x-1 bg-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-xl border border-emerald-500/30">
                <Flame className="w-4 h-4 text-amber-400" />
                <span className="text-xl font-black">{problem.impactScore}</span>
                <span className="text-xs text-slate-400">/100</span>
              </div>
            </div>

            {/* People's Priority Count */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300 font-medium">Community Backers:</span>
                <span className="font-bold text-emerald-400">
                  {formatSupporters(problem.supporters)} Supporters
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Affects {formatPopulation(problem.affectedPopulation ?? problem.populationImpacted)} citizens across {problem.affectedVillagesCount ?? 1} villages.
              </div>
            </div>

            {/* Support CTA Button */}
            <button
              onClick={handleSupportClick}
              className={`w-full py-3 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center space-x-2 shadow-md cursor-pointer ${
                problem.isSupportedByMe
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-400/40'
                  : 'bg-emerald-500 hover:bg-emerald-600 text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {problem.isSupportedByMe
                  ? t.supported
                  : '+1 Support'}
              </span>
            </button>

            {/* Contribute an Idea CTA Button */}
            <button
              onClick={() => triggerContributeIdea(problem.id)}
              className="w-full py-3 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center space-x-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md cursor-pointer"
            >
              <span>💡</span>
              <span>{t.contributeAnIdeaAction}</span>
            </button>

            <p className="text-[10px] text-slate-400 text-center leading-relaxed">
              💡 {t.supportHelpText}
            </p>
          </div>
        </div>
      </div>

      {/* ======================================================================= */}
      {/* FEATURE 1 & 3: AI/GIS NEARBY RELATED COMPLAINTS & PROBLEM CLUSTERING   */}
      {/* ======================================================================= */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-bold uppercase mb-1">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              <span>AI/GIS Nearby Complaint Clustering</span>
            </div>
            <h3 className="text-lg font-black text-slate-900">
              Nearby Related Grievances in Neighborhood ({nearbyData?.radiusMeters || 500}m Radius)
            </h3>
            <p className="text-xs text-slate-500">
              Complaints within geographic proximity analyzed by Haversine distance, problem category, text similarity, and department compatibility.
            </p>
          </div>

          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 self-start sm:self-auto">
            {loadingNearby ? 'Scanning GIS...' : `${nearbyData?.totalNearby || 0} Nearby Reports`}
          </span>
        </div>

        {loadingNearby ? (
          <div className="py-8 text-center text-xs text-slate-500 flex items-center justify-center space-x-2">
            <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <span>Scanning GIS radius for related neighborhood reports...</span>
          </div>
        ) : !nearbyData || nearbyData.matches.length === 0 ? (
          <div className="p-5 text-center bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-500">
            No other complaints reported within {nearbyData?.radiusMeters || 500} meters in {problem.district}. This complaint stands as an isolated localized incident.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {nearbyData.matches.map((item, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl border transition text-xs space-y-2.5 ${
                  item.isSameProblem
                    ? 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-400'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-900">#{item.complaint.id}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-slate-200 text-slate-700">
                      {item.complaint.category}
                    </span>
                  </div>

                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    item.isSameProblem
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}>
                    {item.isSameProblem ? 'Related Problem Cluster' : 'Distinct Problem (Separate)'}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 leading-snug">{item.complaint.title}</h4>
                  <p className="text-slate-600 text-[11px] line-clamp-2 mt-0.5">{item.complaint.description}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60 text-[11px] text-slate-500">
                  <div className="flex items-center space-x-3">
                    <span className="flex items-center space-x-1 font-semibold text-slate-700">
                      <MapPin className="w-3 h-3 text-rose-500" />
                      <span>{item.distanceMeters}m away</span>
                    </span>
                    <span>Similarity: <strong className="text-slate-800">{item.similarityScore}%</strong></span>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedProblemId(item.complaint.id);
                      setActiveView('problem-detail');
                    }}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 text-indigo-600 font-bold rounded-lg border border-slate-200 transition flex items-center space-x-1 cursor-pointer"
                  >
                    <span>Inspect</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                {item.reasons && item.reasons.length > 0 && (
                  <div className="text-[10px] text-slate-500 bg-white/70 p-1.5 rounded-lg border border-slate-200/50">
                    🔍 AI Reasoning: {item.reasons.join(' • ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ======================================================================= */}
      {/* DUAL-TRACK RESOLUTION WORKFLOW (AUTHORITY TRACK + UNIVERSITY R&D TRACK) */}
      {/* ======================================================================= */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{t.dualTrackAllocationBadge}</span>
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              {t.twoPathsHeading}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs bg-amber-50 text-amber-900 font-bold px-3 py-1 rounded-full border border-amber-200">
              Track 1: {t.groundActionTitle}
            </span>
            <span className="text-xs bg-blue-50 text-blue-900 font-bold px-3 py-1 rounded-full border border-blue-200">
              Track 2: {t.innovationRdTitle}
            </span>
          </div>
        </div>

        {/* 6. CITIZEN RESOLUTION VERIFICATION CARD (Spec Section 6) */}
        {((problem.status as string) === 'Resolution Submitted' || (problem.authorityStatus as string) === 'Resolution Submitted' || problem.authorityStatus === 'Resolved') && (
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-400 text-emerald-950 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <h4 className="font-black text-sm sm:text-base text-emerald-900">
                  Citizen Verification: Has This Civic Issue Been Satisfactorily Resolved?
                </h4>
              </div>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-200 text-emerald-900 border border-emerald-300">
                Awaiting Citizen Confirmation
              </span>
            </div>

            <p className="text-xs text-emerald-900/90 leading-relaxed">
              The assigned department officer has submitted official resolution proof. Please review the after-repair photo below and confirm whether the problem is fully resolved on the ground.
            </p>

            {problem.resolutionNotes && (
              <div className="p-3 rounded-xl bg-white/90 border border-emerald-200 text-xs text-slate-800 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-emerald-900">
                  <span>Officer Resolution Report:</span>
                  <span className="font-normal text-slate-500">{problem.resolutionTimestamp ? new Date(problem.resolutionTimestamp).toLocaleString() : 'Recent'}</span>
                </div>
                <p className="italic text-slate-700">{problem.resolutionNotes}</p>
                {problem.resolutionSubmittedBy && (
                  <span className="text-[10px] text-emerald-700 font-semibold block pt-0.5">
                    Submitted by: {problem.resolutionSubmittedBy}
                  </span>
                )}
              </div>
            )}

            {problem.reopenCount && problem.reopenCount > 0 ? (
              <div className="text-[11px] text-amber-900 font-semibold bg-amber-50 p-2.5 rounded-xl border border-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Previously reopened {problem.reopenCount} time(s). Maximum of 3 reopen requests allowed before mandatory administrative supervisor escalation.</span>
              </div>
            ) : null}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await ApiClient.verifyComplaintResolution(problem.id, 'CONFIRM', 'Confirmed resolved by citizen.');
                    if (res && res.challenge) {
                      Object.assign(problem, res.challenge);
                      confetti({ particleCount: 70, spread: 70 });
                      alert('Resolution confirmed! Thank you for validating your community challenge.');
                    }
                  } catch (e: any) {
                    alert(e.message || 'Failed to verify resolution');
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs shadow-sm transition flex items-center space-x-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>[ Confirm Resolution ]</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const feedback = prompt('Please describe why the issue is not resolved on the ground:');
                  if (!feedback || !feedback.trim()) return;
                  try {
                    const res = await ApiClient.verifyComplaintResolution(problem.id, 'REOPEN', feedback.trim());
                    if (res && res.challenge) {
                      Object.assign(problem, res.challenge);
                      alert(res.message || 'Complaint reopened and routed back for further ground action.');
                    }
                  } catch (e: any) {
                    alert(e.message || 'Failed to reopen complaint');
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition flex items-center space-x-1.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>[ Not Resolved / Reopen ]</span>
              </button>
            </div>
          </div>
        )}

        {/* 8. MULTI-ISSUE HIERARCHICAL STATUS TREE (Spec Section 8) */}
        {(problem.multiIssue || (problem.tasks && problem.tasks.length > 0) || (problem.secondaryTasks && problem.secondaryTasks.length > 0)) && (
          <div className="p-4 sm:p-5 rounded-3xl bg-purple-50/70 border-2 border-purple-200 text-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Layers className="w-4 h-4 text-purple-700" />
                <span className="font-black text-sm text-purple-900">
                  Multi-Issue Coordination Tree & Department Tasks
                </span>
              </div>
              <span className="text-[10px] font-bold bg-purple-200 text-purple-900 px-2.5 py-0.5 rounded-full">
                Multi-Department Dispatch
              </span>
            </div>

            <div className="font-mono text-[11px] text-slate-800 bg-white p-3.5 rounded-2xl border border-purple-200 space-y-2">
              <div className="font-black text-purple-950 flex items-center justify-between border-b border-purple-100 pb-1.5">
                <span>Overall Complaint: #{problem.id}</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-sans font-bold">
                  Overall Status: {problem.status}
                </span>
              </div>
              <div className="pl-3 border-l-2 border-purple-300 ml-1 space-y-2.5 pt-1">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">├── 🏛️ Primary: {problem.assignedDepartment || problem.category}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-sans ${
                      problem.authorityStatus === 'Resolved' || problem.authorityStatus === 'Verified'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {problem.authorityStatus || problem.status}
                    </span>
                  </div>
                  <div className="text-slate-500 pl-4 text-[10px]">Work: {problem.title}</div>
                </div>

                {((problem.tasks && problem.tasks.length > 0 ? problem.tasks : problem.secondaryTasks) || []).map((st: any, idx: number, arr: any[]) => {
                  const isLast = idx === arr.length - 1;
                  return (
                    <div key={idx}>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">
                          {isLast ? '└──' : '├──'} ⚡ Sub-Task: {st.departmentName || st.departmentId} ({st.subcategory || st.title})
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-sans ${
                          st.status === 'Resolved' || st.status === 'RESOLVED' || st.status === 'COMPLETED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {st.status || 'ASSIGNED'}
                        </span>
                      </div>
                      <div className="text-slate-500 pl-4 text-[10px]">
                        {st.assignedEmployeeName ? `Assigned Officer: ${st.assignedEmployeeName}` : 'Department Queue Dispatch'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 9 & 10. COLLABORATION CANDIDATE & RECURRING PROBLEM BADGE (Spec Section 9 & 10) */}
        {(problem.collaborationCandidate || problem.isRecurring) && (
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-indigo-200 text-xs space-y-3 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span className="font-black text-sm text-indigo-950">
                  🔬 Multi-Stakeholder Collaboration Candidate (High Complexity / Recurring Issue)
                </span>
              </div>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-300">
                Recommended Bridge
              </span>
            </div>

            <p className="text-indigo-900/90 leading-relaxed">
              {problem.collaborationReason ||
                `Identified as a recurring civic bottleneck (${problem.recurringCount || 'multiple'} reports in ${problem.district || 'this locality'}). Recommended for simultaneous physical repair and scalable innovation research.`}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div className="p-2.5 rounded-xl bg-white border border-indigo-100 text-center shadow-2xs">
                <span className="block text-lg">🏛️</span>
                <span className="font-bold text-[11px] text-slate-900 block mt-0.5">Government</span>
                <span className="text-[10px] text-slate-500 line-clamp-1">{problem.assignedDepartment || 'Statutory Department'}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-indigo-100 text-center shadow-2xs">
                <span className="block text-lg">🎓</span>
                <span className="font-bold text-[11px] text-slate-900 block mt-0.5">University R&D</span>
                <span className="text-[10px] text-slate-500 line-clamp-1">{problem.assignedUniversity || 'Civil / Environmental Labs'}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-indigo-100 text-center shadow-2xs">
                <span className="block text-lg">🧪</span>
                <span className="font-bold text-[11px] text-slate-900 block mt-0.5">Scientist / Expert</span>
                <span className="text-[10px] text-slate-500 line-clamp-1">Technical Deep Analysis</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-indigo-100 text-center shadow-2xs">
                <span className="block text-lg">🏭</span>
                <span className="font-bold text-[11px] text-slate-900 block mt-0.5">Industry Partner</span>
                <span className="text-[10px] text-slate-500 line-clamp-1">Deployment & CSR</span>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* SECTION 1: 🏛️ GROUND IMPLEMENTATION */}
          <div className="bg-white rounded-3xl border-2 border-amber-200/80 shadow-sm p-6 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-50 rounded-bl-full -z-0 pointer-events-none"></div>

            <div className="relative z-10 space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-800 shrink-0 font-bold">
                    🏛️
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900">
                      {t.groundImplementationHeading}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      {t.groundTrackSub}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                    problem.isPhysicalCivicIssue !== false
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}>
                    {problem.isPhysicalCivicIssue !== false ? t.mandatoryPhysicalAction : t.optionalGroundTrack}
                  </span>
                  {problem.authorityDepartment && (
                    <span className="text-[11px] text-slate-500 font-medium truncate max-w-[200px]">
                      {problem.authorityDepartment}
                    </span>
                  )}
                </div>
              </div>

              {/* Body Fields */}
              <div className="space-y-4 text-xs">
                {/* Government Hierarchy Tier & Geographic Routing */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      🏛️ Statutory Hierarchy & Holding Officer
                    </span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                      problem.currentAuthorityLevel === 'state' ? 'bg-purple-100 text-purple-900 border-purple-300' :
                      problem.currentAuthorityLevel === 'district' ? 'bg-rose-100 text-rose-900 border-rose-300' :
                      problem.currentAuthorityLevel === 'subdivision' ? 'bg-amber-100 text-amber-900 border-amber-300' :
                      'bg-emerald-100 text-emerald-900 border-emerald-300'
                    }`}>
                      {problem.currentAuthorityLevel === 'state' ? 'Level 3: State Apex Directorate' :
                       problem.currentAuthorityLevel === 'district' ? 'Level 2: DC / District Authority' :
                       problem.currentAuthorityLevel === 'subdivision' ? 'Level 1: SDO / Subdivision Authority' :
                       'Level 0: Local Field Unit (Lowest Authority)'}
                    </span>
                  </div>

                  <div className="text-sm font-black text-slate-900 flex items-center space-x-1.5">
                    <Building className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      {problem.currentAuthority || problem.assignedAuthority ||
                        (problem.category === 'Roads & Transport'
                          ? 'Road Construction Department (RCD) & Ranchi Municipal Corporation (RMC)'
                          : 'District Administration & Relevant Statutory Authority')}
                    </span>
                  </div>

                  {/* Geographic Routing Chain */}
                  <div className="p-2 rounded-xl bg-white border border-slate-200 text-[11px] text-slate-600 flex flex-wrap items-center gap-1.5 font-medium">
                    <span className="text-slate-400 font-bold">Routing:</span>
                    <span className="font-bold text-slate-800">Jharkhand</span>
                    <span className="text-slate-400">→</span>
                    <span className="font-bold text-slate-800">{problem.assignedDistrict || problem.district}</span>
                    <span className="text-slate-400">→</span>
                    <span className="font-bold text-slate-800">{problem.assignedSubdivision || problem.subdivision || 'Subdivision Unit'}</span>
                    <span className="text-slate-400">→</span>
                    <span className="font-bold text-slate-800">{problem.assignedBlock || problem.village || 'Block Unit'}</span>
                    <span className="text-slate-400">→</span>
                    <span className="font-bold text-amber-800">{problem.assignedDepartment || problem.authorityDepartment || 'Statutory Dept'}</span>
                  </div>
                </div>

                {/* SLA Deadline & Escalation Alert */}
                <div className={`p-3 rounded-xl border ${
                  problem.isEscalated
                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                    : (problem.authorityStatus !== 'Resolved' && problem.authorityStatus !== 'Verified' && problem.slaDeadline && new Date(problem.slaDeadline).getTime() < Date.now())
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>SLA Enforcement & Auto-Escalation:</span>
                    </span>
                    <span className="font-black text-[11px]">
                      {problem.isEscalated
                        ? `🚨 Escalated (Tier ${problem.escalationLevel ?? 1})`
                        : (problem.authorityStatus !== 'Resolved' && problem.authorityStatus !== 'Verified' && problem.slaDeadline && new Date(problem.slaDeadline).getTime() < Date.now())
                        ? '⚠️ SLA Breached (Pending Senior Action)'
                        : '⏱️ SLA Active'}
                    </span>
                  </div>
                  <div className="text-[11px]">
                    SLA Deadline: <strong>{problem.slaDeadline ? new Date(problem.slaDeadline).toLocaleString() : 'Within 48-72 hours SLA'}</strong>
                  </div>
                </div>

                {/* Action Required */}
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    {t.actionRequiredLabel}
                  </span>
                  <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 text-amber-950 font-medium leading-relaxed">
                    <div className="flex items-start space-x-2">
                      <Hammer className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        {problem.authorityActionRequired ||
                          'Execute physical on-site restoration, structural leveling, and hazardous defect remediation on ground.'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Authority Status & Expected Resolution */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      {t.statusLabel}
                    </span>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-black border ${
                        (problem.authorityStatus || 'Assigned') === 'Resolved' || (problem.authorityStatus || 'Assigned') === 'Verified'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : (problem.authorityStatus || 'Assigned') === 'Work In Progress'
                          ? 'bg-purple-100 text-purple-800 border-purple-300'
                          : (problem.authorityStatus || 'Assigned') === 'Acknowledged'
                          ? 'bg-blue-100 text-blue-800 border-blue-300'
                          : 'bg-amber-100 text-amber-800 border-amber-300'
                      }`}>
                        {problem.authorityStatus || 'Assigned'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      {t.expectedResolutionLabel}
                    </span>
                    <div className="flex items-center space-x-1.5 text-slate-800 font-bold">
                      <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">
                        {problem.authorityExpectedResolution || 'Within 48-72 hours SLA'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Permanent Escalation History Audit Log */}
                {problem.escalationHistory && problem.escalationHistory.length > 0 && (
                  <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200 text-xs space-y-2">
                    <span className="text-[10px] font-bold text-rose-900 uppercase tracking-wider block">
                      📜 Statutory Escalation Audit Trail ({problem.escalationHistory.length} events)
                    </span>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {problem.escalationHistory.map((esc, idx) => (
                        <div key={esc.id || idx} className="p-2 rounded-lg bg-white border border-rose-100 text-[11px] space-y-0.5 shadow-2xs">
                          <div className="flex items-center justify-between text-rose-800 font-bold">
                            <span>Tier {esc.fromLevel ?? 0} ({esc.fromAuthority}) → Tier {esc.toLevel} ({esc.toAuthority})</span>
                            <span className="text-[10px] text-slate-400 font-normal">{new Date(esc.escalatedAt).toLocaleString()}</span>
                          </div>
                          <p className="text-slate-600">{esc.reason}</p>
                          <div className="text-[10px] text-slate-400 font-mono">Trigger: {esc.triggeredBy}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* DUAL BEFORE / AFTER EVIDENCE COMPARISON */}
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                    📷 Resolution Evidence Comparison (BEFORE vs AFTER)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Before Photo */}
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                        📷 BEFORE (Original Citizen Photo)
                      </span>
                      {problem.evidencePhotos?.[0] || problem.imageUrl ? (
                        <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-100 aspect-video relative group">
                          <img
                            src={problem.evidencePhotos?.[0] || problem.imageUrl}
                            alt="Citizen Before Evidence"
                            className="w-full h-full object-cover"
                          />
                          <a
                            href={problem.evidencePhotos?.[0] || problem.imageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition text-[10px] font-bold space-x-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>View Full</span>
                          </a>
                        </div>
                      ) : (
                        <div className="p-3 bg-white rounded border border-dashed border-slate-200 text-center text-slate-400 text-[11px]">
                          No citizen photo attached.
                        </div>
                      )}
                    </div>

                    {/* After Photo */}
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-emerald-200">
                      <span className="text-[10px] font-bold text-emerald-700 uppercase block mb-1">
                        ✅ AFTER (Official Resolution Evidence)
                      </span>
                      {problem.resolutionPhotos && problem.resolutionPhotos.length > 0 ? (
                        <div className="rounded-lg overflow-hidden border border-emerald-200 bg-slate-100 aspect-video relative group">
                          <img
                            src={typeof problem.resolutionPhotos[0] === 'string' ? problem.resolutionPhotos[0] : problem.resolutionPhotos[0].url}
                            alt="Official After Evidence"
                            className="w-full h-full object-cover"
                          />
                          <a
                            href={typeof problem.resolutionPhotos[0] === 'string' ? problem.resolutionPhotos[0] : problem.resolutionPhotos[0].url}
                            target="_blank"
                            rel="noreferrer"
                            className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition text-[10px] font-bold space-x-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>View Full</span>
                          </a>
                        </div>
                      ) : (
                        <div className="p-3 bg-white rounded border border-dashed border-emerald-200 text-center text-slate-400 text-[11px]">
                          Resolution evidence photo not uploaded yet.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions for Government Officers */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 relative z-10">
              <span className="text-[11px] text-slate-500">
                Ground Execution Authority: <strong>{problem.currentAuthorityLevel ? `Level ${problem.escalationLevel ?? 0} (${problem.currentAuthorityLevel})` : 'Active'}</strong>
              </span>
              {currentUser && currentUser.role === 'government' && (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowResolutionPhotoModal(true)}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition flex items-center space-x-1 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Upload AFTER Photo</span>
                  </button>
                  {problem.currentAuthorityLevel !== 'state' && problem.authorityStatus !== 'Resolved' && problem.authorityStatus !== 'Verified' && (
                    <button
                      type="button"
                      onClick={() => setShowEscalateModal(true)}
                      className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition flex items-center space-x-1 cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Escalate to Senior</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setTargetAuthorityStatus(problem.authorityStatus || 'Assigned');
                      setTargetDepartment(problem.assignedDepartment || problem.authorityDepartment || 'Roads & Transport / PWD (Road Construction Department & RMC)');
                      setTargetAuthority(problem.currentAuthority || problem.assignedAuthority || '');
                      setAuthorityNotesInput('Department assignment reviewed and confirmed by authorized officer.');
                      setShowAuthorityModal(true);
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition flex items-center space-x-1 cursor-pointer"
                  >
                    <Building className="w-3.5 h-3.5 text-amber-400" />
                    <span>Assign / Confirm Dept</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetAuthorityStatus(problem.authorityStatus || 'Work In Progress');
                      setTargetDepartment(problem.assignedDepartment || problem.authorityDepartment || '');
                      setTargetAuthority(problem.currentAuthority || problem.assignedAuthority || '');
                      setShowAuthorityModal(true);
                    }}
                    className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition flex items-center space-x-1 cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>{t.updateGroundStatusBtn}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 2: 🎓 R&D / INNOVATION */}
          <div className="bg-white rounded-3xl border-2 border-blue-200/80 shadow-sm p-6 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-bl-full -z-0 pointer-events-none"></div>

            <div className="relative z-10 space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-800 shrink-0 font-bold">
                    🎓
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900">
                      {t.innovationRdHeading}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      {t.universityTrackSub}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                    problem.isRdSolutionUseful !== false
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}>
                    {problem.isRdSolutionUseful !== false ? t.rdUseful : t.rdNotRequired}
                  </span>
                  <span className="text-[11px] text-blue-700 font-bold">
                    Software, Hardware, or AI
                  </span>
                </div>
              </div>

              {/* Body Fields */}
              <div className="space-y-4 text-xs">
                {/* Suggested University / Lab */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    {t.universityLabLabel}
                  </span>
                  <div className="text-sm font-black text-slate-900 flex items-center space-x-1.5">
                    <GraduationCap className="w-4 h-4 text-blue-700 shrink-0" />
                    <span>
                      {problem.suggestedUniversity ||
                        problem.assignedUniversity ||
                        (problem.solutionMatches && problem.solutionMatches[0]?.universityName) ||
                        'BIT Mesra (Civil Eng & AI Innovation Lab)'}
                    </span>
                  </div>
                </div>

                {/* Required Expertise */}
                <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                  <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wider block mb-1">
                    {t.requiredExpertiseLabel}
                  </span>
                  <div className="text-xs font-semibold text-blue-950 flex items-center space-x-1.5">
                    <FlaskConical className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                    <span>
                      {problem.requiredLabExpertise ||
                        (problem.requiredExpertise && problem.requiredExpertise.join(', ')) ||
                        (problem.aiAnalysis?.recommendedDepartments &&
                          problem.aiAnalysis.recommendedDepartments.join(', ')) ||
                        'AI Vision, Pothole Telemetry & IoT Sensor Telemetry'}
                    </span>
                  </div>
                </div>

                {/* Suggested Technology Solution */}
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                    {t.suggestedTechnologyLabel}
                  </span>
                  {problem.isRdSolutionUseful === false ? (
                    <p className="text-slate-400 text-xs italic">{t.rdNotRequired}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {(problem.suggestedTechnologySolutions && problem.suggestedTechnologySolutions.length > 0
                        ? problem.suggestedTechnologySolutions
                        : problem.aiAnalysis?.suggestedSolutionAreas || [
                            'AI Computer Vision Pothole Detection',
                            'Road-Condition Mapping & Heatmap',
                            'Geo-tagged Road Defect Telemetry',
                            'Predictive Road Decay Maintenance',
                          ]
                      ).map((tech, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 text-[11px] font-semibold border border-blue-200/80"
                        >
                          <Code2 className="w-3 h-3 text-blue-600" />
                          <span>{tech}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* R&D Status & Prototype Output */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      {t.rdStatusLabel}
                    </span>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-black border ${
                        (problem.rdStatus || 'Matched') === 'Deployed'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : (problem.rdStatus || 'Matched') === 'Prototype' || (problem.rdStatus || 'Matched') === 'Testing'
                          ? 'bg-purple-100 text-purple-800 border-purple-300'
                          : (problem.rdStatus || 'Matched') === 'Team Formed'
                          ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                          : 'bg-blue-100 text-blue-800 border-blue-300'
                      }`}>
                        {problem.rdStatus || 'Matched'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      {t.prototypeOutputLabel}
                    </span>
                    <div className="text-slate-800 font-bold text-xs truncate">
                      {problem.prototypeResearchOutput || (problem.isRdSolutionUseful === false ? t.rdNotRequired : 'Architecture & Prototype Design under development')}
                    </div>
                  </div>
                </div>

                {/* National Student & University Innovation CTA Card */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50/60 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-200/80 dark:border-blue-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>💡</span>
                      <span>{t.contributeIdea}</span>
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {t.allIndiaStudentNotice}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerContributeIdea(problem.id)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center space-x-1.5 shrink-0 cursor-pointer"
                  >
                    <span>💡</span>
                    <span>{t.contributeIdea}</span>
                  </button>
                </div>

                {/* Contributed Innovations List */}
                {innovations.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        {t.submittedInnovationsHeading} ({innovations.length})
                      </span>
                      <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Verified AI Reviews
                      </span>
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {innovations.map((inv) => (
                        <div key={inv.id} className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1.5 shadow-2xs">
                          <div className="flex items-start justify-between gap-2">
                            <h5 className="font-bold text-slate-900 leading-snug">{inv.title}</h5>
                            {(inv.aiAnalysis?.aiMatchScore !== undefined || inv.aiAnalysis?.matchScore !== undefined || inv.aiMatchScore !== undefined) && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 shrink-0">
                                AI Match: {inv.aiAnalysis?.aiMatchScore ?? inv.aiAnalysis?.matchScore ?? inv.aiMatchScore}%
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600 text-[11px] line-clamp-2 leading-relaxed">
                            {inv.proposedSolution}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100 text-[11px] text-slate-500">
                            <span>
                              By: <strong>{inv.authorName}</strong> ({inv.authorInstitution || 'Student Innovator'}, {inv.authorState || 'India'})
                            </span>
                            <div className="flex items-center gap-2">
                              {inv.prototypeUrl && (
                                <a
                                  href={inv.prototypeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 hover:underline flex items-center space-x-1 font-semibold"
                                >
                                  <span>Prototype/Code</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              {currentUser?.role === 'industry' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedNeedId(null);
                                    setPledgePartnerName(currentUser?.organization || currentUser?.name || 'Industry Partner');
                                    setPledgeAmount('CSR Tech & Pilot Partnership');
                                    setShowPledgeModal(true);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] transition cursor-pointer flex items-center gap-1"
                                >
                                  <Building className="w-3 h-3" />
                                  <span>{t.offerIndustryPartnership || 'Offer Industry Partnership'}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setSelectedAssessmentId(selectedAssessmentId === inv.id ? null : inv.id)}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-[10px] transition cursor-pointer flex items-center gap-1"
                              >
                                <Sparkles className="w-3 h-3 text-indigo-600" />
                                <span>{selectedAssessmentId === inv.id ? 'Hide AI Assessment' : 'AI 12-Criteria Assessment'}</span>
                              </button>
                            </div>
                          </div>

                          {selectedAssessmentId === inv.id && (
                            <div className="pt-3 border-t border-slate-100">
                              <IdeaAssessmentCard
                                innovationId={inv.id}
                                onOpenProblem={(pid) => {
                                  setSelectedProblemId(pid);
                                  setActiveView('problem-detail');
                                }}
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 relative z-10">
              <span className="text-[11px] text-slate-500">
                Academic Role: <strong>Software, Hardware & AI Innovation</strong>
              </span>
              {currentUser && (currentUser.role === 'government' || currentUser.role === 'university') && (
                <button
                  type="button"
                  onClick={() => {
                    setTargetRdStatus(problem.rdStatus || 'Prototype');
                    setPrototypeOutputInput(problem.prototypeResearchOutput || '');
                    setShowRdModal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.updateRdStatusBtn}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 3: 🔬 VERIFIED SCIENTIST & RESEARCH LAB R&D TRACK (When Eligible) */}
        {(problem.isScientistRdEligible || (problem.requiredResearchExpertise && problem.requiredResearchExpertise.length > 0)) && (
          <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-emerald-950/90 text-white rounded-3xl border-2 border-emerald-500/30 p-6 sm:p-8 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <FlaskConical className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg sm:text-xl font-black text-white">
                        Specialized Scientific R&D Track
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-900/60 text-emerald-300 border border-emerald-500/40">
                        {problem.scientistRdStatus || 'R&D Opportunity Open'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Peer-reviewed research and specialized laboratory investigation track for complex environmental, toxicological, and civic health challenges.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOpenScientistProposalModal}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-950/40 transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>Submit Scientific Proposal</span>
                </button>
              </div>

              {/* Scientific Guidance Recommendation */}
              {problem.scientistRdRecommendation && (
                <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs leading-relaxed space-y-1">
                  <span className="font-bold text-emerald-400 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Scientific R&D Routing Assessment:
                  </span>
                  <p>{problem.scientistRdRecommendation}</p>
                </div>
              )}

              {/* Required Research Expertise Tags */}
              {problem.requiredResearchExpertise && problem.requiredResearchExpertise.length > 0 && (
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                    Required Scientific Disciplines & Lab Capabilities:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {problem.requiredResearchExpertise.map((exp, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 rounded-xl bg-slate-800/90 text-cyan-300 text-xs font-semibold border border-slate-700 shadow-2xs"
                      >
                        🔬 {exp}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Submitted Proposals Section */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Submitted Scientific Proposals ({proposals.length})
                  </span>
                </div>

                {proposals.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {proposals.map((prop) => (
                      <div
                        key={prop.id}
                        className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-bold text-white block text-sm">{prop.title}</span>
                            <span className="text-slate-400 text-[11px]">
                              By: <strong className="text-emerald-300">{prop.scientistName}</strong> ({prop.scientistInstitution || 'Research Centre'})
                            </span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-500/30">
                            {prop.status}
                          </span>
                        </div>
                        <p className="text-slate-300 text-xs line-clamp-2">{prop.abstract}</p>
                        <div className="pt-1 text-[11px] text-slate-500 flex items-center justify-between border-t border-slate-800">
                          <span>Timeline: {prop.timeline || '6 Months'}</span>
                          <span className="font-mono text-slate-400">{prop.id}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-slate-900/50 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                    No scientific proposals submitted yet. Verified researchers and faculty investigators can initiate proposals.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 10-Stage Visual Project Lifecycle Timeline */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Transparent Project Journey
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              10-Stage Solution Lifecycle
            </h2>
          </div>
          <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-full font-semibold border border-slate-200">
            Current: Stage {currentStageIndex + 1} of 10 ({problem.status})
          </span>
        </div>

        {/* Stepper Horizontal Scroll */}
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[850px] flex items-center justify-between relative">
            <div className="absolute top-1/2 -translate-y-1/2 left-4 right-4 h-1 bg-slate-200 -z-0">
              <div
                className="h-full bg-emerald-600 transition-all duration-500"
                style={{
                  width: `${(currentStageIndex / (allStages.length - 1)) * 100}%`,
                }}
              ></div>
            </div>

            {allStages.map((stage, idx) => {
              const isPast = idx < currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              return (
                <div key={stage} className="relative z-10 flex flex-col items-center select-none text-center">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition shadow-xs ${
                      isCurrent
                        ? 'bg-emerald-600 text-white ring-4 ring-emerald-100 scale-110'
                        : isPast
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white border-2 border-slate-300 text-slate-400'
                    }`}
                  >
                    {isPast ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                  </div>
                  <span
                    className={`text-[10px] mt-2 font-bold max-w-[70px] leading-tight ${
                      isCurrent ? 'text-emerald-700' : isPast ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    {stage}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Milestone Audit Updates Feed */}
        <div className="mt-6 pt-4 border-t border-slate-100">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-3">
            Lifecycle Audit Log & Updates:
          </span>
          <div className="space-y-2">
            {(problem.timelineUpdates || []).map((update, idx) => (
              <div
                key={idx}
                className="flex items-start space-x-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
              >
                <div className="w-2 h-2 rounded-full bg-emerald-600 mt-1.5 shrink-0"></div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {update.stage} — <span className="text-slate-600 font-medium">{update.actor}</span>
                    </span>
                    <span className="text-slate-400 text-[11px] font-mono">{update.date}</span>
                  </div>
                  <p className="text-slate-600 mt-1">{update.notes}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Authorized Lifecycle Advancement Control (Only for Authorized Staff) */}
          {currentUser && (currentUser.role === 'government' || currentUser.role === 'university') && (
            <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center space-x-2 mb-2">
                <ShieldCheck className="w-4 h-4 text-[#006837]" />
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  {t.updateStageBtn}
                </span>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setIsUpdatingStage(true);
                  const actorName = currentUser
                    ? `${currentUser.name} (${
                        role === 'university'
                          ? 'University R&D'
                          : role === 'government'
                          ? 'State Authority'
                          : 'Citizen'
                      })`
                    : 'State Authority';
                  const note =
                    stageNotes.trim() ||
                    `Milestone recorded: stage transitioned to ${selectedNextStage}.`;
                  await advanceLifecycle(problem.id, selectedNextStage, actorName, note);
                  setStageNotes('');
                  setIsUpdatingStage(false);
                  confetti({ particleCount: 40, spread: 60 });
                }}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 text-xs"
              >
                <select
                  value={selectedNextStage}
                  onChange={(e) => setSelectedNextStage(e.target.value as LifecycleStage)}
                  className="p-2 bg-white rounded-lg border border-slate-300 font-semibold text-slate-800 focus:border-[#006837] focus:ring-1 focus:ring-[#006837]"
                >
                  {allStages.map((st) => (
                    <option key={st} value={st}>
                      Stage: {st}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={stageNotes}
                  onChange={(e) => setStageNotes(e.target.value)}
                  placeholder={t.stageNotesPlaceholder}
                  className="flex-1 p-2 bg-white rounded-lg border border-slate-300 placeholder-slate-400 focus:border-[#006837] focus:ring-1 focus:ring-[#006837]"
                />

                <button
                  type="submit"
                  disabled={isUpdatingStage}
                  className="px-4 py-2 rounded-lg bg-[#006837] hover:bg-[#00522c] text-white font-bold transition flex items-center justify-center space-x-1 cursor-pointer shrink-0"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isUpdatingStage ? t.savingBtn : t.updateStageBtn}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Two Column Layout: Left Column (AI Diagnosis) & Right Column (AI Solution Match & Industry) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT COLUMN: AI Deep Analysis & Evidence (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* AI Diagnosis Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <Cpu className="w-5 h-5 text-cyan-600" />
                <h3 className="text-base font-bold text-slate-900">
                  CIVINOVA AI Problem Analysis
                </h3>
              </div>
              <span className="text-xs bg-cyan-50 text-cyan-800 font-bold px-2.5 py-1 rounded-lg border border-cyan-200">
                NLP & Multilingual Engine
              </span>
            </div>

            {/* AI Summary */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed mb-5">
              <span className="font-bold text-slate-900 block mb-1">
                Concise Problem Summary:
              </span>
              {problem.aiAnalysis?.summary || problem.description}
            </div>

            {/* Possible Root Causes */}
            <div className="space-y-3 mb-6">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                Probable Root Causes (AI Diagnosed):
              </span>
              {(problem.aiAnalysis?.rootCauses || []).map((rc, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-white border border-slate-200 text-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-slate-800">{rc.cause}</span>
                    <span className="font-bold text-emerald-700 font-mono">
                      {Math.round(rc.probability * 100)}% Confidence
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full"
                      style={{ width: `${rc.probability * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>

            {/* Deduplication & Merge Duplicate Reports Engine */}
            {problem.aiAnalysis && (problem.aiAnalysis.similarProblemsCount ?? 0) > 0 && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 mb-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">
                        Similar Problems Detected Nearby ({problem.aiAnalysis.similarProblemsCount} Reports)
                      </span>
                      <p className="text-amber-800 mt-0.5">
                        This problem is identical to issues reported in neighbouring villages. Consolidating them increases civic priority without spamming.
                      </p>
                    </div>
                  </div>

                  {currentUser && currentUser.role === 'government' && (
                    <button
                      type="button"
                      onClick={handleMergeDuplicates}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 transition"
                    >
                      Merge Reports
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Suggested Solution Technological Areas */}
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-2">
                Suggested Solution Directions (AI Recommendations):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(problem.aiAnalysis?.suggestedSolutionAreas || []).map((area, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 flex items-center space-x-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0"></span>
                    <span>{area}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* BEFORE / AFTER OFFICIAL RESOLUTION EVIDENCE GALLERY */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Camera className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-lg font-black text-slate-900">
                    Official Verification Gallery (Before & After)
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Transparent statutory evidence comparing citizen-reported problem state against official post-resolution ground verification.
                </p>
              </div>

              {currentUser && (currentUser.role === 'government' || currentUser.role === 'university' || currentUser.role === 'industry' || currentUser.role === 'scientist') && (
                <button
                  type="button"
                  onClick={() => {
                    setResolutionPhotoUrl('');
                    setResolutionPhotoNotes('');
                    setResolutionPhotoError(null);
                    setShowResolutionPhotoModal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Upload Resolution Evidence</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* BEFORE EVIDENCE (Citizen Field Report) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    📸 BEFORE (Citizen Field Report)
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Reported: {problem.reportedAt}
                  </span>
                </div>

                {(problem.evidencePhotos && problem.evidencePhotos.length > 0) || (problem.attachments && problem.attachments.length > 0) ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[...(problem.evidencePhotos || []), ...(problem.attachments || [])].map((photo, idx) => (
                      <div key={idx} className="rounded-2xl overflow-hidden border border-slate-200 h-48 bg-slate-100 relative group">
                        <img
                          src={photo}
                          alt="Citizen Report Evidence"
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        <span className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur-xs">
                          Citizen Photo #{idx + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-48 rounded-2xl bg-slate-50 border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 text-xs p-4 text-center space-y-1">
                    <Camera className="w-6 h-6 text-slate-300" />
                    <p className="font-semibold text-slate-500">Citizen text report registered without initial image.</p>
                    <p className="text-[11px]">Ground location geo-coordinates verified on map.</p>
                  </div>
                )}
              </div>

              {/* AFTER EVIDENCE (Official Ground Resolution Photo) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                    ✅ AFTER (Official Resolution Evidence)
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {problem.resolutionPhotos && problem.resolutionPhotos.length > 0
                      ? `${problem.resolutionPhotos.length} Verified Upload${problem.resolutionPhotos.length > 1 ? 's' : ''}`
                      : 'Pending Upload'}
                  </span>
                </div>

                {problem.resolutionPhotos && problem.resolutionPhotos.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {problem.resolutionPhotos.map((resPhoto, idx) => {
                      const photoUrl = typeof resPhoto === 'string' ? resPhoto : resPhoto.url;
                      const uploadedBy = typeof resPhoto === 'string' ? 'Authorized Authority' : resPhoto.uploadedBy;
                      const notes = typeof resPhoto === 'string' ? undefined : resPhoto.notes;
                      return (
                        <div key={idx} className="rounded-2xl overflow-hidden border-2 border-emerald-500/40 h-48 bg-emerald-950/10 relative group">
                          <img
                            src={photoUrl}
                            alt="Resolution Verification Evidence"
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent p-2 text-white text-[10px]">
                            <span className="font-bold block text-emerald-300">
                              Verified: {uploadedBy}
                            </span>
                            {notes && <span className="line-clamp-1 opacity-90">{notes}</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="h-48 rounded-2xl bg-slate-50 border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 text-xs p-4 text-center space-y-1">
                    <ShieldCheck className="w-6 h-6 text-slate-300" />
                    <p className="font-semibold text-slate-600">Official AFTER Resolution Photo Pending</p>
                    <p className="text-[11px] text-slate-400">
                      Resolution photos are uploaded exclusively by authorized municipal officers, engineers, or verified partner labs upon field completion.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: AI Solution Match, Student Team & Industry Needs (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* AI Solution Match Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  AI Solution Match Engine
                </h3>
              </div>
              <span className="text-xs bg-blue-50 text-blue-800 font-bold px-2 py-0.5 rounded">
                Patent & Capability Match
              </span>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              AI evaluates faculty publications, lab infrastructure, and student clubs across Jharkhand to identify collaborative problem-solving opportunities:
            </p>

            {/* Explicit University Status Card */}
            {problem.assignedUniversity ? (
              <div className="p-4 rounded-xl border border-emerald-300 bg-emerald-50/70 mb-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Associated Institution: {problem.assignedUniversity}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-200 text-emerald-900">
                    Voluntarily Joined
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800">
                  This academic institution voluntarily joined this civic challenge to mentor student teams and develop prototypes.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/60 mb-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-indigo-700" />
                    Academic Collaboration: Voluntary Opt-In
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    Not Assigned (Open)
                  </span>
                </div>
                <p className="text-xs text-indigo-900 leading-relaxed">
                  Universities and colleges are not automatically attached to civic complaints. Institutions independently evaluate civic challenges and voluntarily opt in to solve them.
                </p>
                <div className="pt-1">
                  {currentUser?.role === 'university' ? (
                    <button
                      onClick={() => {
                        setAcceptingUniversityName(currentUser?.organization || currentUser?.name || 'Academic Innovation Cell');
                        setShowAcceptModal(true);
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                    >
                      <GraduationCap className="w-4 h-4" />
                      <span>🎓 Interested in Solving / Join This Challenge</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setIsLoginModalOpen(true)}
                      className="w-full py-2 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-2xs"
                    >
                      <GraduationCap className="w-4 h-4 text-indigo-600" />
                      <span>University Representative? Sign In to Join Challenge</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-3">
              {(problem.solutionMatches || []).map((match, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border transition ${
                    match.status === 'Accepted'
                      ? 'bg-emerald-50/50 border-emerald-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="font-bold text-xs sm:text-sm text-slate-900">
                        {match.universityName}
                      </div>
                      <div className="text-xs text-slate-500 font-medium">{match.department}</div>
                    </div>
                    <span className="px-2 py-1 rounded-lg bg-blue-600 text-white font-black text-xs shadow-2xs shrink-0">
                      {match.matchScore}% Match
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed mb-3">
                    <span className="font-semibold text-slate-700">Reason: </span>
                    {match.reason}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs">
                    <span className="text-slate-500 text-[11px]">
                      Status:{' '}
                      <strong className={match.status === 'Accepted' ? 'text-emerald-700' : 'text-slate-700'}>
                        {match.status}
                      </strong>
                    </span>

                    {match.status === 'Matched' && (
                      <button
                        onClick={() => {
                          if (!currentUser) {
                            setIsLoginModalOpen(true);
                            return;
                          }
                          setShowAcceptModal(true);
                        }}
                        className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                      >
                        Accept Challenge
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active Student Team Roster */}
          {problem.activeTeam && (
            <div className="bg-white rounded-2xl border border-purple-200 p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center space-x-2">
                  <GraduationCap className="w-5 h-5 text-purple-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Active Student Team
                  </h3>
                </div>
                <span className="text-xs bg-purple-50 text-purple-800 font-bold px-2 py-0.5 rounded">
                  {problem.activeTeam.university}
                </span>
              </div>

              <div className="mb-4">
                <div className="text-sm font-bold text-purple-950">
                  {problem.activeTeam.teamName}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Mentor: <strong>{problem.activeTeam.mentor}</strong>
                </div>
              </div>

              {/* Milestone Progress */}
              <div className="p-3 rounded-xl bg-purple-50/50 border border-purple-100 text-xs mb-4">
                <div className="flex items-center justify-between mb-1 text-[11px] font-bold text-purple-900">
                  <span>Current Milestone</span>
                  <span>{problem.activeTeam.progress}% Completed</span>
                </div>
                <p className="text-slate-600 text-xs mb-2">{problem.activeTeam.milestone}</p>
                <div className="w-full bg-purple-200 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-purple-600 h-full rounded-full"
                    style={{ width: `${problem.activeTeam.progress}%` }}
                  ></div>
                </div>
              </div>

              {/* Student Roster */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Innovator Students:
                </span>
                {problem.activeTeam.students.map((st, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <div>
                      <span className="font-bold text-slate-800 block">{st.name}</span>
                      <span className="text-[11px] text-slate-500">{st.department}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-white text-purple-700 font-medium text-[11px] border border-slate-200">
                      {st.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Industry Needs & Support Marketplace */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <Building className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Industry & CSR Needs
                </h3>
              </div>
              <span className="text-xs bg-amber-50 text-amber-800 font-bold px-2 py-0.5 rounded">
                Co-Financing & Hardware
              </span>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              Companies and startups can sponsor prototypes, supply hardware sensors, or offer field testing:
            </p>

            {problem.industryNeeds && problem.industryNeeds.length > 0 ? (
              <div className="space-y-3">
                {problem.industryNeeds.map((need) => (
                  <div
                    key={need.id}
                    className={`p-3.5 rounded-xl border text-xs ${
                      need.status === 'Pledged'
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="font-bold text-slate-900">{need.title}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 shrink-0">
                        {need.type}
                      </span>
                    </div>

                    <p className="text-slate-600 text-xs mb-2">{need.description}</p>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/50">
                      {need.partner ? (
                        <span className="text-[11px] text-emerald-800 font-semibold flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Pledged by: {need.partner}</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">Status: Open</span>
                      )}

                      {need.status === 'Open' && (
                        <button
                          onClick={() => {
                            if (!currentUser) {
                              setIsLoginModalOpen(true);
                              return;
                            }
                            setSelectedNeedId(need.id);
                            setShowPledgeModal(true);
                          }}
                          className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition cursor-pointer"
                        >
                          Offer Support
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center p-4 bg-slate-50 rounded-xl text-xs text-slate-400">
                No active industry needs listed yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL: Offer Industry Support */}
      {showPledgeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Offer Industry & CSR Support
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Pledge funding, equipment, testing, or mentorship to accelerate this university student solution.
            </p>

            <form onSubmit={handlePledgeSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Organization or Company Name:
                </label>
                <input
                  type="text"
                  value={pledgePartnerName}
                  onChange={(e) => setPledgePartnerName(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 text-xs"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Pledge Amount or Hardware Specification:
                </label>
                <input
                  type="text"
                  value={pledgeAmount}
                  onChange={(e) => setPledgeAmount(e.target.value)}
                  placeholder="e.g. ₹1,50,000 Prototype Grant or 10 LoRa Sensors"
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 text-xs"
                  required
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowPledgeModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold"
                >
                  Confirm Pledge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Accept Challenge by University */}
      {showAcceptModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Accept Problem Challenge
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Assign this problem to your university department and appoint a faculty mentor.
            </p>

            <form onSubmit={handleUniversityAccept} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  University / College / Lab Name:
                </label>
                <input
                  type="text"
                  value={acceptingUniversityName || currentUser?.organization || currentUser?.name || ''}
                  onChange={(e) => setAcceptingUniversityName(e.target.value)}
                  placeholder="e.g. BIT Mesra, NIT Jamshedpur"
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Faculty Mentor Name & Dept:
                </label>
                <input
                  type="text"
                  value={assignedMentor}
                  onChange={(e) => setAssignedMentor(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs"
                  required
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAcceptModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  Accept & Assign Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Update Ground Implementation & Authority Status */}
      {showAuthorityModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-150 border border-slate-200">
            <div className="flex items-center space-x-2.5 mb-2">
              <span className="text-2xl">🏛️</span>
              <h3 className="text-lg font-black text-slate-900">
                Update Ground Implementation Status
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-5">
              Record official ground civil repair updates and upload photo verification proof for statutory records.
            </p>

            <form onSubmit={handleAuthorityStatusSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Responsible Statutory Department:
                </label>
                <select
                  value={targetDepartment}
                  onChange={(e) => setTargetDepartment(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-800 focus:ring-2 focus:ring-amber-500 text-xs"
                >
                  <option value="Roads & Transport / PWD (Road Construction Department & RMC)">Roads & Transport / PWD (Road Construction Department & RMC)</option>
                  <option value="Municipal Corporation / Sanitation (Urban Local Body)">Municipal Corporation / Sanitation (Urban Local Body)</option>
                  <option value="Water & Sanitation / Drainage (DWSD)">Water & Sanitation / Drainage (DWSD)</option>
                  <option value="Electricity / Energy Department (JBVNL)">Electricity / Energy Department (JBVNL)</option>
                  <option value="Water Supply / PHED (Drinking Water & Sanitation Department)">Water Supply / PHED (Drinking Water & Sanitation Department)</option>
                  <option value="Agriculture Department (Agriculture, Animal Husbandry & Cooperative)">Agriculture Department (Agriculture, Animal Husbandry & Cooperative)</option>
                  <option value="Health Department (Health, Medical Education & Family Welfare)">Health Department (Health, Medical Education & Family Welfare)</option>
                  <option value="School Education & Literacy Department">School Education & Literacy Department</option>
                  <option value="Forest, Environment & Climate Change Department">Forest, Environment & Climate Change Department</option>
                  <option value="Mines & Geology Department / State Pollution Control Board">Mines & Geology Department / State Pollution Control Board</option>
                </select>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  AI Recommended: <strong>{problem.assignedDepartment || problem.authorityDepartment || 'Pending Assignment'}</strong>
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Holding Field Authority / Officer:
                </label>
                <input
                  type="text"
                  value={targetAuthority}
                  onChange={(e) => setTargetAuthority(e.target.value)}
                  placeholder="e.g. Junior Engineer (Roads & Infrastructure), Ranchi Sadar"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-amber-500 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Ground Authority Status:
                </label>
                <select
                  value={targetAuthorityStatus}
                  onChange={(e) => setTargetAuthorityStatus(e.target.value as AuthorityStatus)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-800 focus:ring-2 focus:ring-amber-500 text-xs"
                >
                  <option value="Assigned">{language === 'hi' ? 'आवंटित' : 'Assigned'}</option>
                  <option value="Acknowledged">{language === 'hi' ? 'स्वीकृत' : 'Acknowledged'}</option>
                  <option value="Work In Progress">{language === 'hi' ? 'कार्य प्रगति पर' : 'Work In Progress'}</option>
                  <option value="Resolved">{language === 'hi' ? 'निवारण पूर्ण' : 'Resolved'}</option>
                  <option value="Verified">{language === 'hi' ? 'सत्यापित' : 'Verified'}</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Verification Evidence Photo URL or Upload (Optional):
                </label>
                <div className="flex gap-2 mb-1.5">
                  <input
                    type="text"
                    value={authorityEvidenceInput}
                    onChange={(e) => setAuthorityEvidenceInput(e.target.value)}
                    placeholder="https://... or upload photo file"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-amber-500 text-xs"
                  />
                  <label className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Camera className="w-3.5 h-3.5 text-slate-600" />
                    <span>{isUploadingEvidence ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) {
                          alert('Evidence image size must be less than 5MB.');
                          return;
                        }
                        setIsUploadingEvidence(true);
                        const reader = new FileReader();
                        reader.onload = async () => {
                          try {
                            const res = await ApiClient.uploadMedia(reader.result as string, 'evidence', 'auth_evidence');
                            setAuthorityEvidenceInput(res.url);
                          } catch (err: any) {
                            alert(err.message || 'Failed to upload photo to storage.');
                          } finally {
                            setIsUploadingEvidence(false);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Ground photo evidence verifies completion for citizen and departmental audit. Stored securely in cloud storage.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Authority Audit & Resolution Notes:
                </label>
                <textarea
                  rows={3}
                  value={authorityNotesInput}
                  onChange={(e) => setAuthorityNotesInput(e.target.value)}
                  placeholder="e.g. 50m pothole crater patched with cold-mix bitumen, leveling completed and verified by Junior Engineer."
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-amber-500 text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  disabled={isSavingAuthority}
                  onClick={() => setShowAuthorityModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAuthority}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSavingAuthority ? 'Saving...' : 'Save Authority Update'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Update University R&D & Prototype Status */}
      {showRdModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-150 border border-slate-200">
            <div className="flex items-center space-x-2.5 mb-2">
              <span className="text-2xl">🎓</span>
              <h3 className="text-lg font-black text-slate-900">
                Update University R&D & Innovation Track
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-5">
              Advance scalable technology solutions (AI model, IoT sensor hardware, web telemetry) and link prototypes.
            </p>

            <form onSubmit={handleRdStatusSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  R&D Innovation Stage:
                </label>
                <select
                  value={targetRdStatus}
                  onChange={(e) => setTargetRdStatus(e.target.value as RdStatus)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 text-xs"
                >
                  <option value="Pending Match">{language === 'hi' ? 'प्रयोगशाला आवंटन लंबित' : language === 'hinglish' ? 'Pending Match' : 'Pending Match'}</option>
                  <option value="Matched">{language === 'hi' ? 'संबंधित शोध लैब मिलान हुआ' : language === 'hinglish' ? 'Research Lab Matched' : 'Matched'}</option>
                  <option value="Team Formed">{language === 'hi' ? 'छात्र-प्राध्यापक अनुसंधान टीम गठित' : language === 'hinglish' ? 'Team Formed' : 'Team Formed'}</option>
                  <option value="Prototype">{language === 'hi' ? 'प्रोटोटाइप तैयार' : language === 'hinglish' ? 'Prototype Ready' : 'Prototype'}</option>
                  <option value="Testing">{language === 'hi' ? 'परीक्षण जारी' : language === 'hinglish' ? 'Testing Phase' : 'Testing'}</option>
                  <option value="Pilot">{language === 'hi' ? 'पायलट परिनियोजन' : language === 'hinglish' ? 'Pilot Deployment' : 'Pilot'}</option>
                  <option value="Deployed">{language === 'hi' ? 'राज्यव्यापी तकनीकी परिनियोजन' : language === 'hinglish' ? 'Deployed' : 'Deployed'}</option>
                  <option value="Not Applicable">{language === 'hi' ? 'लागू नहीं (केवल भौतिक समस्या)' : language === 'hinglish' ? 'Not Applicable (Physical Only)' : 'Not Applicable'}</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Prototype & Research Output (Repository link or specification):
                </label>
                <input
                  type="text"
                  value={prototypeOutputInput}
                  onChange={(e) => setPrototypeOutputInput(e.target.value)}
                  placeholder="e.g. GitHub: /civinova-ai-pothole-vision v1.2 or LoRa Sensor schematic"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  R&D Progress Notes:
                </label>
                <textarea
                  rows={3}
                  value={rdNotesInput}
                  onChange={(e) => setRdNotesInput(e.target.value)}
                  placeholder="e.g. Computer vision model trained with 94.2% mAP on local road surface defects; live camera edge inference testing underway."
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  disabled={isSavingRd}
                  onClick={() => setShowRdModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingRd}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isSavingRd ? 'Saving...' : 'Save R&D Progress'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Submit Scientist Research Proposal */}
      {showScientistProposalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                  Verified Scientific R&D Proposal
                </span>
                <h3 className="text-lg font-black text-white mt-1">
                  Initiate Research Investigation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowScientistProposalModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {proposalError && (
              <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
                {proposalError}
              </div>
            )}

            {proposalSuccess && (
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs">
                {proposalSuccess}
              </div>
            )}

            <form onSubmit={handleScientistProposalSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Investigation / Proposal Title:
                </label>
                <input
                  type="text"
                  required
                  value={proposalTitle}
                  onChange={(e) => setProposalTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Executive Abstract & Scientific Hypothesis:
                </label>
                <textarea
                  rows={3}
                  required
                  value={proposalAbstract}
                  onChange={(e) => setProposalAbstract(e.target.value)}
                  placeholder="Outline the core hypothesis, laboratory investigation, and technical feasibility..."
                  className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white focus:ring-2 focus:ring-emerald-500 text-xs resize-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Methodology & Investigative Protocol:
                </label>
                <textarea
                  rows={3}
                  required
                  value={proposalMethodology}
                  onChange={(e) => setProposalMethodology(e.target.value)}
                  placeholder="Sensory telemetry, laboratory assays, longitudinal field trial protocol..."
                  className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white focus:ring-2 focus:ring-emerald-500 text-xs resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Expected Outcome:
                  </label>
                  <input
                    type="text"
                    value={proposalExpectedOutcome}
                    onChange={(e) => setProposalExpectedOutcome(e.target.value)}
                    placeholder="e.g. Scalable low-cost filtration device"
                    className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Research Timeline:
                  </label>
                  <select
                    value={proposalTimeline}
                    onChange={(e) => setProposalTimeline(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white focus:ring-2 focus:ring-emerald-500 text-xs"
                  >
                    <option value="3 Months">3 Months (Rapid Pilot)</option>
                    <option value="6 Months">6 Months (Standard Study)</option>
                    <option value="12 Months">12 Months (Comprehensive)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Required Equipment / Lab Resources (Optional):
                </label>
                <input
                  type="text"
                  value={proposalRequiredResources}
                  onChange={(e) => setProposalRequiredResources(e.target.value)}
                  placeholder="e.g. Spectrophotometry, Atomic Absorption, PM2.5 samplers"
                  className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowScientistProposalModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingProposal}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmittingProposal ? 'Submitting...' : 'Submit Proposal'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Upload Official Resolution Evidence (AFTER Photo) */}
      {showResolutionPhotoModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-150 border border-slate-200 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Official Verification
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  Upload AFTER Resolution Evidence Photo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowResolutionPhotoModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Submit genuine photographic proof of ground resolution or scientific field intervention.
            </p>

            {resolutionPhotoError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {resolutionPhotoError}
              </div>
            )}

            <form onSubmit={handleResolutionPhotoSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Resolution Photo Image URL:
                </label>
                <input
                  type="url"
                  required
                  value={resolutionPhotoUrl}
                  onChange={(e) => setResolutionPhotoUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-... or cloud image URL"
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Resolution Notes & Technical Verification:
                </label>
                <textarea
                  rows={3}
                  value={resolutionPhotoNotes}
                  onChange={(e) => setResolutionPhotoNotes(e.target.value)}
                  placeholder="e.g. Potholes filled with bituminous cold mix and side culvert desilted. Verified by RCD ground inspection team."
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs resize-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowResolutionPhotoModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingResolutionPhoto}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isUploadingResolutionPhoto ? 'Uploading...' : 'Save Resolution Evidence'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Manual Escalation by Authorized Officer */}
      {showEscalateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-150 border border-slate-200 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                  Statutory Escalation
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  Escalate Complaint to Immediate Senior Authority
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEscalateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {escalateMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                {escalateMessage}
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="text-slate-500 text-[11px]">
                Current Level: <strong>{problem.currentAuthorityLevel || 'local'}</strong>
              </div>
              <div className="text-slate-500 text-[11px]">
                Current Holding Authority: <strong>{problem.currentAuthority || problem.assignedAuthority}</strong>
              </div>
              <div className="text-amber-800 text-[11px] font-medium">
                Next Escalation Tier: {
                  (!problem.currentAuthorityLevel || problem.currentAuthorityLevel === 'local') ? 'SDO / Subdivision Authority (Level 1)' :
                  problem.currentAuthorityLevel === 'subdivision' ? 'DC / District Administration (Level 2)' :
                  'State Apex Directorate (Level 3)'
                }
              </div>
            </div>

            <form onSubmit={handleEscalateChallenge} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Escalation Reason / Special Statutory Remarks:
                </label>
                <textarea
                  rows={3}
                  required
                  value={escalateReason}
                  onChange={(e) => setEscalateReason(e.target.value)}
                  placeholder="e.g. Local authority unable to remediate before SLA deadline. Escalating to SDO for administrative oversight."
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs resize-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowEscalateModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isEscalating}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>{isEscalating ? 'Escalating...' : 'Confirm Escalation'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
