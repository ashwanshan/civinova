import React from 'react';
import { useApp } from '../context/AppContext';
import { useTranslation } from '../utils/translations';
import {
  Home,
  Search,
  Plus,
  Lightbulb,
  GraduationCap,
  Building2,
  Landmark,
  User,
  Bell,
  FlaskConical,
} from 'lucide-react';

export const BottomNav: React.FC = () => {
  const {
    activeView,
    setActiveView,
    currentUser,
    setIsLoginModalOpen,
    notifications,
    triggerChallengeSubmission,
    openProfile,
    language,
  } = useApp();

  const t = useTranslation(language);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const getPortalDetails = () => {
    if (!currentUser || currentUser.role === 'citizen') {
      return {
        view: 'student' as const,
        label: language === 'hi' ? 'नवाचार' : language === 'hinglish' ? 'Innovations' : 'Innovations',
        icon: Lightbulb,
        active: activeView === 'student',
      };
    }
    if (currentUser.role === 'student') {
      return {
        view: 'student' as const,
        label: t.studentRole,
        icon: GraduationCap,
        active: activeView === 'student',
      };
    }
    if (currentUser.role === 'university') {
      return {
        view: 'university' as const,
        label: t.universityRole,
        icon: GraduationCap,
        active: activeView === 'university',
      };
    }
    if (currentUser.role === 'industry') {
      return {
        view: 'industry' as const,
        label: t.industryRole,
        icon: Building2,
        active: activeView === 'industry',
      };
    }
    if (currentUser.role === 'scientist') {
      return {
        view: 'scientist-dashboard' as const,
        label: 'Scientist R&D',
        icon: FlaskConical,
        active: activeView === 'scientist-dashboard',
      };
    }
    return {
      view: 'government' as const,
      label: t.governmentRole,
      icon: Landmark,
      active: activeView === 'government',
    };
  };

  const portal = getPortalDetails();
  const PortalIcon = portal.icon;

  const handleHomeClick = () => {
    if (currentUser && currentUser.role !== 'citizen') {
      setActiveView(portal.view as any);
      return;
    }
    setActiveView('home');
  };

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-2xl px-1 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0.75rem))] font-sans select-none"
    >
      <div className="grid grid-cols-5 items-end justify-items-center max-w-md mx-auto w-full">
        {/* 1. Home */}
        <button
          type="button"
          onClick={handleHomeClick}
          className={`flex flex-col items-center justify-center min-h-[48px] min-w-[44px] py-1 px-1 rounded-lg w-full transition cursor-pointer touch-manipulation active:scale-95 ${
            activeView === 'home' || (currentUser && currentUser.role !== 'citizen' && activeView === portal.view) ? 'text-[#006837] font-bold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Home className={`w-5 h-5 ${activeView === 'home' || (currentUser && currentUser.role !== 'citizen' && activeView === portal.view) ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
          <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-full">
            {currentUser && currentUser.role !== 'citizen' ? 'Portal' : t.navHome}
          </span>
        </button>

        {/* 2. Challenges */}
        <button
          type="button"
          onClick={() => setActiveView('search')}
          className={`flex flex-col items-center justify-center min-h-[48px] min-w-[44px] py-1 px-1 rounded-lg w-full transition cursor-pointer touch-manipulation active:scale-95 ${
            activeView === 'search' ? 'text-[#006837] font-bold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Search className={`w-5 h-5 ${activeView === 'search' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
          <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-full">
            {t.navExplore}
          </span>
        </button>

        {/* 3. Center Action: Report Problem (Elevated FAB) */}
        <button
          type="button"
          onClick={() => triggerChallengeSubmission()}
          className="flex flex-col items-center justify-center -mt-5 group cursor-pointer focus:outline-none touch-manipulation active:scale-95"
          aria-label={t.shareChallenge}
        >
          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#006837] to-[#059669] text-white flex items-center justify-center shadow-lg shadow-emerald-900/30 group-active:scale-90 transition ring-4 ring-white">
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </div>
          <span className="text-[10px] font-bold text-slate-700 mt-1 truncate max-w-[64px]">
            {language === 'hi' ? 'रिपोर्ट' : language === 'hinglish' ? 'Report' : 'Report'}
          </span>
        </button>

        {/* 4. Innovations / Stakeholder Portal */}
        <button
          type="button"
          onClick={() => setActiveView(portal.view)}
          className={`flex flex-col items-center justify-center min-h-[48px] min-w-[44px] py-1 px-1 rounded-lg w-full transition cursor-pointer touch-manipulation active:scale-95 ${
            portal.active ? 'text-[#006837] font-bold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <PortalIcon className={`w-5 h-5 ${portal.active ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
          <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-full">
            {portal.label}
          </span>
        </button>

        {/* 5. Profile or Sign In */}
        <button
          type="button"
          onClick={() => {
            if (currentUser) {
              openProfile('profile');
            } else {
              setIsLoginModalOpen(true);
            }
          }}
          className={`flex flex-col items-center justify-center min-h-[48px] min-w-[44px] py-1 px-1 rounded-lg w-full transition relative cursor-pointer touch-manipulation active:scale-95 ${
            activeView === 'profile' ? 'text-[#006837] font-bold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <div className="relative">
            <User className={`w-5 h-5 ${activeView === 'profile' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1.5 w-3.5 h-3.5 bg-red-600 text-white text-[8px] font-black rounded-full flex items-center justify-center ring-2 ring-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-full">
            {currentUser ? (language === 'hi' ? 'प्रोफ़ाइल' : 'Profile') : t.signIn}
          </span>
        </button>
      </div>
    </nav>
  );
};
