import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserRole,
  Language,
  Problem,
  DistrictData,
  ImpactStory,
  Notification,
  LifecycleStage,
  TeamMember,
  UserProfile,
  ProfileTab,
  TimelineUpdate,
} from '../types';
import {
  INITIAL_PROBLEMS,
  JHARKHAND_DISTRICTS,
  INITIAL_IMPACT_STORIES,
  INITIAL_NOTIFICATIONS,
} from '../data/civicData';
import { ApiClient, DuplicateCheckResult } from '../utils/apiClient';
import { TRANSLATIONS } from '../utils/translations';
import confetti from 'canvas-confetti';

export type ActiveView =
  | 'home'
  | 'report'
  | 'problem-detail'
  | 'university'
  | 'student'
  | 'industry'
  | 'government'
  | 'scientist'
  | 'scientist-dashboard'
  | 'admin'
  | 'impact-stories'
  | 'search'
  | 'profile'
  | 'login'
  | 'contribute-idea';

export type PendingAction =
  | { type: 'report' }
  | { type: 'support'; problemId: string }
  | { type: 'contribute-idea'; problemId: string }
  | null;

export interface AppContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  selectedProblemId: string | null;
  setSelectedProblemId: (id: string | null) => void;
  selectedDistrict: string | null;
  setSelectedDistrict: (district: string | null) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string | null;
  setSelectedCategory: (cat: string | null) => void;
  currentUser: UserProfile | null;
  isLoginModalOpen: boolean;
  setIsLoginModalOpen: (open: boolean) => void;
  loginModalMode: 'login' | 'register' | 'forgot';
  setLoginModalMode: (mode: 'login' | 'register' | 'forgot') => void;
  loginModalInitialRole?: UserRole;
  setLoginModalInitialRole?: (role?: UserRole) => void;
  openLoginModal: (mode?: 'login' | 'register' | 'forgot', initialRole?: UserRole) => void;
  pendingAction: PendingAction;
  setPendingAction: (action: PendingAction) => void;
  triggerChallengeSubmission: () => void;
  triggerSupportChallenge: (problemId: string) => boolean;
  triggerContributeIdea: (problemId: string) => void;
  login: (profile: UserProfile) => void;
  logout: () => void;
  problems: Problem[];
  districts: DistrictData[];
  impactStories: ImpactStory[];
  notifications: Notification[];
  isLoading: boolean;
  addProblem: (problem: Problem) => Promise<Problem>;
  supportProblem: (id: string) => Promise<void>;
  acceptProblemByUniversity: (problemId: string, universityName: string, facultyMentor: string) => Promise<void>;
  formStudentTeam: (problemId: string, teamName: string, students: TeamMember[]) => Promise<void>;
  pledgeIndustrySupport: (problemId: string, needId: string, partnerName: string) => Promise<void>;
  mergeProblems: (targetId: string, duplicateIds: string[]) => void;
  advanceLifecycle: (problemId: string, nextStage: LifecycleStage, actor: string, notes: string) => Promise<void>;
  updateAuthorityStatus: (
    problemId: string,
    status: string,
    actionRequired?: string,
    evidence?: string[],
    notes?: string,
    assignedDepartment?: string,
    assignedAuthority?: string
  ) => Promise<void>;
  updateRdStatus: (
    problemId: string,
    rdStatus: string,
    prototypeResearchOutput?: string,
    notes?: string
  ) => Promise<void>;
  withdrawChallenge: (id: string) => Promise<boolean>;
  checkDuplicate: (candidate: {
    title?: string;
    description: string;
    category?: string;
    subcategory?: string;
    district?: string;
    village?: string;
  }) => Promise<DuplicateCheckResult>;
  markNotificationRead: (id: string) => void;
  openProblemDetail: (id: string) => void;
  activeProfileTab: ProfileTab;
  setActiveProfileTab: (tab: ProfileTab) => void;
  openProfile: (tab?: ProfileTab) => void;
  refreshCurrentUser: () => Promise<void>;
  reloadChallengesAndNotifications: () => Promise<void>;
  resetToDefaultData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function resolvePortalForRole(role: string | null | undefined): ActiveView | null {
  if (!role || typeof role !== 'string') return null;
  const normalized = role.toLowerCase().trim();
  switch (normalized) {
    case 'student':
      return 'student';
    case 'university':
      return 'university';
    case 'government':
    case 'government_employee':
      return 'government';
    case 'industry':
      return 'industry';
    case 'scientist':
      return 'scientist-dashboard';
    case 'admin':
    case 'super_admin':
      return 'admin';
    case 'citizen':
      return 'profile';
    default:
      return null;
  }
}

const SESSION_STORAGE_KEY_USER = 'civinova_user_session';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      if (typeof window !== 'undefined') {
        const savedUser = sessionStorage.getItem(SESSION_STORAGE_KEY_USER);
        if (savedUser) {
          const parsed = JSON.parse(savedUser);
          if (parsed && parsed.role) {
            return {
              ...parsed,
              role: (parsed.role as string).toLowerCase().trim() as UserRole,
            };
          }
        }
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [role, setRole] = useState<UserRole>(() => {
    if (currentUser?.role) {
      return (currentUser.role as string).toLowerCase().trim() as UserRole;
    }
    return 'citizen';
  });

  const [language, setLanguageState] = useState<Language>(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('civinova_lang') as Language;
        if (saved === 'en' || saved === 'hi' || saved === 'hinglish') return saved;
      }
    } catch {
      // ignore
    }
    return 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('civinova_lang', lang);
      }
    } catch {
      // ignore
    }
  };

  const [activeView, setActiveViewRaw] = useState<ActiveView>(() => {
    if (typeof window !== 'undefined') {
      const pathname = window.location.pathname.toLowerCase();
      if (pathname === '/admin' || pathname === '/admin/login') {
        return 'admin';
      }
    }
    if (currentUser?.role && currentUser.role.toLowerCase().trim() !== 'citizen') {
      const portal = resolvePortalForRole(currentUser.role);
      if (portal) return portal;
    }
    return 'home';
  });

  const [selectedProblemId, setSelectedProblemId] = useState<string | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [loginModalMode, setLoginModalMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [loginModalInitialRole, setLoginModalInitialRole] = useState<UserRole | undefined>(undefined);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const openLoginModal = (mode: 'login' | 'register' | 'forgot' = 'login', initialRole?: UserRole) => {
    setLoginModalMode(mode);
    if (initialRole) {
      setLoginModalInitialRole(initialRole);
    }
    setIsLoginModalOpen(true);
  };

  const [activeProfileTab, setActiveProfileTab] = useState<ProfileTab>('profile');

  const openProfile = (tab: ProfileTab = 'profile') => {
    if (!currentUser) {
      setIsLoginModalOpen(true);
      return;
    }
    setActiveProfileTab(tab);
    setActiveView('profile');
  };

  // Sync with browser URL pathname on mount and popstate for /admin and /admin/login
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const pathname = window.location.pathname.toLowerCase();
      if (pathname === '/admin' || pathname === '/admin/login') {
        setActiveViewRaw('admin');
        setIsLoginModalOpen(false);
      }

      const handlePopState = () => {
        const path = window.location.pathname.toLowerCase();
        if (path === '/admin' || path === '/admin/login') {
          setActiveViewRaw('admin');
          setIsLoginModalOpen(false);
        }
      };
      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
    }
  }, []);

  const refreshCurrentUser = async () => {
    try {
      const fresh = await ApiClient.getMe();
      if (fresh) {
        const normFresh = {
          ...fresh,
          role: (fresh.role as string).toLowerCase().trim() as UserRole,
        };
        setCurrentUser(normFresh);
        if (typeof window !== 'undefined') {
          sessionStorage.setItem(SESSION_STORAGE_KEY_USER, JSON.stringify(normFresh));
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let isMounted = true;
    const rehydrateSession = async () => {
      const token = ApiClient.getAuthToken();
      if (!token) return;
      try {
        const profile = await ApiClient.getMe();
        if (profile && isMounted) {
          const normRole = (profile.role || '').toLowerCase().trim() as UserRole;
          const validPortal = resolvePortalForRole(normRole);

          if (!validPortal) {
            console.error('Session role unrecognized:', profile.role);
            ApiClient.clearAuthToken();
            if (typeof window !== 'undefined') {
              sessionStorage.removeItem(SESSION_STORAGE_KEY_USER);
            }
            setCurrentUser(null);
            setRole('citizen');
            setActiveViewRaw('home');
            return;
          }

          const normalizedProfile: UserProfile = {
            ...profile,
            role: normRole,
          };

          setCurrentUser(normalizedProfile);
          setRole(normRole);

          if (profile.preferredLanguage) {
            setLanguageState(profile.preferredLanguage);
          }
          if (typeof window !== 'undefined') {
            sessionStorage.setItem(SESSION_STORAGE_KEY_USER, JSON.stringify(normalizedProfile));
          }

          setActiveViewRaw((current) => {
            if (normRole !== 'citizen') {
              if (current === 'home' || current === 'report') {
                return validPortal;
              }
            }
            return current;
          });
        }
      } catch (err) {
        console.warn('Session rehydration warning:', err);
      }
    };
    rehydrateSession();
    return () => {
      isMounted = false;
    };
  }, []);

  const triggerChallengeSubmission = () => {
    if (currentUser) {
      if (currentUser.role !== 'citizen') {
        const portal = resolvePortalForRole(currentUser.role);
        if (portal) setActiveView(portal);
        return;
      }
      setActiveView('report');
    } else {
      setPendingAction({ type: 'report' });
      setIsLoginModalOpen(true);
    }
  };

  const triggerSupportChallenge = (problemId: string): boolean => {
    if (currentUser) {
      supportProblem(problemId);
      return true;
    } else {
      setPendingAction({ type: 'support', problemId });
      setIsLoginModalOpen(true);
      return false;
    }
  };

  const triggerContributeIdea = (problemId: string) => {
    setSelectedProblemId(problemId);
    if (!currentUser) {
      setPendingAction({ type: 'contribute-idea', problemId });
      setIsLoginModalOpen(true);
      return;
    }
    setActiveView('contribute-idea');
  };

  const handleSetActiveView = (view: ActiveView) => {
    // 1. Sync browser URL pathname when navigating to/from admin portal
    if (typeof window !== 'undefined') {
      if (view === 'admin') {
        const curPath = window.location.pathname.toLowerCase();
        if (curPath !== '/admin' && curPath !== '/admin/login') {
          window.history.pushState(null, '', '/admin');
        }
      } else if (window.location.pathname.toLowerCase() === '/admin' || window.location.pathname.toLowerCase() === '/admin/login') {
        window.history.pushState(null, '', '/');
      }
    }

    // 2. Unauthenticated gate: Private role dashboards, report wizard, innovation flow, and profile require authentication
    if (
      (view === 'report' ||
        view === 'contribute-idea' ||
        view === 'profile' ||
        view === 'university' ||
        view === 'government' ||
        view === 'scientist' ||
        view === 'scientist-dashboard' ||
        view === 'industry') &&
      !currentUser
    ) {
      if (view === 'report') {
        setPendingAction({ type: 'report' });
      } else if (view === 'contribute-idea' && selectedProblemId) {
        setPendingAction({ type: 'contribute-idea', problemId: selectedProblemId });
      }
      openLoginModal('login');
      return;
    }

    // If unauthenticated user navigates to admin, allow AdminDashboard to render its administrative gate
    if (view === 'admin' && !currentUser) {
      setActiveViewRaw('admin');
      return;
    }

    // 3. Role-based authorization gate: Prevent unauthorized access to privileged stakeholder operations
    if (currentUser) {
      const userRole = (currentUser.role || '').toLowerCase().trim();
      const userPortal = resolvePortalForRole(userRole) || 'home';

      // Disallow non-citizens from opening the citizen complaint creation wizard
      if (view === 'report' && userRole !== 'citizen') {
        setActiveViewRaw(userPortal);
        return;
      }

      // If a non-admin navigates to admin, allow AdminDashboard to show the administrative gate
      if (view === 'admin' && userRole !== 'admin' && userRole !== 'super_admin') {
        setActiveViewRaw('admin');
        return;
      }

      // Government portal restricted to government employees & admins
      if (view === 'government' && userRole !== 'government_employee' && userRole !== 'government' && userRole !== 'admin' && userRole !== 'super_admin') {
        setActiveViewRaw(userPortal);
        return;
      }
      if (view === 'university' && userRole !== 'university' && userRole !== 'admin') {
        setActiveViewRaw(userPortal);
        return;
      }
      if (view === 'industry' && userRole !== 'industry' && userRole !== 'admin') {
        setActiveViewRaw(userPortal);
        return;
      }
      if ((view === 'scientist' || view === 'scientist-dashboard') && userRole !== 'scientist' && userRole !== 'admin') {
        setActiveViewRaw(userPortal);
        return;
      }
    }

    setActiveViewRaw(view);
  };

  const setActiveView = handleSetActiveView;

  const [problems, setProblems] = useState<Problem[]>(INITIAL_PROBLEMS);
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFICATIONS);

  // Authoritative challenges and notifications reloader from backend
  const reloadChallengesAndNotifications = async () => {
    try {
      const [fetchedProblems, fetchedNotifs] = await Promise.all([
        ApiClient.getChallenges(),
        ApiClient.getNotifications(),
      ]);
      if (Array.isArray(fetchedProblems)) {
        setProblems(fetchedProblems);
      }
      if (Array.isArray(fetchedNotifs)) {
        setNotifications(fetchedNotifs);
      }
    } catch (err) {
      console.warn('Failed to reload challenges and notifications:', err);
    }
  };

  // Fetch real data from persistent backend on mount
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    const loadData = async () => {
      try {
        await reloadChallengesAndNotifications();
      } catch (err) {
        console.error('Initial data load from backend failed:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const login = (profile: UserProfile) => {
    if (!profile || !profile.role) {
      console.error('Login attempt with invalid user profile or missing role');
      return;
    }

    const normRole = (profile.role || '').toLowerCase().trim() as UserRole;
    const targetPortal = resolvePortalForRole(normRole) || 'home';

    const authoritativeProfile: UserProfile = {
      ...profile,
      role: normRole,
    };

    setCurrentUser(authoritativeProfile);
    setRole(normRole);

    if (authoritativeProfile.token) {
      ApiClient.setAuthToken(authoritativeProfile.token);
    }
    if (authoritativeProfile.preferredLanguage) {
      setLanguage(authoritativeProfile.preferredLanguage);
    }
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(SESSION_STORAGE_KEY_USER, JSON.stringify(authoritativeProfile));
      }
    } catch {
      // ignore
    }

    // Refresh profile and reload challenges/notifications for newly authenticated user
    refreshCurrentUser();
    reloadChallengesAndNotifications();

    if (pendingAction) {
      if (pendingAction.type === 'report') {
        // ONLY citizens can proceed to report wizard. For all other roles, cancel and route to role portal!
        if (normRole === 'citizen') {
          setActiveView('report');
        } else {
          setActiveView(targetPortal);
        }
      } else if (pendingAction.type === 'contribute-idea') {
        setSelectedProblemId(pendingAction.problemId);
        setActiveView('contribute-idea');
      } else if (pendingAction.type === 'support') {
        const targetProblem = problems.find((p) => p.id === pendingAction.problemId);
        if (!targetProblem?.isSupportedByMe) {
          supportProblem(pendingAction.problemId);
        }
        try {
          confetti({
            particleCount: 50,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch {
          // ignore
        }
        const currentT = TRANSLATIONS[language] || TRANSLATIONS.en;
        const supportNotif: Notification = {
          id: `notif-${Date.now()}`,
          title: currentT.supportRecordedTitle || 'Support Recorded',
          message: currentT.supportRecordedMessage || `Your community endorsement for challenge ${pendingAction.problemId} has been registered.`,
          timestamp: 'Just now',
          read: false,
          type: 'success',
          problemId: pendingAction.problemId,
        };
        setNotifications((prev) => [supportNotif, ...prev]);
        setActiveView(targetPortal);
      }
      setPendingAction(null);
    } else {
      // Authoritative direct portal routing
      setActiveView(targetPortal);
    }

    const welcomeNotif: Notification = {
      id: `notif-${Date.now()}`,
      title: `Welcome, ${authoritativeProfile.fullName || authoritativeProfile.name}!`,
      message: `Signed in as ${normRole.toUpperCase()} (${authoritativeProfile.organization || 'Civic User'}). Access granted to all portal workflows.`,
      timestamp: 'Just now',
      read: false,
      type: 'success',
    };
    setNotifications((prev) => [welcomeNotif, ...prev]);
    setIsLoginModalOpen(false);
  };

  const logout = () => {
    setCurrentUser(null);
    setRole('citizen');
    setPendingAction(null);
    setSelectedProblemId(null);
    setNotifications([]);
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(SESSION_STORAGE_KEY_USER);
        sessionStorage.removeItem('civinova_token');
        localStorage.removeItem('civinova_token');
        ApiClient.clearAuthToken();
      }
    } catch {
      // ignore
    }
    // Reload public challenges and reset user-specific endorsement states
    reloadChallengesAndNotifications();
    setActiveView('home');
  };

  // Calculate dynamic district statistics strictly from real stored problems
  const districts: DistrictData[] = React.useMemo(() => {
    return JHARKHAND_DISTRICTS.map((d) => {
      const districtProblems = problems.filter(
        (p) => p.district.toLowerCase() === d.name.toLowerCase()
      );
      const active = districtProblems.filter(
        (p) => p.status !== 'Deployed' && p.status !== 'Impact Measured'
      ).length;
      const resolved = districtProblems.filter(
        (p) => p.status === 'Deployed' || p.status === 'Impact Measured'
      ).length;
      const activeProjects = districtProblems.filter(
        (p) =>
          p.activeTeam ||
          p.status === 'Team Formed' ||
          p.status === 'Prototype' ||
          p.status === 'Testing' ||
          p.status === 'Pilot'
      ).length;
      const popImpacted = districtProblems.reduce(
        (sum, p) => sum + (p.affectedPopulation || 0),
        0
      );

      return {
        ...d,
        activeProblems: active,
        resolvedProblems: resolved,
        activeProjects,
        populationImpacted: popImpacted,
      };
    });
  }, [problems]);

  const [impactStories] = useState<ImpactStory[]>(INITIAL_IMPACT_STORIES);

  // 1. ADD CHALLENGE (Persists to Backend Database - No silent local fallback)
  const addProblem = async (newProblem: Problem): Promise<Problem> => {
    try {
      const created = await ApiClient.createChallenge(newProblem);
      // Synchronize with database record
      setProblems((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);

      const newNotif: Notification = {
        id: `notif-${Date.now()}`,
        title: `New Issue Reported: ${created.id}`,
        message: `Citizen reported "${created.title.slice(0, 45)}..." in ${created.district}. AI diagnosis ready.`,
        timestamp: 'Just now',
        read: false,
        type: 'info',
        problemId: created.id,
      };
      setNotifications((prev) => [newNotif, ...prev]);
      return created;
    } catch (err: any) {
      console.error('Failed to persist challenge to database:', err);
      const userMessage = err.message?.includes('Database') || err.message?.includes('503')
        ? 'Service temporarily unavailable. Please verify database connection.'
        : (err.message || 'Service temporarily unavailable. Please try again.');
      alert(userMessage);
      throw err;
    }
  };

  // 2. SUPPORT CHALLENGE (Increments supporters in Database)
  const supportProblem = async (id: string): Promise<void> => {
    // Optimistic local update
    setProblems((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const isCurrentlySupported = p.isSupportedByMe ?? false;
          const currentSupporters = p.supporters ?? 1;
          const newSupporters = Math.max(1, isCurrentlySupported ? currentSupporters - 1 : currentSupporters + 1);
          const supporterBonus = Math.min(5, Math.floor(newSupporters / 500));
          const baseScore = p.impactBreakdown
            ? p.impactBreakdown.population +
              p.impactBreakdown.urgency +
              p.impactBreakdown.feasibility +
              p.impactBreakdown.severity
            : (p.impactScore ?? 50);
          const newImpactScore = Math.min(100, baseScore + supporterBonus);

          return {
            ...p,
            supporters: newSupporters,
            isSupportedByMe: !isCurrentlySupported,
            impactScore: newImpactScore,
          };
        }
        return p;
      })
    );

    try {
      const updated = await ApiClient.supportChallenge(id);
      setProblems((prev) => prev.map((p) => (p.id === id ? { ...p, ...updated } : p)));
    } catch (err) {
      console.error(`Failed to support challenge ${id}:`, err);
    }
  };

  // 3. UNIVERSITY ACCEPTS CHALLENGE
  const acceptProblemByUniversity = async (
    problemId: string,
    universityName: string,
    facultyMentor: string
  ): Promise<void> => {
    // Optimistic local update
    setProblems((prev) =>
      prev.map((p) => {
        if (p.id === problemId) {
          const matchedAny = (Array.isArray(p.solutionMatches) ? p.solutionMatches : []).some(
            (m) => m && m.universityName && typeof m.universityName === 'string' && m.universityName.includes(universityName)
          );

          const updatedMatches = matchedAny
            ? (p.solutionMatches || []).map((m) =>
                m && m.universityName && typeof m.universityName === 'string' && m.universityName.includes(universityName)
                  ? { ...m, status: 'Accepted' as const, facultyMentor }
                  : m
              )
            : [
                ...(p.solutionMatches || []),
                {
                  universityName,
                  department: 'Academic R&D / Innovation Cell',
                  matchScore: 95,
                  reason: 'Direct voluntary opt-in by academic institution',
                  status: 'Accepted' as const,
                  facultyMentor,
                },
              ];

          const updatedTimeline: TimelineUpdate[] = [
            ...(p.timelineUpdates || []),
            {
              stage: 'University Assigned' as LifecycleStage,
              date: new Date().toISOString().split('T')[0],
              actor: `${universityName} Innovation Cell`,
              notes: `Challenge voluntarily accepted by ${universityName}. Project mentor assigned: ${facultyMentor}.`,
            },
          ];

          return {
            ...p,
            status: p.status === 'Submitted' || p.status === 'Reported' ? 'University Assigned' : p.status,
            assignedUniversity: universityName,
            rdStatus: 'Matched' as const,
            solutionMatches: updatedMatches,
            timelineUpdates: updatedTimeline,
          };
        }
        return p;
      })
    );

    try {
      const updated = await ApiClient.acceptChallenge(problemId, universityName, facultyMentor);
      setProblems((prev) => prev.map((p) => (p.id === problemId ? { ...p, ...updated } : p)));

      const newNotif: Notification = {
        id: `notif-${Date.now()}`,
        title: `Challenge Accepted by ${universityName}`,
        message: `${universityName} has accepted Problem ${problemId} under faculty mentor ${facultyMentor}.`,
        timestamp: 'Just now',
        read: false,
        type: 'success',
        problemId,
      };
      setNotifications((prev) => [newNotif, ...prev]);
    } catch (err) {
      console.error(`Failed to accept challenge ${problemId}:`, err);
    }
  };

  // 4. FORM STUDENT TEAM
  const formStudentTeam = async (
    problemId: string,
    teamName: string,
    students: TeamMember[]
  ): Promise<void> => {
    setProblems((prev) =>
      prev.map((p) => {
        if (p.id === problemId) {
          const mentor =
            (p.solutionMatches || []).find((m) => m.facultyMentor)?.facultyMentor || 'Faculty Mentor';
          const university =
            p.assignedUniversity ||
            (p.solutionMatches || []).find((m) => m.status === 'Accepted')?.universityName ||
            'State Technical University';

          const updatedTimeline: TimelineUpdate[] = [
            ...(p.timelineUpdates || []),
            {
              stage: 'Team Formed' as LifecycleStage,
              date: new Date().toISOString().split('T')[0],
              actor: `${teamName} (${university})`,
              notes: `Student team assembled with ${students.length} members. Preliminary research launched.`,
            },
          ];

          return {
            ...p,
            status: 'Team Formed',
            activeTeam: {
              teamName,
              university,
              mentor,
              students,
              milestone: 'Phase 1: Solution Architectural Specification',
              progress: 25,
            },
            timelineUpdates: updatedTimeline,
          };
        }
        return p;
      })
    );

    try {
      const updated = await ApiClient.assignTeam(problemId, teamName, students);
      setProblems((prev) => prev.map((p) => (p.id === problemId ? { ...p, ...updated } : p)));

      const newNotif: Notification = {
        id: `notif-${Date.now()}`,
        title: `Student Team Formed: ${teamName}`,
        message: `${students.length} student innovators have joined challenge ${problemId}.`,
        timestamp: 'Just now',
        read: false,
        type: 'info',
        problemId,
      };
      setNotifications((prev) => [newNotif, ...prev]);
    } catch (err) {
      console.error(`Failed to form team for challenge ${problemId}:`, err);
    }
  };

  // 5. PLEDGE INDUSTRY SUPPORT
  const pledgeIndustrySupport = async (
    problemId: string,
    needId: string,
    partnerName: string
  ): Promise<void> => {
    setProblems((prev) =>
      prev.map((p) => {
        if (p.id === problemId && p.industryNeeds) {
          const updatedNeeds = p.industryNeeds.map((n) =>
            n.id === needId ? { ...n, status: 'Pledged' as const, partner: partnerName } : n
          );
          return { ...p, industryNeeds: updatedNeeds, assignedIndustryPartner: partnerName };
        }
        return p;
      })
    );

    try {
      const updated = await ApiClient.pledgeSupport(problemId, needId, partnerName);
      setProblems((prev) => prev.map((p) => (p.id === problemId ? { ...p, ...updated } : p)));

      const newNotif: Notification = {
        id: `notif-${Date.now()}`,
        title: `Industry Support Pledged by ${partnerName}`,
        message: `${partnerName} pledged resources for Challenge ${problemId}.`,
        timestamp: 'Just now',
        read: false,
        type: 'success',
        problemId,
      };
      setNotifications((prev) => [newNotif, ...prev]);
    } catch (err) {
      console.error(`Failed to pledge support for ${problemId}:`, err);
    }
  };

  // 6. ADVANCE LIFECYCLE STAGE
  const advanceLifecycle = async (
    problemId: string,
    nextStage: LifecycleStage,
    actor: string,
    notes: string
  ): Promise<void> => {
    setProblems((prev) =>
      prev.map((p) => {
        if (p.id === problemId) {
          return {
            ...p,
            status: nextStage,
            timelineUpdates: [
              ...(p.timelineUpdates || []),
              {
                stage: nextStage,
                date: new Date().toISOString().split('T')[0],
                actor,
                notes,
              },
            ],
          };
        }
        return p;
      })
    );

    try {
      const updated = await ApiClient.updateStatus(problemId, nextStage, actor, notes);
      setProblems((prev) => prev.map((p) => (p.id === problemId ? { ...p, ...updated } : p)));
    } catch (err) {
      console.error(`Failed to update status for ${problemId}:`, err);
    }
  };

  // 6.1 UPDATE GROUND AUTHORITY IMPLEMENTATION STATUS & DEPARTMENT ASSIGNMENT
  const updateAuthorityStatus = async (
    problemId: string,
    status: string,
    actionRequired?: string,
    evidence?: string[],
    notes?: string,
    assignedDepartment?: string,
    assignedAuthority?: string
  ): Promise<void> => {
    const actor = currentUser
      ? `${currentUser.name} (${currentUser.role === 'government' ? 'Local Authority' : currentUser.role})`
      : 'Local Authority';

    const deptNote = assignedDepartment ? ` Department assigned/confirmed: "${assignedDepartment}".` : '';

    setProblems((prev) =>
      prev.map((p) => {
        if (p.id === problemId) {
          const updatedEvidence = evidence && evidence.length > 0
            ? Array.from(new Set([...(p.authorityVerificationEvidence || []), ...evidence]))
            : p.authorityVerificationEvidence || [];
          return {
            ...p,
            authorityStatus: status as any,
            authorityActionRequired: actionRequired !== undefined ? actionRequired : p.authorityActionRequired,
            authorityVerificationEvidence: updatedEvidence,
            assignedDepartment: assignedDepartment || p.assignedDepartment,
            authorityDepartment: assignedDepartment || p.authorityDepartment,
            assignedAuthority: assignedAuthority || p.assignedAuthority,
            currentAuthority: assignedAuthority || p.currentAuthority,
            timelineUpdates: [
              ...(p.timelineUpdates || []),
              {
                stage: p.status,
                date: new Date().toISOString().split('T')[0],
                actor,
                notes: (notes || `Ground Action Log: Authority status transitioned to "${status}".`) + deptNote,
              },
            ],
          };
        }
        return p;
      })
    );

    try {
      const updated = await ApiClient.updateAuthorityStatus(problemId, {
        status,
        actionRequired,
        evidence,
        notes,
        actor,
        assignedDepartment,
        assignedAuthority,
      });
      setProblems((prev) => prev.map((p) => (p.id === problemId ? { ...p, ...updated } : p)));
    } catch (err) {
      console.error(`Failed to update authority status for ${problemId}:`, err);
    }
  };

  // 6.2 UPDATE UNIVERSITY R&D INNOVATION STATUS
  const updateRdStatus = async (
    problemId: string,
    rdStatus: string,
    prototypeResearchOutput?: string,
    notes?: string
  ): Promise<void> => {
    const actor = currentUser
      ? `${currentUser.name} (${currentUser.role === 'university' ? 'University R&D' : currentUser.role})`
      : 'University R&D Lab';

    setProblems((prev) =>
      prev.map((p) => {
        if (p.id === problemId) {
          return {
            ...p,
            rdStatus: rdStatus as any,
            prototypeResearchOutput: prototypeResearchOutput !== undefined ? prototypeResearchOutput : p.prototypeResearchOutput,
            timelineUpdates: [
              ...(p.timelineUpdates || []),
              {
                stage: p.status,
                date: new Date().toISOString().split('T')[0],
                actor,
                notes: notes || `R&D Progress Log: Research stage updated to "${rdStatus}".`,
              },
            ],
          };
        }
        return p;
      })
    );

    try {
      const updated = await ApiClient.updateRdStatus(problemId, {
        rdStatus,
        prototypeResearchOutput,
        notes,
        actor,
      });
      setProblems((prev) => prev.map((p) => (p.id === problemId ? { ...p, ...updated } : p)));
    } catch (err) {
      console.error(`Failed to update R&D status for ${problemId}:`, err);
    }
  };

  // 7. WITHDRAW / DELETE SINGLE CHALLENGE
  const withdrawChallenge = async (id: string): Promise<boolean> => {
    try {
      const success = await ApiClient.withdrawChallenge(id);
      if (success) {
        setProblems((prev) => prev.filter((p) => p.id !== id));
        if (selectedProblemId === id) {
          setSelectedProblemId(null);
          setActiveView('home');
        }
        return true;
      }
      return false;
    } catch (err) {
      console.error(`Failed to withdraw challenge ${id}:`, err);
      return false;
    }
  };

  // 8. CHECK DUPLICATE CHALLENGE
  const checkDuplicate = async (candidate: {
    title?: string;
    description: string;
    category?: string;
    subcategory?: string;
    district?: string;
    village?: string;
  }): Promise<DuplicateCheckResult> => {
    return await ApiClient.checkDuplicate(candidate);
  };

  // 9. MERGE DUPLICATE PROBLEMS
  const mergeProblems = (targetId: string, duplicateIds: string[]) => {
    setProblems((prev) => {
      const target = prev.find((p) => p.id === targetId);
      if (!target) return prev;

      let extraSupporters = 0;
      let extraPopulation = 0;

      duplicateIds.forEach((dupId) => {
        const dup = prev.find((p) => p.id === dupId);
        if (dup) {
          extraSupporters += (dup.supporters ?? 1);
          extraPopulation += (dup.affectedPopulation ?? 150);
          // Delete duplicate record from backend
          ApiClient.withdrawChallenge(dupId);
        }
      });

      return prev
        .filter((p) => !duplicateIds.includes(p.id))
        .map((p): Problem => {
          if (p.id === targetId) {
            const updated: Problem = {
              ...p,
              supporters: (p.supporters ?? 1) + extraSupporters,
              affectedPopulation: (p.affectedPopulation ?? 150) + extraPopulation,
              affectedVillagesCount: (p.affectedVillagesCount ?? 1) + duplicateIds.length,
              aiAnalysis: p.aiAnalysis ? {
                ...p.aiAnalysis,
                similarProblemsCount: 0,
                similarProblemIds: [],
              } : undefined,
              timelineUpdates: [
                ...(p.timelineUpdates || []),
                {
                  stage: p.status,
                  date: new Date().toISOString().split('T')[0],
                  actor: 'CIVINOVA Triage Engine',
                  notes: `Consolidated ${duplicateIds.length} duplicate village reports into this primary ticket. Added ${extraSupporters} supporters and ${extraPopulation} affected citizens.`,
                },
              ],
            };
            return updated;
          }
          return p;
        });
    });
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    ApiClient.markNotificationRead(id);
  };

  const openProblemDetail = (id: string) => {
    setSelectedProblemId(id);
    setActiveView('problem-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetToDefaultData = () => {
    problems.forEach((p) => ApiClient.withdrawChallenge(p.id));
    setProblems([]);
    setNotifications([]);
  };

  return (
    <AppContext.Provider
      value={{
        role,
        setRole,
        language,
        setLanguage,
        activeView,
        setActiveView: handleSetActiveView,
        selectedProblemId,
        setSelectedProblemId,
        selectedDistrict,
        setSelectedDistrict,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        currentUser,
        isLoginModalOpen,
        setIsLoginModalOpen,
        loginModalMode,
        setLoginModalMode,
        loginModalInitialRole,
        setLoginModalInitialRole,
        openLoginModal,
        pendingAction,
        setPendingAction,
        triggerChallengeSubmission,
        triggerSupportChallenge,
        triggerContributeIdea,
        login,
        logout,
        problems,
        districts,
        impactStories,
        notifications,
        isLoading,
        addProblem,
        supportProblem,
        acceptProblemByUniversity,
        formStudentTeam,
        pledgeIndustrySupport,
        mergeProblems,
        advanceLifecycle,
        updateAuthorityStatus,
        updateRdStatus,
        withdrawChallenge,
        checkDuplicate,
        markNotificationRead,
        openProblemDetail,
        activeProfileTab,
        setActiveProfileTab,
        openProfile,
        refreshCurrentUser,
        reloadChallengesAndNotifications,
        resetToDefaultData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
