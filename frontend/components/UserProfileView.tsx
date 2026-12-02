import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useTranslation } from '../utils/translations';
import { ApiClient } from '../utils/apiClient';
import { Problem, ProfileTab, InnovationSubmission, ResearchProposal, OfficerPerformanceProfile, PerformanceLedgerEntry } from '../types';
import { INDIAN_STATES, JHARKHAND_DISTRICTS } from '../data/locationData';
import { formatDate } from '../utils/safeFormat';
import { calculateSlaStatus, getSlaRemainingLabel } from '../utils/slaHelper';
import confetti from 'canvas-confetti';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  ShieldCheck,
  Award,
  Heart,
  FileText,
  KeyRound,
  Trash2,
  Edit3,
  Camera,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  ExternalLink,
  Layers,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  Lightbulb,
  FlaskConical,
  Clock,
  RotateCcw,
  XCircle,
  ThumbsUp,
  Building2,
  Landmark,
  Tag,
  Check,
} from 'lucide-react';

export const UserProfileView: React.FC = () => {
  const {
    currentUser,
    activeProfileTab,
    setActiveProfileTab,
    refreshCurrentUser,
    logout,
    openProblemDetail,
    language,
    setLanguage,
    setActiveView,
    problems,
  } = useApp();

  const t = useTranslation(language);

  // Edit Profile Form State
  const [fullName, setFullName] = useState(currentUser?.fullName || currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [country, setCountry] = useState(currentUser?.country || 'India');
  const [state, setState] = useState(currentUser?.state || 'Jharkhand');
  const [district, setDistrict] = useState(currentUser?.district || 'Ranchi');
  const [city, setCity] = useState(currentUser?.city || '');
  const [village, setVillage] = useState(currentUser?.village || '');
  const [academicLevel, setAcademicLevel] = useState(currentUser?.academicLevel || '3rd Year');
  const [preferredLang, setPreferredLang] = useState(currentUser?.preferredLanguage || language);
  const [organization, setOrganization] = useState(currentUser?.organization || '');
  const [department, setDepartment] = useState(currentUser?.department || '');
  const [designation, setDesignation] = useState(currentUser?.designation || '');
  const [course, setCourse] = useState(currentUser?.course || '');
  const [branch, setBranch] = useState(currentUser?.branch || '');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Innovations List
  const [myInnovations, setMyInnovations] = useState<InnovationSubmission[]>([]);
  const [isLoadingInnovations, setIsLoadingInnovations] = useState(false);

  // Scientist Research Proposals
  const [myProposals, setMyProposals] = useState<ResearchProposal[]>([]);
  const [isLoadingProposals, setIsLoadingProposals] = useState(false);

  // Change Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Delete Account State
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Challenges Lists
  const [myChallenges, setMyChallenges] = useState<Problem[]>([]);
  const [supportedChallenges, setSupportedChallenges] = useState<Problem[]>([]);
  const [isLoadingChallenges, setIsLoadingChallenges] = useState(false);

  // Government Officer Performance State
  const [officerPerformance, setOfficerPerformance] = useState<OfficerPerformanceProfile | null>(null);
  const [officerLedger, setOfficerLedger] = useState<PerformanceLedgerEntry[]>([]);
  const [isLoadingPerformance, setIsLoadingPerformance] = useState(false);

  // Avatar Upload
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Citizen Resolution Verification State
  const [verifyingChallengeId, setVerifyingChallengeId] = useState<string | null>(null);
  const [reopenModalChallengeId, setReopenModalChallengeId] = useState<string | null>(null);
  const [reopenFeedback, setReopenFeedback] = useState<string>('');
  const [isSubmittingVerification, setIsSubmittingVerification] = useState(false);
  const [verificationToast, setVerificationToast] = useState<{ id: string; type: 'success' | 'error'; text: string } | null>(null);

  const handleConfirmCitizenResolution = async (challengeId: string) => {
    setIsSubmittingVerification(true);
    setVerifyingChallengeId(challengeId);
    try {
      const res = await ApiClient.verifyComplaintResolution(challengeId, 'CONFIRM');
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      setVerificationToast({
        id: challengeId,
        type: 'success',
        text: res.message || 'Resolution verified and accepted! Complaint is now officially Closed.',
      });
      const updated = await ApiClient.getMyChallenges();
      setMyChallenges(updated);
      setTimeout(() => setVerificationToast(null), 5000);
    } catch (err: any) {
      setVerificationToast({
        id: challengeId,
        type: 'error',
        text: err.message || 'Failed to verify resolution.',
      });
    } finally {
      setIsSubmittingVerification(false);
      setVerifyingChallengeId(null);
    }
  };

  const handleReopenCitizenResolution = async (challengeId: string) => {
    if (!reopenFeedback.trim()) {
      alert('Please provide a specific reason explaining why the issue is still unresolved.');
      return;
    }
    setIsSubmittingVerification(true);
    setVerifyingChallengeId(challengeId);
    try {
      const res = await ApiClient.verifyComplaintResolution(challengeId, 'REOPEN', reopenFeedback.trim());
      setVerificationToast({
        id: challengeId,
        type: 'success',
        text: res.message || 'Complaint reopened successfully. Department supervisor alerted for immediate review.',
      });
      setReopenModalChallengeId(null);
      setReopenFeedback('');
      const updated = await ApiClient.getMyChallenges();
      setMyChallenges(updated);
      setTimeout(() => setVerificationToast(null), 6000);
    } catch (err: any) {
      setVerificationToast({
        id: challengeId,
        type: 'error',
        text: err.message || 'Failed to reopen complaint.',
      });
    } finally {
      setIsSubmittingVerification(false);
      setVerifyingChallengeId(null);
    }
  };

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.fullName || currentUser.name || '');
      setEmail(currentUser.email || '');
      setPhone(currentUser.phone || '');
      setDistrict(currentUser.district || 'Ranchi');
      setPreferredLang(currentUser.preferredLanguage || language);
      setOrganization(currentUser.organization || '');
      setDepartment(currentUser.department || '');
      setDesignation(currentUser.designation || '');
      setCourse(currentUser.course || '');
      setBranch(currentUser.branch || '');
      setCountry(currentUser.country || 'India');
      setState(currentUser.state || (currentUser.role === 'citizen' ? 'Jharkhand' : 'Jharkhand'));
      setCity(currentUser.city || '');
      setVillage(currentUser.village || '');
      setAcademicLevel(currentUser.academicLevel || '3rd Year');

      if (currentUser.role === 'government') {
        ApiClient.getMyPerformance()
          .then((p) => setOfficerPerformance(p))
          .catch(() => {});
        ApiClient.getOfficerLedger(currentUser.id)
          .then((l) => setOfficerLedger(Array.isArray(l) ? l : []))
          .catch(() => {});
      }
    }
  }, [currentUser, language]);

  // Load challenges, innovations, proposals, or performance when tab changes
  useEffect(() => {
    if (activeProfileTab === 'my-challenges') {
      setIsLoadingChallenges(true);
      ApiClient.getMyChallenges()
        .then((data: any) => {
          const apiList = Array.isArray(data) ? data : [];
          const localOwned = (problems || []).filter(
            (p) => p.citizenId === currentUser?.id || (p as any).citizen_id === currentUser?.id
          );
          const map = new Map<string, Problem>();
          apiList.forEach((p) => map.set(p.id, p));
          localOwned.forEach((p) => {
            if (!map.has(p.id)) map.set(p.id, p);
          });
          const merged = Array.from(map.values()).sort((a, b) => {
            const timeB = b.createdTimestamp ? new Date(b.createdTimestamp).getTime() : (b.reportedAt ? new Date(b.reportedAt).getTime() : 0);
            const timeA = a.createdTimestamp ? new Date(a.createdTimestamp).getTime() : (a.reportedAt ? new Date(a.reportedAt).getTime() : 0);
            return timeB - timeA;
          });
          setMyChallenges(merged);
        })
        .catch(() => {
          const fallback = (problems || [])
            .filter((p) => p.citizenId === currentUser?.id || (p as any).citizen_id === currentUser?.id)
            .sort((a, b) => {
              const timeB = b.createdTimestamp ? new Date(b.createdTimestamp).getTime() : (b.reportedAt ? new Date(b.reportedAt).getTime() : 0);
              const timeA = a.createdTimestamp ? new Date(a.createdTimestamp).getTime() : (a.reportedAt ? new Date(a.reportedAt).getTime() : 0);
              return timeB - timeA;
            });
          setMyChallenges(fallback);
        })
        .finally(() => setIsLoadingChallenges(false));
    } else if (activeProfileTab === 'supported-challenges') {
      setIsLoadingChallenges(true);
      ApiClient.getSupportedChallenges()
        .then((data: any) => setSupportedChallenges(data))
        .finally(() => setIsLoadingChallenges(false));
    } else if (activeProfileTab === 'my-innovations') {
      setIsLoadingInnovations(true);
      ApiClient.getMyInnovations()
        .then((data: any) => setMyInnovations(data))
        .catch((err: any) => console.error('Failed to load my innovations:', err))
        .finally(() => setIsLoadingInnovations(false));
    } else if (activeProfileTab === 'my-proposals') {
      setIsLoadingProposals(true);
      ApiClient.getMyResearchProposals()
        .then((data: any) => setMyProposals(Array.isArray(data) ? data : []))
        .catch((err: any) => console.error('Failed to load my proposals:', err))
        .finally(() => setIsLoadingProposals(false));
    } else if (activeProfileTab === 'performance') {
      setIsLoadingPerformance(true);
      Promise.all([
        ApiClient.getMyPerformance(),
        currentUser?.id ? ApiClient.getOfficerLedger(currentUser.id) : Promise.resolve([]),
      ])
        .then(([perf, ledger]) => {
          setOfficerPerformance(perf);
          setOfficerLedger(Array.isArray(ledger) ? ledger : []);
        })
        .catch((err: any) => console.error('Failed to load performance:', err))
        .finally(() => setIsLoadingPerformance(false));
    }
  }, [activeProfileTab, currentUser?.id]);

  if (!currentUser) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center font-sans">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">{t.signIn}</h2>
        <p className="text-slate-600 mb-6">{t.loginToShare}</p>
        <button
          onClick={() => setActiveView('home')}
          className="px-6 py-2.5 bg-[#006837] text-white font-bold rounded-xl shadow-xs hover:bg-[#00522c] transition"
        >
          {t.backToFeed}
        </button>
      </div>
    );
  }

  // Handle Edit Profile Save
  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    setProfileMessage(null);

    try {
      const res = await ApiClient.updateProfile({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        country,
        state: currentUser.role === 'citizen' ? 'Jharkhand' : state,
        district: currentUser.role === 'citizen' ? district : undefined,
        city: city.trim() || undefined,
        village: village.trim() || undefined,
        academicLevel: currentUser.role === 'student' ? academicLevel : undefined,
        preferredLanguage: preferredLang,
        organization: organization.trim() || undefined,
        department: department.trim() || undefined,
        designation: designation.trim() || undefined,
        course: course.trim() || undefined,
        branch: branch.trim() || undefined,
      });
      await refreshCurrentUser();
      if (preferredLang !== language) {
        setLanguage(preferredLang as any);
      }
      setProfileMessage({ type: 'success', text: res.message || t.profileUpdatedSuccess });
    } catch (err: any) {
      setProfileMessage({ type: 'error', text: err.message || 'Failed to update profile.' });
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Handle Change Password Submit
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);

    if (newPassword.length < 6) {
      setPasswordMessage({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordMessage({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await ApiClient.changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      setPasswordMessage({ type: 'success', text: res.message || t.passwordChangedSuccess });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      setPasswordMessage({ type: 'error', text: err.message || 'Failed to change password.' });
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Handle Avatar Image File Pick
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      setProfileMessage({ type: 'error', text: 'Image size must be less than 3MB.' });
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setIsUploadingPhoto(true);
      try {
        await ApiClient.uploadAvatar(base64);
        await refreshCurrentUser();
        setProfileMessage({ type: 'success', text: t.profileUpdatedSuccess });
      } catch (err: any) {
        setProfileMessage({ type: 'error', text: err.message || 'Failed to upload photo.' });
      } finally {
        setIsUploadingPhoto(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle Account Deletion
  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      setDeleteError(t.enterPasswordToDelete);
      return;
    }
    setIsDeletingAccount(true);
    setDeleteError(null);
    try {
      await ApiClient.deleteAccount(deletePassword);
      logout();
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete account.');
      setIsDeletingAccount(false);
    }
  };

  const formattedDate = formatDate(currentUser.createdAt, 'Recent Member');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-sans">
      {/* 1. PROFILE HEADER CARD */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 mb-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-50 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none opacity-60" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
          {/* Avatar with Camera Overlay */}
          <div className="relative group shrink-0">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-br from-[#006837] to-[#004f29] text-white flex items-center justify-center font-black text-3xl shadow-md overflow-hidden ring-4 ring-white">
              {currentUser.profilePhotoUrl || currentUser.avatar ? (
                <img
                  src={currentUser.profilePhotoUrl || currentUser.avatar}
                  alt={currentUser.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                (currentUser.fullName || currentUser.name || 'C').charAt(0).toUpperCase()
              )}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPhoto}
              className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-[#006837] hover:border-emerald-300 shadow-sm transition cursor-pointer"
              title={t.changePhoto}
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoSelect}
              className="hidden"
            />
          </div>

          {/* User Details */}
          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {currentUser.fullName || currentUser.name}
                </h1>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#006837] text-xs font-bold border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {currentUser.role === 'citizen'
                      ? t.citizenRole
                      : currentUser.role === 'scientist'
                      ? 'SCIENTIST / RESEARCHER'
                      : currentUser.role.toUpperCase()}
                  </span>
                  {currentUser.role === 'scientist' && (
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                      currentUser.scientistVerificationStatus === 'VERIFIED'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : currentUser.scientistVerificationStatus === 'REJECTED'
                        ? 'bg-red-100 text-red-800 border border-red-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}>
                      <FlaskConical className="w-3 h-3" />
                      Status: {currentUser.scientistVerificationStatus || 'PENDING_VERIFICATION'}
                    </span>
                  )}
                  {currentUser.district && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                      <MapPin className="w-3 h-3 text-slate-500" />
                      {currentUser.district}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    {t.memberSince}: {formattedDate}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={() => setActiveProfileTab('edit-profile')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 text-xs font-bold shadow-2xs transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#006837]" />
                  {t.editProfile}
                </button>
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 text-xs font-bold transition cursor-pointer"
                >
                  {t.signOut}
                </button>
              </div>
            </div>

            {/* Verification Alert Banner for Scientists */}
            {currentUser.role === 'scientist' && currentUser.scientistVerificationStatus !== 'VERIFIED' && (
              <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Scientific Verification in Progress</span>
                  <p className="text-amber-800 text-[11px] mt-0.5">
                    Your institutional affiliation ({currentUser.institution || currentUser.organization || 'Research Centre'}) and credentials are under statutory review. Protected R&D tracks and proposal submission will activate once approved.
                  </p>
                </div>
              </div>
            )}

            {/* Privacy Badge */}
            <div className="mt-4 flex items-center justify-center sm:justify-start gap-1.5 text-xs text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 max-w-xl">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t.privateInfoNotice}</span>
            </div>
          </div>
        </div>

        {/* METRICS STRIP */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mt-6 pt-6 border-t border-slate-100">
          <div
            onClick={() => setActiveProfileTab('my-challenges')}
            className="p-3.5 sm:p-4 rounded-xl bg-slate-50 hover:bg-emerald-50/50 border border-slate-200/80 transition cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 group-hover:text-[#006837]">{t.challengesSubmitted}</span>
              <FileText className="w-4 h-4 text-slate-400 group-hover:text-[#006837]" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {currentUser.challengesSubmittedCount ?? myChallenges.length}
            </div>
          </div>

          <div
            onClick={() => setActiveProfileTab('supported-challenges')}
            className="p-3.5 sm:p-4 rounded-xl bg-slate-50 hover:bg-emerald-50/50 border border-slate-200/80 transition cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 group-hover:text-[#006837]">{t.challengesSupported}</span>
              <Heart className="w-4 h-4 text-slate-400 group-hover:text-red-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {currentUser.challengesSupportedCount ?? supportedChallenges.length}
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 p-3.5 sm:p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">{t.preferredLanguage}</span>
              <Layers className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-base font-bold text-slate-900 mt-2 uppercase tracking-wider">
              {currentUser.preferredLanguage || language}
            </div>
          </div>
        </div>
      </div>

      {/* 2. TAB NAVIGATION */}
      <div className="flex items-center space-x-1 border-b border-slate-200 pb-px mb-8 overflow-x-auto">
        <button
          onClick={() => setActiveProfileTab('profile')}
          className={`flex items-center gap-2 px-4 py-3 font-bold text-xs sm:text-sm border-b-2 transition whitespace-nowrap cursor-pointer ${
            activeProfileTab === 'profile'
              ? 'border-[#006837] text-[#006837]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <User className="w-4 h-4" />
          {t.myProfile}
        </button>

        <button
          onClick={() => setActiveProfileTab('my-challenges')}
          className={`flex items-center gap-2 px-4 py-3 font-bold text-xs sm:text-sm border-b-2 transition whitespace-nowrap cursor-pointer ${
            activeProfileTab === 'my-challenges'
              ? 'border-[#006837] text-[#006837]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          {t.myChallenges}
        </button>

        <button
          onClick={() => setActiveProfileTab('supported-challenges')}
          className={`flex items-center gap-2 px-4 py-3 font-bold text-xs sm:text-sm border-b-2 transition whitespace-nowrap cursor-pointer ${
            activeProfileTab === 'supported-challenges'
              ? 'border-[#006837] text-[#006837]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Heart className="w-4 h-4" />
          {t.supportedChallenges}
        </button>

        <button
          onClick={() => setActiveProfileTab('my-innovations')}
          className={`flex items-center gap-2 px-4 py-3 font-bold text-xs sm:text-sm border-b-2 transition whitespace-nowrap cursor-pointer ${
            activeProfileTab === 'my-innovations'
              ? 'border-[#006837] text-[#006837]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          {t.myInnovationsTab}
        </button>

        {currentUser.role === 'scientist' && (
          <button
            onClick={() => setActiveProfileTab('my-proposals')}
            className={`flex items-center gap-2 px-4 py-3 font-bold text-xs sm:text-sm border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeProfileTab === 'my-proposals'
                ? 'border-[#006837] text-[#006837]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            <span>My Research Proposals</span>
          </button>
        )}

        {currentUser.role === 'government' && (
          <button
            onClick={() => setActiveProfileTab('performance')}
            className={`flex items-center gap-2 px-4 py-3 font-bold text-xs sm:text-sm border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeProfileTab === 'performance'
                ? 'border-[#006837] text-[#006837]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4 text-amber-600" />
            <span>Performance & Recognition</span>
          </button>
        )}

        <button
          onClick={() => setActiveProfileTab('edit-profile')}
          className={`flex items-center gap-2 px-4 py-3 font-bold text-xs sm:text-sm border-b-2 transition whitespace-nowrap cursor-pointer ${
            activeProfileTab === 'edit-profile'
              ? 'border-[#006837] text-[#006837]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Edit3 className="w-4 h-4" />
          {t.editProfile}
        </button>

        <button
          onClick={() => setActiveProfileTab('settings')}
          className={`flex items-center gap-2 px-4 py-3 font-bold text-xs sm:text-sm border-b-2 transition whitespace-nowrap cursor-pointer ${
            activeProfileTab === 'settings'
              ? 'border-[#006837] text-[#006837]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          {t.settings}
        </button>
      </div>

      {/* 3. TAB CONTENT */}

      {/* TAB: PROFILE SUMMARY */}
      {activeProfileTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-[#006837]" />
              Account Details
            </h3>
            <div className="space-y-4 text-xs sm:text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">{t.fullName}</span>
                <span className="font-bold text-slate-900">{currentUser.fullName || currentUser.name}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">{t.emailAddress}</span>
                <span className="font-semibold text-slate-900">{currentUser.email || currentUser.emailOrPhone || t.notProvided}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">{t.phoneNumber}</span>
                <span className="font-semibold text-slate-900">{currentUser.phone || t.notProvided}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">{t.stateLabel || 'State'}</span>
                <span className="font-semibold text-slate-900">{currentUser.state || (currentUser.role === 'citizen' ? 'Jharkhand' : t.notProvided)}</span>
              </div>
              {currentUser.district && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">{t.districtLabel || 'District'}</span>
                  <span className="font-semibold text-slate-900">{currentUser.district}</span>
                </div>
              )}
              {currentUser.city && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">{t.cityBlockLabel || 'City or Block'}</span>
                  <span className="font-semibold text-slate-900">{currentUser.city}</span>
                </div>
              )}
              {currentUser.village && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">{t.villageTownLabel || 'Village or Town'}</span>
                  <span className="font-semibold text-slate-900">{currentUser.village}</span>
                </div>
              )}
              {currentUser.academicLevel && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">{t.academicLevelLabel || 'Academic Level'}</span>
                  <span className="font-semibold text-slate-900">{currentUser.academicLevel}</span>
                </div>
              )}
              {currentUser.organization && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">
                    {currentUser.role === 'student'
                      ? (t.universityCollege || 'University or College')
                      : currentUser.role === 'university'
                      ? (t.institutionName || 'Institution Name')
                      : (t.organizationName || 'Organization Name')}
                  </span>
                  <span className="font-semibold text-slate-900">{currentUser.organization}</span>
                </div>
              )}
              {currentUser.department && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">
                    {currentUser.role === 'university'
                      ? (t.labOrDepartment || 'Lab or Department')
                      : (t.department || 'Department')}
                  </span>
                  <span className="font-semibold text-slate-900">{currentUser.department}</span>
                </div>
              )}
              {currentUser.designation && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">{t.designation || 'Designation'}</span>
                  <span className="font-semibold text-slate-900">{currentUser.designation}</span>
                </div>
              )}
              {currentUser.course && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">{t.course || 'Course'}</span>
                  <span className="font-semibold text-slate-900">{currentUser.course}</span>
                </div>
              )}
              {currentUser.branch && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">{t.branch || 'Branch'}</span>
                  <span className="font-semibold text-slate-900">{currentUser.branch}</span>
                </div>
              )}
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">{t.preferredLanguage}</span>
                <span className="font-semibold text-slate-900 uppercase">{currentUser.preferredLanguage || language}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">{t.accountRole}</span>
                <span className="font-bold text-[#006837] capitalize">{currentUser.role}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                Privacy & Data Security
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                CiviNova strictly upholds citizen privacy. Your email, phone number, and internal account identifier are never disclosed publicly.
              </p>
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200/60 mb-4">
                <div className="font-bold text-xs text-[#006837] mb-1">Public Display Tag:</div>
                <div className="text-xs text-slate-700">
                  On community challenge boards, your submissions appear as <span className="font-bold">"{t.anonymousCommunityMember}"</span> to prevent unwanted contact while ensuring full transparency on statutory repair and university R&D.
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">Need to update your details?</span>
              <button
                onClick={() => setActiveProfileTab('edit-profile')}
                className="px-4 py-2 bg-[#006837] text-white text-xs font-bold rounded-xl hover:bg-[#00522c] transition cursor-pointer"
              >
                {t.editProfile}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB: EDIT PROFILE */}
      {activeProfileTab === 'edit-profile' && (
        <div className="max-w-2xl bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
          <h3 className="text-lg font-bold text-slate-900 mb-2">{t.editProfile}</h3>
          <p className="text-xs text-slate-500 mb-6">Update your account information and contact preferences.</p>

          {profileMessage && (
            <div
              className={`p-3.5 rounded-xl mb-6 flex items-start gap-2.5 text-xs font-medium ${
                profileMessage.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {profileMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              )}
              <span>{profileMessage.text}</span>
            </div>
          )}

          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t.fullName}</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Role-Specific Fields for Editing */}
            {currentUser.role === 'student' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.universityCollege || 'University or College'}</label>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g. BIT Mesra"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.course || 'Course'}</label>
                    <input
                      type="text"
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      placeholder="e.g. B.Tech"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.branch || 'Branch'}</label>
                    <input
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      placeholder="e.g. Computer Science"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              </>
            )}

            {currentUser.role === 'university' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.institutionName || 'Institution Name'}</label>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g. BIT Mesra"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.labOrDepartment || 'Lab or Department'}</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. Dept of Civil Eng"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            )}

            {currentUser.role === 'government' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.department || 'Department'}</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. Road Construction Department"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.designation || 'Designation'}</label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g. Executive Engineer"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            )}

            {currentUser.role === 'industry' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.organizationName || 'Organization Name'}</label>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g. Tata Steel Foundation"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.designation || 'Designation'}</label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g. Head CSR"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.emailAddress}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.phoneNumber}</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Role-Specific Location Fields */}
            {currentUser.role === 'citizen' && (
              <div className="space-y-4 pt-1 border-t border-slate-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.stateLabel || 'State'}</label>
                    <input
                      type="text"
                      disabled
                      value="Jharkhand"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 text-xs sm:text-sm font-bold text-emerald-900 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.districtLabel || 'District'}</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                    >
                      {JHARKHAND_DISTRICTS.map((d: any) => (
                        <option key={d.name} value={d.name}>
                          {d.name} ({d.hindiName})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.cityBlockLabel || 'City or Block'}</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Ormanjhi, Sadar"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.villageTownLabel || 'Village or Town'}</label>
                    <input
                      type="text"
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      placeholder="e.g. Ormanjhi, Nagri"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>
            )}

            {currentUser.role === 'student' && (
              <div className="space-y-4 pt-1 border-t border-slate-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.stateLabel || 'State'} (India)</label>
                    <select
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                    >
                      {INDIAN_STATES.map((st: any) => (
                        <option key={st.code} value={st.name}>{st.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.cityBlockLabel || 'City'}</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Bengaluru, Delhi, Ranchi"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.academicLevelLabel || 'Academic Level'}</label>
                  <select
                    value={academicLevel}
                    onChange={(e) => setAcademicLevel(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                  >
                    <option value="1st Year">1st Year (Undergraduate)</option>
                    <option value="2nd Year">2nd Year (Undergraduate)</option>
                    <option value="3rd Year">3rd Year (Undergraduate)</option>
                    <option value="4th Year">4th Year (Undergraduate / Capstone)</option>
                    <option value="Masters / Postgraduate">Masters / Postgraduate (M.Tech / MS / MCA)</option>
                    <option value="PhD Scholar">PhD Scholar / Doctoral Researcher</option>
                    <option value="Faculty / Researcher">Faculty / Academic Mentor</option>
                  </select>
                </div>
              </div>
            )}

            {currentUser.role === 'university' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.stateLabel || 'State'}</label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                  >
                    {INDIAN_STATES.map((st: any) => (
                      <option key={st.code} value={st.name}>{st.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.cityBlockLabel || 'City'}</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Ranchi, Jamshedpur, Bengaluru"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t.preferredLanguage}</label>
              <select
                value={preferredLang}
                onChange={(e) => setPreferredLang(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="hinglish">Hinglish</option>
              </select>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                disabled={isUpdatingProfile}
                className="px-6 py-2.5 bg-[#006837] text-white text-xs sm:text-sm font-bold rounded-xl hover:bg-[#00522c] transition shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {isUpdatingProfile ? 'Saving...' : t.saveChanges}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB: MY CHALLENGES */}
      {activeProfileTab === 'my-challenges' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.myChallenges}</h3>
              <p className="text-xs text-slate-500">Challenges registered by your account with real-time status.</p>
            </div>
            <button
              onClick={() => {
                setIsLoadingChallenges(true);
                ApiClient.getMyChallenges().then(setMyChallenges).finally(() => setIsLoadingChallenges(false));
              }}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingChallenges ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {isLoadingChallenges ? (
            <div className="p-12 text-center text-xs text-slate-400">Loading your challenges...</div>
          ) : myChallenges.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <div className="text-sm font-bold text-slate-700 mb-1">{t.noSubmittedChallenges}</div>
              <p className="text-xs text-slate-400 mb-4">Have an infrastructure, water, road, or school problem to report?</p>
              <button
                onClick={() => setActiveView('report')}
                className="px-5 py-2.5 bg-[#006837] text-white text-xs font-bold rounded-xl hover:bg-[#00522c] transition shadow-xs cursor-pointer"
              >
                {t.shareAChallenge}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {myChallenges.map((challenge) => {
                const beforePhoto = challenge.evidencePhotos?.[0] || challenge.attachments?.[0];
                const rawAfter = challenge.resolutionPhotos?.[0];
                const afterPhoto = typeof rawAfter === 'string' ? rawAfter : rawAfter?.url;
                const latestTimeline = challenge.timelineUpdates && challenge.timelineUpdates.length > 0
                  ? challenge.timelineUpdates[challenge.timelineUpdates.length - 1]
                  : null;

                const slaStatus = calculateSlaStatus(challenge.slaDeadline, challenge.status as string, challenge.resolvedAt);
                const slaRemaining = getSlaRemainingLabel(challenge.slaDeadline, challenge.status as string);
                const isProofSubmitted = (challenge.status as string) === 'Resolution Submitted' ||
                  (challenge.authorityStatus as string) === 'Resolution Submitted' ||
                  (challenge.authorityStatus as string) === 'Resolved' ||
                  (challenge.status as string) === 'Resolved' ||
                  Boolean(afterPhoto);

                const formatCoords = (coords: any): string | null => {
                  if (!coords) return null;
                  if (typeof coords === 'string') return coords;
                  if (typeof coords === 'object' && typeof coords.lat === 'number' && typeof coords.lng === 'number') {
                    return `${coords.lat.toFixed(4)}°N, ${coords.lng.toFixed(4)}°E`;
                  }
                  return null;
                };

                const displayGps = formatCoords(challenge.resolutionCoordinates) ||
                  formatCoords(challenge.coordinates) ||
                  'Verified Field GPS';

                const reopenCount = challenge.reopenCount ?? 0;
                const isEscalatedOrSupervised = challenge.isEscalated || reopenCount >= 2;
                const isReopenModalOpen = reopenModalChallengeId === challenge.id;
                const thisToast = verificationToast?.id === challenge.id ? verificationToast : null;

                return (
                  <div
                    key={challenge.id}
                    className={`bg-white rounded-2xl border ${
                      isEscalatedOrSupervised ? 'border-rose-300 shadow-md ring-1 ring-rose-200' : 'border-slate-200 shadow-xs'
                    } p-5 sm:p-6 transition space-y-4`}
                  >
                    {/* Toast Notification per Challenge */}
                    {thisToast && (
                      <div className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200 ${
                        thisToast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
                      }`}>
                        {thisToast.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />}
                        <span>{thisToast.text}</span>
                      </div>
                    )}

                    {/* ESCALATION BANNER (If escalated or reopens >= 2) */}
                    {isEscalatedOrSupervised && (
                      <div className="p-3.5 bg-gradient-to-r from-rose-50 to-red-100/80 border-2 border-rose-300 rounded-xl text-rose-950 text-xs font-black flex items-center justify-between gap-3 animate-pulse">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>🚨 ESCALATED: Department Supervisor Review Required</span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-mono text-[10px]">
                          {reopenCount >= 2 ? `${reopenCount} REOPENS` : 'SLA BREACH'}
                        </span>
                      </div>
                    )}

                    {/* HEADER: 11-FIELD TRACKING METADATA PILLS */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* 1. Complaint ID */}
                        <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-mono border border-slate-200">
                          #{challenge.id}
                        </span>

                        {/* 2. Category */}
                        <span className="text-xs px-2.5 py-1 rounded-lg bg-emerald-50 text-[#006837] font-bold border border-emerald-200">
                          {challenge.category}
                        </span>

                        {/* 3. Subcategory */}
                        {(challenge.aiSubcategory || challenge.category) && (
                          <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                            {challenge.aiSubcategory || challenge.category}
                          </span>
                        )}

                        {/* 7. Priority */}
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                          challenge.severity === 'Critical' || challenge.priority === 'Critical'
                            ? 'bg-red-100 text-red-800 border border-red-200'
                            : challenge.severity === 'High' || challenge.priority === 'High'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-blue-100 text-blue-800 border border-blue-200'
                        }`}>
                          Priority: {challenge.severity || challenge.priority || 'Medium'}
                        </span>

                        {/* 8. Current Status */}
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md ${
                          (challenge.status as string) === 'Closed'
                            ? 'bg-slate-200 text-slate-800'
                            : (challenge.status as string) === 'Resolved' || (challenge.status as string) === 'Resolution Submitted'
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                            : (challenge.status as string) === 'Reopened'
                            ? 'bg-rose-100 text-rose-900 border border-rose-200 font-black'
                            : (challenge.status as string) === 'In Progress' || (challenge.authorityStatus as string) === 'Work In Progress'
                            ? 'bg-blue-100 text-blue-900 border border-blue-200'
                            : 'bg-amber-100 text-amber-900 border border-amber-200'
                        }`}>
                          Status: {challenge.status}
                        </span>

                        {/* Reopen Counter Badge */}
                        {reopenCount > 0 && (
                          <span className="text-[11px] font-black px-2 py-0.5 rounded-md bg-orange-100 text-orange-800 border border-orange-200">
                            Complaint Reopened: {reopenCount} / 3
                          </span>
                        )}
                      </div>

                      {/* 9. Submitted Date */}
                      <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Submitted: {formatDate(challenge.reportedAt || challenge.createdAt)}</span>
                      </span>
                    </div>

                    {/* 4. Issue Title & Description */}
                    <div>
                      <h4 className="text-lg font-black text-slate-900 leading-snug">{challenge.title}</h4>
                      <p className="text-xs text-slate-700 mt-1 leading-relaxed line-clamp-3">
                        {challenge.description}
                      </p>
                    </div>

                    {/* 11-FIELD DETAILS GRID: Department, Area, SLA Badge, Anonymized Officer */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                      {/* 5. Assigned Department */}
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-slate-400" />
                          Department
                        </span>
                        <div className="font-bold text-slate-900 mt-0.5 line-clamp-1">
                          {challenge.assignedDepartment || challenge.currentAuthority || 'Public Works & Municipal Services'}
                        </div>
                      </div>

                      {/* 6. Area / Jurisdiction */}
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          Area / Jurisdiction
                        </span>
                        <div className="font-bold text-slate-900 mt-0.5 line-clamp-1">
                          {challenge.area || (challenge.village && challenge.village !== 'Not provided' ? `${challenge.village}, ${challenge.district}` : challenge.district || 'Jharkhand')}
                        </div>
                      </div>

                      {/* 10. SLA Badge & Deadline */}
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          Statutory SLA
                        </span>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                            slaStatus === 'COMPLETED' ? 'bg-blue-100 text-blue-800' :
                            slaStatus === 'BREACHED' ? 'bg-red-100 text-red-800 animate-pulse' :
                            slaStatus === 'DUE_SOON' ? 'bg-amber-100 text-amber-800' :
                            'bg-emerald-100 text-emerald-800'
                          }`}>
                            {slaStatus}
                          </span>
                          <span className="text-[11px] text-slate-600 font-medium">
                            {slaRemaining.label}
                          </span>
                        </div>
                      </div>

                      {/* 11. Anonymized Assigned Officer Title */}
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-slate-400" />
                          Assigned Officer
                        </span>
                        <div className="font-bold text-emerald-800 mt-0.5 line-clamp-1">
                          {challenge.assignedOfficerTitle || (challenge.assignedToName ? 'Designated Field Officer' : 'Assigned Departmental Officer')}
                        </div>
                        <div className="text-[10px] text-slate-400">Official Field Staff</div>
                      </div>
                    </div>

                    {/* CITIZEN RESOLUTION VERIFICATION CARD (When proof is submitted) */}
                    {isProofSubmitted && (
                      <div className="bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/40 rounded-xl border-2 border-emerald-300 p-4 sm:p-5 shadow-xs space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                              ✓
                            </span>
                            <div>
                              <h5 className="text-sm font-black text-emerald-950 leading-tight">
                                Official Resolution Evidence Submitted
                              </h5>
                              <p className="text-[11px] text-emerald-700">
                                Designated government team has submitted ground proof of work completion.
                              </p>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-mono text-[11px] font-black">
                            CITIZEN VERIFICATION ACTIVE
                          </span>
                        </div>

                        {/* Evidence Photos: Before vs After with GPS & Tamper-Proof Stamp */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Before Photo */}
                          <div className="p-3 bg-white rounded-xl border border-slate-200">
                            <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5 flex items-center gap-1">
                              <Camera className="w-3 h-3 text-slate-400" />
                              📷 Original Citizen Evidence (Before)
                            </span>
                            {beforePhoto ? (
                              <img
                                src={beforePhoto}
                                alt="Before Problem Evidence"
                                className="w-full h-36 object-cover rounded-lg border border-slate-100"
                              />
                            ) : (
                              <div className="h-36 flex items-center justify-center text-slate-400 italic text-xs bg-slate-50 rounded-lg">
                                No before photo attached
                              </div>
                            )}
                          </div>

                          {/* After Photo (Resolution Evidence) */}
                          <div className="p-3 bg-white rounded-xl border-2 border-emerald-200 shadow-xs">
                            <span className="text-[10px] font-bold text-emerald-700 uppercase block mb-1.5 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              ✅ Official Resolution Evidence (After)
                            </span>
                            {afterPhoto ? (
                              <div className="relative group">
                                <img
                                  src={afterPhoto}
                                  alt="Official After Resolution Evidence"
                                  className="w-full h-36 object-cover rounded-lg border border-emerald-200"
                                />
                                <div className="absolute bottom-2 left-2 right-2 bg-slate-950/80 backdrop-blur-xs text-white text-[9px] px-2 py-1 rounded font-mono truncate">
                                  📍 {displayGps}
                                </div>
                              </div>
                            ) : (
                              <div className="h-36 flex items-center justify-center text-emerald-700 italic text-xs bg-emerald-50/50 rounded-lg text-center px-4">
                                Resolution reported by field team.
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Resolution Compliance Metadata */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs bg-white p-3 rounded-lg border border-emerald-200">
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block">VERIFIED GPS LOCATION</span>
                            <span className="font-mono font-bold text-slate-800 text-[11px] truncate block">
                              {displayGps}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block">RESOLUTION TIMESTAMP</span>
                            <span className="font-semibold text-slate-800 text-[11px] block">
                              {challenge.resolvedAt ? formatDate(challenge.resolvedAt) : latestTimeline?.date || 'Recent Field Submission'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block">OFFICER NOTES</span>
                            <span className="text-slate-700 text-[11px] line-clamp-2 block">
                              {challenge.resolutionNotes || latestTimeline?.notes || 'Statutory resolution completed in accordance with quality standards.'}
                            </span>
                          </div>
                        </div>

                        {/* Citizen Action Verification Buttons */}
                        {(challenge.status as string) !== 'Closed' && (
                          <div className="pt-2 border-t border-emerald-200/70 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <p className="text-xs text-slate-600 font-medium">
                                Has the problem been resolved satisfactorily on the ground?
                              </p>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleConfirmCitizenResolution(challenge.id)}
                                  disabled={isSubmittingVerification}
                                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  <Check className="w-4 h-4" />
                                  <span>{isSubmittingVerification && verifyingChallengeId === challenge.id ? 'Confirming...' : 'Confirm Resolution'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (reopenCount >= 3) {
                                      alert('This complaint has reached the maximum statutory limit of 3 reopens and is escalated to the State Apex Authority.');
                                      return;
                                    }
                                    setReopenModalChallengeId(isReopenModalOpen ? null : challenge.id);
                                  }}
                                  disabled={isSubmittingVerification}
                                  className={`px-4 py-2 text-xs font-black rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer ${
                                    isReopenModalOpen
                                      ? 'bg-slate-200 text-slate-700'
                                      : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                  }`}
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>{isReopenModalOpen ? 'Cancel' : 'Reject / Reopen'}</span>
                                </button>
                              </div>
                            </div>

                            {/* REOPEN INPUT FORM (Expanded when citizen clicks Reject / Reopen) */}
                            {isReopenModalOpen && (
                              <div className="bg-rose-50/90 border border-rose-200 rounded-xl p-3.5 space-y-3 animate-in fade-in duration-150">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-black text-rose-900 flex items-center gap-1.5">
                                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                                    <span>Reopen Complaint (Attempt {reopenCount + 1} of 3)</span>
                                  </span>
                                  {reopenCount >= 1 && (
                                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-200 text-rose-950">
                                      ⚠️ Next action triggers Department Supervisor Review
                                    </span>
                                  )}
                                </div>

                                <textarea
                                  value={reopenFeedback}
                                  onChange={(e) => setReopenFeedback(e.target.value)}
                                  placeholder="Describe specifically why this resolution is unacceptable or incomplete (e.g. 'Pothole still visible', 'Debris not cleared', 'Water supply pressure still zero')..."
                                  rows={2}
                                  className="w-full p-2.5 bg-white border border-rose-300 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                                />

                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReopenModalChallengeId(null);
                                      setReopenFeedback('');
                                    }}
                                    className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 font-semibold"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleReopenCitizenResolution(challenge.id)}
                                    disabled={isSubmittingVerification || !reopenFeedback.trim()}
                                    className="px-4 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-black rounded-lg transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>{isSubmittingVerification ? 'Submitting...' : 'Submit Reopen & Alert Supervisor'}</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Dual/Triple Track Status Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                      {/* Statutory Authority Ground Track */}
                      <div className={`p-3 rounded-xl border ${
                        challenge.isEscalated ? 'bg-rose-50/70 border-rose-300' : 'bg-amber-50/70 border-amber-200/80'
                      }`}>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider block">
                            🏛️ Statutory Authority
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            challenge.currentAuthorityLevel === 'state' ? 'bg-purple-200 text-purple-950' :
                            challenge.currentAuthorityLevel === 'district' ? 'bg-rose-200 text-rose-950' :
                            challenge.currentAuthorityLevel === 'subdivision' ? 'bg-amber-200 text-amber-950' :
                            'bg-emerald-200 text-emerald-950'
                          }`}>
                            {challenge.currentAuthorityLevel === 'state' ? 'L3 State Apex' :
                             challenge.currentAuthorityLevel === 'district' ? 'L2 DC' :
                             challenge.currentAuthorityLevel === 'subdivision' ? 'L1 SDO' :
                             'L0 Local Unit'}
                          </span>
                        </div>
                        <div className="font-bold text-slate-900 mt-1 line-clamp-1">
                          {challenge.currentAuthority || challenge.assignedAuthority || 'Assigned to Local Field Authority'}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-1">
                          <span className="text-slate-600 text-[11px]">Lifecycle:</span>
                          <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                            challenge.authorityStatus === 'Resolved' || challenge.authorityStatus === 'Verified'
                              ? 'bg-emerald-200 text-emerald-900'
                              : challenge.authorityStatus === 'Work In Progress'
                              ? 'bg-purple-200 text-purple-900'
                              : 'bg-amber-200 text-amber-900'
                          }`}>
                            {challenge.authorityStatus || 'Assigned'}
                          </span>
                        </div>
                      </div>

                      {/* University R&D Track */}
                      <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80">
                        <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wider block">
                          🎓 University R&D Track
                        </span>
                        <div className="font-bold text-slate-900 mt-1 line-clamp-1">
                          {challenge.assignedUniversity || 'BIT Mesra / Jharkhand Technical Universities'}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-1">
                          <span className="text-slate-600 text-[11px]">Milestone:</span>
                          <span className="font-bold text-blue-800 bg-blue-200/80 px-1.5 py-0.5 rounded text-[10px]">
                            {challenge.rdStatus || 'Matched'}
                          </span>
                        </div>
                      </div>

                      {/* Scientist R&D Track */}
                      <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200/80 sm:col-span-2 lg:col-span-1">
                        <span className="text-[10px] font-bold text-purple-900 uppercase tracking-wider block">
                          🔬 Scientist R&D Track
                        </span>
                        <div className="font-bold text-slate-900 mt-1 line-clamp-1">
                          {challenge.isScientistRdEligible ? (challenge.scientistRdStatus || 'R&D Candidate') : 'Non-R&D Track'}
                        </div>
                        <div className="text-[11px] text-purple-800 mt-1">
                          {challenge.isScientistRdEligible ? 'Expertise: Environmental / Civil' : `Impact: ${challenge.impactScore || 75}/100`}
                        </div>
                      </div>
                    </div>

                    {/* Escalation Audit History for Citizen */}
                    {challenge.escalationHistory && challenge.escalationHistory.length > 0 && (
                      <div className="text-xs p-2.5 rounded-lg bg-rose-50/70 border border-rose-200 text-rose-950 space-y-1">
                        <span className="font-bold flex items-center gap-1 text-[11px] text-rose-900">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                          <span>Hierarchical Escalation History:</span>
                        </span>
                        {challenge.escalationHistory.map((esc, i) => (
                          <div key={i} className="text-[11px] text-slate-700 pl-4 border-l-2 border-rose-300">
                            <strong>{new Date(esc.escalatedAt).toLocaleDateString()}:</strong> Escalated from {esc.fromAuthority} to <strong>{esc.toAuthority}</strong> (Tier {esc.toLevel}) — <em>{esc.reason}</em>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Footer Actions */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
                        <Heart className="w-4 h-4 text-red-500 fill-red-500" />
                        <span>{challenge.supporters} Community Supporters</span>
                      </div>

                      <button
                        onClick={() => openProblemDetail(challenge.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006837] hover:bg-[#00522c] text-white text-xs font-bold transition shadow-xs cursor-pointer"
                      >
                        <span>View Complete Progress</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: SUPPORTED CHALLENGES */}
      {activeProfileTab === 'supported-challenges' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.supportedChallenges}</h3>
              <p className="text-xs text-slate-500">Challenges you have endorsed (+1 Support) in the community.</p>
            </div>
            <button
              onClick={() => {
                setIsLoadingChallenges(true);
                ApiClient.getSupportedChallenges().then(setSupportedChallenges).finally(() => setIsLoadingChallenges(false));
              }}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingChallenges ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {isLoadingChallenges ? (
            <div className="p-12 text-center text-xs text-slate-400">Loading supported challenges...</div>
          ) : supportedChallenges.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <Heart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <div className="text-sm font-bold text-slate-700 mb-1">{t.noSupportedChallenges}</div>
              <p className="text-xs text-slate-400 mb-4">Endorse priority problems to bring them to administrative attention.</p>
              <button
                onClick={() => setActiveView('home')}
                className="px-5 py-2.5 bg-[#006837] text-white text-xs font-bold rounded-xl hover:bg-[#00522c] transition shadow-xs cursor-pointer"
              >
                {t.exploreChallenges}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {supportedChallenges.map((challenge) => (
                <div
                  key={challenge.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs hover:border-emerald-300 transition"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-[#006837]">
                      {challenge.category}
                    </span>
                    <span className="text-xs text-slate-500">{challenge.district}</span>
                  </div>

                  <h4 className="text-base font-bold text-slate-900 mb-1">{challenge.title}</h4>
                  <p className="text-xs text-slate-600 line-clamp-2 mb-3">{challenge.description}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-red-600">
                      <Heart className="w-4 h-4 fill-red-600" />
                      <span>Supported by You • {challenge.supporters} Community Supporters</span>
                    </div>

                    <button
                      onClick={() => openProblemDetail(challenge.id)}
                      className="inline-flex items-center gap-1 font-bold text-[#006837] hover:underline cursor-pointer"
                    >
                      <span>Track Status</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: MY INNOVATIONS */}
      {activeProfileTab === 'my-innovations' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.myInnovationsTab}</h3>
              <p className="text-xs text-slate-500">
                Technology, AI, IoT and software solutions you have contributed to Jharkhand societal challenges.
              </p>
            </div>
            <button
              onClick={() => setActiveView('student')}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center space-x-1.5 cursor-pointer self-start sm:self-auto"
            >
              <span>💡</span>
              <span>{t.exploreOpenChallenges}</span>
            </button>
          </div>

          {isLoadingInnovations ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
              Loading your contributed innovations...
            </div>
          ) : myInnovations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-lg mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900">{t.noInnovationsYet}</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Discover real community challenges from Jharkhand and propose technical solutions, algorithms, and prototypes.
              </p>
              <button
                onClick={() => setActiveView('student')}
                className="mt-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition cursor-pointer"
              >
                {t.exploreOpenChallenges}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myInnovations.map((inv) => (
                <div key={inv.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-slate-900 text-sm leading-snug">{inv.title}</h4>
                    {(inv.aiAnalysis?.aiMatchScore !== undefined || inv.aiAnalysis?.matchScore !== undefined || inv.aiMatchScore !== undefined) && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 shrink-0">
                        AI Match: {inv.aiAnalysis?.aiMatchScore ?? inv.aiAnalysis?.matchScore ?? inv.aiMatchScore}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {inv.proposedSolution}
                  </p>
                  {inv.technologyUsed && (
                    <div className="flex flex-wrap gap-1">
                      {(Array.isArray(inv.technologyUsed) ? inv.technologyUsed : (inv.technologyUsed ? String(inv.technologyUsed).split(',') : [])).map((tech: any, idx: number) => (
                        <span key={idx} className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-semibold rounded">
                          {typeof tech === 'string' ? tech.trim() : String(tech || '').trim()}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Status: <strong className="text-slate-800">{inv.status}</strong></span>
                    <button
                      onClick={() => openProblemDetail(inv.challengeId)}
                      className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center space-x-1 cursor-pointer"
                    >
                      <span>View Challenge</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: MY RESEARCH PROPOSALS (Scientist Role) */}
      {activeProfileTab === 'my-proposals' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-emerald-600" />
                <span>My Scientific Research Proposals</span>
              </h3>
              <p className="text-xs text-slate-500">
                Track formal peer and administrative reviews for your submitted research investigations.
              </p>
            </div>
            <button
              onClick={() => setActiveView('scientist-dashboard')}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center space-x-1.5 cursor-pointer self-start sm:self-auto"
            >
              <FlaskConical className="w-4 h-4" />
              <span>Scientist R&D Dashboard</span>
            </button>
          </div>

          {isLoadingProposals ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
              Loading your research proposals...
            </div>
          ) : myProposals.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-lg mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <FlaskConical className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900">No Research Proposals Submitted Yet</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Explore specialized mining, environmental, toxicological, and civic health challenges across Jharkhand and initiate research proposals.
              </p>
              <button
                onClick={() => setActiveView('scientist-dashboard')}
                className="mt-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition cursor-pointer"
              >
                Explore Scientist Opportunities
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myProposals.map((prop) => (
                <div key={prop.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-slate-900 text-sm leading-snug">{prop.title}</h4>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                      {prop.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {prop.abstract}
                  </p>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Target Challenge:</span>
                      <span className="font-mono font-bold text-slate-800">{prop.challengeId}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Timeline:</span>
                      <span className="font-semibold text-slate-800">{prop.timeline || '6 Months'}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Submitted:</span>
                      <span className="text-slate-500">{prop.createdAt ? formatDate(prop.createdAt) : 'Recently'}</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-mono text-[11px]">{prop.id}</span>
                    <button
                      onClick={() => openProblemDetail(prop.challengeId)}
                      className="text-emerald-700 hover:text-emerald-900 font-bold flex items-center space-x-1 cursor-pointer"
                    >
                      <span>View Problem Track</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: GOVERNMENT OFFICER PERFORMANCE & RECOGNITION */}
      {activeProfileTab === 'performance' && (
        <div className="space-y-6 max-w-4xl">
          {isLoadingPerformance ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-700">Evaluating official performance & ledger records...</p>
            </div>
          ) : (
            <>
              {/* Performance Header Summary */}
              <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-950 text-white rounded-2xl p-6 sm:p-8 shadow-md border border-slate-700">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse"></span>
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                        Official Service Record & Recognition Profile
                      </span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-1">
                      {officerPerformance?.officerName || currentUser.fullName || currentUser.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1">
                      {officerPerformance?.designation || currentUser.designation || 'Government Officer'} • {officerPerformance?.department || currentUser.department || 'Public Administration'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300">
                        Level: {(officerPerformance?.hierarchyLevel || currentUser.hierarchyLevel || 'state').toUpperCase()}
                      </span>
                      {officerPerformance?.district && (
                        <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300">
                          District: {officerPerformance.district}
                        </span>
                      )}
                      {officerPerformance?.subdivision && (
                        <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300">
                          Subdivision: {officerPerformance.subdivision}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right sm:text-right bg-slate-800/80 p-4 rounded-xl border border-slate-700 shrink-0">
                    <span className="text-slate-400 text-xs font-bold block uppercase tracking-wider">Performance Points</span>
                    <span className="text-3xl sm:text-4xl font-black text-amber-400">
                      {officerPerformance?.performancePoints ?? (currentUser.performancePoints || 0)}
                    </span>
                    <div className="mt-1">
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black uppercase ${
                        (officerPerformance?.performanceTier || currentUser.performanceTier) === 'Outstanding'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : (officerPerformance?.performanceTier || currentUser.performanceTier) === 'High Performer'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : (officerPerformance?.performanceTier || currentUser.performanceTier) === 'Reliable'
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                          : 'bg-slate-700 text-slate-300 border border-slate-600'
                      }`}>
                        Tier: {officerPerformance?.performanceTier || currentUser.performanceTier || 'Developing'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Performance Metrics Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-slate-400 text-xs font-bold block uppercase">SLA Compliance</span>
                  <span className="text-2xl font-black text-emerald-600">
                    {(officerPerformance?.slaComplianceRate ?? (currentUser.slaComplianceRate || 100)).toFixed(1)}%
                  </span>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    {officerPerformance?.slaCompliantCount ?? 0} resolved on time
                  </span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-slate-400 text-xs font-bold block uppercase">Resolved Cases</span>
                  <span className="text-2xl font-black text-slate-900">
                    {officerPerformance?.resolvedComplaints ?? (currentUser.resolvedComplaints || 0)}
                  </span>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    of {officerPerformance?.totalAssignedComplaints ?? 0} total assigned
                  </span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-slate-400 text-xs font-bold block uppercase">Avg Resolution</span>
                  <span className="text-2xl font-black text-blue-600">
                    {(officerPerformance?.avgResolutionHours ?? (currentUser.avgResolutionHours || 0)).toFixed(0)}h
                  </span>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    Average turnaround time
                  </span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-slate-400 text-xs font-bold block uppercase">Escalated / Warnings</span>
                  <span className={`text-2xl font-black ${(officerPerformance?.escalatedComplaints || 0) > 0 ? 'text-red-600' : 'text-slate-900'}`}>
                    {officerPerformance?.escalatedComplaints ?? 0}
                  </span>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    {officerPerformance?.warningsCount ?? 0} recorded penalties
                  </span>
                </div>
              </div>

              {/* System Promotion Recommendation Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                      Automated Seniority & Recognition Recommendation
                    </span>
                    <h3 className="text-lg font-black text-slate-900 mt-0.5">
                      {officerPerformance?.promotionRecommendation || currentUser.promotionRecommendation || 'Standard Monitoring'}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-50 text-amber-900 border border-amber-300 shrink-0">
                    System Evaluation
                  </span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  {officerPerformance?.promotionRecommendationNotes || currentUser.promotionRecommendationNotes || 'Officer maintains reliable baseline operational delivery in accordance with statutory requirements.'}
                </p>

                {/* Mandatory Statutory Disclaimer */}
                <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-950 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    <span className="font-bold block">Statutory Notice:</span>
                    This is a system performance recommendation based on SLA compliance and verified civic resolutions, not an automatic statutory promotion. Official promotions remain subject to Departmental Promotion Committee (DPC) review, seniority rules, and applicable government regulations.
                  </p>
                </div>
              </div>

              {/* Performance Points Audit Ledger */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-600" />
                    Points Ledger & Transaction History
                  </h3>
                  <span className="text-xs text-slate-500 font-mono">
                    {officerLedger.length} total events logged
                  </span>
                </div>

                {officerLedger.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-100">
                    No points transactions recorded yet. Points will be automatically awarded as complaints are resolved within statutory SLA or verified with AFTER evidence.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {officerLedger.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className={`font-mono font-black text-xs px-2 py-0.5 rounded-md ${
                              item.pointsChange > 0
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {item.pointsChange > 0 ? `+${item.pointsChange}` : item.pointsChange} pts
                            </span>
                            <span className="font-bold text-slate-900">{item.reason}</span>
                          </div>
                          {item.challengeTitle && (
                            <p className="text-slate-600 text-[11px]">
                              Case: <span className="font-semibold">{item.challengeTitle}</span> ({item.challengeId})
                            </p>
                          )}
                          <span className="text-slate-400 text-[10px] block">
                            Logged: {formatDate(item.createdAt || item.timestamp)} by {item.calculatedBy}
                          </span>
                        </div>

                        <div className="text-right sm:text-right shrink-0">
                          <span className="text-[11px] text-slate-500 font-mono">
                            {item.previousPoints} $\rightarrow$ <span className="font-bold text-slate-900">{item.newPoints} pts</span>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB: SETTINGS & SECURITY */}
      {activeProfileTab === 'settings' && (
        <div className="space-y-8 max-w-2xl">
          {/* Change Password Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <h3 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#006837]" />
              {t.changePassword}
            </h3>
            <p className="text-xs text-slate-500 mb-6">Ensure your account uses a secure password with at least 6 characters.</p>

            {passwordMessage && (
              <div
                className={`p-3.5 rounded-xl mb-6 flex items-start gap-2.5 text-xs font-medium ${
                  passwordMessage.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                {passwordMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <span>{passwordMessage.text}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.currentPassword}</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.newPassword}</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.confirmNewPassword}</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="px-6 py-2.5 bg-[#006837] text-white text-xs sm:text-sm font-bold rounded-xl hover:bg-[#00522c] transition shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isChangingPassword ? 'Updating...' : t.changePassword}
                </button>
              </div>
            </form>
          </div>

          {/* Delete Account Danger Zone */}
          <div className="bg-red-50/50 rounded-2xl border border-red-200 p-6 sm:p-8 shadow-xs">
            <h3 className="text-lg font-bold text-red-900 mb-1 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-600" />
              {t.deleteAccount}
            </h3>
            <p className="text-xs text-red-700 leading-relaxed mb-4">
              {t.deleteAccountWarning}
            </p>

            <button
              onClick={() => setShowDeleteModal(true)}
              className="px-4 py-2.5 bg-red-600 text-white text-xs font-bold rounded-xl hover:bg-red-700 transition shadow-xs cursor-pointer"
            >
              {t.deleteAccount}
            </button>
          </div>
        </div>
      )}

      {/* DELETE ACCOUNT CONFIRMATION MODAL */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-8 max-w-md w-full animate-in fade-in duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-black text-slate-900 text-center mb-2">
              {t.confirmDeleteAccount}
            </h3>
            <p className="text-xs text-slate-600 text-center mb-6 leading-relaxed">
              {t.deleteAccountWarning}
            </p>

            {deleteError && (
              <div className="p-3 rounded-lg bg-red-50 text-red-700 text-xs mb-4 font-semibold">
                {deleteError}
              </div>
            )}

            <div className="mb-6">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.enterPasswordToDelete}
              </label>
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:ring-2 focus:ring-red-500 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletePassword('');
                  setDeleteError(null);
                }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeletingAccount}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                {isDeletingAccount ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
