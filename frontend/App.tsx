import React from 'react';
import { AppProvider, useApp, resolvePortalForRole } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomeFeed } from './components/HomeFeed';
import { ReportWizard } from './components/ReportWizard';
import { ProblemDetailView } from './components/ProblemDetailView';
import { UniversityDashboard } from './components/UniversityDashboard';
import { StudentChallenges } from './components/StudentChallenges';
import { IndustryPortal } from './components/IndustryPortal';
import { GovernmentDashboard } from './components/GovernmentDashboard';
import { ImpactStoriesPage } from './components/ImpactStoriesPage';
import { SearchPage } from './components/SearchPage';
import { AiAssistant } from './components/AiAssistant';
import { LoginModal } from './components/LoginModal';
import { UserProfileView } from './components/UserProfileView';
import { InnovationSubmissionFlow } from './components/InnovationSubmissionFlow';
import { ScientistDashboard } from './components/ScientistDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BottomNav } from './components/BottomNav';

const MainContent: React.FC = () => {
  const { activeView, selectedProblemId, setActiveView, openProblemDetail, currentUser, logout } = useApp();

  // Role resolution guard: If user is authenticated, ensure their role is recognized
  if (currentUser && currentUser.role && !resolvePortalForRole(currentUser.role)) {
    return (
      <main className="flex-1 min-h-[70vh] flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white rounded-2xl border border-red-200 shadow-xl p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 mx-auto flex items-center justify-center font-bold text-xl mb-4">
            !
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Unrecognized Account Role</h2>
          <p className="text-xs text-slate-600 mb-6">
            Your account role (<code className="font-mono text-red-600">{String(currentUser.role)}</code>) could not be mapped to an authorized portal.
          </p>
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-700 transition cursor-pointer"
          >
            Sign Out & Reset Session
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 min-h-[70vh] pb-24 sm:pb-28 md:pb-0 overflow-x-hidden">
      <ErrorBoundary>
        {activeView === 'home' && <HomeFeed />}
        {activeView === 'report' && <ReportWizard />}
        {activeView === 'problem-detail' && <ProblemDetailView />}
        {activeView === 'contribute-idea' && (
          <InnovationSubmissionFlow
            challengeId={selectedProblemId || ''}
            onBack={() => (selectedProblemId ? openProblemDetail(selectedProblemId) : setActiveView('home'))}
            onSuccess={(inv) => openProblemDetail(inv.challengeId)}
          />
        )}
        {activeView === 'university' && <UniversityDashboard />}
        {activeView === 'student' && <StudentChallenges />}
        {activeView === 'industry' && <IndustryPortal />}
        {activeView === 'government' && <GovernmentDashboard />}
        {activeView === 'admin' && <AdminDashboard />}
        {(activeView === 'scientist-dashboard' || (activeView as any) === 'scientist') && <ScientistDashboard />}
        {activeView === 'impact-stories' && <ImpactStoriesPage />}
        {activeView === 'search' && <SearchPage />}
        {activeView === 'profile' && <UserProfileView />}
      </ErrorBoundary>
    </main>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-emerald-600 selection:text-white overflow-x-hidden">
          <Navbar />
          <MainContent />
          <Footer />
          <BottomNav />
          <AiAssistant />
          <LoginModal />
        </div>
      </AppProvider>
    </ErrorBoundary>
  );
}

export default App;
