import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { DistrictData, UserProfile, OfficerPerformanceProfile, PerformanceLedgerEntry } from '../types';
import { ApiClient } from '../utils/apiClient';
import { AreaComplaintClustering } from './AreaComplaintClustering';
import {
  Building2,
  CheckCircle2,
  Users,
  MapPin,
  GraduationCap,
  TrendingUp,
  AlertTriangle,
  Download,
  Filter,
  BarChart3,
  PieChart as PieIcon,
  Flame,
  X,
  ExternalLink,
  Hammer,
  Wrench,
  ShieldCheck,
  Clock,
  FileCheck,
  FlaskConical,
  Globe,
  Check,
  RotateCcw,
  Award,
  Medal,
  Sparkles,
  Star,
  Search,
  FileText,
  CheckCircle,
  TrendingDown,
} from 'lucide-react';
import { formatNumber } from '../utils/safeFormat';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';

export const GovernmentDashboard: React.FC = () => {
  const { problems, districts, openProblemDetail, updateAuthorityStatus } = useApp();
  const [selectedDistrictName, setSelectedDistrictName] = useState<string>('Ranchi');
  const selectedDistrict =
    districts.find((d) => d.name.toLowerCase() === selectedDistrictName.toLowerCase()) ||
    districts[0];
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [authorityFilter, setAuthorityFilter] = useState<string>('All');

  // Executive Operational View Switcher
  const [activeGovtModule, setActiveGovtModule] = useState<
    'all' | 'clustering' | 'hierarchy' | 'directory' | 'scientists' | 'map'
  >('all');

  // Pending Scientist Verification State
  const [pendingScientists, setPendingScientists] = useState<UserProfile[]>([]);
  const [isLoadingScientists, setIsLoadingScientists] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Government Hierarchy & Escalation Controls
  const [hierarchyLevelLens, setHierarchyLevelLens] = useState<'ALL' | 'state' | 'district' | 'subdivision' | 'local'>('ALL');
  const [isEscalatingId, setIsEscalatingId] = useState<string | null>(null);
  const [manualEscalateReason, setManualEscalateReason] = useState<string>('');
  const [showManualEscalateModal, setShowManualEscalateModal] = useState<boolean>(false);
  const [selectedChallengeForEscalate, setSelectedChallengeForEscalate] = useState<any>(null);
  const [isRunningSlaSweep, setIsRunningSlaSweep] = useState<boolean>(false);
  const [slaSweepResult, setSlaSweepResult] = useState<string | null>(null);

  // Government Officer Performance & Recognition Directory State
  const [officersPerformance, setOfficersPerformance] = useState<OfficerPerformanceProfile[]>([]);
  const [isLoadingPerformance, setIsLoadingPerformance] = useState<boolean>(false);
  const [perfDistrictFilter, setPerfDistrictFilter] = useState<string>('ALL');
  const [perfTierFilter, setPerfTierFilter] = useState<string>('ALL');
  const [perfLevelFilter, setPerfLevelFilter] = useState<string>('ALL');
  const [selectedOfficerForLedger, setSelectedOfficerForLedger] = useState<OfficerPerformanceProfile | null>(null);
  const [selectedOfficerLedgerList, setSelectedOfficerLedgerList] = useState<PerformanceLedgerEntry[]>([]);
  const [isLoadingLedger, setIsLoadingLedger] = useState<boolean>(false);

  const loadPendingScientists = () => {
    setIsLoadingScientists(true);
    ApiClient.getPendingScientists()
      .then((data) => setPendingScientists(Array.isArray(data) ? data : []))
      .catch((err) => console.error('Failed to load pending scientists:', err))
      .finally(() => setIsLoadingScientists(false));
  };

  const loadOfficersPerformance = () => {
    setIsLoadingPerformance(true);
    const filters: any = {};
    if (perfDistrictFilter !== 'ALL') filters.district = perfDistrictFilter;
    if (perfTierFilter !== 'ALL') filters.tier = perfTierFilter;
    if (perfLevelFilter !== 'ALL') filters.level = perfLevelFilter;

    ApiClient.getOfficersPerformance(filters)
      .then((data) => setOfficersPerformance(Array.isArray(data) ? data : []))
      .catch((err) => console.error('Failed to load officers performance:', err))
      .finally(() => setIsLoadingPerformance(false));
  };

  useEffect(() => {
    loadPendingScientists();
    loadOfficersPerformance();
  }, [perfDistrictFilter, perfTierFilter, perfLevelFilter]);

  const handleInspectLedger = async (officer: OfficerPerformanceProfile) => {
    setSelectedOfficerForLedger(officer);
    setIsLoadingLedger(true);
    try {
      const officerId = officer.officerId || officer.userId || '';
      const ledger = await ApiClient.getOfficerLedger(officerId);
      setSelectedOfficerLedgerList(Array.isArray(ledger) ? ledger : []);
    } catch (err) {
      console.error('Failed to load officer ledger:', err);
      setSelectedOfficerLedgerList([]);
    } finally {
      setIsLoadingLedger(false);
    }
  };

  const handleVerifyScientist = async (userId: string, status: 'VERIFIED' | 'REJECTED') => {
    try {
      await ApiClient.updateScientistVerification(userId, status);
      setActionMessage(`Scientist verification updated to ${status}.`);
      setTimeout(() => setActionMessage(null), 4000);
      loadPendingScientists();
    } catch (err: any) {
      alert(err.message || 'Failed to update verification status');
    }
  };

  const handleTriggerSlaSweep = async () => {
    setIsRunningSlaSweep(true);
    setSlaSweepResult(null);
    try {
      const res = await ApiClient.triggerEscalationCheck();
      const scanned = (res as any).result?.scanned ?? (res as any).result?.checked ?? (res as any).checked ?? 0;
      const escalated = (res as any).result?.escalated ?? (res as any).escalated ?? 0;
      setSlaSweepResult(`SLA Watchdog Sweep Complete: Checked ${scanned} issues, escalated ${escalated}.`);
      setTimeout(() => setSlaSweepResult(null), 6000);
      // Reload problems if needed
    } catch (err: any) {
      setSlaSweepResult(`SLA Sweep failed: ${err.message || 'Unknown error'}`);
      setTimeout(() => setSlaSweepResult(null), 6000);
    } finally {
      setIsRunningSlaSweep(false);
    }
  };

  const handleConfirmManualEscalate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChallengeForEscalate) return;
    setIsEscalatingId(selectedChallengeForEscalate.id);
    try {
      await ApiClient.escalateChallenge(selectedChallengeForEscalate.id, manualEscalateReason.trim() || 'Manual escalation by authorized officer due to SLA breach or critical emergency.');
      setActionMessage(`Challenge ${selectedChallengeForEscalate.id} successfully escalated to senior authority.`);
      setTimeout(() => setActionMessage(null), 5000);
      setShowManualEscalateModal(false);
      setSelectedChallengeForEscalate(null);
      setManualEscalateReason('');
    } catch (err: any) {
      alert(err.message || 'Failed to escalate challenge');
    } finally {
      setIsEscalatingId(null);
    }
  };

  // Dynamic Real Metrics from AppContext
  const totalLogged = problems.length;
  const physicalGroundProblems = problems.filter((p) => p.isPhysicalCivicIssue !== false);
  const authorityAssignedCount = physicalGroundProblems.filter(
    (p) => (p.authorityStatus || 'Assigned') === 'Assigned'
  ).length;
  const authorityWipCount = physicalGroundProblems.filter(
    (p) => p.authorityStatus === 'Work In Progress' || p.authorityStatus === 'Acknowledged'
  ).length;
  const authorityResolvedCount = physicalGroundProblems.filter(
    (p) => p.authorityStatus === 'Resolved' || p.authorityStatus === 'Verified'
  ).length;

  const escalatedProblemsCount = physicalGroundProblems.filter(
    (p) => p.isEscalated || (p.escalationLevel !== undefined && p.escalationLevel > 0)
  ).length;
  const slaViolatedCount = physicalGroundProblems.filter(
    (p) => (p.authorityStatus !== 'Resolved' && p.authorityStatus !== 'Verified') &&
           p.slaDeadline && new Date(p.slaDeadline).getTime() < Date.now()
  ).length;

  const solutionsDeployed = problems.filter(
    (p) => p.status === 'Deployed' || p.status === 'Impact Measured'
  ).length;
  const activePrototypes = problems.filter(
    (p) =>
      p.status === 'Prototype' ||
      p.status === 'Testing' ||
      p.status === 'Pilot' ||
      p.status === 'Team Formed'
  ).length;
  const universityHubs = new Set(
    (problems || []).flatMap((p) =>
      (Array.isArray(p?.solutionMatches) ? p.solutionMatches : [])
        .map((m) =>
          m && m.universityName && typeof m.universityName === 'string'
            ? m.universityName.split(',')[0].trim()
            : m && m.universityName
            ? String(m.universityName).split(',')[0].trim()
            : ''
        )
        .filter(Boolean)
    )
  ).size;
  const csrPartners = new Set(
    (problems || []).flatMap((p) =>
      (Array.isArray(p?.industryNeeds) ? p.industryNeeds : [])
        .filter((n) => n && n.partner)
        .map((n) => (typeof n.partner === 'string' ? n.partner.trim() : String(n.partner || '').trim()))
    ).filter(Boolean)
  ).size;
  const studentsImpacted = (problems || []).reduce((sum, p) => sum + (p?.affectedPopulation || 0), 0);

  // Dynamic Category distribution data for Pie Chart
  const categoryColorMap: Record<string, string> = {
    'Smart Classrooms & Digital EdTech': '#0284c7',
    'Vernacular & Multilingual AI Tutoring': '#f59e0b',
    'STEM, Robotics & Virtual Science Labs': '#10b981',
    'Dropout Prevention & Student Retention': '#6366f1',
    'Special Needs & Inclusive Education': '#ec4899',
    'Vocational & Skill-Based Training (NEP 2020)': '#8b5cf6',
    'Teacher Enablement & Adaptive Pedagogy': '#06b6d4',
    'School Infrastructure & Student Nutrition': '#14b8a6',
  };

  const categoryData = React.useMemo(() => {
    const counts: Record<string, number> = {};
    problems.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: categoryColorMap[name] || '#64748b',
    }));
  }, [problems]);

  // Monthly Submissions vs Resolutions (computed from real problems if available)
  const monthlyTrends = React.useMemo(() => {
    if (problems.length === 0) return [];
    return [
      { month: 'Current', submissions: totalLogged, resolved: solutionsDeployed },
    ];
  }, [problems, totalLogged, solutionsDeployed]);

  // Top 8 Districts Severity Bar Chart strictly calculated from stored problems
  const districtBarData = districts.slice(0, 8).map((d) => {
    return {
      name: d.name,
      active: d.activeProblems,
      resolved: d.resolvedProblems,
    };
  });

  const districtProblems = selectedDistrict
    ? problems.filter((p) => (p.district || '').toLowerCase() === selectedDistrict.name.toLowerCase())
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Govt Administration Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Statutory Authorities & Municipal Works • Executive Command
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-1">
              Jharkhand Ground Civil Infrastructure & Statutory Authority Operations
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Real-time monitoring and physical ground resolution across Road Construction (RCD), Urban Local Bodies (RMC), DWSD Water Works, JBVNL Electricity, JEPC Schools, and Health Authorities.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => alert('Exporting Official State Ground Operations PDF Report...')}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Export Ground Report</span>
            </button>
          </div>
        </div>

        {/* 6 Key Macro KPIs + Hierarchy Escalation Metrics */}
        <div className="mt-8 pt-6 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 text-[10px] font-bold block uppercase">Total Issues</span>
            <span className="text-xl font-black text-white">{formatNumber(totalLogged)}</span>
            <span className="text-[10px] text-emerald-400 font-semibold block mt-0.5">
              {totalLogged > 0 ? '100% Geotagged' : '0 issues'}
            </span>
          </div>
          <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 text-[10px] font-bold block uppercase">Local Field</span>
            <span className="text-xl font-black text-amber-400">{formatNumber(authorityAssignedCount)}</span>
            <span className="text-[10px] text-amber-300 font-semibold block mt-0.5">
              Level 0 Dispatched
            </span>
          </div>
          <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 text-[10px] font-bold block uppercase">In Progress</span>
            <span className="text-xl font-black text-purple-400">{formatNumber(authorityWipCount)}</span>
            <span className="text-[10px] text-purple-300 font-semibold block mt-0.5">
              On-Site Action
            </span>
          </div>
          <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 text-[10px] font-bold block uppercase">Resolved</span>
            <span className="text-xl font-black text-emerald-400">{formatNumber(authorityResolvedCount)}</span>
            <span className="text-[10px] text-emerald-300 font-semibold block mt-0.5">
              Verified & Closed
            </span>
          </div>
          <div className="bg-slate-800/50 p-3.5 rounded-xl border border-rose-900/40">
            <span className="text-rose-400 text-[10px] font-bold block uppercase">🚨 Escalated</span>
            <span className="text-xl font-black text-rose-300">{formatNumber(escalatedProblemsCount)}</span>
            <span className="text-[10px] text-rose-400 font-semibold block mt-0.5">
              Senior Tiers
            </span>
          </div>
          <div className="bg-slate-800/50 p-3.5 rounded-xl border border-amber-900/40">
            <span className="text-amber-400 text-[10px] font-bold block uppercase">⚠️ SLA Breached</span>
            <span className="text-xl font-black text-amber-300">{formatNumber(slaViolatedCount)}</span>
            <span className="text-[10px] text-amber-400 font-semibold block mt-0.5">
              Overdue Action
            </span>
          </div>
          <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 text-[10px] font-bold block uppercase">University R&D</span>
            <span className="text-xl font-black text-blue-400">{formatNumber(activePrototypes)}</span>
            <span className="text-[10px] text-blue-300 font-semibold block mt-0.5">
              Tech Solutions
            </span>
          </div>
          <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 text-[10px] font-bold block uppercase">Beneficiaries</span>
            <span className="text-xl font-black text-slate-200">
              {studentsImpacted > 1000 ? `${(studentsImpacted / 1000).toFixed(1)}k+` : studentsImpacted.toString()}
            </span>
            <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">
              Citizens
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================== */}
      {/* EXECUTIVE COMMAND NAVIGATION SELECTOR                      */}
      {/* ========================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: '🌐 All Operations', badge: null },
            { id: 'clustering', label: '🎯 AI Area Clusters & Smart Work Orders', badge: 'New AI' },
            { id: 'hierarchy', label: '📋 Ground Queue & SLA Watchdog', badge: null },
            { id: 'directory', label: '🎖️ Officer Merit Directory', badge: null },
            { id: 'scientists', label: '🔬 Scientist Accreditation', badge: pendingScientists.length > 0 ? `${pendingScientists.length}` : null },
            { id: 'map', label: '🗺️ District Geographic Mesh', badge: null },
          ].map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => setActiveGovtModule(nav.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                activeGovtModule === nav.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
              }`}
            >
              <span>{nav.label}</span>
              {nav.badge && (
                <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-extrabold ${
                  activeGovtModule === nav.id ? 'bg-indigo-500 text-white' : 'bg-indigo-100 text-indigo-800'
                }`}>
                  {nav.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500 px-2 font-medium hidden sm:block">
          Executive View: <span className="font-bold text-slate-800">State & District Administration</span>
        </div>
      </div>

      {/* ========================================================== */}
      {/* AI-POWERED AREA-BASED COMPLAINT CLUSTERING & WORK ORDERS   */}
      {/* ========================================================== */}
      {(activeGovtModule === 'all' || activeGovtModule === 'clustering') && (
        <AreaComplaintClustering
          problems={problems}
          updateAuthorityStatus={updateAuthorityStatus}
          openProblemDetail={openProblemDetail}
        />
      )}

      {/* ========================================================== */}
      {/* STATUTORY AUTHORITY GROUND RESOLUTION OPERATIONAL QUEUE    */}
      {/* ========================================================== */}
      {(activeGovtModule === 'all' || activeGovtModule === 'hierarchy') && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold uppercase">
              <Hammer className="w-3.5 h-3.5 text-amber-700" />
              <span>Ground Implementation Operations & Hierarchy</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Government Hierarchy Operations & SLA Escalation Center
            </h2>
            <p className="text-xs text-slate-500">
              Complaints route to lowest field units (Level 0) and escalate hierarchically (SDO $\rightarrow$ DC $\rightarrow$ State) when SLA is breached.
            </p>
          </div>

          {/* Quick Actions: SLA Watchdog Trigger */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleTriggerSlaSweep}
              disabled={isRunningSlaSweep}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <Clock className={`w-3.5 h-3.5 ${isRunningSlaSweep ? 'animate-spin' : 'text-amber-400'}`} />
              <span>{isRunningSlaSweep ? 'Running Watchdog...' : 'Run SLA Watchdog Sweep'}</span>
            </button>
          </div>
        </div>

        {slaSweepResult && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
            <span>{slaSweepResult}</span>
          </div>
        )}

        {/* Hierarchy Level Tabs & Department Filters */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 mr-1">Hierarchy Lens:</span>
              {[
                { id: 'ALL', label: 'All Jurisdictions' },
                { id: 'local', label: '🏠 Local / Field (Level 0)' },
                { id: 'subdivision', label: '🏬 SDO Subdivision (Level 1)' },
                { id: 'district', label: '🏢 DC District (Level 2)' },
                { id: 'state', label: '🏛️ State Apex (Level 3)' },
              ].map((tier) => (
                <button
                  key={tier.id}
                  onClick={() => setHierarchyLevelLens(tier.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    hierarchyLevelLens === tier.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>

            {/* Department Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {['All', 'Roads (RCD/RMC)', 'Water (DWSD)', 'Electricity (JBVNL)', 'Education (JEPC)', 'Healthcare (NHM)'].map((dept) => (
                <button
                  key={dept}
                  onClick={() => setAuthorityFilter(dept)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                    authorityFilter === dept
                      ? 'bg-amber-600 text-white font-bold shadow-xs'
                      : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Operational Grid of Authority Tasks */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {problems
            .filter((p) => {
              if (hierarchyLevelLens !== 'ALL') {
                const currentLvl = p.currentAuthorityLevel || 'local';
                if (currentLvl !== hierarchyLevelLens) return false;
              }
              if (authorityFilter === 'All') return true;
              if (authorityFilter.includes('Roads')) return p.category === 'Roads & Transport';
              if (authorityFilter.includes('Water')) return p.category === 'Water & Sanitation';
              if (authorityFilter.includes('Electricity')) return p.category === 'Energy';
              if (authorityFilter.includes('Education')) return (p.category || '').includes('School') || (p.category || '').includes('Education');
              if (authorityFilter.includes('Healthcare')) return p.category === 'Healthcare';
              return true;
            })
            .slice(0, 9)
            .map((p) => {
              const isOverdue = (p.authorityStatus !== 'Resolved' && p.authorityStatus !== 'Verified') &&
                p.slaDeadline && new Date(p.slaDeadline).getTime() < Date.now();
              const level = p.currentAuthorityLevel || 'local';
              const levelBadgeColor =
                level === 'state' ? 'bg-purple-100 text-purple-900 border-purple-200' :
                level === 'district' ? 'bg-rose-100 text-rose-900 border-rose-200' :
                level === 'subdivision' ? 'bg-amber-100 text-amber-900 border-amber-200' :
                'bg-emerald-100 text-emerald-900 border-emerald-200';
              const levelLabel =
                level === 'state' ? '🏛️ Level 3 (State)' :
                level === 'district' ? '🏢 Level 2 (DC)' :
                level === 'subdivision' ? '🏬 Level 1 (SDO)' :
                '🏠 Level 0 (Local Unit)';

              return (
                <div
                  key={p.id}
                  className={`bg-slate-50/70 border ${isOverdue ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 hover:border-amber-400'} rounded-2xl p-5 transition flex flex-col justify-between space-y-4 shadow-2xs hover:shadow-md`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold border border-amber-200">
                          {p.category}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${levelBadgeColor}`}>
                          {levelLabel}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                        (p.authorityStatus || 'Assigned') === 'Resolved' || (p.authorityStatus || 'Assigned') === 'Verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : (p.authorityStatus || 'Assigned') === 'Work In Progress'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {p.authorityStatus || 'Assigned'}
                      </span>
                    </div>

                    <h4
                      onClick={() => openProblemDetail(p.id)}
                      className="font-bold text-sm text-slate-900 hover:text-emerald-700 cursor-pointer line-clamp-2 leading-snug"
                    >
                      {p.title}
                    </h4>

                    <div className="flex items-center space-x-1.5 text-[11px] text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{p.village ? `${p.village}, ` : ''}{p.assignedSubdivision ? `${p.assignedSubdivision} SD, ` : ''}{p.district}</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 space-y-1">
                      <div className="flex items-start space-x-1.5">
                        <span className="font-bold text-slate-900 shrink-0">🏛️ Holding Authority:</span>
                        <span className="truncate font-semibold text-slate-800">
                          {p.currentAuthority || p.assignedAuthority ||
                            (p.category === 'Roads & Transport'
                              ? 'Road Construction Dept & RMC'
                              : 'Statutory Local Body')}
                        </span>
                      </div>
                      {p.isEscalated && (
                        <div className="flex items-center space-x-1 text-rose-700 font-bold text-[11px]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Escalated to Tier {p.escalationLevel ?? 1}</span>
                        </div>
                      )}
                      <div className="flex items-start space-x-1.5">
                        <span className="font-bold text-slate-900 shrink-0">🔧 Action:</span>
                        <span className="line-clamp-1 text-slate-600">
                          {p.authorityActionRequired || 'Physical on-site repair and infrastructure remediation'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs gap-2">
                    <span className={`text-[10px] font-bold flex items-center space-x-1 ${isOverdue ? 'text-rose-600' : 'text-slate-500'}`}>
                      <Clock className={`w-3 h-3 ${isOverdue ? 'text-rose-600 animate-pulse' : 'text-slate-400'}`} />
                      <span>{isOverdue ? 'SLA EXPIRED' : p.slaDeadline ? `Deadline: ${new Date(p.slaDeadline).toLocaleDateString()}` : '48-72h SLA'}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      {level !== 'state' && p.authorityStatus !== 'Resolved' && p.authorityStatus !== 'Verified' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedChallengeForEscalate(p);
                            setShowManualEscalateModal(true);
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 font-bold text-[11px] transition cursor-pointer"
                        >
                          🚨 Escalate
                        </button>
                      )}
                      <button
                        onClick={() => openProblemDetail(p.id)}
                        className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
                      >
                        Manage
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
      )}

      {/* ========================================================== */}
      {/* GLOBAL SCIENTIST CREDENTIAL VERIFICATION & ACCREDITATION  */}
      {/* ========================================================== */}
      {(activeGovtModule === 'all' || activeGovtModule === 'scientists') && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold uppercase">
              <FlaskConical className="w-3.5 h-3.5 text-blue-700" />
              <span>Scientist & Researcher Accreditation</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Global Scientist Verification & R&D Access Review
            </h2>
            <p className="text-xs text-slate-500">
              Review international and national researchers applying for Scientist R&D track access. Verify ORCID, institutional affiliation, and research profile before granting proposal authorization.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadPendingScientists}
              disabled={isLoadingScientists}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isLoadingScientists ? 'animate-spin' : ''}`} />
              <span>Refresh Applicants</span>
            </button>
          </div>
        </div>

        {actionMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{actionMessage}</span>
          </div>
        )}

        {isLoadingScientists ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading pending scientist applications...</div>
        ) : pendingScientists.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
            <ShieldCheck className="w-10 h-10 text-emerald-600 mx-auto" />
            <div className="text-sm font-bold text-slate-800">All Scientist Applications Verified</div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              There are no pending scientist verification requests awaiting government administrator review. Newly registered global researchers will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingScientists.map((s) => (
              <div
                key={s.id}
                className="bg-slate-50/80 border border-slate-200 hover:border-blue-400 rounded-2xl p-5 transition flex flex-col justify-between space-y-4 shadow-2xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-blue-100 text-blue-900 text-xs font-bold border border-blue-200">
                        {s.country || 'International'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-semibold">
                        {s.scientistVerificationStatus || 'PENDING_VERIFICATION'}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">{s.id}</span>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-slate-900">{s.fullName || s.name}</h4>
                    <div className="text-xs text-slate-600 font-semibold mt-0.5">
                      {s.designation || 'Principal Investigator'} • {s.organization || s.institution || 'Research Institute'}
                    </div>
                    {s.city && (
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{s.city}{s.state ? `, ${s.state}` : ''}, {s.country || 'India'}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-2">
                    <div>
                      <span className="font-bold text-slate-700 block">🔬 Research Discipline / Field:</span>
                      <span className="text-blue-900 font-semibold">{s.researchField || (s.areasOfExpertise?.[0]) || 'Multidisciplinary Sciences'}</span>
                    </div>

                    {s.researchExperience && (
                      <div>
                        <span className="font-bold text-slate-700 block">📝 Research Experience & Focus:</span>
                        <p className="text-slate-600 text-[11px] line-clamp-3 mt-0.5">{s.researchExperience}</p>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3 text-[11px]">
                      {s.orcidId && (
                        <div className="flex items-center gap-1 font-mono text-emerald-700 font-semibold">
                          <span>ORCID:</span>
                          <a
                            href={`https://orcid.org/${s.orcidId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline flex items-center gap-0.5"
                          >
                            <span>{s.orcidId}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}

                      {s.googleScholarUrl && (
                        <a
                          href={s.googleScholarUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 font-bold hover:underline flex items-center gap-0.5"
                        >
                          <span>Google Scholar Profile</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}

                      {s.supportingDocumentUrl && (
                        <a
                          href={s.supportingDocumentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-purple-600 font-bold hover:underline flex items-center gap-0.5"
                        >
                          <span>Credentials Portfolio</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/80 flex items-center justify-end gap-2">
                  <button
                    onClick={() => handleVerifyScientist(s.id, 'REJECTED')}
                    className="px-4 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleVerifyScientist(s.id, 'VERIFIED')}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve (Verify)</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* ========================================================== */}
      {/* GOVERNMENT OFFICER PERFORMANCE, RECOGNITION & PROMOTIONS   */}
      {/* ========================================================== */}
      {(activeGovtModule === 'all' || activeGovtModule === 'directory') && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold uppercase">
              <Award className="w-3.5 h-3.5 text-amber-700" />
              <span>Government Officer Performance & Recognition Directory</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Government Officers Merit, Performance & Statutory Recognition Directory
            </h2>
            <p className="text-xs text-slate-500">
              Comprehensive server-side service records, SLA compliance audit ledger, performance tiers, and merit-based promotion recommendations for authorized supervisory oversight.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadOfficersPerformance}
              disabled={isLoadingPerformance}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isLoadingPerformance ? 'animate-spin' : ''}`} />
              <span>Refresh Directory</span>
            </button>
          </div>
        </div>

        {/* Directory Summary KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 uppercase block">Active Officers</span>
            <span className="text-2xl font-black text-slate-900">{officersPerformance.length}</span>
            <span className="text-[10px] text-slate-500 block mt-0.5">In current jurisdiction scope</span>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200">
            <span className="text-[11px] font-bold text-amber-900 uppercase block">High & Top Performers</span>
            <span className="text-2xl font-black text-amber-700">
              {officersPerformance.filter((o) => o.performanceTier === 'High Performer' || o.performanceTier === 'Outstanding').length}
            </span>
            <span className="text-[10px] text-amber-800 block mt-0.5">⭐ Outstanding / High Tiers</span>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">
            <span className="text-[11px] font-bold text-emerald-900 uppercase block">Avg SLA Compliance</span>
            <span className="text-2xl font-black text-emerald-700">
              {officersPerformance.length > 0
                ? Math.round(
                    officersPerformance.reduce((acc, o) => acc + (o.slaComplianceRate || 0), 0) /
                      officersPerformance.length
                  )
                : 100}
              %
            </span>
            <span className="text-[10px] text-emerald-800 block mt-0.5">Statutory resolution timeline</span>
          </div>

          <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200">
            <span className="text-[11px] font-bold text-purple-900 uppercase block">Eligible For Recognition</span>
            <span className="text-2xl font-black text-purple-700">
              {officersPerformance.filter((o) =>
                o.promotionRecommendation === 'ELIGIBLE_RECOGNITION' ||
                o.promotionRecommendation === 'Eligible for Performance Recognition' ||
                o.promotionRecommendation === 'RECOMMENDED_REVIEW' ||
                o.promotionRecommendation === 'Recommended for Departmental Review'
              ).length}
            </span>
            <span className="text-[10px] text-purple-800 block mt-0.5">🎖️ Merit recommendations</span>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <span>Filters:</span>
            </span>

            {/* Tier Filter */}
            <select
              value={perfTierFilter}
              onChange={(e) => setPerfTierFilter(e.target.value)}
              className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold"
            >
              <option value="ALL">All Performance Tiers</option>
              <option value="Outstanding">🏆 Outstanding</option>
              <option value="High Performer">⭐ High Performer</option>
              <option value="Reliable">🛡️ Reliable</option>
              <option value="Developing">📈 Developing</option>
            </select>

            {/* Level Filter */}
            <select
              value={perfLevelFilter}
              onChange={(e) => setPerfLevelFilter(e.target.value)}
              className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold"
            >
              <option value="ALL">All Hierarchy Levels</option>
              <option value="local">🏠 Level 0 (Local / Field)</option>
              <option value="subdivision">🏬 Level 1 (SDO / Subdivision)</option>
              <option value="district">🏢 Level 2 (DC / District)</option>
              <option value="state">🏛️ Level 3 (State Apex)</option>
            </select>

            {/* District Filter */}
            <select
              value={perfDistrictFilter}
              onChange={(e) => setPerfDistrictFilter(e.target.value)}
              className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold"
            >
              <option value="ALL">All Districts</option>
              {districts.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="text-[11px] text-slate-500 font-medium">
            Showing <strong>{officersPerformance.length}</strong> officer records
          </div>
        </div>

        {/* Officers Grid */}
        {isLoadingPerformance ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading government officers performance records...</div>
        ) : officersPerformance.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
            <Award className="w-10 h-10 text-slate-400 mx-auto" />
            <div className="text-sm font-bold text-slate-800">No Officer Records Found</div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              No government officers matched the selected jurisdiction and performance filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {officersPerformance.map((officer) => {
              const officerId = officer.officerId || officer.userId || 'officer';
              const officerName = officer.officerName || officer.fullName || 'Government Officer';
              const tierColor =
                officer.performanceTier === 'Outstanding'
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : officer.performanceTier === 'High Performer'
                  ? 'bg-purple-100 text-purple-900 border-purple-300'
                  : officer.performanceTier === 'Reliable'
                  ? 'bg-blue-100 text-blue-900 border-blue-300'
                  : 'bg-slate-100 text-slate-800 border-slate-300';

              const isEligible = officer.promotionRecommendation === 'ELIGIBLE_RECOGNITION' || officer.promotionRecommendation === 'Eligible for Performance Recognition';
              const isReview = officer.promotionRecommendation === 'RECOMMENDED_REVIEW' || officer.promotionRecommendation === 'Recommended for Departmental Review';
              const isImprove = officer.promotionRecommendation === 'NEEDS_IMPROVEMENT' || officer.promotionRecommendation === 'Needs Performance Improvement';

              const recBadge = isEligible
                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                : isReview
                ? 'bg-blue-100 text-blue-800 border-blue-300'
                : isImprove
                ? 'bg-rose-100 text-rose-800 border-rose-300'
                : 'bg-slate-100 text-slate-700 border-slate-300';

              const levelLabel =
                officer.hierarchyLevel === 'state'
                  ? '🏛️ Level 3 (State)'
                  : officer.hierarchyLevel === 'district'
                  ? '🏢 Level 2 (DC)'
                  : officer.hierarchyLevel === 'subdivision'
                  ? '🏬 Level 1 (SDO)'
                  : '🏠 Level 0 (Local Unit)';

              return (
                <div
                  key={officerId}
                  className="bg-slate-50/80 border border-slate-200 hover:border-amber-400 rounded-2xl p-5 transition flex flex-col justify-between space-y-4 shadow-2xs hover:shadow-md"
                >
                  <div className="space-y-3">
                    {/* Header: Name, Designation, Badges */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-base font-bold text-slate-900">{officerName}</h4>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${tierColor}`}>
                            {officer.performanceTier}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 font-semibold mt-0.5">
                          {officer.designation || 'Government Officer'} • {officer.department || 'Civil Administration'}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>
                            {officer.block ? `${officer.block}, ` : ''}
                            {officer.subdivision ? `${officer.subdivision} Subdiv, ` : ''}
                            {officer.district || 'All Districts'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xl font-black text-amber-600">{officer.performancePoints} pts</div>
                        <span className="text-[10px] font-bold text-slate-500 px-2 py-0.5 rounded-md bg-white border border-slate-200">
                          {levelLabel}
                        </span>
                      </div>
                    </div>

                    {/* Performance Metrics Summary Bar */}
                    <div className="grid grid-cols-4 gap-2 text-center text-xs">
                      <div className="p-2 rounded-xl bg-white border border-slate-200">
                        <span className="text-[10px] text-slate-500 font-bold block">Assigned</span>
                        <span className="font-black text-slate-800">{officer.totalAssignedComplaints}</span>
                      </div>
                      <div className="p-2 rounded-xl bg-white border border-slate-200">
                        <span className="text-[10px] text-emerald-600 font-bold block">Resolved</span>
                        <span className="font-black text-emerald-700">{officer.resolvedComplaints}</span>
                      </div>
                      <div className="p-2 rounded-xl bg-white border border-slate-200">
                        <span className="text-[10px] text-amber-600 font-bold block">Pending</span>
                        <span className="font-black text-amber-700">{officer.pendingComplaints}</span>
                      </div>
                      <div className="p-2 rounded-xl bg-white border border-slate-200">
                        <span className="text-[10px] text-rose-600 font-bold block">Escalated</span>
                        <span className="font-black text-rose-700">{officer.escalatedComplaints}</span>
                      </div>
                    </div>

                    {/* SLA Progress */}
                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-700">SLA Compliance Rate:</span>
                        <span className="font-black text-slate-900">{officer.slaComplianceRate}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            officer.slaComplianceRate >= 85
                              ? 'bg-emerald-500'
                              : officer.slaComplianceRate >= 60
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, officer.slaComplianceRate))}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                        <span>Avg Resolution: <strong>{officer.avgResolutionHours} hrs</strong></span>
                        <span>Critical Cases: <strong>{officer.criticalCasesResolved}</strong></span>
                        <span>Warnings: <strong className={officer.warningsCount > 0 ? 'text-rose-600' : ''}>{officer.warningsCount}</strong></span>
                      </div>
                    </div>

                    {/* Promotion / Recognition Recommendation */}
                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Statutory Recommendation:</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${recBadge}`}>
                          {officer.promotionRecommendation.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">{officer.promotionRecommendationNotes}</p>
                    </div>
                  </div>

                  {/* Actions: Inspect Audit Ledger */}
                  <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-400">
                      ID: {officerId.substring(0, 12)}...
                    </span>
                    <button
                      onClick={() => handleInspectLedger(officer)}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Inspect Audit Ledger</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* Interactive Jharkhand 24-District Map Section */}
      {(activeGovtModule === 'all' || activeGovtModule === 'map') && (
        <>
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold uppercase">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>Interactive Geographic Heatmap</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Click Any District to Inspect Problems, Solutions & Top University
            </h2>
            <p className="text-xs text-slate-500">
              Select any of Jharkhand's 24 districts to view live real-time challenges and local institutional deployment.
            </p>
          </div>

          {selectedDistrict && (
            <div className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs flex items-center space-x-3 shadow-xs">
              <span className="font-bold text-emerald-400 text-sm">
                Selected: {selectedDistrict.name} ({selectedDistrict.hindiName})
              </span>
              <span className="text-slate-400">|</span>
              <span>{selectedDistrict.activeProblems} Active Problems</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Interactive Visual Map of Jharkhand (7 Cols) */}
          <div className="lg:col-span-7 bg-slate-900 rounded-2xl p-6 border border-slate-800 text-white relative">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-4 border-b border-slate-800 pb-2">
              <span className="font-mono">Jharkhand State Mesh (24 Districts)</span>
              <div className="flex items-center space-x-2 text-[11px]">
                <span className="flex items-center space-x-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                  <span>High Activity (&gt;80)</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <span>Moderate (&gt;45)</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span>Low (&lt;45)</span>
                </span>
              </div>
            </div>

            {/* Interactive SVG Layout of Jharkhand Districts */}
            <div className="relative w-full aspect-[4/3] bg-slate-950/80 rounded-xl overflow-hidden border border-slate-800/80 flex items-center justify-center p-4">
              <svg viewBox="0 0 100 90" className="w-full h-full max-h-96">
                {/* Visual connecting grid lines */}
                <path
                  d="M12 22 L22 30 L30 42 L48 55 L68 44 L74 76 L58 78 L30 64 L46 66 L54 50 L62 48 L70 25 L80 28 L90 15"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="0.8"
                  strokeDasharray="2,2"
                />

                {/* District Interactive Nodes */}
                {districts.map((dist) => {
                  const isSelected = selectedDistrict?.name === dist.name;
                  const x = dist.x || 50;
                  const y = dist.y || 50;

                  let fillColor = '#10b981'; // Emerald
                  if (dist.activeProblems > 80) fillColor = '#ef4444'; // Red
                  else if (dist.activeProblems > 45) fillColor = '#f59e0b'; // Amber

                  return (
                    <g
                      key={dist.name}
                      onClick={() => setSelectedDistrictName(dist.name)}
                      className="cursor-pointer group"
                      style={{ transition: 'transform 0.2s' }}
                    >
                      {/* Outer pulse circle when selected */}
                      {isSelected && (
                        <circle
                          cx={x}
                          cy={y}
                          r="6.5"
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth="1.2"
                          className="animate-ping opacity-60"
                        />
                      )}

                      {/* Main Node Circle */}
                      <circle
                        cx={x}
                        cy={y}
                        r={isSelected ? 4.5 : 3.2}
                        fill={fillColor}
                        stroke={isSelected ? '#ffffff' : '#0f172a'}
                        strokeWidth={isSelected ? 1.2 : 0.6}
                        className="group-hover:scale-125 transition duration-150 shadow-md"
                      />

                      {/* District Label Text */}
                      <text
                        x={x}
                        y={y + 5.2}
                        textAnchor="middle"
                        fontSize="2.4"
                        fontWeight={isSelected ? '900' : '600'}
                        fill={isSelected ? '#38bdf8' : '#cbd5e1'}
                        className="pointer-events-none select-none tracking-tighter"
                      >
                        {dist.name}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="absolute bottom-2 left-2 text-[10px] text-slate-500 font-mono">
                Click any district circle to drill down
              </div>
            </div>

            {/* Quick District Grid selector */}
            <div className="mt-4 flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
              {districts.map((d) => (
                <button
                  key={d.name}
                  onClick={() => setSelectedDistrictName(d.name)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition ${
                    selectedDistrict?.name === d.name
                      ? 'bg-blue-600 text-white font-bold'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </div>

          {/* Right: Selected District Inspector Card (5 Cols) */}
          <div className="lg:col-span-5 bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-4">
            {selectedDistrict ? (
              <>
                <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
                      {selectedDistrict.zone} Zone
                    </span>
                    <h3 className="text-xl font-black text-slate-900">
                      {selectedDistrict.name} ({selectedDistrict.hindiName})
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-bold">
                    Active Hub
                  </span>
                </div>

                {/* Metrics Breakdown */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Active Problems
                    </span>
                    <span className="text-lg font-black text-red-600">
                      {selectedDistrict.activeProblems}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Resolved Problems
                    </span>
                    <span className="text-lg font-black text-emerald-600">
                      {selectedDistrict.resolvedProblems}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Active R&D Projects
                    </span>
                    <span className="text-lg font-black text-blue-600">
                      {selectedDistrict.activeProjects}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Population Impacted
                    </span>
                    <span className="text-lg font-black text-slate-900">
                      {formatNumber(selectedDistrict.populationImpacted)}
                    </span>
                  </div>
                </div>

                {/* Top Partner University */}
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950">
                  <div className="flex items-center space-x-2 mb-1">
                    <GraduationCap className="w-4 h-4 text-blue-700" />
                    <span className="font-bold">Lead Academic Knowledge Partner:</span>
                  </div>
                  <span className="font-black text-sm text-blue-900">
                    {selectedDistrict.topUniversity}
                  </span>
                </div>

                {/* District Active Challenges Sample */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                    Challenges in {selectedDistrict.name}:
                  </span>
                  {districtProblems.length > 0 ? (
                    districtProblems.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => openProblemDetail(p.id)}
                        className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 text-xs cursor-pointer transition shadow-2xs flex items-center justify-between"
                      >
                        <div className="truncate mr-2">
                          <span className="font-bold text-slate-800 block truncate">{p.title}</span>
                          <span className="text-[10px] text-slate-500">{p.village}</span>
                        </div>
                        <span className="text-xs font-bold text-emerald-700 shrink-0">
                          {p.impactScore}/100
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-slate-500 italic p-3 bg-white rounded-xl border border-slate-200 text-center">
                      No active challenges in {selectedDistrict.name}.
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="p-12 text-center text-slate-400 text-xs">
                Click any district on the map to inspect live metrics.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Advanced Recharts Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Chart 1: Category Distribution (Donut Chart) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Problems by Category
              </h3>
              <p className="text-xs text-slate-500">Distribution of societal challenges across domains</p>
            </div>
            <PieIcon className="w-4 h-4 text-slate-400" />
          </div>

          {categoryData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400 space-y-2">
              <p className="text-sm font-bold text-slate-600">No active challenges.</p>
              <p className="text-xs text-slate-400">Category breakdown will update when citizen problems are registered.</p>
            </div>
          ) : (
            <>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: any) => [`${val} Problems`, 'Count']}
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2 pt-3 border-t border-slate-100 text-xs">
                {categoryData.map((c) => (
                  <div key={c.name} className="flex items-center space-x-1.5">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }}></span>
                    <span className="text-[11px] text-slate-600 truncate">{c.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Chart 2: Monthly Submissions vs Resolutions (Area Chart) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Submission & Resolution Velocity
              </h3>
              <p className="text-xs text-slate-500">Monthly trend of complaints filed vs prototypes resolved</p>
            </div>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>

          {monthlyTrends.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400 space-y-2">
              <p className="text-sm font-bold text-slate-600">No active challenges.</p>
              <p className="text-xs text-slate-400">Submission velocity will plot incoming citizen reports.</p>
            </div>
          ) : (
            <>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyTrends}>
                    <defs>
                      <linearGradient id="colorSub" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorRes" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="month" fontSize={11} stroke="#94a3b8" />
                    <YAxis fontSize={11} stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    />
                    <Area type="monotone" dataKey="submissions" stroke="#3b82f6" fillOpacity={1} fill="url(#colorSub)" name="Reported" />
                    <Area type="monotone" dataKey="resolved" stroke="#10b981" fillOpacity={1} fill="url(#colorRes)" name="Resolved" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-center space-x-6 mt-2 pt-3 border-t border-slate-100 text-xs">
                <div className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                  <span className="text-slate-600 font-semibold">Submissions</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                  <span className="text-slate-600 font-semibold">Resolved Solutions</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Chart 3: Top Districts Severity Bar Chart (Full Width) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                District Severity & Active Resolution Comparison
              </h3>
              <p className="text-xs text-slate-500">Active problems vs verified completed projects in highest reporting districts</p>
            </div>
            <BarChart3 className="w-4 h-4 text-slate-400" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" fontSize={11} stroke="#64748b" />
                <YAxis fontSize={11} stroke="#64748b" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="active" fill="#f59e0b" name="Active Issues" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" fill="#10b981" name="Resolved Projects" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
        </>
      )}

      {/* MODAL: Senior Authority Manual Escalation */}
      {showManualEscalateModal && selectedChallengeForEscalate && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-150 border border-slate-200 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                  Government Statutory Escalation
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  Escalate Complaint to Immediate Senior Authority
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowManualEscalateModal(false);
                  setSelectedChallengeForEscalate(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="font-bold text-slate-900 line-clamp-1">{selectedChallengeForEscalate.title}</div>
              <div className="text-slate-500 text-[11px]">
                Current Level: <strong>{selectedChallengeForEscalate.currentAuthorityLevel || 'local'}</strong> • Holding Authority: <strong>{selectedChallengeForEscalate.currentAuthority || selectedChallengeForEscalate.assignedAuthority}</strong>
              </div>
              <div className="text-amber-800 text-[11px] font-medium">
                Next Senior Tier: {
                  (!selectedChallengeForEscalate.currentAuthorityLevel || selectedChallengeForEscalate.currentAuthorityLevel === 'local') ? 'SDO / Subdivision Authority (Level 1)' :
                  selectedChallengeForEscalate.currentAuthorityLevel === 'subdivision' ? 'DC / District Administration (Level 2)' :
                  'State Apex Directorate (Level 3)'
                }
              </div>
            </div>

            <form onSubmit={handleConfirmManualEscalate} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Escalation Reason / Special Statutory Remarks:
                </label>
                <textarea
                  rows={3}
                  required
                  value={manualEscalateReason}
                  onChange={(e) => setManualEscalateReason(e.target.value)}
                  placeholder="e.g. Local block contractor delayed on-site repair beyond statutory SLA deadline. Escalating to SDO for administrative intervention."
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs resize-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowManualEscalateModal(false);
                    setSelectedChallengeForEscalate(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isEscalatingId !== null}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>{isEscalatingId !== null ? 'Escalating...' : 'Confirm Escalation'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Inspect Officer Performance Audit Ledger */}
      {selectedOfficerForLedger && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-150 border border-slate-200 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3 shrink-0">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  Official Service Audit Trail
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  Performance Ledger • {selectedOfficerForLedger.officerName || selectedOfficerForLedger.fullName}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedOfficerForLedger.designation || 'Officer'} • {selectedOfficerForLedger.department} ({selectedOfficerForLedger.district || 'State'})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedOfficerForLedger(null);
                  setSelectedOfficerLedgerList([]);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Statutory Disclaimer Alert */}
            <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-950 text-[11px] leading-relaxed shrink-0 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Statutory Administrative Disclaimer:</span>
                This is an algorithmic performance assessment ledger based on real-time SLA compliance, resolution evidence, and civic outcomes. This record provides objective merit data for senior authorities and does NOT constitute an automatic statutory promotion.
              </div>
            </div>

            {/* Officer Summary Stats Row */}
            <div className="grid grid-cols-4 gap-2 text-center text-xs shrink-0">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 font-bold block">Current Balance</span>
                <span className="text-base font-black text-amber-600">{selectedOfficerForLedger.performancePoints} pts</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 font-bold block">Performance Tier</span>
                <span className="text-xs font-black text-purple-700">{selectedOfficerForLedger.performanceTier}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 font-bold block">SLA Compliance</span>
                <span className="text-xs font-black text-emerald-700">{selectedOfficerForLedger.slaComplianceRate}%</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 font-bold block">Ledger Events</span>
                <span className="text-xs font-black text-slate-800">{selectedOfficerLedgerList.length}</span>
              </div>
            </div>

            {/* Scrollable Ledger List */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Historical Transaction Log (Immutable Server Ledger):
              </h4>

              {isLoadingLedger ? (
                <div className="p-8 text-center text-xs text-slate-400">Loading officer ledger records...</div>
              ) : selectedOfficerLedgerList.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                  No performance transactions recorded in the ledger yet for this officer. Transactions will be logged automatically as civic complaints are resolved, verified, or escalated.
                </div>
              ) : (
                selectedOfficerLedgerList.map((entry) => {
                  const pointsChange = entry.pointsChange !== undefined ? entry.pointsChange : (entry.pointsDelta || 0);
                  const isPositive = pointsChange > 0;
                  const notes = entry.calculationNotes || (entry.metadata ? JSON.stringify(entry.metadata) : undefined);
                  return (
                    <div
                      key={entry.id}
                      className={`p-3 rounded-xl border text-xs flex flex-col space-y-1 ${
                        isPositive ? 'bg-emerald-50/40 border-emerald-200' : 'bg-rose-50/40 border-rose-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md font-black text-[11px] ${
                              isPositive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {isPositive ? `+${pointsChange}` : pointsChange} pts
                          </span>
                          <span className="font-bold text-slate-800 text-xs">{entry.reason}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(entry.createdAt || entry.timestamp || Date.now()).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                        <div className="flex items-center gap-3">
                          {entry.challengeId && (
                            <span className="font-mono text-slate-600">
                              Challenge: <strong>{entry.challengeId}</strong>
                            </span>
                          )}
                          <span className="text-[10px] bg-white px-1.5 py-0.5 rounded border border-slate-200 font-mono">
                            Rule: {entry.ruleCode}
                          </span>
                        </div>
                        <div className="font-semibold text-slate-700 text-[10px]">
                          Balance: {entry.previousPoints} → {entry.newPoints} pts
                        </div>
                      </div>

                      {notes && (
                        <p className="text-[10px] text-slate-500 italic mt-0.5">
                          Audit Note: {notes}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="pt-3 border-t border-slate-100 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedOfficerForLedger(null);
                  setSelectedOfficerLedgerList([]);
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
              >
                Close Audit View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
