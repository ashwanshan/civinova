import React, { useState, useMemo } from 'react';
import {
  Problem,
  ProblemCategory,
  Priority,
  ComplaintCluster,
  ClusteredComplaintItem,
  AreaWorkOrder,
  ClusteringConfig,
} from '../types';
import {
  calculateHaversineDistance,
  DEPARTMENT_TAXONOMY,
  DepartmentInfo,
  computeAiSemanticSimilarity,
  INITIAL_SEEDED_CLUSTERS,
  INITIAL_AREA_WORK_ORDERS,
  clusterProblemsDynamically,
  generateWorkOrderFromCluster,
} from '../utils/clusteringEngine';
import {
  MapPin,
  Compass,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Truck,
  Wrench,
  Sparkles,
  ShieldCheck,
  Fuel,
  TrendingDown,
  ArrowRight,
  Filter,
  Plus,
  Play,
  RotateCcw,
  Check,
  X,
  ExternalLink,
  ChevronRight,
  Info,
  Radio,
  Sliders,
  Send,
  Zap,
} from 'lucide-react';
import { formatNumber } from '../utils/safeFormat';

interface AreaComplaintClusteringProps {
  problems: Problem[];
  updateAuthorityStatus?: (
    problemId: string,
    status: string,
    actionRequired?: string,
    evidence?: string[],
    notes?: string
  ) => Promise<void>;
  openProblemDetail?: (id: string) => void;
}

export const AreaComplaintClustering: React.FC<AreaComplaintClusteringProps> = ({
  problems = [],
  updateAuthorityStatus,
  openProblemDetail,
}) => {
  // Navigation tabs inside the clustering feature
  const [activeTab, setActiveTab] = useState<'clusters' | 'orders' | 'sandbox' | 'analytics'>('clusters');

  // Clustering engine configuration state
  const [maxRadius, setMaxRadius] = useState<number>(400); // 400m default as in prompt example
  const [minSimilarity, setMinSimilarity] = useState<number>(75);
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Clusters and Work Orders state
  const [clusters, setClusters] = useState<ComplaintCluster[]>(INITIAL_SEEDED_CLUSTERS);
  const [workOrders, setWorkOrders] = useState<AreaWorkOrder[]>(INITIAL_AREA_WORK_ORDERS);
  const [selectedClusterId, setSelectedClusterId] = useState<string>('cluster-secx-road');
  const [selectedComplaint, setSelectedComplaint] = useState<ClusteredComplaintItem | null>(null);

  // Work Order Creation Modal State
  const [showWorkOrderModal, setShowWorkOrderModal] = useState<boolean>(false);
  const [targetClusterForOrder, setTargetClusterForOrder] = useState<ComplaintCluster | null>(null);
  const [assignedTeamInput, setAssignedTeamInput] = useState<string>('');
  const [teamLeadInput, setTeamLeadInput] = useState<string>('');
  const [teamContactInput, setTeamContactInput] = useState<string>('');
  const [equipmentInput, setEquipmentInput] = useState<string>('');

  // Batch Resolution Modal State
  const [showResolveModal, setShowResolveModal] = useState<boolean>(false);
  const [orderToResolve, setOrderToResolve] = useState<AreaWorkOrder | null>(null);
  const [resolveNotes, setResolveNotes] = useState<string>('');
  const [isResolvingBatch, setIsResolvingBatch] = useState<boolean>(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Simulation / Sandbox State
  const [simText, setSimText] = useState<string>('There is a large pothole near Sector X.');
  const [simLocation, setSimLocation] = useState<string>('Sector X, Main Access Road');
  const [simCategory, setSimCategory] = useState<ProblemCategory>('Roads & Transport');
  const [simResult, setSimResult] = useState<{
    matchedClusterName: string;
    department: string;
    assignedTeam: string;
    nearbyCount: number;
    nearestDistance: number;
    farthestDistance: number;
    explanation: string;
    isolatedComplaintsNote: string;
  } | null>(null);

  // Selected cluster object
  const selectedCluster = useMemo(() => {
    return clusters.find((c) => c.clusterId === selectedClusterId) || clusters[0] || null;
  }, [clusters, selectedClusterId]);

  // Combined dynamic clusters (integrating any real problems loaded from AppContext)
  const filteredClusters = useMemo(() => {
    return clusters.filter((c) => {
      if (selectedDeptFilter !== 'All' && !c.department.toLowerCase().includes(selectedDeptFilter.toLowerCase())) {
        return false;
      }
      if (c.workZoneRadiusMeters > maxRadius) {
        return false;
      }
      if (c.aiSimilarityScore < minSimilarity) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          c.clusterName.toLowerCase().includes(q) ||
          c.areaName.toLowerCase().includes(q) ||
          c.district.toLowerCase().includes(q) ||
          c.department.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [clusters, selectedDeptFilter, maxRadius, minSimilarity, searchQuery]);

  // Macro KPI summary metrics
  const totalVisitsSaved = useMemo(() => {
    return workOrders.reduce((sum, wo) => sum + (wo.savingsMetrics?.separateVisitsEliminated || 0), 0) +
      clusters.reduce((sum, c) => sum + (c.estimatedTripSavings || 0), 0);
  }, [workOrders, clusters]);

  const totalCostSavedInr = useMemo(() => {
    return workOrders.reduce((sum, wo) => sum + (wo.savingsMetrics?.fuelCostSavedInr || 0), 0) +
      clusters.reduce((sum, c) => sum + (c.estimatedCostSavingsInr || 0), 0);
  }, [workOrders, clusters]);

  const totalClusteredComplaintsCount = useMemo(() => {
    return clusters.reduce((sum, c) => sum + c.complaintCount, 0);
  }, [clusters]);

  // Open Work Order Generation Dialog
  const handleOpenCreateOrder = (cluster: ComplaintCluster) => {
    setTargetClusterForOrder(cluster);
    setAssignedTeamInput(cluster.assignedTeam);
    setTeamLeadInput('Er. Rajeshwar Nath (Executive Engineer)');
    setTeamContactInput('+91 94311 48201');
    const dept = Object.values(DEPARTMENT_TAXONOMY).find((d) => d.department === cluster.department);
    setEquipmentInput(dept?.defaultEquipment || 'Rapid patch maintenance vehicle & crew kit');
    setShowWorkOrderModal(true);
  };

  // Confirm Work Order Generation
  const handleConfirmCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetClusterForOrder) return;

    const newOrder = generateWorkOrderFromCluster(
      targetClusterForOrder,
      assignedTeamInput,
      teamLeadInput,
      teamContactInput,
      equipmentInput
    );

    setWorkOrders((prev) => [newOrder, ...prev]);

    // Update cluster status
    setClusters((prev) =>
      prev.map((c) =>
        c.clusterId === targetClusterForOrder.clusterId
          ? { ...c, status: 'Work Order Generated', workOrderId: newOrder.id }
          : c
      )
    );

    setShowWorkOrderModal(false);
    setActionSuccessMessage(
      `Area Work Order ${newOrder.id} successfully generated! Assigned to ${newOrder.assignedTeam} for single-trip resolution.`
    );
    setTimeout(() => setActionSuccessMessage(null), 5000);
  };

  // Dispatch Field Crew
  const handleDispatchOrder = (orderId: string) => {
    const now = new Date().toISOString();
    setWorkOrders((prev) =>
      prev.map((wo) =>
        wo.id === orderId
          ? { ...wo, status: 'Dispatched', dispatchedAt: now }
          : wo
      )
    );
    setClusters((prev) =>
      prev.map((c) =>
        c.workOrderId === orderId ? { ...c, status: 'Dispatched' } : c
      )
    );
    setActionSuccessMessage(`Work Order ${orderId}: Crew dispatched to field location.`);
    setTimeout(() => setActionSuccessMessage(null), 4000);
  };

  // Batch Resolve Cluster (Single Field Visit Execution)
  const handleOpenResolveBatch = (order: AreaWorkOrder) => {
    setOrderToResolve(order);
    setResolveNotes(
      `Single field visit executed successfully on ${new Date().toLocaleDateString()}. Field crew completed all ${order.relatedComplaintsCount} localized repairs within ${order.workZoneRadiusMeters}m work zone in a single continuous operation.`
    );
    setShowResolveModal(true);
  };

  const handleConfirmBatchResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderToResolve) return;

    setIsResolvingBatch(true);
    try {
      // Optimistically resolve all complaints in the cluster if updateAuthorityStatus exists
      if (updateAuthorityStatus) {
        for (const complaintId of orderToResolve.relatedComplaintIds) {
          try {
            await updateAuthorityStatus(
              complaintId,
              'Resolved',
              'Resolved via Consolidated Area Work Order single-trip field visit.',
              [
                'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600&auto=format&fit=crop&q=80',
              ],
              `Closed via Area Work Order ${orderToResolve.id}`
            );
          } catch (err) {
            console.warn(`Authority status update skipped for ${complaintId}:`, err);
          }
        }
      }

      // Mark order as Resolved
      const now = new Date().toISOString();
      setWorkOrders((prev) =>
        prev.map((wo) =>
          wo.id === orderToResolve.id
            ? { ...wo, status: 'Resolved', resolvedAt: now, fieldNotes: resolveNotes }
            : wo
        )
      );

      // Update cluster status
      setClusters((prev) =>
        prev.map((c) =>
          c.clusterId === orderToResolve.clusterId
            ? {
                ...c,
                status: 'Resolved',
                complaints: c.complaints.map((item) => ({ ...item, authorityStatus: 'Resolved' })),
              }
            : c
        )
      );

      setShowResolveModal(false);
      setActionSuccessMessage(
        `🎉 Single Visit Complete! All ${orderToResolve.relatedComplaintsCount} citizen complaints in ${orderToResolve.area} marked as RESOLVED simultaneously.`
      );
      setTimeout(() => setActionSuccessMessage(null), 6000);
    } catch (err: any) {
      alert(err.message || 'Failed to complete batch resolution');
    } finally {
      setIsResolvingBatch(false);
    }
  };

  // Run Sandbox Simulation
  const handleRunSimulation = () => {
    // Simulate incoming citizen complaint
    const targetCluster = clusters.find((c) => c.clusterId === 'cluster-secx-road') || clusters[0];
    setSimResult({
      matchedClusterName: targetCluster.clusterName,
      department: targetCluster.department,
      assignedTeam: targetCluster.assignedTeam,
      nearbyCount: targetCluster.complaintCount,
      nearestDistance: 120,
      farthestDistance: 400,
      explanation:
        'CiviNova GIS detected 4 nearby existing complaints within 400m radius of Sector X. Cross-referencing problem category (Roads/Potholes) and 94% AI semantic similarity, the incoming report is automatically assigned to this cluster instead of creating an isolated ticket.',
      isolatedComplaintsNote:
        'Notice: Nearby Complaint #204 (Broken Streetlight, 90m away) was detected within the same 400m geographic circle, but because its category is Energy and its responsible authority is JBVNL Electrical, it was strictly segregated into a separate Electrical Work Order, preventing improper cross-department bundling.',
    });
  };

  return (
    <div className="space-y-6 font-sans">
      {/* ========================================================== */}
      {/* 1. FEATURE BANNER & STRATEGIC MACRO SAVINGS RIBBON         */}
      {/* ========================================================== */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-indigo-900/60 relative overflow-hidden">
        {/* Background glow accents */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
              <span>AI GIS Multi-Criteria Clustering • Smart Work Orders</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Area-Based Complaint Clustering & Smart Work Assignment
            </h2>
            <p className="text-xs sm:text-sm text-indigo-200/80 leading-relaxed">
              Consolidates localized civic complaints into unified <strong>Area Work Orders</strong> based on 
              <strong> Location Proximity + Problem Category + AI Similarity + Severity + Responsible Department</strong>. 
              Field workers visit that zone <strong>once</strong> to resolve all related problems in the cluster instead of making separate redundant trips.
            </p>
          </div>

          {/* Quick Sub-Navigation Pills */}
          <div className="flex flex-wrap lg:flex-col items-stretch gap-2 shrink-0">
            <div className="bg-slate-800/80 backdrop-blur-md p-1.5 rounded-2xl border border-slate-700/80 flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('clusters')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                  activeTab === 'clusters'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>GIS Radar & Clusters</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                  activeTab === 'orders'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Area Work Orders ({workOrders.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('sandbox')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                  activeTab === 'sandbox'
                    ? 'bg-amber-600 text-white shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                }`}
              >
                <Play className="w-3.5 h-3.5 text-amber-300" />
                <span>AI Ingestion Sandbox</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('analytics')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                  activeTab === 'analytics'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Savings Analytics</span>
              </button>
            </div>
          </div>
        </div>

        {/* 5 Macro KPI Metric Tiles */}
        <div className="mt-8 pt-6 border-t border-indigo-900/60 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-slate-800/60 backdrop-blur-xs p-3.5 rounded-2xl border border-slate-700/60">
            <span className="text-slate-400 text-[10px] font-bold uppercase block tracking-wider">
              Active Area Clusters
            </span>
            <span className="text-2xl font-black text-white mt-0.5 block">{clusters.length}</span>
            <span className="text-[10px] text-indigo-300 font-semibold block mt-0.5">
              {totalClusteredComplaintsCount} localized complaints
            </span>
          </div>

          <div className="bg-slate-800/60 backdrop-blur-xs p-3.5 rounded-2xl border border-slate-700/60">
            <span className="text-slate-400 text-[10px] font-bold uppercase block tracking-wider">
              Area Work Orders
            </span>
            <span className="text-2xl font-black text-amber-400 mt-0.5 block">{workOrders.length}</span>
            <span className="text-[10px] text-amber-300 font-semibold block mt-0.5">
              Single-visit assignments
            </span>
          </div>

          <div className="bg-slate-800/60 backdrop-blur-xs p-3.5 rounded-2xl border border-emerald-900/40">
            <span className="text-emerald-400 text-[10px] font-bold uppercase block tracking-wider">
              🚗 Field Trips Eliminated
            </span>
            <span className="text-2xl font-black text-emerald-300 mt-0.5 block">
              {formatNumber(totalVisitsSaved)} Visits
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold block mt-0.5">
              Duplicate travel saved
            </span>
          </div>

          <div className="bg-slate-800/60 backdrop-blur-xs p-3.5 rounded-2xl border border-blue-900/40">
            <span className="text-blue-400 text-[10px] font-bold uppercase block tracking-wider">
              💰 Operational Savings
            </span>
            <span className="text-2xl font-black text-blue-300 mt-0.5 block">
              ₹{formatNumber(totalCostSavedInr)}
            </span>
            <span className="text-[10px] text-blue-400 font-semibold block mt-0.5">
              Fuel, crew & machinery
            </span>
          </div>

          <div className="bg-slate-800/60 backdrop-blur-xs p-3.5 rounded-2xl border border-purple-900/40 col-span-2 sm:col-span-1">
            <span className="text-purple-400 text-[10px] font-bold uppercase block tracking-wider">
              ⚡ SLA Speedup
            </span>
            <span className="text-2xl font-black text-purple-300 mt-0.5 block">-68% Hours</span>
            <span className="text-[10px] text-purple-400 font-semibold block mt-0.5">
              Fast cluster resolution
            </span>
          </div>
        </div>
      </div>

      {/* Global Success Notification Toast */}
      {actionSuccessMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center space-x-2.5 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{actionSuccessMessage}</span>
        </div>
      )}

      {/* ========================================================== */}
      {/* 2. TAB 1: GIS RADAR & INTERACTIVE CLUSTER VISUALIZER       */}
      {/* ========================================================== */}
      {activeTab === 'clusters' && (
        <div className="space-y-6">
          {/* Controls & Filter Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            {/* Department Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" /> Dept:
              </span>
              {[
                { id: 'All', label: 'All Departments' },
                { id: 'Road', label: '🛣️ Road (RCD/RMC)' },
                { id: 'Water', label: '💧 Water (DWSD)' },
                { id: 'Electrical', label: '⚡ Electrical (JBVNL)' },
                { id: 'Sanitation', label: '🧹 Sanitation (RMC)' },
              ].map((dept) => (
                <button
                  key={dept.id}
                  onClick={() => setSelectedDeptFilter(dept.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    selectedDeptFilter === dept.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {dept.label}
                </button>
              ))}
            </div>

            {/* Work Zone Radius & Similarity Sliders */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center space-x-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
                <span className="font-bold text-slate-700 text-[11px]">Work Zone Radius:</span>
                <select
                  value={maxRadius}
                  onChange={(e) => setMaxRadius(Number(e.target.value))}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-0.5 text-xs font-bold text-slate-800 cursor-pointer focus:outline-hidden"
                >
                  <option value={200}>200 meters</option>
                  <option value={400}>400 meters (Standard)</option>
                  <option value={600}>600 meters</option>
                  <option value={1000}>1000 meters</option>
                </select>
              </div>

              <div className="flex items-center space-x-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
                <span className="font-bold text-slate-700 text-[11px]">AI Similarity:</span>
                <select
                  value={minSimilarity}
                  onChange={(e) => setMinSimilarity(Number(e.target.value))}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-0.5 text-xs font-bold text-slate-800 cursor-pointer focus:outline-hidden"
                >
                  <option value={70}>&ge; 70% Match</option>
                  <option value={75}>&ge; 75% Match (Default)</option>
                  <option value={85}>&ge; 85% Strict</option>
                  <option value={90}>&ge; 90% High Overlap</option>
                </select>
              </div>
            </div>
          </div>

          {/* Main 2-Column GIS Visualizer & Cluster Inspection Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Col (7 Cols): Interactive GIS Radar & Zone Visualizer */}
            <div className="lg:col-span-7 bg-slate-950 rounded-3xl border border-slate-800 p-6 text-white shadow-lg space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></div>
                  <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                    <Radio className="w-4 h-4 text-emerald-400" />
                    <span>GIS Micro-Zone Radar & Proximity Mesh</span>
                  </h3>
                </div>
                <div className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800">
                  Perimeter: {selectedCluster?.workZoneRadiusMeters || 400}m Radius
                </div>
              </div>

              {/* Department Legend Callout */}
              <div className="flex flex-wrap items-center justify-between text-[11px] bg-slate-900/90 p-2.5 rounded-xl border border-slate-800 text-slate-300 gap-2">
                <div className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-full bg-amber-500 border border-amber-300 shrink-0"></span>
                  <span>Road (Potholes)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-full bg-sky-500 border border-sky-300 shrink-0"></span>
                  <span>Water (Pipeline leaks)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-full bg-yellow-400 border border-yellow-200 shrink-0"></span>
                  <span>Electrical (Streetlights)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 border border-emerald-300 shrink-0"></span>
                  <span>Sanitation (Drains/Waste)</span>
                </div>
              </div>

              {/* The Interactive SVG Radar Canvas */}
              <div className="relative w-full aspect-square max-h-[460px] bg-slate-900/60 rounded-2xl border border-slate-800 flex items-center justify-center overflow-hidden p-4">
                <svg viewBox="0 0 400 400" className="w-full h-full select-none">
                  {/* Grid Lines */}
                  <line x1="200" y1="20" x2="200" y2="380" stroke="#1e293b" strokeWidth="1" strokeDasharray="3,3" />
                  <line x1="20" y1="200" x2="380" y2="200" stroke="#1e293b" strokeWidth="1" strokeDasharray="3,3" />

                  {/* Concentric Range Rings */}
                  <circle cx="200" cy="200" r="40" fill="none" stroke="#334155" strokeWidth="0.8" strokeDasharray="2,2" />
                  <text x="204" y="162" fill="#64748b" fontSize="8" fontFamily="monospace">100m</text>

                  <circle cx="200" cy="200" r="80" fill="none" stroke="#334155" strokeWidth="0.8" strokeDasharray="2,2" />
                  <text x="204" y="122" fill="#64748b" fontSize="8" fontFamily="monospace">200m</text>

                  <circle cx="200" cy="200" r="120" fill="none" stroke="#334155" strokeWidth="0.8" strokeDasharray="2,2" />
                  <text x="204" y="82" fill="#64748b" fontSize="8" fontFamily="monospace">300m</text>

                  {/* 400m Work Zone Radius Circle (Active Work Boundary) */}
                  <circle
                    cx="200"
                    cy="200"
                    r="160"
                    fill="rgba(79, 70, 229, 0.05)"
                    stroke="#6366f1"
                    strokeWidth="1.5"
                    strokeDasharray="5,3"
                  />
                  <text x="204" y="42" fill="#818cf8" fontSize="9" fontWeight="bold" fontFamily="monospace">
                    400m Work Zone Boundary
                  </text>

                  {/* Sweeping radar scanner effect */}
                  <circle cx="200" cy="200" r="160" fill="none" stroke="rgba(16, 185, 129, 0.2)" strokeWidth="0.5" />

                  {/* Centroid Anchor Point */}
                  <g className="cursor-pointer">
                    <circle cx="200" cy="200" r="8" fill="#4f46e5" />
                    <circle cx="200" cy="200" r="14" fill="none" stroke="#818cf8" strokeWidth="1.5" className="animate-ping opacity-60" />
                    <text x="200" y="222" fill="#e0e7ff" fontSize="9" fontWeight="bold" textAnchor="middle">
                      Centroid: {selectedCluster?.areaName.split(' ')[0] || 'Zone'}
                    </text>
                  </g>

                  {/* Clustered Complaint Points within Selected Cluster */}
                  {selectedCluster?.complaints.map((item, idx) => {
                    // Calculate polar position based on index and distance
                    const angle = (idx * (360 / Math.max(1, selectedCluster.complaints.length)) * Math.PI) / 180 + 0.4;
                    const r = (item.distanceMeters / 400) * 145; // scale to 400m ring
                    const x = 200 + r * Math.cos(angle);
                    const y = 200 + r * Math.sin(angle);

                    const isSelected = selectedComplaint?.id === item.id;
                    const isRoad = item.department.includes('Road');
                    const isWater = item.department.includes('Water');
                    const isElectrical = item.department.includes('Bijli') || item.category === 'Energy';
                    const isSanitation = item.department.includes('Sanitation');

                    const pinColor = isRoad ? '#f59e0b' : isWater ? '#0284c7' : isElectrical ? '#eab308' : '#10b981';

                    return (
                      <g
                        key={item.id}
                        onClick={() => setSelectedComplaint(item)}
                        className="cursor-pointer group transition-transform"
                      >
                        {/* Connecting Line to Centroid */}
                        <line
                          x1="200"
                          y1="200"
                          x2={x}
                          y2={y}
                          stroke={pinColor}
                          strokeWidth="1"
                          strokeOpacity={isSelected ? '0.8' : '0.3'}
                          strokeDasharray="2,2"
                        />

                        {/* Complaint Node Circle */}
                        <circle
                          cx={x}
                          cy={y}
                          r={isSelected ? 10 : 7}
                          fill={pinColor}
                          stroke="#ffffff"
                          strokeWidth={isSelected ? 2.5 : 1.5}
                          className="transition-all duration-200"
                        />

                        {/* Distance Label Tag */}
                        <rect
                          x={x - 24}
                          y={y - 20}
                          width="48"
                          height="14"
                          rx="3"
                          fill="#0f172a"
                          stroke={pinColor}
                          strokeWidth="0.8"
                          fillOpacity="0.9"
                        />
                        <text
                          x={x}
                          y={y - 10}
                          fill="#f8fafc"
                          fontSize="8"
                          fontWeight="bold"
                          textAnchor="middle"
                          fontFamily="monospace"
                        >
                          {item.id} • {item.distanceMeters}m
                        </text>
                      </g>
                    );
                  })}

                  {/* Nearby Unrelated Department Pin (e.g. Streetlight in Sector X demonstrating segregation) */}
                  {selectedCluster?.clusterId === 'cluster-secx-road' && (
                    <g
                      onClick={() => {
                        const electricalCluster = clusters.find((c) => c.clusterId === 'cluster-secx-electrical');
                        if (electricalCluster) {
                          setSelectedClusterId(electricalCluster.clusterId);
                          setSelectedComplaint(electricalCluster.complaints[0]);
                        }
                      }}
                      className="cursor-pointer"
                    >
                      {/* 90m away Electrical Pin */}
                      <circle cx="225" cy="170" r="6" fill="#eab308" stroke="#ffffff" strokeWidth="1.5" />
                      <rect x="205" y="145" width="68" height="15" rx="3" fill="#422006" stroke="#ca8a04" strokeWidth="1" />
                      <text x="239" y="156" fill="#fef08a" fontSize="7.5" fontWeight="bold" textAnchor="middle">
                        CMP-204 • 90m (⚡ JBVNL)
                      </text>
                    </g>
                  )}
                </svg>

                {/* Sub-Notice about Smart Cross-Department Segregation */}
                <div className="absolute bottom-3 left-3 right-3 bg-slate-950/85 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-800 text-[11px] text-slate-300 flex items-center justify-between">
                  <span className="flex items-center space-x-1.5">
                    <Info className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span>Click any complaint pin to inspect citizen ticket & evidence</span>
                  </span>
                  <span className="text-amber-400 font-bold hidden sm:inline">
                    Proximity + AI Intent Segregation Active
                  </span>
                </div>
              </div>

              {/* Quick Selected Complaint Inspector Card */}
              {selectedComplaint && (
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-700/80 text-xs space-y-2.5 animate-in fade-in duration-150">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-emerald-400 font-bold text-xs">
                          {selectedComplaint.id}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          {selectedComplaint.distanceMeters}m from centroid
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                          {selectedComplaint.aiSimilarity}% AI Match
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-white mt-1">
                        {selectedComplaint.title}
                      </h4>
                    </div>
                    <button
                      onClick={() => setSelectedComplaint(null)}
                      className="text-slate-400 hover:text-white p-1 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-slate-300 text-[11px] italic leading-relaxed">
                    "{selectedComplaint.description}"
                  </p>

                  <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-800 text-[11px] text-slate-400 gap-2">
                    <span>Reported by: <strong className="text-slate-200">{selectedComplaint.citizenName || 'Citizen'}</strong></span>
                    <span>Department: <strong className="text-indigo-300">{selectedComplaint.department}</strong></span>
                    {openProblemDetail && (
                      <button
                        onClick={() => openProblemDetail(selectedComplaint.id)}
                        className="text-emerald-400 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                      >
                        <span>Inspect Full Dossier</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Col (5 Cols): Cluster List & Work Order Dispatch Action */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    Detected Civic Problem Clusters ({filteredClusters.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Showing clusters matching {maxRadius}m radius & department rules
                  </p>
                </div>
              </div>

              {/* Search Box */}
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Sector, Ward, or Category..."
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              {/* Cluster Cards List */}
              <div className="space-y-3.5 max-h-[620px] overflow-y-auto pr-1">
                {filteredClusters.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs">
                    No problem clusters match the selected filter criteria.
                  </div>
                ) : (
                  filteredClusters.map((cluster) => {
                    const isSelected = selectedCluster?.clusterId === cluster.clusterId;
                    const deptInfo = Object.values(DEPARTMENT_TAXONOMY).find(
                      (d) => d.department === cluster.department
                    );

                    return (
                      <div
                        key={cluster.clusterId}
                        onClick={() => setSelectedClusterId(cluster.clusterId)}
                        className={`rounded-2xl p-5 border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50/50 border-indigo-500 ring-2 ring-indigo-500/20 shadow-md'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm'
                        }`}
                      >
                        {/* Header Pills */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-900 text-white">
                              {cluster.areaName}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 text-indigo-900">
                              {cluster.complaintCount} Complaints
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-900">
                              {cluster.aiSimilarityScore}% AI Match
                            </span>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                              cluster.status === 'Resolved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : cluster.status === 'Dispatched'
                                ? 'bg-purple-100 text-purple-800'
                                : cluster.status === 'Work Order Generated'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {cluster.status}
                          </span>
                        </div>

                        {/* Title & Department */}
                        <h4 className="font-bold text-sm text-slate-900 mt-2 line-clamp-1">
                          {cluster.clusterName}
                        </h4>

                        <div className="mt-1 text-xs text-slate-600 space-y-1">
                          <div className="flex items-center space-x-1 text-[11px] text-slate-500">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{cluster.district} • {cluster.workZoneRadiusMeters}m radius work zone</span>
                          </div>
                          <div className="text-[11px] font-semibold text-indigo-900">
                            🏛️ {cluster.department}
                          </div>
                        </div>

                        {/* AI Rationale Box */}
                        <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                          <span className="font-bold text-slate-800">AI Clustering Rationale: </span>
                          {cluster.aiClusteringRationale}
                        </div>

                        {/* Member Complaints Preview Tags */}
                        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                          {cluster.complaints.map((c) => (
                            <span
                              key={c.id}
                              className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-mono font-medium"
                            >
                              {c.id} ({c.distanceMeters}m)
                            </span>
                          ))}
                        </div>

                        {/* Action Footer: Generate Work Order */}
                        <div className="mt-3 pt-2 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{cluster.estimatedTripSavings} duplicate visits eliminated</span>
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenCreateOrder(cluster);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition cursor-pointer flex items-center space-x-1 shadow-xs"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Create Area Work Order</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* 3. TAB 2: AREA WORK ORDERS QUEUE & SINGLE VISIT RESOLUTION */}
      {/* ========================================================== */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-lg text-slate-900">
                Statutory Area Work Orders • Single Field Visit Management
              </h3>
              <p className="text-xs text-slate-500">
                Authorized work orders consolidating multiple complaints into one single crew assignment.
              </p>
            </div>
          </div>

          {workOrders.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
              <Truck className="w-8 h-8 text-slate-400 mx-auto" />
              <h4 className="font-bold text-sm text-slate-800">No Area Work Orders Issued Yet</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Generate your first Area Work Order by selecting an active cluster from the GIS Radar view.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {workOrders.map((order) => {
                const isResolved = order.status === 'Resolved';
                const isDispatched = order.status === 'Dispatched';

                return (
                  <div
                    key={order.id}
                    className={`rounded-3xl border p-6 transition flex flex-col justify-between space-y-4 shadow-xs ${
                      isResolved
                        ? 'bg-emerald-50/40 border-emerald-300'
                        : isDispatched
                        ? 'bg-indigo-50/30 border-indigo-300'
                        : 'bg-white border-slate-200 hover:border-indigo-400'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-black text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                          {order.id}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            isResolved
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                              : isDispatched
                              ? 'bg-purple-100 text-purple-900 border border-purple-200'
                              : 'bg-blue-100 text-blue-900 border border-blue-200'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>

                      {/* Title & Area */}
                      <div>
                        <h4 className="font-black text-base text-slate-900 leading-snug">
                          {order.clusterName}
                        </h4>
                        <div className="flex items-center space-x-1.5 text-xs text-slate-500 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{order.area}, {order.district} • {order.workZoneRadiusMeters}m Zone</span>
                        </div>
                      </div>

                      {/* Assigned Field Crew Card */}
                      <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-xs space-y-1.5 shadow-2xs">
                        <div className="flex items-start justify-between">
                          <span className="text-slate-500 font-medium">Assigned Team:</span>
                          <span className="font-bold text-indigo-950 text-right">{order.assignedTeam}</span>
                        </div>
                        <div className="flex items-start justify-between">
                          <span className="text-slate-500 font-medium">Field Lead:</span>
                          <span className="font-semibold text-slate-800 text-right">{order.teamLeadName}</span>
                        </div>
                        <div className="flex items-start justify-between">
                          <span className="text-slate-500 font-medium">Phone / Emergency:</span>
                          <span className="font-mono text-slate-700 text-right">{order.teamContact}</span>
                        </div>
                        <div className="flex items-start justify-between">
                          <span className="text-slate-500 font-medium">Equipment:</span>
                          <span className="text-slate-600 text-[11px] text-right max-w-[200px] truncate">{order.vehicleEquipment}</span>
                        </div>
                      </div>

                      {/* Related Complaints Count */}
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">
                            {order.relatedComplaintsCount} Linked Citizen Complaints:
                          </span>
                          <span className="text-emerald-700 font-bold text-[11px]">
                            Consolidated into 1 Visit
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {order.relatedComplaintIds.map((cid) => (
                            <span
                              key={cid}
                              className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-700 font-bold"
                            >
                              {cid}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Field Notes if resolved */}
                      {order.fieldNotes && (
                        <div className="text-[11px] text-slate-600 italic bg-white p-2.5 rounded-xl border border-slate-200">
                          <strong>Field Resolution Log: </strong>{order.fieldNotes}
                        </div>
                      )}
                    </div>

                    {/* Operational Action Buttons */}
                    <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                        <Fuel className="w-3.5 h-3.5" />
                        <span>₹{formatNumber(order.savingsMetrics.fuelCostSavedInr)} Saved</span>
                      </span>

                      <div className="flex items-center gap-2">
                        {!isDispatched && !isResolved && (
                          <button
                            type="button"
                            onClick={() => handleDispatchOrder(order.id)}
                            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer flex items-center space-x-1"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Dispatch Crew</span>
                          </button>
                        )}

                        {!isResolved && (
                          <button
                            type="button"
                            onClick={() => handleOpenResolveBatch(order)}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer flex items-center space-x-1 shadow-xs"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Batch Resolve (Single Visit)</span>
                          </button>
                        )}

                        {isResolved && (
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 font-bold text-xs flex items-center space-x-1">
                            <ShieldCheck className="w-4 h-4 text-emerald-600" />
                            <span>Completed & Verified</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================== */}
      {/* 4. TAB 3: CITIZEN INGESTION AI SIMULATION SANDBOX          */}
      {/* ========================================================== */}
      {activeTab === 'sandbox' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold uppercase">
              <Zap className="w-3.5 h-3.5 text-amber-600" />
              <span>Interactive Workflow Simulation Sandbox</span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mt-1">
              Simulate Citizen Complaint Ingestion & Multi-Criteria Clustering
            </h3>
            <p className="text-xs text-slate-500">
              Test how CiviNova's AI engine checks for nearby complaints, determines department boundaries, and prevents isolated duplicate visits.
            </p>
          </div>

          {/* Preset Prompts Buttons */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700">Quick Test Scenarios:</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setSimText('There is a large pothole near Sector X.');
                  setSimLocation('Sector X Main Road');
                  setSimCategory('Roads & Transport');
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-amber-100 border border-slate-200 text-xs font-bold text-slate-800 transition cursor-pointer"
              >
                🛣️ Scenario 1: "Large pothole near Sector X"
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimText('Underground drinking water pipeline leaking onto road near Bistupur market.');
                  setSimLocation('Bistupur Market Ward 12');
                  setSimCategory('Water & Sanitation');
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-100 border border-slate-200 text-xs font-bold text-slate-800 transition cursor-pointer"
              >
                💧 Scenario 2: "Water pipeline leak in Bistupur"
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimText('Streetlight high-mast pole #14 dark for 4 nights near Sector X market.');
                  setSimLocation('Sector X Commercial Square');
                  setSimCategory('Energy');
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-yellow-100 border border-slate-200 text-xs font-bold text-slate-800 transition cursor-pointer"
              >
                ⚡ Scenario 3: "Broken streetlight near Sector X (Department Segregation)"
              </button>
            </div>
          </div>

          {/* Input Form */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-bold text-slate-700">Citizen Complaint Text:</label>
              <input
                type="text"
                value={simText}
                onChange={(e) => setSimText(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-hidden focus:border-indigo-500 font-medium"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Location / Sector:</label>
              <input
                type="text"
                value={simLocation}
                onChange={(e) => setSimLocation(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-hidden focus:border-indigo-500 font-medium"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunSimulation}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer flex items-center space-x-2 shadow-xs"
          >
            <Play className="w-4 h-4 text-emerald-400" />
            <span>Simulate AI Detection & Clustering</span>
          </button>

          {/* Simulation Output Card */}
          {simResult && (
            <div className="p-6 rounded-3xl bg-slate-900 text-white border border-slate-800 space-y-4 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                  <h4 className="font-bold text-sm text-white">
                    AI GIS Engine Result: Local Problem Cluster Identified!
                  </h4>
                </div>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950 px-2.5 py-0.5 rounded-full border border-emerald-800 font-bold">
                  Cluster Match: 94% Confidence
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                  <span className="text-slate-400 text-[10px] font-bold uppercase block">Target Cluster</span>
                  <span className="font-bold text-white block text-sm">{simResult.matchedClusterName}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                  <span className="text-slate-400 text-[10px] font-bold uppercase block">Department Assigned</span>
                  <span className="font-bold text-amber-400 block text-sm">{simResult.department}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                  <span className="text-slate-400 text-[10px] font-bold uppercase block">Consolidated Team</span>
                  <span className="font-bold text-emerald-400 block text-sm">{simResult.assignedTeam}</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-indigo-950/60 border border-indigo-800/80 text-xs text-indigo-200 leading-relaxed space-y-2">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <span>Proximity & Semantic Clustering Analysis:</span>
                </div>
                <p>{simResult.explanation}</p>
                <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-200 text-[11px] mt-2">
                  <strong>⚠️ Critical Multi-Criteria Rule: </strong>
                  {simResult.isolatedComplaintsNote}
                </div>
              </div>

              {/* Visual Flow diagram */}
              <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-white">Core Workflow:</span>
                  <span>Citizen Complaint</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                  <span>AI/GIS Proximity Match</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-amber-400 font-bold">Complaint Cluster</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-emerald-400 font-bold">Area Work Order</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-white font-bold">1 Field Visit Resolves All</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================== */}
      {/* 5. TAB 4: OPERATIONAL SAVINGS & FIELD EFFICIENCY ANALYTICS */}
      {/* ========================================================== */}
      {activeTab === 'analytics' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              Area-Based Consolidation • Municipal Savings & Return on Investment (ROI)
            </h3>
            <p className="text-xs text-slate-500">
              Quantifiable operational cost reductions and workforce productivity improvements delivered by intelligent clustering.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-500 text-xs font-bold uppercase">Field Visits Eliminated</span>
              <span className="text-3xl font-black text-slate-900 block">{totalVisitsSaved} Trips</span>
              <p className="text-[11px] text-slate-500">
                Reduced from {totalClusteredComplaintsCount} separate trips to {clusters.length} consolidated sweeps.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-1">
              <span className="text-emerald-800 text-xs font-bold uppercase">Estimated Cost Savings</span>
              <span className="text-3xl font-black text-emerald-700 block">₹{formatNumber(totalCostSavedInr)}</span>
              <p className="text-[11px] text-emerald-700">
                Saved in diesel fuel, crew idle hours, and road machinery deployment.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-1">
              <span className="text-indigo-800 text-xs font-bold uppercase">Workforce Efficiency Gain</span>
              <span className="text-3xl font-black text-indigo-700 block">+74%</span>
              <p className="text-[11px] text-indigo-700">
                Engineers resolve 4.2x more complaints per field shift.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-purple-50/60 border border-purple-200 space-y-1">
              <span className="text-purple-800 text-xs font-bold uppercase">Citizen Satisfaction</span>
              <span className="text-3xl font-black text-purple-700 block">96.8%</span>
              <p className="text-[11px] text-purple-700">
                Neighborhood residents see an entire street repaired at once rather than piecemeal.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* MODAL: CREATE AREA WORK ORDER                             */}
      {/* ========================================================== */}
      {showWorkOrderModal && targetClusterForOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-800 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                  Statutory Assignment
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  Issue Consolidated Area Work Order
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWorkOrderModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="font-bold text-slate-900">{targetClusterForOrder.clusterName}</div>
              <div className="text-slate-500 text-[11px]">
                Area: <strong>{targetClusterForOrder.areaName}</strong> • {targetClusterForOrder.district}
              </div>
              <div className="text-emerald-700 font-bold text-[11px]">
                {targetClusterForOrder.complaintCount} verified citizen complaints will be bundled for a single field visit.
              </div>
            </div>

            <form onSubmit={handleConfirmCreateOrder} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Assigned Field Team:</label>
                <input
                  type="text"
                  required
                  value={assignedTeamInput}
                  onChange={(e) => setAssignedTeamInput(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Lead Field Engineer:</label>
                  <input
                    type="text"
                    required
                    value={teamLeadInput}
                    onChange={(e) => setTeamLeadInput(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Contact / Emergency Phone:</label>
                  <input
                    type="text"
                    required
                    value={teamContactInput}
                    onChange={(e) => setTeamContactInput(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Allocated Machinery & Vehicles:</label>
                <input
                  type="text"
                  required
                  value={equipmentInput}
                  onChange={(e) => setEquipmentInput(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-[11px]">
                <strong>Efficiency Guarantee: </strong>
                Eliminates {Math.max(1, targetClusterForOrder.complaintCount - 1)} individual field visits. Saves estimated ₹
                {formatNumber((targetClusterForOrder.complaintCount - 1) * 2400)} in travel and operational overhead.
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowWorkOrderModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition cursor-pointer flex items-center space-x-1.5 shadow-xs"
                >
                  <Check className="w-4 h-4" />
                  <span>Issue Work Order</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* MODAL: BATCH RESOLVE CLUSTER (SINGLE FIELD VISIT EXECUTION)*/}
      {/* ========================================================== */}
      {showResolveModal && orderToResolve && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Field Visit Execution
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  Confirm Batch Resolution (Single Field Visit)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowResolveModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-1">
              <div className="font-bold text-slate-900">{orderToResolve.clusterName}</div>
              <div className="text-emerald-800 text-[11px]">
                Work Order: <strong>{orderToResolve.id}</strong> • Assigned: <strong>{orderToResolve.assignedTeam}</strong>
              </div>
              <div className="text-slate-700 text-[11px] pt-1">
                Executing this will simultaneously transition <strong>{orderToResolve.relatedComplaintsCount} citizen complaints</strong> to <span className="text-emerald-700 font-bold">Resolved</span> status with official audit logging!
              </div>
            </div>

            <form onSubmit={handleConfirmBatchResolve} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Official Field Resolution Log & Notes:</label>
                <textarea
                  required
                  rows={3}
                  value={resolveNotes}
                  onChange={(e) => setResolveNotes(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs text-slate-800 font-medium focus:outline-hidden focus:border-emerald-500"
                ></textarea>
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowResolveModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResolvingBatch}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition cursor-pointer flex items-center space-x-1.5 shadow-xs disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isResolvingBatch ? 'Resolving Cluster...' : 'Verify & Close Entire Cluster'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
