import React, { useState } from 'react';
import { useApp, resolvePortalForRole } from '../context/AppContext';
import { useTranslation } from '../utils/translations';
import {
  Search,
  Bell,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  PlusCircle,
  Lock,
  Menu,
  X,
  HelpCircle,
  Info,
  Layers,
  GraduationCap,
  ChevronDown,
  User,
  Heart,
  Settings,
  FileText,
  UserPlus,
  FlaskConical,
  Landmark,
} from 'lucide-react';
import {
  HowItWorksModal,
  AboutModal,
  UniversitiesModal,
  HelpModal,
} from './InfoModals';

export const Navbar: React.FC = () => {
  const {
    activeView,
    setActiveView,
    notifications,
    markNotificationRead,
    openProblemDetail,
    currentUser,
    isLoginModalOpen,
    setIsLoginModalOpen,
    openLoginModal,
    logout,
    language,
    setLanguage,
    triggerChallengeSubmission,
    openProfile,
    activeProfileTab,
  } = useApp();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  // Modals for secondary information
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showUniversitiesModal, setShowUniversitiesModal] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const t = useTranslation(language);

  const handleHomeClick = () => {
    if (currentUser && currentUser.role !== 'citizen') {
      const portal = resolvePortalForRole(currentUser.role);
      if (portal) {
        setActiveView(portal);
        return;
      }
    }
    setActiveView('home');
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs font-sans">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
          {/* LEFT: CiviNova Logo + Name */}
          <div
            onClick={handleHomeClick}
            className="flex items-center space-x-2 sm:space-x-2.5 cursor-pointer select-none group shrink-0"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-[#006837] to-[#004f29] text-white flex items-center justify-center font-black text-xs sm:text-sm shadow-xs group-hover:scale-105 transition">
              C
            </div>
            <div className="flex flex-col">
              <span className="text-base sm:text-lg font-black tracking-tight text-slate-900 leading-none font-sans">
                {t.portalName}
              </span>
              <span className="hidden sm:block text-[10px] font-semibold text-[#006837] leading-tight mt-0.5">
                {t.portalSub}
              </span>
            </div>
          </div>

          {/* CENTER: Home | Challenges | How It Works | Impact (Public) + Role Dashboard (Authenticated) */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2 text-xs font-semibold text-slate-700">
            <button
              onClick={handleHomeClick}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                activeView === 'home' || (currentUser && currentUser.role !== 'citizen' && activeView === resolvePortalForRole(currentUser.role))
                  ? 'text-[#006837] bg-emerald-50 font-bold'
                  : 'hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {currentUser && currentUser.role !== 'citizen' ? 'My Portal' : t.navHome}
            </button>

            <button
              onClick={() => setActiveView('search')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                activeView === 'search'
                  ? 'text-[#006837] bg-emerald-50 font-bold'
                  : 'hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {t.navExplore}
            </button>

            <button
              onClick={() => setShowHowItWorks(true)}
              className="px-3 py-1.5 rounded-lg transition cursor-pointer hover:text-slate-900 hover:bg-slate-100"
            >
              {t.howItWorks}
            </button>

            <button
              onClick={() => setActiveView('impact-stories')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                activeView === 'impact-stories'
                  ? 'text-[#006837] bg-emerald-50 font-bold'
                  : 'hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {t.navStories}
            </button>

            {/* Citizen: Direct Access to My Complaints / Track */}
            {currentUser && currentUser.role === 'citizen' && (
              <button
                onClick={() => openProfile('my-challenges')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                  activeView === 'profile' && activeProfileTab === 'my-challenges'
                    ? 'text-[#006837] bg-emerald-50 font-bold'
                    : 'hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-emerald-700" />
                <span>My Complaints / Track</span>
              </button>
            )}

            {/* Authenticated Stakeholder Role Dashboard Access */}
            {currentUser && currentUser.role !== 'citizen' && (
              <button
                onClick={() => {
                  const portal = resolvePortalForRole(currentUser.role);
                  if (portal) setActiveView(portal);
                }}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 font-bold ${
                  (activeView === 'university' || activeView === 'student' || activeView === 'government' || activeView === 'industry' || activeView === 'scientist-dashboard' || activeView === 'admin')
                    ? 'text-white bg-[#006837] shadow-2xs'
                    : 'text-[#006837] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                {currentUser.role === 'admin' || currentUser.role === 'super_admin' ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : (currentUser.role === 'government' || currentUser.role === 'government_employee') ? (
                  <Landmark className="w-3.5 h-3.5" />
                ) : currentUser.role === 'scientist' ? (
                  <FlaskConical className="w-3.5 h-3.5" />
                ) : (
                  <GraduationCap className="w-3.5 h-3.5" />
                )}
                <span>
                  {currentUser.role === 'admin' || currentUser.role === 'super_admin'
                    ? 'Admin Portal'
                    : currentUser.role === 'university'
                    ? t.universityRole
                    : currentUser.role === 'student'
                    ? t.studentRole
                    : (currentUser.role === 'government' || currentUser.role === 'government_employee')
                    ? (currentUser.department ? `${currentUser.department} Portal` : 'Department Portal')
                    : currentUser.role === 'scientist'
                    ? 'Scientist R&D Track'
                    : t.industryRole}
                </span>
              </button>
            )}
          </nav>

          {/* RIGHT: Language Selector | Search | Notifications | "How It Works" | "Login" | "Share Challenge" */}
          <div className="flex items-center space-x-1 sm:space-x-2 shrink-0">
            {/* Global Language Selector Pills */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 shrink-0">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`min-h-[34px] sm:min-h-0 px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-bold rounded-md transition cursor-pointer flex items-center justify-center touch-manipulation ${
                  language === 'en'
                    ? 'bg-white text-[#006837] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="English"
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`min-h-[34px] sm:min-h-0 px-1.5 sm:px-2.5 py-1 text-[11px] sm:text-xs font-bold rounded-md transition cursor-pointer flex items-center justify-center touch-manipulation ${
                  language === 'hi'
                    ? 'bg-white text-[#006837] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="हिन्दी (Hindi)"
              >
                हिन्दी
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hinglish')}
                className={`min-h-[34px] sm:min-h-0 px-1.5 sm:px-2.5 py-1 text-[11px] sm:text-xs font-bold rounded-md transition cursor-pointer flex items-center justify-center touch-manipulation ${
                  language === 'hinglish'
                    ? 'bg-white text-[#006837] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Hinglish"
              >
                <span className="hidden min-[380px]:inline">Hinglish</span>
                <span className="min-[380px]:hidden">Hin</span>
              </button>
            </div>

            {/* Search Icon - Hidden on mobile because it is Tab #2 in BottomNav */}
            <button
              onClick={() => setActiveView('search')}
              className="hidden sm:inline-flex p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer min-h-[36px] min-w-[36px] items-center justify-center touch-manipulation"
              title={t.searchChallenges}
              aria-label={t.searchChallenges}
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Notifications Icon - Only for Authenticated Users */}
            {currentUser && (
              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                  title={t.notifications}
                  aria-label={t.notifications}
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">{t.notifications}</span>
                      <span className="text-xs text-slate-500">{unreadCount} {language === 'hi' ? 'अपठित' : 'unread'}</span>
                    </div>

                    {/* Explicit Browser Notification Permission Button (Only on User Trigger) */}
                    {typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted' && (
                      <div className="px-3 py-2 bg-emerald-50/80 border-b border-emerald-100 flex items-center justify-between text-xs">
                        <span className="text-[11px] text-emerald-900 font-medium flex items-center gap-1">
                          <span>🔔</span>
                          <span>{language === 'hi' ? 'ब्राउज़र सूचनाएं प्राप्त करें' : 'Get Browser Notifications'}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            Notification.requestPermission().then((perm) => {
                              if (perm === 'granted') {
                                try {
                                  new Notification('CiviNova', {
                                    body: 'Browser notifications are enabled for civic challenge updates!',
                                    icon: '/favicon.ico',
                                  });
                                } catch {}
                              }
                            });
                          }}
                          className="min-h-[28px] px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md text-[10px] font-bold transition cursor-pointer"
                        >
                          {language === 'hi' ? 'सक्षम करें' : 'Enable'}
                        </button>
                      </div>
                    )}
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-400">{t.noNotifications}</div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => {
                              markNotificationRead(notif.id);
                              if (notif.problemId) {
                                openProblemDetail(notif.problemId);
                                setShowNotifications(false);
                              }
                            }}
                            className={`p-3 text-xs hover:bg-slate-50 cursor-pointer transition ${
                              notif.read ? 'opacity-70 bg-white' : 'bg-emerald-50/40 font-medium'
                            }`}
                          >
                            <div className="flex items-start space-x-2">
                              {notif.type === 'match' && <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                              {notif.type === 'success' && <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />}
                              {notif.type === 'alert' && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />}
                              {notif.type === 'info' && <ShieldCheck className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />}
                              <div className="flex-1">
                                <div className="font-semibold text-slate-900">{notif.title}</div>
                                <div className="text-slate-600 mt-0.5 leading-relaxed">{notif.message}</div>
                                <div className="text-[10px] text-slate-400 mt-1">{notif.timestamp}</div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}


            {/* "Login / Register" Buttons or Profile Control */}
            {currentUser ? (
              <div className="relative group">
                <button
                  type="button"
                  onClick={() => openProfile('profile')}
                  className="flex items-center space-x-1.5 sm:space-x-2 px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 cursor-pointer shadow-2xs transition min-h-[36px] touch-manipulation"
                >
                  <div className="w-6 h-6 rounded-full bg-[#006837] text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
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
                  <span className="text-xs font-bold text-slate-800 max-w-[80px] sm:max-w-[100px] truncate hidden min-[400px]:inline">
                    {currentUser.fullName || currentUser.name}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition" />
                </button>

                <div className="absolute right-0 mt-1 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 hidden group-hover:block z-50 animate-in fade-in duration-150 text-xs">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <span className="font-bold text-slate-900 block truncate">{currentUser.fullName || currentUser.name}</span>
                    <span className="text-[10px] text-[#006837] font-semibold block capitalize">
                      {currentUser.role === 'citizen' ? t.citizenRole : currentUser.role.toUpperCase()}
                    </span>
                  </div>

                  {currentUser.role !== 'citizen' && (
                    <button
                      onClick={() => {
                        const portal = resolvePortalForRole(currentUser.role);
                        if (portal) setActiveView(portal);
                      }}
                      className="w-full text-left px-3 py-2 text-[#006837] hover:bg-emerald-50 font-bold flex items-center gap-2 transition cursor-pointer"
                    >
                      {currentUser.role === 'admin' || currentUser.role === 'super_admin' ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      ) : (currentUser.role === 'government' || currentUser.role === 'government_employee') ? (
                        <Landmark className="w-4 h-4 text-blue-700" />
                      ) : currentUser.role === 'scientist' ? (
                        <FlaskConical className="w-4 h-4 text-purple-700" />
                      ) : (
                        <GraduationCap className="w-4 h-4 text-[#006837]" />
                      )}
                      <span>
                        {currentUser.role === 'admin' || currentUser.role === 'super_admin'
                          ? 'Admin Portal'
                          : currentUser.role === 'student'
                          ? 'Innovation Portal'
                          : (currentUser.role === 'government' || currentUser.role === 'government_employee')
                          ? (currentUser.department ? `${currentUser.department}` : 'Department Dashboard')
                          : currentUser.role === 'scientist'
                          ? 'Scientist Dashboard'
                          : 'Role Dashboard'}
                      </span>
                    </button>
                  )}

                  <button
                    onClick={() => openProfile('profile')}
                    className="w-full text-left px-3 py-2 text-slate-700 hover:bg-slate-50 font-semibold flex items-center gap-2 transition cursor-pointer"
                  >
                    <User className="w-4 h-4 text-slate-400" />
                    <span>{t.myProfile}</span>
                  </button>

                  {currentUser.role === 'citizen' && (
                    <>
                      <button
                        onClick={() => openProfile('my-challenges')}
                        className="w-full text-left px-3 py-2 text-slate-700 hover:bg-slate-50 font-semibold flex items-center gap-2 transition cursor-pointer"
                      >
                        <FileText className="w-4 h-4 text-emerald-600" />
                        <span>My Complaints / Track Status</span>
                      </button>

                      <button
                        onClick={() => openProfile('supported-challenges')}
                        className="w-full text-left px-3 py-2 text-slate-700 hover:bg-slate-50 font-semibold flex items-center gap-2 transition cursor-pointer"
                      >
                        <Heart className="w-4 h-4 text-slate-400" />
                        <span>{t.supportedChallenges}</span>
                      </button>
                    </>
                  )}

                  {currentUser.role === 'student' && (
                    <button
                      onClick={() => openProfile('my-innovations')}
                      className="w-full text-left px-3 py-2 text-slate-700 hover:bg-slate-50 font-semibold flex items-center gap-2 transition cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <span>{t.myInnovationsTab}</span>
                    </button>
                  )}

                  {currentUser.role === 'government' && (
                    <button
                      onClick={() => openProfile('performance')}
                      className="w-full text-left px-3 py-2 text-slate-700 hover:bg-slate-50 font-semibold flex items-center gap-2 transition cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-blue-600" />
                      <span>Performance & Points</span>
                    </button>
                  )}

                  {currentUser.role === 'scientist' && (
                    <button
                      onClick={() => openProfile('my-proposals')}
                      className="w-full text-left px-3 py-2 text-slate-700 hover:bg-slate-50 font-semibold flex items-center gap-2 transition cursor-pointer"
                    >
                      <FlaskConical className="w-4 h-4 text-purple-600" />
                      <span>Research Proposals</span>
                    </button>
                  )}

                  <button
                    onClick={() => openProfile('settings')}
                    className="w-full text-left px-3 py-2 text-slate-700 hover:bg-slate-50 font-semibold flex items-center gap-2 transition cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-slate-400" />
                    <span>{t.settings}</span>
                  </button>

                  <button
                    onClick={logout}
                    className="w-full text-left px-3 py-2 text-red-600 hover:bg-red-50 font-bold transition border-t border-slate-100 cursor-pointer"
                  >
                    {t.signOut}
                  </button>
                </div>
              </div>
            ) : (
              <div className="hidden sm:flex items-center space-x-1 sm:space-x-1.5">
                <button
                  onClick={() => openLoginModal('login')}
                  className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 text-xs font-bold transition shadow-2xs cursor-pointer min-h-[36px]"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>{t.signIn}</span>
                </button>
                <button
                  onClick={() => openLoginModal('register')}
                  className="hidden md:inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-[#0b3c5d] hover:bg-[#082b42] text-white text-xs font-bold transition shadow-2xs cursor-pointer min-h-[36px]"
                >
                  <UserPlus className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t.register}</span>
                </button>
              </div>
            )}

            {/* "Share Challenge" Primary CTA Button - Hidden on mobile because BottomNav has elevated FAB */}
            <button
              onClick={() => triggerChallengeSubmission()}
              className="hidden md:inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-[#006837] hover:bg-[#00522c] text-white text-xs font-bold shadow-xs hover:shadow-sm transition cursor-pointer min-h-[36px] touch-manipulation"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t.shareChallenge}</span>
            </button>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center touch-manipulation"
              aria-label="Toggle menu"
            >
              {showMobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {showMobileMenu && (
          <div className="md:hidden bg-white border-t border-slate-200 px-4 py-3 space-y-2 shadow-lg">
            {/* Mobile Auth Status Banner */}
            {currentUser ? (
              <div className="space-y-2 mb-3">
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-full bg-[#006837] text-white flex items-center justify-center font-bold text-xs overflow-hidden">
                      {currentUser.profilePhotoUrl || currentUser.avatar ? (
                        <img src={currentUser.profilePhotoUrl || currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
                      ) : (
                        (currentUser.fullName || currentUser.name || 'C').charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">{currentUser.fullName || currentUser.name}</span>
                      <span className="text-[10px] text-[#006837] capitalize font-semibold">{currentUser.role}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      logout();
                      setShowMobileMenu(false);
                    }}
                    className="text-xs font-bold text-red-600 hover:text-red-700 px-2 py-1"
                  >
                    {t.signOut}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() => {
                      openProfile('profile');
                      setShowMobileMenu(false);
                    }}
                    className="p-2 rounded-lg border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 text-left"
                  >
                    {t.myProfile}
                  </button>
                  <button
                    onClick={() => {
                      openProfile('my-challenges');
                      setShowMobileMenu(false);
                    }}
                    className="p-2 rounded-lg border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 text-left"
                  >
                    {t.myChallenges}
                  </button>
                  <button
                    onClick={() => {
                      openProfile('supported-challenges');
                      setShowMobileMenu(false);
                    }}
                    className="p-2 rounded-lg border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 text-left"
                  >
                    {t.supportedChallenges}
                  </button>
                  <button
                    onClick={() => {
                      openProfile('settings');
                      setShowMobileMenu(false);
                    }}
                    className="p-2 rounded-lg border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 text-left"
                  >
                    {t.settings}
                  </button>
                </div>
              </div>
            ) : (
              <div className="pb-2 border-b border-slate-100 flex gap-2">
                <button
                  onClick={() => {
                    openLoginModal('login');
                    setShowMobileMenu(false);
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#0b3c5d] hover:bg-[#082b42] text-white text-xs font-bold flex items-center justify-center space-x-1.5"
                >
                  <Lock className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t.signIn}</span>
                </button>
                <button
                  onClick={() => {
                    openLoginModal('register');
                    setShowMobileMenu(false);
                  }}
                  className="flex-1 py-2 px-3 rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50 text-xs font-bold flex items-center justify-center space-x-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{t.register}</span>
                </button>
              </div>
            )}

            {/* Mobile Language Switcher */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs text-slate-500 font-semibold">{t.language}:</span>
              <div className="flex items-center space-x-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2 py-1 text-xs font-bold rounded-md transition ${
                    language === 'en' ? 'bg-white text-[#006837] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('hi')}
                  className={`px-2 py-1 text-xs font-bold rounded-md transition ${
                    language === 'hi' ? 'bg-white text-[#006837] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  हिन्दी
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('hinglish')}
                  className={`px-2 py-1 text-xs font-bold rounded-md transition ${
                    language === 'hinglish' ? 'bg-white text-[#006837] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Hinglish
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              <button
                onClick={() => {
                  setActiveView('home');
                  setShowMobileMenu(false);
                }}
                className="p-2 text-left rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-800"
              >
                {t.navHome}
              </button>
              <button
                onClick={() => {
                  setActiveView('search');
                  setShowMobileMenu(false);
                }}
                className="p-2 text-left rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-800"
              >
                {t.navExplore}
              </button>
              <button
                onClick={() => {
                  setShowHowItWorks(true);
                  setShowMobileMenu(false);
                }}
                className="p-2 text-left rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-800"
              >
                {t.howItWorks}
              </button>
              <button
                onClick={() => {
                  setActiveView('impact-stories');
                  setShowMobileMenu(false);
                }}
                className="p-2 text-left rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-800"
              >
                {t.navStories}
              </button>
              {currentUser && currentUser.role !== 'citizen' && (
                <button
                  onClick={() => {
                    if (currentUser.role === 'university') setActiveView('university');
                    else if (currentUser.role === 'student') setActiveView('student');
                    else if (currentUser.role === 'government') setActiveView('government');
                    else if (currentUser.role === 'industry') setActiveView('industry');
                    else if (currentUser.role === 'scientist') setActiveView('scientist-dashboard');
                    setShowMobileMenu(false);
                  }}
                  className="col-span-2 p-2 text-left rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#006837] font-bold border border-emerald-200 flex items-center gap-1.5"
                >
                  {currentUser.role === 'scientist' ? (
                    <FlaskConical className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <GraduationCap className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {currentUser.role === 'university'
                      ? t.universityRole
                      : currentUser.role === 'student'
                      ? t.studentRole
                      : currentUser.role === 'government'
                      ? t.governmentRole
                      : currentUser.role === 'scientist'
                      ? 'Scientist R&D Track'
                      : t.industryRole}
                  </span>
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-center space-x-4 text-xs text-slate-600">
              <button
                onClick={() => {
                  setShowAbout(true);
                  setShowMobileMenu(false);
                }}
                className="hover:text-slate-900 font-medium"
              >
                {t.about}
              </button>
              <span>•</span>
              <button
                onClick={() => {
                  setShowHelp(true);
                  setShowMobileMenu(false);
                }}
                className="hover:text-slate-900 font-medium"
              >
                {t.help}
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  setShowMobileMenu(false);
                  triggerChallengeSubmission();
                }}
                className="w-full py-2 px-3 rounded-lg bg-[#006837] text-white text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>{t.shareChallenge}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Secondary Information Modals */}
      <HowItWorksModal
        isOpen={showHowItWorks}
        onClose={() => setShowHowItWorks(false)}
        onStartChallenge={() => {
          setShowHowItWorks(false);
          triggerChallengeSubmission();
        }}
      />

      <AboutModal
        isOpen={showAbout}
        onClose={() => setShowAbout(false)}
      />

      <UniversitiesModal
        isOpen={showUniversitiesModal}
        onClose={() => setShowUniversitiesModal(false)}
        onOpenUniversityView={() => setActiveView('university')}
      />

      <HelpModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
      />
    </>
  );
};
