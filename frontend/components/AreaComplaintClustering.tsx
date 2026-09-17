import React, { useState, useEffect } from 'react';
import {
  Layers,
  MapPin,
  CheckCircle,
  XCircle,
  Wrench,
  AlertTriangle,
  RefreshCw,
  Eye,
  Building2,
  ExternalLink,
  ShieldCheck,
  Clock,
  Sparkles,
  ChevronRight,
  Filter,
  Check,
  Send,
  Lightbulb,
  Copy,
  Users,
  GitMerge,
  FileText,
  Network,
  LayoutGrid
} from 'lucide-react';
import { ComplaintCluster, ClusterStatus, Problem } from '../types';
import { ApiClient } from '../utils/apiClient';
import { ComplaintClusterGraph } from './ComplaintClusterGraph';

interface AreaComplaintClusteringProps {
  onOpenProblem?: (problemId: string) => void;
  preselectedDistrict?: string;
  isGovernmentOfficer?: boolean;
}

export const AreaComplaintClustering: React.FC<AreaComplaintClusteringProps> = ({
  onOpenProblem,
  preselectedDistrict,
  isGovernmentOfficer = true,
}) => {
  const [viewMode, setViewMode] = useState<'graph' | 'grid'>('graph');
  const [clusters, setClusters] = useState<ComplaintCluster[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [selectedCluster, setSelectedCluster] = useState<(ComplaintCluster & { memberComplaints?: Problem[] }) | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [clusterTypeFilter, setClusterTypeFilter] = useState<string>('all');
  const [sweepRadius, setSweepRadius] = useState<number>(500);

  // Assignment Modal
  const [showAssignModal, setShowAssignModal] = useState<boolean>(false);
  const [assignModalMode, setAssignModalMode] = useState<'response_team' | 'work_order'>('work_order');
  const [assignTeam, setAssignTeam] = useState<string>('');
  const [assignWorkerName, setAssignWorkerName] = useState<string>('');
  const [assignNotes, setAssignNotes] = useState<string>('');
  const [isSubmittingAssign, setIsSubmittingAssign] = useState<boolean>(false);

  // Status Notification
  const [actionAlert, setActionAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadClusters = async () => {
    setIsLoading(true);
    try {
      const filters: any = {};
      if (preselectedDistrict && preselectedDistrict !== 'all') filters.district = preselectedDistrict;
      if (categoryFilter !== 'all') filters.category = categoryFilter;
      if (statusFilter !== 'all') filters.status = statusFilter;

      const data = await ApiClient.getClusters(filters);
      setClusters(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load clusters:', err);
      setActionAlert({ type: 'error', message: err.message || 'Failed to load complaint clusters' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClusters();
  }, [preselectedDistrict, categoryFilter, statusFilter]);

  const handleRunSweep = async () => {
    setIsGenerating(true);
    setActionAlert(null);
    try {
      const res = await ApiClient.triggerClusteringSweep(sweepRadius);
      setActionAlert({
        type: 'success',
        message: `GIS/AI Sweep Complete: Identified ${res.clustersCreatedOrUpdated || res.clusters?.length || 0} Area Complaint Clusters within ${sweepRadius}m radius.`,
      });
      loadClusters();
    } catch (err: any) {
      console.error('Sweep failed:', err);
      setActionAlert({ type: 'error', message: err.message || 'Clustering sweep failed.' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleViewCluster = async (cluster: ComplaintCluster) => {
    setIsLoadingDetail(true);
    try {
      const full = await ApiClient.getClusterById(cluster.id);
      setSelectedCluster(full);
    } catch (err: any) {
      console.error('Failed to load cluster details:', err);
      setSelectedCluster(cluster);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleVerifyCluster = async (clusterId: string) => {
    try {
      await ApiClient.verifyCluster(clusterId, 'Officer verified area-level complaint grouping.');
      setActionAlert({ type: 'success', message: `Cluster #${clusterId} verified for field assignment.` });
      loadClusters();
      if (selectedCluster?.id === clusterId) {
        setSelectedCluster(prev => prev ? { ...prev, status: 'verified' } : null);
      }
    } catch (err: any) {
      setActionAlert({ type: 'error', message: err.message || 'Failed to verify cluster.' });
    }
  };

  const handleRejectCluster = async (clusterId: string) => {
    const reason = prompt('Please enter reason for rejecting cluster:', 'Complaints are distinct incidents requiring individual handling.');
    if (reason === null) return;

    try {
      await ApiClient.rejectCluster(clusterId, reason);
      setActionAlert({ type: 'success', message: `Cluster #${clusterId} rejected.` });
      loadClusters();
      if (selectedCluster?.id === clusterId) {
        setSelectedCluster(prev => prev ? { ...prev, status: 'rejected' } : null);
      }
    } catch (err: any) {
      setActionAlert({ type: 'error', message: err.message || 'Failed to reject cluster.' });
    }
  };

  const handleOpenAssignModal = (cluster: ComplaintCluster, mode: 'response_team' | 'work_order' = 'work_order') => {
    setSelectedCluster(cluster);
    setAssignModalMode(mode);
    if (mode === 'response_team' || cluster.clusterType === 'related' || cluster.isRelatedAreaCluster) {
      setAssignTeam(cluster.suggestedTeam || 'Rapid Infrastructure Response Squad #4');
      setAssignNotes(`Execute synchronized field response across ${cluster.complaintCount} related complaints in ${cluster.areaName}. Priority: High. SLA: 72 Hours.`);
    } else {
      setAssignTeam(cluster.suggestedTeam || cluster.department || 'Field Inspection Squad');
      setAssignNotes(`Execute joint area inspection and simultaneous repair across ${cluster.complaintCount} geotagged complaints in ${cluster.areaName}.`);
    }
    setAssignWorkerName('');
    setShowAssignModal(true);
  };

  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCluster) return;

    setIsSubmittingAssign(true);
    try {
      await ApiClient.assignClusterWorkOrder(selectedCluster.id, {
        assignedTeam: assignTeam.trim(),
        assignedWorkerName: assignWorkerName.trim() || undefined,
        workOrderNotes: assignNotes.trim(),
      });
      const alertMsg = assignModalMode === 'response_team'
        ? `Operational Response Team "${assignTeam}" activated for Related Area Cluster #${selectedCluster.id.slice(-6).toUpperCase()}. Work order dispatched.`
        : `Area Work Order dispatched to ${assignTeam} for Cluster #${selectedCluster.id.slice(-6).toUpperCase()}.`;
      setActionAlert({
        type: 'success',
        message: alertMsg,
      });
      setShowAssignModal(false);
      loadClusters();
      if (selectedCluster) {
        setSelectedCluster(prev => prev ? { ...prev, status: 'assigned', assignedTeam: assignTeam } : null);
      }
    } catch (err: any) {
      setActionAlert({ type: 'error', message: err.message || 'Failed to assign work order.' });
    } finally {
      setIsSubmittingAssign(false);
    }
  };

  const handlePromoteToChallenge = async (clusterId: string) => {
    if (!confirm('Promote this recurring complaint cluster to an official State Innovation Challenge for Student & University R&D solutions?')) {
      return;
    }

    try {
      await ApiClient.promoteClusterToChallenge(clusterId);
      setActionAlert({
        type: 'success',
        message: `Cluster #${clusterId} promoted to official State Innovation Challenge!`,
      });
      loadClusters();
      if (selectedCluster?.id === clusterId) {
        setSelectedCluster(prev => prev ? { ...prev, isInnovationChallenge: true } : null);
      }
    } catch (err: any) {
      setActionAlert({ type: 'error', message: err.message || 'Failed to promote cluster.' });
    }
  };

  const getStatusBadge = (status: ClusterStatus) => {
    switch (status) {
      case 'verified':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 border border-blue-300 dark:border-blue-700">Verified by Authority</span>;
      case 'assigned':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700">Work Order Dispatched</span>;
      case 'in_progress':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 border border-purple-300 dark:border-purple-700">Field Work In Progress</span>;
      case 'resolved':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700">Resolved & Closed</span>;
      case 'rejected':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">Rejected</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700">Pending Officer Verification</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold uppercase tracking-wider mb-2">
              <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>GIS & AI Proximity Engine</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              Area Complaint Clusters & Smart Work Orders
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Nearby complaints within customizable radius are automatically grouped by problem type and department. One field team inspects and resolves all incidents in the same area.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* View Mode Toggle: Interactive Graph vs Grid Cards */}
            <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setViewMode('graph')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                  viewMode === 'graph'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Network className="w-3.5 h-3.5" />
                <span>Topology Graph</span>
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards Grid</span>
              </button>
            </div>

            {isGovernmentOfficer && (
              <>
                <div className="flex items-center space-x-1.5 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                  <span className="text-slate-500 font-semibold">Radius:</span>
                  <select
                    value={sweepRadius}
                    onChange={(e) => setSweepRadius(Number(e.target.value))}
                    className="bg-transparent font-bold text-slate-800 dark:text-slate-200 focus:outline-hidden cursor-pointer"
                  >
                    <option value={250}>250m (Tight)</option>
                    <option value={500}>500m (Default)</option>
                    <option value={750}>750m (Moderate)</option>
                    <option value={1000}>1,000m (Broad)</option>
                  </select>
                </div>

                <button
                  onClick={handleRunSweep}
                  disabled={isGenerating}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-2 shadow-xs cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                  <span>{isGenerating ? 'Analyzing GIS...' : 'Run GIS/AI Sweep'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Action Alert Message */}
        {actionAlert && (
          <div
            className={`mt-4 p-3 rounded-xl border text-xs font-medium flex items-center justify-between ${
              actionAlert.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
            }`}
          >
            <span>{actionAlert.message}</span>
            <button onClick={() => setActionAlert(null)} className="text-xs font-bold hover:underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {/* Summary Filter Bar */}
        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 flex items-center space-x-1">
              <Filter className="w-3 h-3" />
              <span>Filter:</span>
            </span>

            <select
              value={clusterTypeFilter}
              onChange={(e) => setClusterTypeFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden"
            >
              <option value="all">All Cluster Types</option>
              <option value="duplicate">Potential Duplicates</option>
              <option value="related">Related Area Problems</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden"
            >
              <option value="all">All Categories</option>
              <option value="Roads & Infrastructure">Roads & Infrastructure</option>
              <option value="Garbage & Sanitation">Garbage & Sanitation</option>
              <option value="Water Supply & Drainage">Water Supply & Drainage</option>
              <option value="Electricity & Lighting">Electricity & Lighting</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden"
            >
              <option value="all">All Statuses</option>
              <option value="detected">Pending Verification</option>
              <option value="verified">Verified</option>
              <option value="assigned">Work Order Dispatched</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div className="text-xs font-semibold text-slate-500">
            Showing <span className="font-bold text-slate-900 dark:text-white">
              {clusters.filter(c => {
                if (clusterTypeFilter === 'duplicate') return c.isDuplicateCluster || c.clusterType === 'duplicate';
                if (clusterTypeFilter === 'related') return c.isRelatedAreaCluster || c.clusterType === 'related';
                return true;
              }).length}
            </span> Area Clusters
          </div>
        </div>
      </div>

      {/* Clusters Grid */}
      {isLoading ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500">Loading Area Complaint Clusters...</p>
        </div>
      ) : clusters.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
          <Layers className="w-12 h-12 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No active clusters</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No complaints currently meet the proximity and category criteria. Click "Run GIS/AI Sweep" to scan the grievance registry with the latest radius configuration.
          </p>
          {isGovernmentOfficer && (
            <button
              onClick={handleRunSweep}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition cursor-pointer"
            >
              Run Clustering Sweep Now
            </button>
          )}
        </div>
      ) : viewMode === 'graph' ? (
        <ComplaintClusterGraph
          clusters={clusters}
          selectedCluster={selectedCluster}
          onSelectCluster={handleViewCluster}
          onOpenAssignModal={handleOpenAssignModal}
          onVerifyCluster={handleVerifyCluster}
          onRejectCluster={handleRejectCluster}
          onPromoteCluster={handlePromoteToChallenge}
          onInspectCluster={handleViewCluster}
          onOpenProblem={onOpenProblem}
          isGovernmentOfficer={isGovernmentOfficer}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {clusters
            .filter(c => {
              if (clusterTypeFilter === 'duplicate') return c.isDuplicateCluster || c.clusterType === 'duplicate';
              if (clusterTypeFilter === 'related') return c.isRelatedAreaCluster || c.clusterType === 'related';
              return true;
            })
            .map((cluster) => {
              const isDup = Boolean(cluster.isDuplicateCluster || cluster.clusterType === 'duplicate');
              const isRel = !isDup;
              const displayCategories = cluster.categories && cluster.categories.length > 0
                ? cluster.categories.join(' + ')
                : cluster.category;

              return (
                <div
                  key={cluster.id}
                  className={`bg-white dark:bg-slate-900 rounded-2xl border ${
                    isDup
                      ? 'border-amber-200 dark:border-amber-900/50 hover:border-amber-400 dark:hover:border-amber-700'
                      : 'border-slate-200 dark:border-slate-800 hover:border-teal-400 dark:hover:border-teal-600'
                  } shadow-xs hover:shadow-md transition p-5 space-y-4 flex flex-col justify-between`}
                >
                  <div className="space-y-3">
                    {/* Header Badge Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                        {isDup ? (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800">
                            <Copy className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                            <span>Potential Duplicate</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-teal-100 dark:bg-teal-950/80 text-teal-900 dark:text-teal-200 border border-teal-300 dark:border-teal-800">
                            <Users className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                            <span>Related Area Problem</span>
                          </span>
                        )}
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                          #{cluster.id.slice(-6).toUpperCase()}
                        </span>
                      </div>
                      {getStatusBadge(cluster.status)}
                    </div>

                    {/* Title & Area */}
                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white leading-snug">
                        {isDup ? (
                          `${cluster.category} — ${cluster.areaName}`
                        ) : (
                          `${cluster.areaName} Infrastructure`
                        )}
                      </h3>

                      {isRel && (
                        <div className="text-xs font-bold text-teal-700 dark:text-teal-300 mt-0.5 flex items-center space-x-1">
                          <GitMerge className="w-3 h-3 text-teal-600 shrink-0" />
                          <span>{displayCategories}</span>
                        </div>
                      )}

                      {isDup && cluster.representativeComplaintTitle && (
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 italic line-clamp-1">
                          Representative: "{cluster.representativeComplaintTitle}"
                        </div>
                      )}

                      <div className="flex items-center space-x-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{cluster.areaName}</span>
                        <span>• Within {cluster.radiusMeters}m</span>
                      </div>
                    </div>

                    {/* Key Metrics Chips */}
                    <div className="grid grid-cols-3 gap-2 text-center pt-1">
                      <div className="p-2 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          {isDup ? 'Duplicates' : 'Related'}
                        </span>
                        <span className={`text-base font-black ${isDup ? 'text-amber-600 dark:text-amber-400' : 'text-teal-600 dark:text-teal-400'}`}>
                          {cluster.complaintCount} {isDup ? 'similar' : 'complaints'}
                        </span>
                      </div>
                      <div className="p-2 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">AI Match</span>
                        <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                          {cluster.aiSimilarityScore || cluster.aiConfidenceScore || 88}%
                        </span>
                      </div>
                      <div className="p-2 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Severity</span>
                        <span className={`text-base font-black ${
                          cluster.severity === 'Critical' ? 'text-rose-600' : 'text-amber-500'
                        }`}>
                          {cluster.severity}
                        </span>
                      </div>
                    </div>

                    {/* Explanatory Banner */}
                    {isRel ? (
                      <div className="p-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/70 text-[11px] text-teal-800 dark:text-teal-300 flex items-start space-x-2 leading-relaxed">
                        <Users className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                        <span>These complaints are geographically close and operationally related, so one coordinated field response may resolve multiple issues.</span>
                      </div>
                    ) : (
                      <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 text-[11px] text-amber-800 dark:text-amber-300 flex items-start space-x-2 leading-relaxed">
                        <Copy className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">
                          {cluster.operationalExplanation || `Multiple complaints describe essentially the same issue within ${cluster.radiusMeters}m. Consolidated to streamline verification while preserving all individual records.`}
                        </span>
                      </div>
                    )}

                    {/* Department & Team Info */}
                    <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Department:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{cluster.department}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">{isRel ? 'Target Squad:' : 'Suggested Team:'}</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {cluster.suggestedTeam || (isRel ? 'Rapid Infrastructure Response Squad #4' : cluster.department)}
                        </span>
                      </div>
                      {cluster.assignedTeam && (
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-amber-600 font-bold">Assigned Squad:</span>
                          <span className="font-bold text-amber-700 dark:text-amber-300">{cluster.assignedTeam}</span>
                        </div>
                      )}
                    </div>

                    {/* State Innovation Challenge Indicator */}
                    {cluster.isInnovationChallenge && (
                      <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs text-purple-800 dark:text-purple-300 flex items-center space-x-2 font-medium">
                        <Lightbulb className="w-4 h-4 text-purple-600 shrink-0" />
                        <span>Promoted to State Innovation Challenge for Student R&D solutions.</span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons Footer */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleViewCluster(cluster)}
                        className={`flex-1 py-2 px-3 ${
                          isDup
                            ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-200'
                        } rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect Cluster</span>
                      </button>

                      {isGovernmentOfficer && cluster.status === 'detected' && (
                        <>
                          <button
                            onClick={() => handleVerifyCluster(cluster.id)}
                            className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                            title="Verify Cluster"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleRejectCluster(cluster.id)}
                            className="p-2 bg-slate-200 dark:bg-slate-800 hover:bg-rose-100 text-slate-600 dark:text-slate-300 hover:text-rose-600 rounded-xl text-xs font-bold transition cursor-pointer"
                            title="Reject Cluster"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>

                    {isGovernmentOfficer && (cluster.status === 'verified' || cluster.status === 'detected') && (
                      isRel ? (
                        <button
                          onClick={() => handleOpenAssignModal(cluster, 'response_team')}
                          className="w-full py-2.5 px-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Form Response Team</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleOpenAssignModal(cluster, 'work_order')}
                          className="w-full py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          <span>Dispatch Area Work Order</span>
                        </button>
                      )
                    )}

                    {isGovernmentOfficer && !cluster.isInnovationChallenge && cluster.complaintCount >= 3 && (
                      <button
                        onClick={() => handlePromoteToChallenge(cluster.id)}
                        className="w-full py-1.5 px-3 border border-purple-300 dark:border-purple-800 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-purple-700 dark:text-purple-300 rounded-xl text-[11px] font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer"
                      >
                        <Lightbulb className="w-3 h-3 text-purple-600" />
                        <span>Promote to Innovation Challenge</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Cluster Details Modal */}
      {selectedCluster && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <div className="flex items-center space-x-2 mb-1">
                  {selectedCluster.isDuplicateCluster || selectedCluster.clusterType === 'duplicate' ? (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800">
                      <Copy className="w-3 h-3 text-amber-600" />
                      <span>Potential Duplicate Cluster</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-teal-100 dark:bg-teal-950 text-teal-900 dark:text-teal-200 border border-teal-300 dark:border-teal-800">
                      <Users className="w-3 h-3 text-teal-600" />
                      <span>Related Area Problem Cluster</span>
                    </span>
                  )}
                  <span className="text-xs font-bold uppercase text-indigo-600 dark:text-indigo-400">
                    • #{selectedCluster.id}
                  </span>
                  {getStatusBadge(selectedCluster.status)}
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  {selectedCluster.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedCluster.operationalExplanation || selectedCluster.aiSummary || selectedCluster.description}
                </p>
              </div>

              <button
                onClick={() => setSelectedCluster(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white bg-slate-100 dark:bg-slate-800 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Non-destructive or Coordinated Explanation Banner */}
            {(selectedCluster.isDuplicateCluster || selectedCluster.clusterType === 'duplicate') ? (
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <div className="font-bold flex items-center space-x-1.5">
                  <Copy className="w-4 h-4 text-amber-600" />
                  <span>Semantic Duplicate Consolidation (Non-Destructive)</span>
                </div>
                <p className="text-amber-800 dark:text-amber-300 leading-relaxed text-[11px]">
                  {selectedCluster.complaintCount} citizens submitted reports describing essentially the same issue within {selectedCluster.radiusMeters}m. Consolidated visually to prevent duplicate work orders, while <strong>retaining all original complaint records, citizen details, and photographic evidence intact</strong>.
                </p>
                {selectedCluster.representativeComplaintTitle && (
                  <div className="mt-2 pt-2 border-t border-amber-200 dark:border-amber-900/60 text-[11px] font-semibold">
                    Representative Complaint: <span className="underline">{selectedCluster.representativeComplaintTitle}</span> (#{selectedCluster.primaryComplaintId || selectedCluster.complaintIds[0]})
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200 space-y-1">
                <div className="font-bold flex items-center space-x-1.5">
                  <Users className="w-4 h-4 text-teal-600" />
                  <span>Related Area Problem — Coordinated Response</span>
                </div>
                <p className="text-teal-800 dark:text-teal-300 leading-relaxed text-[11px]">
                  "These complaints are geographically close and operationally related, so one coordinated field response may resolve multiple issues."
                </p>
                <div className="mt-1 text-[11px] font-semibold text-teal-900 dark:text-teal-200">
                  Participating Domains: {selectedCluster.categories?.join(' + ') || selectedCluster.category}
                </div>
              </div>
            )}

            {/* GIS Map & Radius Visualizer */}
            <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300 uppercase flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span>GIS Radius Perimeter Visualization ({selectedCluster.radiusMeters}m)</span>
                </span>
                <span className="text-slate-400">
                  Lat: {(selectedCluster.centerLatitude ?? selectedCluster.centerCoordinates?.lat ?? 0).toFixed(4)}, Lng: {(selectedCluster.centerLongitude ?? selectedCluster.centerCoordinates?.lng ?? 0).toFixed(4)}
                </span>
              </div>

              {/* Simulated GIS Perimeter SVG Map */}
              <div className="h-44 w-full bg-slate-900 rounded-xl relative overflow-hidden flex items-center justify-center border border-slate-800">
                <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:16px_16px]" />
                
                <div className="w-36 h-36 rounded-full border-2 border-dashed border-indigo-500/50 bg-indigo-500/10 flex items-center justify-center animate-pulse">
                  <div className="w-16 h-16 rounded-full bg-indigo-600/30 border border-indigo-400 flex items-center justify-center">
                    <span className="text-[10px] font-black text-white px-2 py-0.5 rounded-full bg-indigo-600">
                      {selectedCluster.complaintCount} issues
                    </span>
                  </div>
                </div>

                <div className="absolute top-8 left-1/3 w-3 h-3 bg-rose-500 rounded-full border border-white shadow-xs" title="Complaint A" />
                <div className="absolute bottom-10 right-1/3 w-3 h-3 bg-rose-500 rounded-full border border-white shadow-xs" title="Complaint B" />
                <div className="absolute top-1/2 right-1/4 w-3 h-3 bg-rose-500 rounded-full border border-white shadow-xs" title="Complaint C" />

                <div className="absolute bottom-2 left-3 text-[10px] text-slate-400 font-mono">
                  Area: {selectedCluster.areaName} • Scope: {selectedCluster.categories?.join(' + ') || selectedCluster.category}
                </div>
              </div>
            </div>

            {/* Member Complaints List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Individual Member Complaints ({selectedCluster.complaintIds.length}) — All IDs Preserved
                </h4>
                <span className="text-[11px] font-mono text-slate-400">
                  AI Similarity: {selectedCluster.aiSimilarityScore || 88}%
                </span>
              </div>

              {isLoadingDetail ? (
                <div className="py-6 text-center text-xs text-slate-500">Loading complaint details...</div>
              ) : selectedCluster.memberComplaints && selectedCluster.memberComplaints.length > 0 ? (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {selectedCluster.memberComplaints.map((comp) => {
                    const isRepresentative = comp.id === selectedCluster.primaryComplaintId;
                    return (
                      <div
                        key={comp.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                          isRepresentative
                            ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="space-y-0.5 flex-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-slate-900 dark:text-white font-mono">#{comp.id}</span>
                            {isRepresentative && (
                              <span className="px-2 py-0.2 rounded-full text-[9px] font-bold bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200">
                                Representative Record
                              </span>
                            )}
                            <span className="px-2 py-0.2 rounded-full text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                              {comp.category}
                            </span>
                            <span className="text-slate-400">• {comp.status}</span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-400 line-clamp-1">
                            {comp.title}: {comp.description}
                          </p>
                        </div>

                        {onOpenProblem && (
                          <button
                            onClick={() => {
                              setSelectedCluster(null);
                              onOpenProblem(comp.id);
                            }}
                            className="px-2.5 py-1 bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-bold hover:bg-indigo-50 transition flex items-center space-x-1 shrink-0 cursor-pointer"
                          >
                            <span>Inspect</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs text-slate-600 dark:text-slate-400 font-mono">
                  Complaint IDs: {selectedCluster.complaintIds.join(', ')}
                </div>
              )}
            </div>

            {/* Traceability / Audit Trail */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs space-y-1 text-slate-500">
              <div className="font-bold text-slate-700 dark:text-slate-300">Audit & Dispatch Trail:</div>
              <div>Created: {new Date(selectedCluster.createdAt).toLocaleString()}</div>
              <div>Last Updated: {new Date(selectedCluster.updatedAt).toLocaleString()}</div>
              {selectedCluster.verifiedByOfficerName && (
                <div className="text-blue-600 dark:text-blue-400">
                  Verified by: {selectedCluster.verifiedByOfficerName} at {new Date(selectedCluster.verifiedAt || '').toLocaleString()}
                </div>
              )}
              {selectedCluster.assignedTeam && (
                <div className="text-amber-600 dark:text-amber-400">
                  Work Order Dispatched to: {selectedCluster.assignedTeam} ({selectedCluster.assignedWorkerName || 'Field Unit'})
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedCluster(null)}
                className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Close
              </button>

              {isGovernmentOfficer && selectedCluster.status === 'detected' && (
                <button
                  onClick={() => handleVerifyCluster(selectedCluster.id)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Verify Cluster</span>
                </button>
              )}

              {isGovernmentOfficer && (selectedCluster.status === 'verified' || selectedCluster.status === 'detected') && (
                <button
                  onClick={() => {
                    const c = selectedCluster;
                    const mode = (c.clusterType === 'related' || c.isRelatedAreaCluster) ? 'response_team' : 'work_order';
                    setSelectedCluster(null);
                    handleOpenAssignModal(c, mode);
                  }}
                  className={`px-4 py-2 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                    (selectedCluster.clusterType === 'related' || selectedCluster.isRelatedAreaCluster)
                      ? 'bg-teal-600 hover:bg-teal-700'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {(selectedCluster.clusterType === 'related' || selectedCluster.isRelatedAreaCluster) ? (
                    <>
                      <Users className="w-3.5 h-3.5" />
                      <span>Form Response Team</span>
                    </>
                  ) : (
                    <>
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Dispatch Work Order</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Area Work Order / Form Response Team Modal */}
      {showAssignModal && selectedCluster && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                {assignModalMode === 'response_team' ? (
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 text-xs font-bold uppercase mb-2">
                    <Users className="w-3.5 h-3.5 text-teal-600" />
                    <span>Area Response Team Activation</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 text-xs font-bold uppercase mb-2">
                    <Wrench className="w-3.5 h-3.5 text-amber-600" />
                    <span>Area-Level Work Order</span>
                  </div>
                )}
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {assignModalMode === 'response_team'
                    ? 'Form Operational Response Team'
                    : `Dispatch Field Team for Cluster #${selectedCluster.id.slice(-6)}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {assignModalMode === 'response_team'
                    ? `Assign a coordinated multi-issue squad to address ${selectedCluster.complaintCount} related complaints across ${selectedCluster.areaName}.`
                    : `Assign one field squad to simultaneously address all ${selectedCluster.complaintCount} complaints in ${selectedCluster.areaName}.`}
                </p>
              </div>

              <button
                onClick={() => setShowAssignModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Operational Work Order Specification Summary */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-400 block font-semibold">Cluster ID:</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">#{selectedCluster.id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Target Area:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{selectedCluster.areaName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Category Scope:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {selectedCluster.categories?.join(' + ') || selectedCluster.category}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Severity & Priority:</span>
                  <span className="font-bold text-rose-600 dark:text-rose-400">{selectedCluster.severity} (High Priority)</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">SLA Resolution Target:</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">72 Hours Standard SLA</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Work-Order Status:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">Dispatched upon submission</span>
                </div>
              </div>
              <div className="pt-1 border-t border-slate-200 dark:border-slate-700 text-[11px]">
                <span className="text-slate-400 block font-semibold">Included Complaint IDs:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300 break-all">{selectedCluster.complaintIds.join(', ')}</span>
              </div>
            </div>

            <form onSubmit={handleSubmitAssignment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1">
                  {assignModalMode === 'response_team' ? 'Assigned Response Squad / Team *' : 'Assigned Team / Field Unit *'}
                </label>
                <input
                  type="text"
                  value={assignTeam}
                  onChange={(e) => setAssignTeam(e.target.value)}
                  placeholder={assignModalMode === 'response_team' ? 'e.g. Rapid Infrastructure Response Squad #4' : 'e.g. Ward 4 Rapid Pothole Repair Squad'}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1">
                  Lead Field Officer / Incident Commander (Optional)
                </label>
                <input
                  type="text"
                  value={assignWorkerName}
                  onChange={(e) => setAssignWorkerName(e.target.value)}
                  placeholder="e.g. Er. Rajesh Kumar (Assistant Executive Engineer)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1">
                  Work Order Instructions & Operational SOP
                </label>
                <textarea
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900/40 text-xs text-teal-800 dark:text-teal-300">
                ✅ Coordinated dispatch authorized. Individual complaints will remain individually traceable for citizens with SLA tracking.
              </div>

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAssign}
                  className={`px-5 py-2.5 ${
                    assignModalMode === 'response_team'
                      ? 'bg-teal-600 hover:bg-teal-700'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  } text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-xs cursor-pointer disabled:opacity-50`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmittingAssign ? 'Dispatching...' : (assignModalMode === 'response_team' ? 'Deploy Response Squad' : 'Confirm Work Order')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
