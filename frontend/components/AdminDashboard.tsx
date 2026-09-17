import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  UserProfile,
  Department,
  AuditLog,
  GeoCameraMedia,
  Problem,
  Priority,
  AccountApprovalStatus,
} from '../types';
import { ApiClient } from '../utils/apiClient';
import {
  ShieldAlert,
  Users,
  Building2,
  FileText,
  Camera,
  History,
  UserCheck,
  UserX,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Flame,
  ArrowUpDown,
  Compass,
  MapPin,
  ExternalLink,
  Edit,
  Power,
  RotateCw,
  LogOut,
  ChevronRight,
  Shield,
  Layers,
  ChevronDown,
  X,
  Eye,
  Check,
  Phone,
  Mail,
  Briefcase,
  Award,
  Calendar,
  Lock,
  ShieldCheck,
  EyeOff,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';

export const AdminDashboard: React.FC = () => {
  const { currentUser, logout, setActiveView, openLoginModal, login } = useApp();

  // Navigation tabs
  type AdminTab =
    | 'overview'
    | 'users'
    | 'departments'
    | 'complaints'
    | 'geo-camera'
    | 'audit-logs'
    | 'profile';
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Overview stats state
  const [stats, setStats] = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Users state
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [userApprovalFilter, setUserApprovalFilter] = useState<string>('all');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [selectedUserForReview, setSelectedUserForReview] = useState<UserProfile | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  // Government Employee Jurisdiction Configuration state for Admin Review
  const [reviewDeptId, setReviewDeptId] = useState('');
  const [reviewDeptName, setReviewDeptName] = useState('');
  const [reviewZoneId, setReviewZoneId] = useState('');
  const [reviewAreaId, setReviewAreaId] = useState('');
  const [reviewJurisdictionText, setReviewJurisdictionText] = useState('');

  // Departments state
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadingDepartments, setLoadingDepartments] = useState(false);
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [deptFormMode, setDeptFormMode] = useState<'create' | 'edit'>('create');
  const [deptFormData, setDeptFormData] = useState({
    id: '',
    name: '',
    code: '',
    description: '',
    jurisdictionState: 'Jharkhand',
    contactEmail: '',
    contactPhone: '',
  });

  // Complaints state
  const [complaints, setComplaints] = useState<Problem[]>([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);
  const [complaintSearch, setComplaintSearch] = useState('');
  const [complaintDeptFilter, setComplaintDeptFilter] = useState('all');
  const [complaintStatusFilter, setComplaintStatusFilter] = useState('all');
  const [complaintPriorityFilter, setComplaintPriorityFilter] = useState('all');
  const [complaintQuickFilter, setComplaintQuickFilter] = useState<'all' | 'sla_breached' | 'escalated' | 'resolution_submitted' | 'collaboration_candidate'>('all');
  const [selectedComplaint, setSelectedComplaint] = useState<Problem | null>(null);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [reassignDeptId, setReassignDeptId] = useState('');
  const [reassignNotes, setReassignNotes] = useState('');

  // Geo-camera records
  const [geoRecords, setGeoRecords] = useState<GeoCameraMedia[]>([]);
  const [loadingGeo, setLoadingGeo] = useState(false);
  const [selectedGeoItem, setSelectedGeoItem] = useState<GeoCameraMedia | null>(null);

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logActionFilter, setLogActionFilter] = useState('all');

  // Success / error toast banners
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Dedicated Super Administrator Sign In State
  const [adminEmail, setAdminEmail] = useState('admin@civinova.org');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminLoginLoading, setAdminLoginLoading] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoginError(null);
    const identifier = adminEmail.trim();
    if (!identifier) {
      setAdminLoginError('Official Administrator Email or Phone is required.');
      return;
    }
    if (!adminPassword) {
      setAdminLoginError('Administrative Security Key / Password is required.');
      return;
    }

    setAdminLoginLoading(true);
    try {
      const data = await ApiClient.login({
        emailOrPhone: identifier,
        password: adminPassword,
      });

      const role = (data.user?.role || '').toLowerCase().trim();
      if (role !== 'admin' && role !== 'super_admin') {
        setAdminLoginError('Access Restricted: This account does not possess Super Administrator privileges.');
        return;
      }

      login({
        ...data.user,
        role: role as any,
        token: data.token,
      });

      if (typeof window !== 'undefined') {
        window.history.pushState(null, '', '/admin');
      }
      showToast('Super Administrator session authenticated.');
    } catch (err: any) {
      setAdminLoginError(err.message || 'Administrator authentication failed. Please check credentials.');
    } finally {
      setAdminLoginLoading(false);
    }
  };

  // Fetch initial data
  const loadStats = async () => {
    setLoadingStats(true);
    try {
      const data = await ApiClient.getAdminStats();
      setStats(data);
    } catch (err: any) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setLoadingStats(false);
    }
  };

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const filters: any = {};
      if (userRoleFilter !== 'all') filters.role = userRoleFilter;
      if (userApprovalFilter !== 'all') filters.approvalStatus = userApprovalFilter;
      if (userSearchQuery.trim()) filters.search = userSearchQuery.trim();
      const list = await ApiClient.getAdminUsers(filters);
      setUsers(list || []);
    } catch (err: any) {
      console.error('Failed to load users:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadDepartments = async () => {
    setLoadingDepartments(true);
    try {
      const depts = await ApiClient.getDepartments();
      setDepartments(depts || []);
    } catch (err: any) {
      console.error('Failed to load departments:', err);
    } finally {
      setLoadingDepartments(false);
    }
  };

  const loadComplaints = async () => {
    setLoadingComplaints(true);
    try {
      const filters: any = {};
      if (complaintDeptFilter !== 'all') filters.department = complaintDeptFilter;
      if (complaintStatusFilter !== 'all') filters.status = complaintStatusFilter;
      if (complaintPriorityFilter !== 'all') filters.priority = complaintPriorityFilter;
      if (complaintSearch.trim()) filters.search = complaintSearch.trim();
      const data = await ApiClient.getAdminComplaints(filters);
      setComplaints(data || []);
    } catch (err: any) {
      console.error('Failed to load complaints:', err);
    } finally {
      setLoadingComplaints(false);
    }
  };

  const loadGeoRecords = async () => {
    setLoadingGeo(true);
    try {
      const data = await ApiClient.getAllGeoRecords();
      setGeoRecords(data || []);
    } catch (err: any) {
      console.error('Failed to load geo records:', err);
    } finally {
      setLoadingGeo(false);
    }
  };

  const loadAuditLogs = async () => {
    setLoadingLogs(true);
    try {
      const data = await ApiClient.getAuditLogs({ limit: 100 });
      setAuditLogs(data || []);
    } catch (err: any) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (currentUser?.role === 'admin' || currentUser?.role === 'super_admin') {
      loadStats();
      loadDepartments();
    }
  }, [currentUser?.role]);

  useEffect(() => {
    if (currentUser?.role === 'admin' || currentUser?.role === 'super_admin') {
      if (activeTab === 'users') loadUsers();
      else if (activeTab === 'departments') loadDepartments();
      else if (activeTab === 'complaints') loadComplaints();
      else if (activeTab === 'geo-camera') loadGeoRecords();
      else if (activeTab === 'audit-logs') loadAuditLogs();
    }
  }, [activeTab, userRoleFilter, userApprovalFilter, complaintDeptFilter, complaintStatusFilter, complaintPriorityFilter, currentUser?.role]);

  // Actions for User Management
  const openUserReview = (u: UserProfile) => {
    setSelectedUserForReview(u);
    setReviewDeptId(u.departmentId || '');
    setReviewDeptName(u.department || '');
    setReviewZoneId(u.zoneId || (u as any).district || 'NOIDA');
    setReviewAreaId(u.areaId || (u as any).organization || 'Sector 62');
    const areas = u.jurisdiction && u.jurisdiction.length > 0
      ? u.jurisdiction.join(', ')
      : (u.areaId || 'Sector 62, Sector 63');
    setReviewJurisdictionText(areas);
  };

  const handleApproveUser = async (userId: string) => {
    try {
      const jurisdictionAreas = reviewJurisdictionText
        ? reviewJurisdictionText.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined;

      const isGov = selectedUserForReview?.role === 'government_employee' || selectedUserForReview?.role === 'government';
      const jurisdictionConfig = isGov
        ? {
            departmentId: reviewDeptId || undefined,
            department: reviewDeptName || undefined,
            zoneId: reviewZoneId || undefined,
            areaId: reviewAreaId || (jurisdictionAreas && jurisdictionAreas[0]) || undefined,
            jurisdiction: jurisdictionAreas,
          }
        : undefined;

      await ApiClient.approveUser(userId, jurisdictionConfig);
      showToast('User account has been officially approved with verified jurisdiction!');
      loadUsers();
      loadStats();
      if (selectedUserForReview?.id === userId) {
        setSelectedUserForReview(null);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to approve user', 'error');
    }
  };

  const handleUpdateJurisdiction = async (userId: string) => {
    try {
      const jurisdictionAreas = reviewJurisdictionText
        ? reviewJurisdictionText.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined;

      await ApiClient.updateUserJurisdiction(userId, {
        departmentId: reviewDeptId || undefined,
        department: reviewDeptName || undefined,
        zoneId: reviewZoneId || undefined,
        areaId: reviewAreaId || (jurisdictionAreas && jurisdictionAreas[0]) || undefined,
        jurisdiction: jurisdictionAreas,
      });
      showToast('Employee department and jurisdiction updated successfully in database!');
      loadUsers();
      loadStats();
      if (selectedUserForReview?.id === userId) {
        setSelectedUserForReview(null);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to update employee jurisdiction', 'error');
    }
  };

  const handleRejectUser = async () => {
    if (!selectedUserForReview) return;
    try {
      await ApiClient.rejectUser(selectedUserForReview.id, rejectReason);
      showToast('User account registration has been rejected.');
      setShowRejectModal(false);
      setRejectReason('');
      setSelectedUserForReview(null);
      loadUsers();
      loadStats();
    } catch (err: any) {
      showToast(err.message || 'Failed to reject user', 'error');
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await ApiClient.toggleUserStatus(userId, nextStatus as any);
      showToast(`User account status updated to ${nextStatus}.`);
      loadUsers();
    } catch (err: any) {
      showToast(err.message || 'Failed to change user status', 'error');
    }
  };

  // Actions for Department Management
  const handleSaveDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (deptFormMode === 'create') {
        await ApiClient.createDepartment(deptFormData);
        showToast('New civic department registered successfully.');
      } else {
        await ApiClient.updateDepartment(deptFormData.id, deptFormData);
        showToast('Department details updated.');
      }
      setShowDeptModal(false);
      loadDepartments();
    } catch (err: any) {
      showToast(err.message || 'Failed to save department', 'error');
    }
  };

  const handleToggleDeptStatus = async (deptId: string, currentActive: boolean) => {
    try {
      await ApiClient.toggleDepartmentStatus(deptId, !currentActive);
      showToast(`Department status changed to ${!currentActive ? 'Active' : 'Inactive'}.`);
      loadDepartments();
    } catch (err: any) {
      showToast(err.message || 'Failed to toggle status', 'error');
    }
  };

  // Actions for Complaint Reassignment
  const handleReassignComplaint = async () => {
    if (!selectedComplaint || !reassignDeptId) return;
    try {
      await ApiClient.reassignComplaint(selectedComplaint.id, reassignDeptId, reassignNotes);
      showToast('Complaint reassigned to designated department successfully.');
      setShowReassignModal(false);
      setReassignNotes('');
      loadComplaints();
      loadStats();
    } catch (err: any) {
      showToast(err.message || 'Failed to reassign complaint', 'error');
    }
  };

  // Chart data formatting
  const statusChartData = stats
    ? [
        { name: 'Pending', count: stats.pendingComplaints || 0, color: '#f59e0b' },
        { name: 'In Progress', count: stats.inProgressComplaints || 0, color: '#3b82f6' },
        { name: 'Resolved', count: stats.resolvedComplaints || 0, color: '#10b981' },
        { name: 'Critical', count: stats.criticalComplaints || 0, color: '#ef4444' },
      ]
    : [];

  // Admin Authentication Gate: If unauthenticated or non-admin, render dedicated admin sign in portal
  if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'super_admin')) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-4 font-sans text-slate-100">
        <div className="max-w-md w-full bg-slate-900/95 border border-slate-700/80 rounded-3xl p-8 shadow-2xl backdrop-blur-md space-y-6 animate-in fade-in zoom-in-95 duration-200">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mx-auto flex items-center justify-center shadow-inner">
              <Shield className="w-8 h-8 text-emerald-400" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-mono font-bold tracking-wider mb-2">
                🔒 Statutory Central Command • /admin/login
              </div>
              <h2 className="text-2xl font-black text-white tracking-tight">Super Administrator Sign In</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Restricted statutory portal for state executive command, officer jurisdictions, employee approvals, and SLA enforcement.
              </p>
            </div>
          </div>

          {currentUser && currentUser.role !== 'admin' && currentUser.role !== 'super_admin' && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Active Public Session:</span> Currently signed in as {currentUser.name} ({currentUser.role}). Enter administrator credentials below to switch to administrative command.
              </div>
            </div>
          )}

          {adminLoginError && (
            <div className="p-3.5 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs flex items-start gap-2 animate-in fade-in duration-150">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{adminLoginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Administrator Identifier (Official Email / Phone)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@civinova.org"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-800/90 border border-slate-700 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Administrative Security Key / Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showAdminPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-800/90 border border-slate-700 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPassword(!showAdminPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={adminLoginLoading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-emerald-900/30 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {adminLoginLoading ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin" />
                  <span>Verifying Administrative Authority...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Authenticate & Enter Central Command</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
            <span>Direct Gateway: <code className="text-emerald-400">/admin/login</code></span>
            <button
              type="button"
              onClick={() => {
                setActiveView('home');
                if (typeof window !== 'undefined') {
                  window.history.pushState(null, '', '/');
                }
              }}
              className="text-slate-400 hover:text-white transition font-medium cursor-pointer"
            >
              ← Return to Public Portal
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-xl border flex items-center gap-2 text-xs font-bold animate-in fade-in duration-200 ${
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* ADMIN SIDEBAR */}
      <aside className="w-full md:w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800 shadow-xl">
        {/* Sidebar Header */}
        <div className="p-5 border-b border-slate-800 flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center font-black shadow-md">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="font-black text-sm text-white tracking-wide flex items-center gap-1.5">
              CIVINOVA
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono font-bold border border-emerald-500/30">
                ADMIN
              </span>
            </div>
            <div className="text-[11px] text-slate-400">Super Administrator Portal</div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1 flex-1 overflow-y-auto text-xs font-semibold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-emerald-600 text-white font-bold shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span>Overview Dashboard</span>
          </button>

          <div className="pt-3 pb-1 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Governance & Users
          </div>

          <button
            onClick={() => setActiveTab('users')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition cursor-pointer ${
              activeTab === 'users'
                ? 'bg-emerald-600 text-white font-bold shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center space-x-3">
              <Users className="w-4 h-4 shrink-0" />
              <span>User Management</span>
            </div>
            {stats && (stats.pendingGovtApprovals > 0 || stats.pendingScientistApprovals > 0) && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[10px]">
                {stats.pendingGovtApprovals + stats.pendingScientistApprovals}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('departments')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition cursor-pointer ${
              activeTab === 'departments'
                ? 'bg-emerald-600 text-white font-bold shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>Departments</span>
          </button>

          <div className="pt-3 pb-1 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Civic Operations
          </div>

          <button
            onClick={() => setActiveTab('complaints')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition cursor-pointer ${
              activeTab === 'complaints'
                ? 'bg-emerald-600 text-white font-bold shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center space-x-3">
              <FileText className="w-4 h-4 shrink-0" />
              <span>Complaints & Triage</span>
            </div>
            {stats && stats.criticalComplaints > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-red-600 text-white font-black text-[10px]">
                {stats.criticalComplaints}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('geo-camera')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition cursor-pointer ${
              activeTab === 'geo-camera'
                ? 'bg-emerald-600 text-white font-bold shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>Geo-Tagged Camera</span>
          </button>

          <button
            onClick={() => setActiveTab('audit-logs')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition cursor-pointer ${
              activeTab === 'audit-logs'
                ? 'bg-emerald-600 text-white font-bold shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <History className="w-4 h-4 shrink-0" />
            <span>Audit Trail & Security</span>
          </button>

          <div className="pt-3 pb-1 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Admin Profile
          </div>

          <button
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl transition cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-emerald-600 text-white font-bold shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>Security Profile</span>
          </button>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/50">
          <div className="px-3 py-2 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                A
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-bold text-white truncate">
                  {currentUser?.name || 'Administrator'}
                </div>
                <div className="text-[10px] text-emerald-400 font-mono">SUPER_ADMIN</div>
              </div>
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT WORKSPACE */}
      <main className="flex-1 flex flex-col overflow-y-auto max-h-screen">
        {/* Top Operational Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
          <div>
            <h1 className="text-base font-black text-slate-900 capitalize tracking-tight flex items-center gap-2">
              {activeTab === 'overview' && 'Executive Administration Dashboard'}
              {activeTab === 'users' && 'Stakeholder User Management & Approvals'}
              {activeTab === 'departments' && 'Civic Departments & Authority Jurisdiction'}
              {activeTab === 'complaints' && 'Citizen Complaints Monitoring & Triage'}
              {activeTab === 'geo-camera' && 'Geo-Tagged Camera Evidence Repository'}
              {activeTab === 'audit-logs' && 'Statutory Audit Logs & Access Records'}
              {activeTab === 'profile' && 'Super Administrator Security Profile'}
            </h1>
            <p className="text-[11px] text-slate-500">
              CiviNova Civic Governance Network • State of Jharkhand
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                loadStats();
                if (activeTab === 'users') loadUsers();
                if (activeTab === 'departments') loadDepartments();
                if (activeTab === 'complaints') loadComplaints();
                if (activeTab === 'geo-camera') loadGeoRecords();
                if (activeTab === 'audit-logs') loadAuditLogs();
                showToast('Refreshed administrative data feed.');
              }}
              className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition cursor-pointer"
              title="Refresh Data"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <div className="text-right hidden sm:block">
              <span className="text-[11px] font-bold text-slate-900 block">
                {currentUser?.email || 'admin@civinova.org'}
              </span>
              <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                ROLE: SUPER_ADMIN
              </span>
            </div>
          </div>
        </header>

        {/* Tab Content */}
        <div className="p-6 space-y-6 flex-1">
          {/* ==================== TAB 1: OVERVIEW ==================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* 10 Summary Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold">Total Citizens</span>
                    <Users className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-black text-slate-900">
                    {stats?.totalCitizens ?? '--'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Registered reporters</div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold">Govt Employees</span>
                    <Building2 className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-2xl font-black text-slate-900">
                    {stats?.totalGovtEmployees ?? '--'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Department officers</div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-2xs bg-amber-50/40">
                  <div className="flex items-center justify-between text-amber-700 mb-2">
                    <span className="text-xs font-bold">Pending Govt</span>
                    <Clock className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="text-2xl font-black text-amber-900">
                    {stats?.pendingGovtApprovals ?? 0}
                  </div>
                  <div className="text-[10px] text-amber-700 font-semibold mt-1">Requires approval</div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold">Total Scientists</span>
                    <Award className="w-4 h-4 text-purple-600" />
                  </div>
                  <div className="text-2xl font-black text-slate-900">
                    {stats?.totalScientists ?? '--'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">R&D Domain Experts</div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-purple-200 shadow-2xs bg-purple-50/40">
                  <div className="flex items-center justify-between text-purple-700 mb-2">
                    <span className="text-xs font-bold">Pending Scientists</span>
                    <Clock className="w-4 h-4 text-purple-600" />
                  </div>
                  <div className="text-2xl font-black text-purple-900">
                    {stats?.pendingScientistApprovals ?? 0}
                  </div>
                  <div className="text-[10px] text-purple-700 font-semibold mt-1">Requires review</div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold">Total Complaints</span>
                    <FileText className="w-4 h-4 text-slate-700" />
                  </div>
                  <div className="text-2xl font-black text-slate-900">
                    {stats?.totalComplaints ?? '--'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Statewide grievances</div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-2xs bg-emerald-50/20">
                  <div className="flex items-center justify-between text-emerald-700 mb-2">
                    <span className="text-xs font-bold">Assigned</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-black text-emerald-900">
                    {stats?.assignedComplaints ?? '--'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Dispatched to officer</div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-2xs bg-amber-50/30">
                  <div className="flex items-center justify-between text-amber-700 mb-2">
                    <span className="text-xs font-bold">Pending Assignment</span>
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="text-2xl font-black text-amber-900">
                    {stats?.pendingAssignmentComplaints ?? stats?.pendingComplaints ?? '--'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Dept queue triage</div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-2xs">
                  <div className="flex items-center justify-between text-blue-600 mb-2">
                    <span className="text-xs font-bold">In Progress</span>
                    <RotateCw className="w-4 h-4 text-blue-500" />
                  </div>
                  <div className="text-2xl font-black text-blue-900">
                    {stats?.inProgressComplaints ?? '--'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Active on ground</div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-2xs bg-emerald-50/30">
                  <div className="flex items-center justify-between text-emerald-600 mb-2">
                    <span className="text-xs font-bold">Resolved</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-black text-emerald-900">
                    {stats?.resolvedComplaints ?? '--'}
                  </div>
                  <div className="text-[10px] text-emerald-700 font-semibold mt-1">Completed & verified</div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-rose-200 shadow-2xs bg-rose-50/30">
                  <div className="flex items-center justify-between text-rose-700 mb-2">
                    <span className="text-xs font-bold">Escalated</span>
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                  </div>
                  <div className="text-2xl font-black text-rose-900">
                    {stats?.escalatedComplaints ?? 0}
                  </div>
                  <div className="text-[10px] text-rose-700 font-semibold mt-1">Supervisor review</div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-red-300 shadow-2xs bg-red-50/40">
                  <div className="flex items-center justify-between text-red-600 mb-2">
                    <span className="text-xs font-bold">SLA Breached</span>
                    <Flame className="w-4 h-4 text-red-600" />
                  </div>
                  <div className="text-2xl font-black text-red-900">
                    {stats?.slaBreachedComplaints ?? 0}
                  </div>
                  <div className="text-[10px] text-red-700 font-semibold mt-1">Overdue deadline</div>
                </div>
              </div>

              {/* Visual Breakdown Charts & Quick Review */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Status Breakdown Chart */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center justify-between">
                    <span>Complaints Status Distribution</span>
                    <span className="text-[11px] text-slate-400 font-normal">Real-Time</span>
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statusChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                        <Tooltip />
                        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                          {statusChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Quick Action: Pending Approvals Queue */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Immediate Action: Pending Approvals</h3>
                      <p className="text-xs text-slate-500">
                        Employees & Scientists waiting for statutory authorization
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setUserApprovalFilter('PENDING_APPROVAL');
                        setActiveTab('users');
                      }}
                      className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-64">
                    {stats && stats.pendingGovtApprovals === 0 && stats.pendingScientistApprovals === 0 ? (
                      <div className="py-12 text-center text-xs text-slate-400">
                        <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                        No pending approvals in the administrative queue.
                      </div>
                    ) : (
                      <div className="space-y-2 py-2">
                        <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">
                              {stats?.pendingGovtApprovals || 0}
                            </div>
                            <div>
                              <div className="font-bold text-xs text-slate-900">
                                Government Employees Pending Approval
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Municipal, PWD, Police & Health department officers
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setUserRoleFilter('government_employee');
                              setUserApprovalFilter('PENDING_APPROVAL');
                              setActiveTab('users');
                            }}
                            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                          >
                            Review Queue
                          </button>
                        </div>

                        <div className="p-3 bg-purple-50/60 border border-purple-200 rounded-xl flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center font-bold text-xs">
                              {stats?.pendingScientistApprovals || 0}
                            </div>
                            <div>
                              <div className="font-bold text-xs text-slate-900">
                                Scientists & Researchers Pending Approval
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Environmental, civil & health lab researchers
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setUserRoleFilter('scientist');
                              setUserApprovalFilter('PENDING_APPROVAL');
                              setActiveTab('users');
                            }}
                            className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                          >
                            Review Queue
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: USERS & APPROVALS ==================== */}
          {activeTab === 'users' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Filter controls */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative min-w-[220px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search by name, email, employee ID..."
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && loadUsers()}
                      className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="all">All Stakeholder Roles</option>
                    <option value="government_employee">Government Employees</option>
                    <option value="scientist">Scientists / Experts</option>
                    <option value="citizen">Citizens</option>
                    <option value="student">Students</option>
                    <option value="university">Universities</option>
                    <option value="industry">Industry Partners</option>
                  </select>

                  <select
                    value={userApprovalFilter}
                    onChange={(e) => setUserApprovalFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="all">All Approval States</option>
                    <option value="PENDING_APPROVAL">Pending Approval Only</option>
                    <option value="APPROVED">Approved Only</option>
                    <option value="REJECTED">Rejected Only</option>
                  </select>

                  <button
                    onClick={loadUsers}
                    className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
                  >
                    Filter
                  </button>
                </div>

                <div className="text-xs text-slate-500 font-medium">
                  Showing <span className="font-bold text-slate-900">{users.length}</span> user records
                </div>
              </div>

              {/* Users Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase font-bold text-[10px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3">User & Contact</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Department / Org</th>
                        <th className="px-4 py-3">Designation / ID</th>
                        <th className="px-4 py-3">Approval Status</th>
                        <th className="px-4 py-3">Account Status</th>
                        <th className="px-4 py-3 text-right">Administrative Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loadingUsers ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                            Loading user registry...
                          </td>
                        </tr>
                      ) : users.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                            No users matched the criteria.
                          </td>
                        </tr>
                      ) : (
                        users.map((u) => {
                          const isGovt = u.role === 'government_employee' || u.role === 'government';
                          const isScientist = u.role === 'scientist';
                          const isPending = u.approvalStatus === 'PENDING_APPROVAL';

                          return (
                            <tr key={u.id} className="hover:bg-slate-50/70 transition">
                              <td className="px-4 py-3">
                                <div className="font-bold text-slate-900">{u.name || u.fullName}</div>
                                <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5">
                                  <span>{u.email || u.phone || 'No direct identifier'}</span>
                                </div>
                              </td>

                              <td className="px-4 py-3">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    isGovt
                                      ? 'bg-blue-100 text-blue-800'
                                      : isScientist
                                      ? 'bg-purple-100 text-purple-800'
                                      : u.role === 'admin' || u.role === 'super_admin'
                                      ? 'bg-red-100 text-red-800'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {u.role.replace('_', ' ')}
                                </span>
                              </td>

                              <td className="px-4 py-3 text-slate-700">
                                <div className="font-semibold text-slate-900">{u.department || u.organization || '—'}</div>
                                {(u.zoneId || u.areaId || (u.jurisdiction && u.jurisdiction.length > 0)) && (
                                  <div className="text-[10px] text-slate-500 mt-0.5">
                                    <span className="font-semibold text-slate-600">Zone:</span> {u.zoneId || '—'} • <span className="font-semibold text-slate-600">Area:</span> {u.jurisdiction?.join(', ') || u.areaId || '—'}
                                  </div>
                                )}
                              </td>

                              <td className="px-4 py-3 text-slate-600">
                                <div>{u.designation || 'Member'}</div>
                                {u.employeeId && (
                                  <div className="text-[10px] font-mono text-slate-400">
                                    ID: {u.employeeId}
                                  </div>
                                )}
                              </td>

                              <td className="px-4 py-3">
                                {u.approvalStatus === 'APPROVED' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                    <CheckCircle2 className="w-3 h-3" /> Approved
                                  </span>
                                ) : u.approvalStatus === 'REJECTED' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-800 text-[10px] font-bold">
                                    <UserX className="w-3 h-3" /> Rejected
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                                    <Clock className="w-3 h-3" /> Pending Review
                                  </span>
                                )}
                              </td>

                              <td className="px-4 py-3">
                                <button
                                  onClick={() => handleToggleUserStatus(u.id, u.status || 'active')}
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition cursor-pointer ${
                                    u.status === 'suspended'
                                      ? 'bg-red-100 text-red-800 hover:bg-red-200'
                                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  }`}
                                  title="Click to toggle account status"
                                >
                                  {u.status || 'active'}
                                </button>
                              </td>

                              <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  onClick={() => openUserReview(u)}
                                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-[11px] font-bold transition cursor-pointer"
                                >
                                  View Details
                                </button>

                                {isPending ? (
                                  <>
                                    <button
                                      onClick={() => openUserReview(u)}
                                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-[11px] font-bold transition cursor-pointer"
                                    >
                                      Review & Approve
                                    </button>
                                    <button
                                      onClick={() => {
                                        setSelectedUserForReview(u);
                                        setShowRejectModal(true);
                                      }}
                                      className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md text-[11px] font-bold transition cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  </>
                                ) : isGovt ? (
                                  <button
                                    onClick={() => openUserReview(u)}
                                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-[11px] font-bold transition cursor-pointer"
                                  >
                                    Edit Jurisdiction
                                  </button>
                                ) : null}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: DEPARTMENTS ==================== */}
          {activeTab === 'departments' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Configured Civic Departments</h2>
                  <p className="text-xs text-slate-500">
                    Municipal Corporation, Police, PWD, Health, and other departmental nodes
                  </p>
                </div>
                <button
                  onClick={() => {
                    setDeptFormMode('create');
                    setDeptFormData({
                      id: '',
                      name: '',
                      code: '',
                      description: '',
                      jurisdictionState: 'Jharkhand',
                      contactEmail: '',
                      contactPhone: '',
                    });
                    setShowDeptModal(true);
                  }}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add Department
                </button>
              </div>

              {/* Departments Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {departments.map((d) => (
                  <div
                    key={d.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:shadow-sm transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between mb-2">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center font-black text-xs">
                          {d.code || 'GOV'}
                        </div>
                        <button
                          onClick={() => handleToggleDeptStatus(d.id, d.isActive ?? true)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                            d.isActive ?? true
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {d.isActive ?? true ? 'Active' : 'Deactivated'}
                        </button>
                      </div>

                      <h3 className="font-bold text-sm text-slate-900 mb-1">{d.name}</h3>
                      <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                        {d.description || 'Statutory authority node for urban & civic grievances.'}
                      </p>

                      <div className="space-y-1 text-[11px] text-slate-600 border-t border-slate-100 pt-2.5">
                        {d.contactEmail && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span className="truncate">{d.contactEmail}</span>
                          </div>
                        )}
                        {d.contactPhone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{d.contactPhone}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 font-mono">
                        Jurisdiction: {d.jurisdictionState || 'Jharkhand'}
                      </span>
                      <button
                        onClick={() => {
                          setDeptFormMode('edit');
                          setDeptFormData({
                            id: d.id,
                            name: d.name,
                            code: d.code || '',
                            description: d.description || '',
                            jurisdictionState: d.jurisdictionState || 'Jharkhand',
                            contactEmail: d.contactEmail || '',
                            contactPhone: d.contactPhone || '',
                          });
                          setShowDeptModal(true);
                        }}
                        className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition cursor-pointer"
                        title="Edit Department"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== TAB 4: COMPLAINT MANAGEMENT ==================== */}
          {activeTab === 'complaints' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Filter controls */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative min-w-[220px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search complaints, citizen, ID..."
                      value={complaintSearch}
                      onChange={(e) => setComplaintSearch(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && loadComplaints()}
                      className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <select
                    value={complaintDeptFilter}
                    onChange={(e) => setComplaintDeptFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 max-w-[180px] truncate"
                  >
                    <option value="all">All Departments</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={complaintStatusFilter}
                    onChange={(e) => setComplaintStatusFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="all">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Work In Progress">Work In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>

                  <select
                    value={complaintPriorityFilter}
                    onChange={(e) => setComplaintPriorityFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="all">All Priorities</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>

                  <button
                    onClick={loadComplaints}
                    className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
                  >
                    Filter
                  </button>
                </div>

                <div className="text-xs text-slate-500">
                  Showing <span className="font-bold text-slate-900">{complaints.length}</span> complaints
                </div>
              </div>

              {/* Quick Status Lens Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: 'All Complaints', count: complaints.length },
                  {
                    id: 'sla_breached',
                    label: '⏰ SLA Breached',
                    count: complaints.filter(
                      (c) =>
                        c.authorityStatus !== 'Resolved' &&
                        (c.lifecycleStage as string) !== 'Resolved' &&
                        Boolean(c.slaDeadline && new Date(c.slaDeadline).getTime() < Date.now())
                    ).length,
                  },
                  {
                    id: 'escalated',
                    label: '🚨 Escalated (Supervisor Review)',
                    count: complaints.filter(
                      (c) => c.isEscalated || (c.escalationLevel && c.escalationLevel > 0)
                    ).length,
                  },
                  {
                    id: 'resolution_submitted',
                    label: '✅ Resolution Proof Submitted',
                    count: complaints.filter(
                      (c) =>
                        (c.authorityStatus as string) === 'Resolution Submitted' ||
                        (c.status as string) === 'Resolution Submitted' ||
                        c.authorityStatus === 'Resolved'
                    ).length,
                  },
                  {
                    id: 'collaboration_candidate',
                    label: '🔬 Collaboration Candidates (Recurring)',
                    count: complaints.filter(
                      (c) =>
                        c.collaborationCandidate ||
                        c.isRecurring ||
                        (c.recurringCount && c.recurringCount >= 3)
                    ).length,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setComplaintQuickFilter(tab.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      complaintQuickFilter === tab.id
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        complaintQuickFilter === tab.id
                          ? 'bg-slate-800 text-white'
                          : 'bg-slate-100 text-slate-700 font-bold'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Complaints Table matching Requirement 7 */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase font-bold text-[10px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3">ID & Date</th>
                        <th className="px-4 py-3">Citizen / Location</th>
                        <th className="px-4 py-3">Category & Summary</th>
                        <th className="px-4 py-3">Department & Assignment</th>
                        <th className="px-4 py-3">Priority</th>
                        <th className="px-4 py-3">Status & SLA</th>
                        <th className="px-4 py-3">Geo-Evidence</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loadingComplaints ? (
                        <tr>
                          <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                            Loading complaints stream...
                          </td>
                        </tr>
                      ) : (
                        complaints
                          .filter((c) => {
                            if (complaintQuickFilter === 'sla_breached') {
                              return (
                                c.authorityStatus !== 'Resolved' &&
                                (c.lifecycleStage as string) !== 'Resolved' &&
                                Boolean(c.slaDeadline && new Date(c.slaDeadline).getTime() < Date.now())
                              );
                            }
                            if (complaintQuickFilter === 'escalated') {
                              return c.isEscalated || (c.escalationLevel && c.escalationLevel > 0);
                            }
                            if (complaintQuickFilter === 'resolution_submitted') {
                              return (
                                (c.authorityStatus as string) === 'Resolution Submitted' ||
                                (c.status as string) === 'Resolution Submitted' ||
                                c.authorityStatus === 'Resolved'
                              );
                            }
                            if (complaintQuickFilter === 'collaboration_candidate') {
                              return (
                                c.collaborationCandidate ||
                                c.isRecurring ||
                                (c.recurringCount && c.recurringCount >= 3)
                              );
                            }
                            return true;
                          })
                          .map((c) => {
                            const isOverdue =
                              c.authorityStatus !== 'Resolved' &&
                              (c.lifecycleStage as string) !== 'Resolved' &&
                              Boolean(c.slaDeadline && new Date(c.slaDeadline).getTime() < Date.now());
                            const isCollab =
                              c.collaborationCandidate ||
                              c.isRecurring ||
                              (c.recurringCount && c.recurringCount >= 3);

                            return (
                              <tr key={c.id} className="hover:bg-slate-50/70 transition">
                                <td className="px-4 py-3">
                                  <span className="font-mono font-bold text-slate-900 block">{c.id}</span>
                                  <span className="text-[10px] text-slate-400">
                                    {c.reportedAt ? new Date(c.reportedAt).toLocaleDateString('en-IN') : 'Recent'}
                                  </span>
                                </td>

                                <td className="px-4 py-3">
                                  <div className="font-semibold text-slate-900">
                                    {c.reportedBy || 'Verified Citizen'}
                                  </div>
                                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span>
                                      {c.village ? `${c.village}, ` : ''}
                                      {c.district}
                                    </span>
                                  </div>
                                </td>

                                <td className="px-4 py-3 max-w-xs">
                                  <div className="font-bold text-slate-900 truncate">{c.title}</div>
                                  <div className="text-[11px] text-slate-500 line-clamp-1">
                                    {c.description}
                                  </div>
                                  {isCollab && (
                                    <div className="mt-1">
                                      <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-900 border border-purple-200 text-[10px] font-black inline-flex items-center gap-1">
                                        🔬 COLLABORATION CANDIDATE ({c.recurringCount || 3}+ incidents in 60d)
                                      </span>
                                    </div>
                                  )}
                                </td>

                                <td className="px-4 py-3">
                                  <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold block truncate max-w-[150px]">
                                    {c.assignedDepartment || c.authorityDepartment || 'Public Works Department (PWD)'}
                                  </span>
                                  <div className="text-[10px] text-slate-500 mt-0.5">
                                    {c.assignedEmployeeName ? `👤 ${c.assignedEmployeeName}` : '⏳ Dept Queue'}
                                  </div>
                                </td>

                                <td className="px-4 py-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                      c.priority === 'Critical'
                                        ? 'bg-red-100 text-red-800'
                                        : c.priority === 'High'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                  >
                                    {c.priority}
                                  </span>
                                </td>

                                <td className="px-4 py-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      c.authorityStatus === 'Resolved' || (c.lifecycleStage as string) === 'Resolved'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : (c.authorityStatus as string) === 'Resolution Submitted' || (c.status as string) === 'Resolution Submitted'
                                        ? 'bg-purple-100 text-purple-800'
                                        : c.authorityStatus === 'Work In Progress'
                                        ? 'bg-blue-100 text-blue-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {c.authorityStatus || (c.lifecycleStage as string) || 'Pending'}
                                  </span>

                                  {c.isEscalated && (
                                    <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black block mt-1 animate-pulse">
                                      🚨 ESCALATED (Tier {c.escalationLevel || 1})
                                    </span>
                                  )}

                                  {c.reopenCount && c.reopenCount > 0 ? (
                                    <span className="text-[10px] text-amber-700 font-bold block mt-0.5">
                                      🔄 Reopened {c.reopenCount}/3
                                    </span>
                                  ) : null}

                                  {c.slaDeadline && (
                                    <span
                                      className={`text-[10px] font-bold block mt-0.5 ${
                                        isOverdue ? 'text-rose-600' : 'text-slate-400'
                                      }`}
                                    >
                                      {isOverdue
                                        ? '⏰ SLA BREACHED'
                                        : `SLA: ${new Date(c.slaDeadline).toLocaleDateString()}`}
                                    </span>
                                  )}
                                </td>

                                <td className="px-4 py-3">
                                  {c.photos && c.photos.length > 0 ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                                      <Camera className="w-3 h-3" /> Geo-Tagged
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-slate-400">Standard</span>
                                  )}
                                </td>

                                <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                                  <button
                                    onClick={() => setSelectedComplaint(c)}
                                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-[11px] font-bold transition cursor-pointer"
                                  >
                                    Details
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedComplaint(c);
                                      setShowReassignModal(true);
                                    }}
                                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-[11px] font-bold transition cursor-pointer"
                                  >
                                    Reassign
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 5: GEO-TAGGED CAMERA RECORDS ==================== */}
          {activeTab === 'geo-camera' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Geo-Tagged Evidence Repository</h2>
                  <p className="text-xs text-slate-500">
                    High-precision photos with GPS latitude, longitude, reverse-geocoded address, and audit stamps
                  </p>
                </div>
                <div className="text-xs text-slate-500 font-medium">
                  Total Captured Records: <span className="font-bold text-slate-900">{geoRecords.length}</span>
                </div>
              </div>

              {loadingGeo ? (
                <div className="py-16 text-center text-slate-400 text-xs">Loading geo-tagged media...</div>
              ) : geoRecords.length === 0 ? (
                <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
                  <Camera className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  No geo-tagged camera media records uploaded yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {geoRecords.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedGeoItem(item)}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-md transition cursor-pointer flex flex-col justify-between group"
                    >
                      <div className="relative aspect-4/3 bg-black overflow-hidden">
                        <img
                          src={item.imageUrl}
                          alt="Geo-tagged evidence"
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur-sm text-white text-[10px] font-mono flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-emerald-400" />
                          <span>
                            {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
                          </span>
                        </div>
                      </div>

                      <div className="p-4 space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="font-mono">{item.complaintId || 'GENERAL EVIDENCE'}</span>
                          <span>{new Date(item.capturedAt).toLocaleDateString('en-IN')}</span>
                        </div>

                        <div className="text-xs font-semibold text-slate-800 line-clamp-2">
                          {item.address || `GPS Lock: ${item.latitude}, ${item.longitude}`}
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                          <span>Accuracy: ±{item.accuracy || 10}m</span>
                          <span className="text-emerald-700 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> WGS-84 Verified
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB 6: AUDIT LOGS ==================== */}
          {activeTab === 'audit-logs' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Administrative Audit Trail</h2>
                  <p className="text-xs text-slate-500">
                    Immutable activity log tracking user approvals, rejections, department edits, and security events
                  </p>
                </div>
                <div className="text-xs text-slate-500">
                  Total Logged Actions: <span className="font-bold text-slate-900">{auditLogs.length}</span>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase font-bold text-[10px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3">Timestamp</th>
                        <th className="px-4 py-3">Administrator / User</th>
                        <th className="px-4 py-3">Action Type</th>
                        <th className="px-4 py-3">Target Entity</th>
                        <th className="px-4 py-3">IP Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loadingLogs ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-12 text-center text-slate-400">
                            Loading audit trail...
                          </td>
                        </tr>
                      ) : auditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-12 text-center text-slate-400">
                            No audit log events recorded yet.
                          </td>
                        </tr>
                      ) : (
                        auditLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-50/70 transition">
                            <td className="px-4 py-3 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                              {new Date(log.timestamp || log.createdAt || Date.now()).toLocaleString('en-IN')}
                            </td>
                            <td className="px-4 py-3 font-semibold text-slate-900">
                              {log.userName || log.userId}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                                  log.action.includes('APPROVE')
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : log.action.includes('REJECT')
                                    ? 'bg-red-100 text-red-800'
                                    : log.action.includes('LOGIN')
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-slate-100 text-slate-800'
                                }`}
                              >
                                {log.action}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {log.targetType}: <span className="font-mono">{log.targetId}</span>
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-400 text-[11px]">
                              {log.ipAddress || '127.0.0.1'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 7: ADMIN PROFILE ==================== */}
          {activeTab === 'profile' && (
            <div className="max-w-2xl bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-6 animate-in fade-in duration-150">
              <div className="flex items-center space-x-4 pb-6 border-b border-slate-100">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white flex items-center justify-center font-black text-xl shadow-md">
                  <Shield className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900">
                    {currentUser?.name || 'Chief Administrator'}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold font-mono">
                    SUPER_ADMIN PRIVILEGES
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 text-[11px] block">Official Email</span>
                  <span className="font-bold text-slate-900 font-mono">
                    {currentUser?.email || 'admin@civinova.org'}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 text-[11px] block">Statutory Role</span>
                  <span className="font-bold text-slate-900">Super Administrator (CiviNova)</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 text-[11px] block">Approval Authority</span>
                  <span className="font-bold text-emerald-700">Full (Govt Employees + Scientists)</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 text-[11px] block">Session Security</span>
                  <span className="font-bold text-emerald-700">JWT Authenticated + Protected</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={logout}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out of Admin Portal
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ==================== MODALS ==================== */}

      {/* 1. Review User Details Modal */}
      {selectedUserForReview && !showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Stakeholder Profile Dossier</h3>
              <button
                onClick={() => setSelectedUserForReview(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-500 text-[11px] block">Full Name</span>
                  <span className="font-bold text-slate-900">{selectedUserForReview.name || selectedUserForReview.fullName}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] block">Account Role</span>
                  <span className="font-bold uppercase text-emerald-700">{selectedUserForReview.role}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] block">Email Identifier</span>
                  <span className="font-mono text-slate-800">{selectedUserForReview.email || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] block">Phone Contact</span>
                  <span className="font-mono text-slate-800">{selectedUserForReview.phone || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] block">Department / Institution</span>
                  <span className="font-semibold text-slate-900">{selectedUserForReview.department || selectedUserForReview.organization || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] block">Designation / Role</span>
                  <span className="font-semibold text-slate-900">{selectedUserForReview.designation || 'Member'}</span>
                </div>
                {selectedUserForReview.employeeId && (
                  <div>
                    <span className="text-slate-500 text-[11px] block">Employee / Research ID</span>
                    <span className="font-mono font-bold text-slate-900">{selectedUserForReview.employeeId}</span>
                  </div>
                )}
                <div>
                  <span className="text-slate-500 text-[11px] block">Approval Status</span>
                  <span className="font-bold text-amber-700">{selectedUserForReview.approvalStatus}</span>
                </div>
              </div>

              {selectedUserForReview.areasOfExpertise && (
                <div>
                  <span className="text-slate-500 text-[11px] block mb-1">Specialization / Expertise</span>
                  <div className="flex flex-wrap gap-1">
                    {selectedUserForReview.areasOfExpertise.map((area, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 text-[10px] font-semibold">
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Geo-Jurisdiction & Department Assignment Controls for Government Employees */}
              {(selectedUserForReview.role === 'government_employee' || selectedUserForReview.role === 'government') && (
                <div className="p-3.5 bg-emerald-50/70 border border-emerald-300 rounded-xl space-y-3 mt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                      <span>🏛️</span>
                      <span>Authorized Department & Geo-Jurisdiction Assignment</span>
                    </span>
                    <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                      Admin Governed
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-800 leading-relaxed">
                    Employee self-selected data is treated as a request. Admin review below sets official authorization for complaint dispatch & access.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                        Authorized Department
                      </label>
                      <select
                        value={reviewDeptId || reviewDeptName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setReviewDeptId(val);
                          const found = departments.find((d) => d.id === val || d.name === val);
                          if (found) setReviewDeptName(found.name);
                          else setReviewDeptName(val);
                        }}
                        className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                      >
                        <option value="">-- Select Department --</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.id})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                        Authorized Zone (City / District)
                      </label>
                      <input
                        type="text"
                        value={reviewZoneId}
                        onChange={(e) => setReviewZoneId(e.target.value)}
                        placeholder="e.g. NOIDA, Ranchi, Dhanbad"
                        className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                        Authorized Areas / Jurisdictions (comma separated)
                      </label>
                      <input
                        type="text"
                        value={reviewJurisdictionText}
                        onChange={(e) => setReviewJurisdictionText(e.target.value)}
                        placeholder="e.g. Sector 62, Sector 63, Sector 64"
                        className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                      />
                      <span className="text-[10px] text-slate-500 mt-0.5 block">
                        Complaints in these areas will automatically route to this officer when submitted.
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => setSelectedUserForReview(null)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
              {selectedUserForReview.approvalStatus === 'PENDING_APPROVAL' ? (
                <>
                  <button
                    onClick={() => setShowRejectModal(true)}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleApproveUser(selectedUserForReview.id)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Approve Account & Set Jurisdiction
                  </button>
                </>
              ) : (selectedUserForReview.role === 'government_employee' || selectedUserForReview.role === 'government') ? (
                <button
                  onClick={() => handleUpdateJurisdiction(selectedUserForReview.id)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Save Department & Jurisdiction
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* 2. Reject User Confirmation Modal */}
      {showRejectModal && selectedUserForReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center space-x-3 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-bold">Reject Account Registration</h3>
            </div>

            <p className="text-xs text-slate-600">
              Are you sure you want to reject the registration request for{' '}
              <strong className="text-slate-900">{selectedUserForReview.name || selectedUserForReview.fullName}</strong>?
            </p>

            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Reason for Rejection (Visible to Applicant)
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Unverified official email domain or invalid employee credentials."
                rows={3}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowRejectModal(false)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectUser}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Add / Edit Department Modal */}
      {showDeptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <form
            onSubmit={handleSaveDepartment}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                {deptFormMode === 'create' ? 'Register New Civic Department' : 'Edit Department Details'}
              </h3>
              <button
                type="button"
                onClick={() => setShowDeptModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Department Name *</label>
                <input
                  type="text"
                  required
                  value={deptFormData.name}
                  onChange={(e) => setDeptFormData({ ...deptFormData, name: e.target.value })}
                  placeholder="e.g. Health & Family Welfare Department"
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Short Code *</label>
                <input
                  type="text"
                  required
                  value={deptFormData.code}
                  onChange={(e) => setDeptFormData({ ...deptFormData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. HFWD"
                  className="w-full p-2 text-xs font-mono uppercase rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Scope & Description</label>
                <textarea
                  value={deptFormData.description}
                  onChange={(e) => setDeptFormData({ ...deptFormData, description: e.target.value })}
                  placeholder="Primary municipal and public health responsibilities..."
                  rows={2}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={deptFormData.contactEmail}
                    onChange={(e) => setDeptFormData({ ...deptFormData, contactEmail: e.target.value })}
                    placeholder="dept@jharkhand.gov.in"
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Helpline Phone</label>
                  <input
                    type="text"
                    value={deptFormData.contactPhone}
                    onChange={(e) => setDeptFormData({ ...deptFormData, contactPhone: e.target.value })}
                    placeholder="0651-240011"
                    className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeptModal(false)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition cursor-pointer"
              >
                {deptFormMode === 'create' ? 'Create Department' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3.5. View Complaint Details Modal (Admin Oversight) */}
      {selectedComplaint && !showReassignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-[#006837]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Civic Complaint Administration Details
                </h3>
              </div>
              <button
                onClick={() => setSelectedComplaint(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-900 text-sm">ID: {selectedComplaint.id}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                    {selectedComplaint.category}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                    Priority: {selectedComplaint.priority}
                  </span>
                </div>
                <span className="text-slate-500 text-[11px]">
                  Submitted: {selectedComplaint.reportedAt ? new Date(selectedComplaint.reportedAt).toLocaleString() : 'Recent'}
                </span>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 text-base">{selectedComplaint.title}</h4>
                <p className="text-slate-600 mt-1 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {selectedComplaint.description}
                </p>
              </div>

              {/* Geographic Scope & Jurisdiction */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Location</span>
                  <span className="font-bold text-slate-800">
                    {selectedComplaint.village ? `${selectedComplaint.village}, ` : ''}{selectedComplaint.district}, Jharkhand
                  </span>
                  {selectedComplaint.coordinates && (
                    <span className="text-[10px] font-mono text-slate-500 block mt-0.5">
                      GPS: {selectedComplaint.coordinates.lat?.toFixed(4)}°, {selectedComplaint.coordinates.lng?.toFixed(4)}°
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Assigned Authority</span>
                  <span className="font-bold text-slate-800">
                    {selectedComplaint.assignedDepartment || selectedComplaint.authorityDepartment || 'Public Works Department'}
                  </span>
                  <span className="text-[10px] text-emerald-700 font-medium block mt-0.5">
                    Officer: {selectedComplaint.assignedEmployeeName ? `${selectedComplaint.assignedEmployeeName}` : 'Pending assignment from Department Queue'}
                  </span>
                </div>
              </div>

              {/* SLA & Escalation Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">SLA Compliance</span>
                  <span className={`font-bold block ${
                    (selectedComplaint.authorityStatus !== 'Resolved' && (selectedComplaint.lifecycleStage as string) !== 'Resolved') &&
                    selectedComplaint.slaDeadline && new Date(selectedComplaint.slaDeadline).getTime() < Date.now()
                      ? 'text-rose-600'
                      : 'text-emerald-700'
                  }`}>
                    {(selectedComplaint.authorityStatus !== 'Resolved' && (selectedComplaint.lifecycleStage as string) !== 'Resolved') &&
                    selectedComplaint.slaDeadline && new Date(selectedComplaint.slaDeadline).getTime() < Date.now()
                      ? 'BREACHED / OVERDUE'
                      : 'ON TRACK'}
                  </span>
                  {selectedComplaint.slaDeadline && (
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Deadline: {new Date(selectedComplaint.slaDeadline).toLocaleString()}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Escalation & Reopen State</span>
                  <span className="font-bold text-slate-800">
                    {selectedComplaint.isEscalated ? `🚨 Escalated (Tier ${selectedComplaint.escalationLevel || 1})` : 'Standard Authority Channel'}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Citizen Reopens: {selectedComplaint.reopenCount || 0} / 3 maximum
                  </span>
                </div>
              </div>

              {/* Recurring Problem & Collaboration Candidate Warning */}
              {(selectedComplaint.collaborationCandidate || selectedComplaint.isRecurring || (selectedComplaint.recurringCount && selectedComplaint.recurringCount >= 3)) && (
                <div className="p-3.5 bg-gradient-to-r from-purple-50 to-indigo-50 border-2 border-purple-300 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-purple-200 text-purple-950 font-black text-[10px]">
                      🔬 COLLABORATION CANDIDATE
                    </span>
                    <span className="text-[11px] font-bold text-purple-900">
                      Recurring Civic Bottleneck Detected ({selectedComplaint.recurringCount || 3}+ incidents within 60 days)
                    </span>
                  </div>
                  <p className="text-[11px] text-purple-900 leading-relaxed">
                    {selectedComplaint.collaborationReason ||
                      'Multiple similar complaints clustered in this area indicate an underlying systemic issue. Recommended for multidisciplinary University R&D and Scientific Expert engagement.'}
                  </p>
                </div>
              )}

              {/* Resolution Evidence if Submitted */}
              {((selectedComplaint.authorityStatus as string) === 'Resolution Submitted' || (selectedComplaint.status as string) === 'Resolution Submitted' || selectedComplaint.authorityStatus === 'Resolved' || Boolean(selectedComplaint.resolutionPhotos?.length)) && (
                <div className="p-3.5 bg-emerald-50/80 border-2 border-emerald-300 rounded-xl space-y-2">
                  <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>Ground Resolution Proof (Statutory Officer Submission)</span>
                  </span>
                  {selectedComplaint.resolutionNotes && (
                    <div className="text-xs bg-white p-2.5 rounded-lg border border-emerald-200 text-slate-800">
                      <span className="font-bold block text-[11px] text-emerald-900">Officer Resolution Report:</span>
                      <p className="italic">{selectedComplaint.resolutionNotes}</p>
                    </div>
                  )}
                  {selectedComplaint.resolutionPhotos && selectedComplaint.resolutionPhotos.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">After-Repair Ground Photo:</span>
                      <img
                        src={typeof selectedComplaint.resolutionPhotos[0] === 'string' ? selectedComplaint.resolutionPhotos[0] : (selectedComplaint.resolutionPhotos[0] as any)?.url}
                        alt="Resolution Proof"
                        className="w-full max-h-48 object-contain bg-slate-900 rounded-lg border border-emerald-200"
                      />
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[10px] text-emerald-800 pt-1">
                    <span>Submitted by: {selectedComplaint.resolutionSubmittedBy || 'Assigned Officer'}</span>
                    <span>Timestamp: {selectedComplaint.resolutionTimestamp ? new Date(selectedComplaint.resolutionTimestamp).toLocaleString() : 'Recorded'}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => setSelectedComplaint(null)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => setShowReassignModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition cursor-pointer"
              >
                Reassign Department
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Reassign Complaint Modal */}
      {showReassignModal && selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Reassign Civic Complaint</h3>
              <button
                onClick={() => setShowReassignModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] font-mono text-slate-500 block">ID: {selectedComplaint.id}</span>
                <span className="font-bold text-slate-900 block">{selectedComplaint.title}</span>
                <span className="text-[11px] text-slate-500">
                  Current Dept: {selectedComplaint.assignedDepartment || selectedComplaint.authorityDepartment || 'Unassigned'}
                </span>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Department *</label>
                <select
                  value={reassignDeptId}
                  onChange={(e) => setReassignDeptId(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Select Designated Department...</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Reassignment Notes / Instructions</label>
                <textarea
                  value={reassignNotes}
                  onChange={(e) => setReassignNotes(e.target.value)}
                  placeholder="e.g. Transferred to Water & Sanitation wing due to broken pipeline leak."
                  rows={2}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => setShowReassignModal(false)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleReassignComplaint}
                disabled={!reassignDeptId}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition cursor-pointer"
              >
                Reassign Department
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Geo-Tagged Media Detail Modal */}
      {selectedGeoItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-600" />
                Geo-Tagged Evidence Record
              </h3>
              <button
                onClick={() => setSelectedGeoItem(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl overflow-hidden bg-black border border-slate-200 max-h-72 flex items-center justify-center">
              <img
                src={selectedGeoItem.imageUrl}
                alt="Evidence preview"
                className="w-full h-auto max-h-72 object-contain mx-auto"
              />
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="grid grid-cols-2 gap-2 text-slate-700">
                <div>
                  <span className="text-[11px] text-slate-400 block">GPS Latitude / Longitude</span>
                  <span className="font-mono font-bold text-slate-900">
                    {selectedGeoItem.latitude.toFixed(6)}, {selectedGeoItem.longitude.toFixed(6)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Accuracy</span>
                  <span className="font-medium">±{selectedGeoItem.accuracy || 10} meters</span>
                </div>
                <div className="col-span-2">
                  <span className="text-[11px] text-slate-400 block">Geocoded Address</span>
                  <span className="font-medium text-slate-900">{selectedGeoItem.address || 'OpenStreetMap Ground Location'}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Captured Date & Time</span>
                  <span className="font-medium">{new Date(selectedGeoItem.capturedAt).toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Camera Source</span>
                  <span className="font-medium">{selectedGeoItem.cameraSource || 'CiviNova Geo Camera'}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setSelectedGeoItem(null)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Close Evidence Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
